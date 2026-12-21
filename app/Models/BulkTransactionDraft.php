<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

/**
 * Draf isian tabel input transaksi terlewat (tugas 39). Hanya ada satu draf.
 * Ini bukan transaksi: tidak masuk laporan dan tidak membuat Transaction.
 */
#[Fillable(['rows', 'default_payment_status'])]
class BulkTransactionDraft extends Model
{
    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'rows' => 'array',
        ];
    }

    public static function current(): ?self
    {
        return self::query()->latest('id')->first();
    }

    /**
     * Ganti draf lama (jika ada) dengan isian baru.
     */
    public static function replaceWith(array $rows, string $defaultPaymentStatus): self
    {
        self::query()->delete();

        return self::create(['rows' => $rows, 'default_payment_status' => $defaultPaymentStatus]);
    }

    public static function discard(): void
    {
        self::query()->delete();
    }

    /**
     * Satu baris draf dengan bentuk tetap, sama dengan tipe BulkRow di resources/js/lib/bulk-form.ts (tugas 81).
     * Kolom yang tidak dikenal dibuang, kolom yang tidak ada diisi bawaan.
     *
     * @param  array<string, mixed>  $row
     * @return array<string, mixed>
     */
    public static function cleanRow(array $row): array
    {
        $text = fn (string $key, string $default = ''): string => is_scalar($row[$key] ?? null) ? mb_substr((string) $row[$key], 0, 255) : $default;
        $number = fn (string $key): ?int => is_numeric($row[$key] ?? null) ? (int) $row[$key] : null;

        return [
            // key menjadi uuid nota jika baris ini kepala nota, jadi harus selalu uuid yang sah.
            'key' => Str::isUuid($row['key'] ?? null) ? $row['key'] : (string) Str::uuid(),
            'nota' => $text('nota', '1'),
            'date' => $text('date'),
            'customer_id' => $number('customer_id'),
            'customer_label' => $text('customer_label'),
            'customer_search' => $text('customer_search'),
            'sale_type' => ($row['sale_type'] ?? null) === 'wholesale' ? 'wholesale' : 'retail',
            'payment_status' => ($row['payment_status'] ?? null) === 'unpaid' ? 'unpaid' : 'paid',
            'product_search' => $text('product_search'),
            'product_id' => $number('product_id'),
            'name' => $text('name'),
            'unit' => $text('unit'),
            'quantity' => $text('quantity', '1'),
            'unit_price' => $text('unit_price'),
            'reference_price' => $number('reference_price'),
        ];
    }
}
