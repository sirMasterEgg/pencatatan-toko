<?php

namespace App\Services;

use App\Enums\ProductStatus;
use App\Models\Product;
use App\Models\ProductCompletion;
use App\Models\ProductPrice;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Halaman sementara "Lengkapi data barang": menyodorkan satu barang yang datanya belum lengkap.
 *
 * Belum lengkap = berstatus "Perlu dirapikan", atau aktif tapi belum punya tag. Barang digabung dan nonaktif tidak ikut.
 * Urutan: barang yang belum pernah disodorkan lebih dulu (urut nama), lalu barang yang dilewati atau punya draf,
 * yang paling lama tidak disentuh lebih dulu. Jadi barang yang baru dilewati pindah ke paling belakang dan muncul lagi nanti.
 */
class ProductCompletionService
{
    public function __construct(private ProductService $products) {}

    /**
     * Barang yang datanya belum lengkap, tanpa urutan.
     *
     * @return Builder<Product>
     */
    public function incomplete(): Builder
    {
        return Product::query()
            ->whereIn('status', [ProductStatus::NeedsReview, ProductStatus::Active])
            ->where(fn (Builder $q) => $q
                ->where('status', ProductStatus::NeedsReview)
                ->orWhereDoesntHave('tags'));
    }

    /**
     * Barang berikutnya yang disodorkan, atau null jika semua sudah lengkap.
     */
    public function next(): ?Product
    {
        return $this->incomplete()
            ->select('products.*')
            ->leftJoin('product_completions', 'product_completions.product_id', '=', 'products.id')
            ->orderByRaw('CASE WHEN product_completions.id IS NULL THEN 0 ELSE 1 END')
            ->orderBy('product_completions.updated_at')
            ->orderBy('products.name')
            ->orderBy('products.id')
            ->with('currentPrice', 'tags', 'completion')
            ->first();
    }

    /**
     * Barang tertentu untuk dibuka dari daftar draf. Null jika tidak ada atau sudah digabung.
     */
    public function find(int $id): ?Product
    {
        return Product::query()
            ->whereKey($id)
            ->where('status', '!=', ProductStatus::Merged)
            ->with('currentPrice', 'tags', 'completion')
            ->first();
    }

    /**
     * Barang yang punya draf dan datanya masih belum lengkap, draf terbaru di atas.
     *
     * @return array<int, array{id: int, name: string, unit: string, draft_name: string, tags: list<string>, cost_price: string, saved_at: string}>
     */
    public function drafts(): array
    {
        return ProductCompletion::query()
            ->whereNotNull('draft')
            ->whereIn('product_id', $this->incomplete()->select('products.id'))
            ->with('product')
            ->orderByDesc('updated_at')
            ->orderByDesc('id')
            ->get()
            ->map(fn (ProductCompletion $completion) => [
                'id' => (int) $completion->product_id,
                'name' => (string) $completion->product?->name,
                'unit' => (string) $completion->product?->unit,
                'draft_name' => (string) ($completion->draft['name'] ?? ''),
                'tags' => $completion->draft['tags'] ?? [],
                'cost_price' => (string) ($completion->draft['cost_price'] ?? ''),
                'saved_at' => $completion->updated_at?->format('d/m/Y H:i') ?? '',
            ])
            ->values()
            ->all();
    }

    /**
     * Jumlah barang yang belum lengkap, berapa yang punya draf, dan berapa yang pernah dilewati.
     *
     * @return array{remaining: int, drafts: int, skipped: int}
     */
    public function counts(): array
    {
        return [
            'remaining' => $this->incomplete()->count(),
            'drafts' => $this->incomplete()->whereHas('completion', fn (Builder $q) => $q->whereNotNull('draft'))->count(),
            'skipped' => $this->incomplete()->whereHas('completion', fn (Builder $q) => $q->whereNull('draft')->whereNotNull('skipped_at'))->count(),
        ];
    }

    /**
     * Lewati barang: pindah ke paling belakang. Draf yang sudah ada tetap disimpan.
     */
    public function skip(Product $product): void
    {
        $completion = ProductCompletion::firstOrNew(['product_id' => $product->id]);
        $completion->skipped_at = now();
        // updated_at dipakai untuk urutan, jadi selalu diperbarui walaupun tidak ada kolom lain yang berubah.
        $completion->updated_at = now();
        $completion->save();
    }

    /**
     * Simpan isian sebagai draf tanpa mengubah barang. Barang pindah ke paling belakang.
     *
     * @param  array<string, mixed>  $data  name, unit, code, tags
     */
    public function saveDraft(Product $product, array $data): void
    {
        $completion = ProductCompletion::firstOrNew(['product_id' => $product->id]);
        $completion->draft = [
            'name' => (string) ($data['name'] ?? ''),
            'unit' => (string) ($data['unit'] ?? ''),
            'code' => (string) ($data['code'] ?? ''),
            'tags' => ProductService::normalizeTags($data['tags'] ?? []),
            'cost_price' => (string) ($data['cost_price'] ?? ''),
            'include_handling_cost' => (bool) ($data['include_handling_cost'] ?? false),
            'handling_cost_override' => (string) ($data['handling_cost_override'] ?? ''),
        ];
        $completion->skipped_at = null;
        $completion->updated_at = now();
        $completion->save();
    }

    /**
     * Simpan isian ke barang. Barang "Perlu dirapikan" menjadi aktif, lalu draf dan tanda dilewati dihapus.
     * Jika harga modal berubah, riwayat harga bertambah satu baris dengan harga jual yang berlaku
     * (aturan 2: baris lama tidak diubah).
     *
     * @param  array<string, mixed>  $data  name, unit, code, tags (sudah divalidasi)
     */
    public function complete(Product $product, array $data): void
    {
        DB::transaction(function () use ($product, $data) {
            $this->products->updateDetails($product, $data);

            $costPrice = isset($data['cost_price']) ? (int) $data['cost_price'] : null;
            /** @var ProductPrice|null $current */
            $current = $product->currentPrice()->first();

            $currentCost = $current?->cost_price === null ? null : (int) $current->cost_price;

            if ($costPrice !== $currentCost) {
                if ($current === null) {
                    throw ValidationException::withMessages(['cost_price' => 'Barang belum punya harga jual yang berlaku. Tambah harga dari halaman detail barang.']);
                }

                $this->products->addPrice($product, (int) $current->sell_price, $costPrice);
            }

            if ($product->status === ProductStatus::NeedsReview) {
                $product->update(['status' => ProductStatus::Active]);
            }

            ProductCompletion::query()->where('product_id', $product->id)->delete();
        });
    }
}
