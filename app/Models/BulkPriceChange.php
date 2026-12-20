<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * Satu kali simpan ubah harga massal (tugas 78).
 *
 * @property Carbon $effective_from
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
     * Status yang dihitung, tidak disimpan (tugas 78 dan 79). Butuh relasi items sudah dimuat.
     * cancelled, partially_cancelled, scheduled, atau active.
     */
    public function status(): string
    {
        $cancelled = $this->items->whereNotNull('cancelled_at')->count();

        if ($cancelled > 0) {
            return $cancelled === $this->items->count() ? 'cancelled' : 'partially_cancelled';
        }

        return $this->effective_from->isFuture() ? 'scheduled' : 'active';
    }

    public function statusLabel(): string
    {
        return match ($this->status()) {
            'cancelled' => 'Dibatalkan',
            'partially_cancelled' => 'Sebagian dibatalkan',
            'scheduled' => 'Terjadwal',
            default => 'Berlaku',
        };
    }
}
