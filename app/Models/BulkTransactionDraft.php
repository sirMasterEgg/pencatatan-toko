<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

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
}
