<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Satu kali simpan ubah harga massal (tugas 78).
 */
#[Fillable(['effective_from', 'include_customer_prices', 'product_count'])]
class BulkPriceChange extends Model
{
    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'effective_from' => 'datetime',
            'include_customer_prices' => 'boolean',
            'product_count' => 'integer',
        ];
    }

    /**
     * @return HasMany<BulkPriceChangeItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(BulkPriceChangeItem::class);
    }

    /**
     * Status yang dihitung, tidak disimpan: scheduled (belum berlaku) atau active.
     */
    public function status(): string
    {
        return $this->effective_from->isFuture() ? 'scheduled' : 'active';
    }

    public function statusLabel(): string
    {
        return match ($this->status()) {
            'scheduled' => 'Terjadwal',
            default => 'Berlaku',
        };
    }
}
