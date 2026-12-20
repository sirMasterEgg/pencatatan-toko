<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Satu barang di dalam log ubah harga massal (tugas 78).
 * customer_prices: [{customer_id, customer_price_id, old, new}, ...].
 */
#[Fillable([
    'bulk_price_change_id', 'product_id', 'group_number', 'sell_change', 'cost_change',
    'old_sell', 'new_sell', 'old_cost', 'new_cost', 'product_price_id', 'customer_prices',
    'cancelled_at', 'cancel_note',
])]
class BulkPriceChangeItem extends Model
{
    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'group_number' => 'integer',
            'sell_change' => 'integer',
            'cost_change' => 'integer',
            'old_sell' => 'integer',
            'new_sell' => 'integer',
            'old_cost' => 'integer',
            'new_cost' => 'integer',
            'product_price_id' => 'integer',
            'customer_prices' => 'array',
            'cancelled_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<BulkPriceChange, $this>
     */
    public function bulkPriceChange(): BelongsTo
    {
        return $this->belongsTo(BulkPriceChange::class);
    }

    /**
     * @return BelongsTo<Product, $this>
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
