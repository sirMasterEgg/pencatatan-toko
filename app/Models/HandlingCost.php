<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * Ongkos bongkar dan ongkos kendaraan per satuan barang. Hanya ada satu baris untuk seluruh toko.
 */
#[Fillable(['unloading_cost', 'vehicle_cost'])]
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
            'unloading_cost' => 'integer',
            'vehicle_cost' => 'integer',
        ];
    }

    /**
     * Ongkos yang sedang dipakai. Jika belum pernah diisi, keduanya Rp0 (belum disimpan).
     */
    public static function current(): self
    {
        return self::query()->orderBy('id')->first()
            ?? new self(['unloading_cost' => 0, 'vehicle_cost' => 0]);
    }

    /**
     * Ongkos bongkar + kendaraan.
     */
    public function total(): int
    {
        return (int) $this->unloading_cost + (int) $this->vehicle_cost;
    }
}
