<?php

namespace App\Services;

use App\Enums\ProductStatus;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\Tag;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ProductService
{
    public static function normalizeName(string $name): string
    {
        return mb_strtoupper(trim($name));
    }

    /**
     * Rapikan daftar nama tag: spasi dirapikan, huruf kapital semua, isian kosong dibuang, nama ganda
     * hanya diambil sekali. Urutan isian dipertahankan.
     *
     * @return list<string>
     */
    public static function normalizeTags(array $names): array
    {
        $result = [];

        foreach ($names as $name) {
            $name = mb_strtoupper(trim(preg_replace('/\s+/u', ' ', (string) $name)));

            if ($name !== '') {
                $result[$name] ??= $name;
            }
        }

        return array_values($result);
    }

    /**
     * Ganti semua tag barang dengan daftar nama ini. Tag yang sudah ada dipakai lagi
     * (dicocokkan tanpa beda huruf besar/kecil, ejaan lama dipertahankan); yang belum ada dibuat.
     */
    public function syncTags(Product $product, array $names): void
    {
        $ids = [];

        foreach (self::normalizeTags($names) as $name) {
            $existing = Tag::query()->whereRaw('LOWER(name) = ?', [mb_strtolower($name)])->first();
            $ids[] = ($existing ?? Tag::create(['name' => $name]))->id;
        }

        $product->tags()->sync($ids);
    }

    /**
     * Ubah nama, satuan, kode, tag, dan status barang dari form ubah barang atau halaman lengkapi data.
     * Satuan tidak bisa diubah jika barang sudah dipakai di transaksi. Nama dan satuan tidak boleh sama
     * dengan barang lain. Status hanya diubah jika barang bukan "Perlu dirapikan".
     *
     * @param  array<string, mixed>  $data  name, unit, code, tags, status (sudah divalidasi)
     *
     * @throws ValidationException
     */
    public function updateDetails(Product $product, array $data): void
    {
        $unitChanged = $data['unit'] !== $product->unit;
        $nameChanged = mb_strtolower(trim($data['name'])) !== mb_strtolower($product->name);

        if ($unitChanged && $product->items()->exists()) {
            throw ValidationException::withMessages(['unit' => 'Satuan tidak bisa diubah karena barang sudah dipakai di transaksi.']);
        }

        if ($nameChanged || $unitChanged) {
            $existing = $this->findByNameAndUnit($data['name'], $data['unit']);
            if ($existing && $existing->id !== $product->id) {
                throw ValidationException::withMessages(['name' => 'Barang dengan nama dan satuan ini sudah ada.']);
            }
        }

        DB::transaction(function () use ($product, $data) {
            $product->fill([
                'name' => self::normalizeName($data['name']),
                'unit' => $data['unit'],
                'code' => $data['code'] ?? null,
            ]);

            // Hanya form ubah barang yang mengirim pilihan ongkos; halaman lain tidak mengubahnya.
            if (array_key_exists('include_handling_cost', $data)) {
                $product->include_handling_cost = (bool) $data['include_handling_cost'];
            }
            if (array_key_exists('handling_cost_override', $data)) {
                $product->handling_cost_override = isset($data['handling_cost_override']) ? max(0, (int) $data['handling_cost_override']) : null;
            }

            if ($product->status !== ProductStatus::NeedsReview && ! empty($data['status'])) {
                $product->status = ProductStatus::from($data['status']);
            }

            $product->save();
            $this->syncTags($product, $data['tags'] ?? []);
        });
    }

    public function findByNameAndUnit(string $name, string $unit): ?Product
    {
        $lowerName = mb_strtolower(trim($name));

        return Product::selectable()
            ->whereRaw('LOWER(name) = ?', [$lowerName])
            ->where('unit', $unit)
            ->first();
    }

    public function create(
        string $name,
        string $unit,
        int $sellPrice,
        ?int $costPrice = null,
        ProductStatus $status = ProductStatus::Active,
        ?int $sourceTransactionId = null,
        array $tags = [],
        ?string $code = null,
        ?CarbonInterface $effectiveFrom = null,
        bool $includeHandlingCost = false,
        ?int $handlingCostOverride = null,
    ): Product {
        return DB::transaction(function () use ($name, $unit, $sellPrice, $costPrice, $status, $sourceTransactionId, $tags, $code, $effectiveFrom, $includeHandlingCost, $handlingCostOverride) {
            $product = Product::create([
                'name' => self::normalizeName($name),
                'unit' => $unit,
                'code' => $code,
                'status' => $status,
                'created_from_transaction_id' => $sourceTransactionId,
                'include_handling_cost' => $includeHandlingCost,
                'handling_cost_override' => $handlingCostOverride,
            ]);

            $this->addPrice($product, $sellPrice, $costPrice, null, $sourceTransactionId, $effectiveFrom);
            $this->syncTags($product, $tags);

            return $product;
        });
    }

    /**
     * Harga jual umum yang berlaku pada waktu tertentu. Jika barang belum punya harga
     * pada waktu itu, dipakai harga pertamanya. Null jika barang tidak punya harga sama sekali.
     */
    public function priceAt(int $productId, CarbonInterface $at): ?int
    {
        $prices = ProductPrice::query()->where('product_id', $productId);

        return (clone $prices)->where('effective_from', '<=', $at)->orderByDesc('effective_from')->orderByDesc('id')->value('sell_price')
            ?? (clone $prices)->orderBy('effective_from')->orderBy('id')->value('sell_price');
    }

    public function addPrice(
        Product $product,
        int $sellPrice,
        ?int $costPrice = null,
        ?string $note = null,
        ?int $sourceTransactionId = null,
        ?CarbonInterface $effectiveFrom = null,
    ): ProductPrice {
        return $product->prices()->create([
            'sell_price' => $sellPrice,
            'cost_price' => $costPrice,
            'effective_from' => $effectiveFrom ?? now(),
            'source_transaction_id' => $sourceTransactionId,
            'note' => $note,
        ]);
    }
}
