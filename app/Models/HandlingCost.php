<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * Ongkos kirim + bongkar umum per satuan barang. Hanya ada satu baris untuk seluruh toko.
 * Barang bisa menggantinya dengan ongkos khusus (products.handling_cost_override).
 */
#[Fillable(['amount'])]
class HandlingCost extends Model
{
    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'amount' => 'integer',
        ];
    }

    /**
     * Ongkos yang sedang dipakai. Jika belum pernah diisi, Rp0 (belum disimpan).
     */
    public static function current(): self
    {
        return self::query()->orderBy('id')->first()
            ?? new self(['amount' => 0]);
    }
}
