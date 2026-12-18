<?php

namespace App\Services;

use App\Enums\ProductStatus;
use App\Models\Tag;
use App\Models\Product;
use App\Models\ProductPrice;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;

class ProductService
{
    public static function normalizeName(string $name): string
    {
        return mb_strtoupper(trim($name));
    }

    /**
     * Rapikan daftar nama tag: spasi dirapikan, isian kosong dibuang, nama ganda
     * (tanpa beda huruf besar/kecil) hanya diambil sekali. Urutan isian dipertahankan.
     *
     * @return list<string>
     */
    public static function normalizeTags(array $names): array
    {
        $result = [];

        foreach ($names as $name) {
            $name = trim(preg_replace('/\s+/u', ' ', (string) $name));

            if ($name !== '') {
                $result[mb_strtolower($name)] ??= $name;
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

        $changes = $product->tags()->sync($ids);

        // Tag ada di tabel penghubung: tandai barangnya berubah agar ikut terkirim ke perangkat (tugas 51).
        if (array_filter($changes) !== []) {
            $product->markSyncChanged();
        }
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
        ?string $uuid = null,
        ?CarbonInterface $effectiveFrom = null,
    ): Product {
        return DB::transaction(function () use ($name, $unit, $sellPrice, $costPrice, $status, $sourceTransactionId, $tags, $code, $uuid, $effectiveFrom) {
            $product = Product::create([
                'uuid' => $uuid,
                'name' => self::normalizeName($name),
                'unit' => $unit,
                'code' => $code,
                'status' => $status,
                'created_from_transaction_id' => $sourceTransactionId,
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
