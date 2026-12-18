<?php

namespace App\Services;

use App\Enums\ProductStatus;
use App\Models\Product;
use App\Models\Tag;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Aksi massal dari daftar barang (tugas 42). Semua barang diubah dalam satu transaksi database.
 * Barang yang tidak bisa diubah dilewati dan dihitung per alasan, barang lain tetap diubah.
 */
class ProductBulkService
{
    /**
     * Pilihan aksi: nilai di form => label di layar.
     */
    public const ACTIONS = [
        'add_tags' => 'Tambah tag',
        'remove_tags' => 'Hapus tag',
        'set_status' => 'Ubah status',
        'mark_reviewed' => 'Tandai sudah diperiksa',
        'set_unit' => 'Ubah satuan',
    ];

    public const MAX_TAGS = 10;

    public function __construct(private ProductService $products) {}

    /**
     * @param  Collection<int, Product>  $products  barang terpilih, dengan relasi tags
     * @param  array{tags: list<string>, status: ?string, unit: ?string}  $input  tags sudah dirapikan dengan ProductService::normalizeTags
     * @return array{changed: int, skipped: array<string, int>}
     */
    public function apply(Collection $products, string $action, array $input): array
    {
        return DB::transaction(function () use ($products, $action, $input) {
            $changed = 0;
            $skipped = [];

            foreach ($products as $product) {
                $outcome = match ($action) {
                    'add_tags' => $this->addTags($product, $input['tags']),
                    'remove_tags' => $this->removeTags($product, $input['tags']),
                    'set_status' => $this->setStatus($product, ProductStatus::from($input['status'])),
                    'mark_reviewed' => $this->markReviewed($product),
                    'set_unit' => $this->setUnit($product, $input['unit']),
                };

                if ($outcome === true) {
                    $changed++;
                } elseif (is_string($outcome)) {
                    $skipped[$outcome] = ($skipped[$outcome] ?? 0) + 1;
                }
            }

            return ['changed' => $changed, 'skipped' => $skipped];
        });
    }

    /**
     * Pesan setelah aksi massal, contoh: "3 barang diubah. 2 barang dilewati: sudah dipakai di transaksi (2)."
     */
    public static function summary(array $result): string
    {
        $message = $result['changed'] > 0 ? $result['changed'].' barang diubah.' : 'Tidak ada barang yang berubah.';

        if ($result['skipped'] !== []) {
            $reasons = [];
            foreach ($result['skipped'] as $reason => $count) {
                $reasons[] = $reason.' ('.$count.')';
            }

            $message .= ' '.array_sum($result['skipped']).' barang dilewati: '.implode(', ', $reasons).'.';
        }

        return $message;
    }

    /*
     * Setiap aksi mengembalikan true (berubah), false (sudah sesuai, tidak berubah),
     * atau teks alasan (dilewati).
     */

    private function addTags(Product $product, array $tags): bool|string
    {
        $current = $product->tags->pluck('name')->all();
        $merged = ProductService::normalizeTags(array_merge($current, $tags));

        if (count($merged) === count($current)) {
            return false;
        }

        if (count($merged) > self::MAX_TAGS) {
            return 'tag akan lebih dari '.self::MAX_TAGS;
        }

        $this->products->syncTags($product, $merged);

        return true;
    }

    private function removeTags(Product $product, array $tags): bool
    {
        $lower = array_map('mb_strtolower', $tags);
        $ids = $product->tags->filter(fn (Tag $tag) => in_array(mb_strtolower($tag->name), $lower, true))->pluck('id')->all();

        if ($ids === []) {
            return false;
        }

        $product->tags()->detach($ids);
        $product->markSyncChanged();

        return true;
    }

    private function setStatus(Product $product, ProductStatus $status): bool
    {
        if ($product->status === $status) {
            return false;
        }

        $product->update(['status' => $status]);

        return true;
    }

    private function markReviewed(Product $product): bool
    {
        if ($product->status !== ProductStatus::NeedsReview) {
            return false;
        }

        $product->update(['status' => ProductStatus::Active]);

        return true;
    }

    private function setUnit(Product $product, string $unit): bool|string
    {
        if ($product->unit === $unit) {
            return false;
        }

        if ($product->items()->exists()) {
            return 'sudah dipakai di transaksi';
        }

        $existing = $this->products->findByNameAndUnit($product->name, $unit);
        if ($existing && $existing->id !== $product->id) {
            return 'sudah ada barang dengan nama dan satuan itu';
        }

        $product->update(['unit' => $unit]);

        return true;
    }
}
