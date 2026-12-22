<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * Keadaan barang di halaman "Lengkapi data barang": dilewati (skipped_at) atau punya draf isian (draft).
 * Draf belum mengubah barang. Baris dihapus saat barang disimpan.
 *
 * @property array{name: string, unit: string, code: string, tags: list<string>, cost_price?: string, include_handling_cost?: bool, handling_cost_override?: string}|null $draft
 * @property Carbon|null $skipped_at
 */
#[Fillable(['product_id', 'draft', 'skipped_at'])]
class ProductCompletion extends Model
{
    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'draft' => 'array',
            'skipped_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Product, $this>
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
