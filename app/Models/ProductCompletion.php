<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Keadaan barang di halaman "Lengkapi data barang": dilewati (skipped_at) atau punya draf isian (draft).
 * Draf belum mengubah barang. Baris dihapus saat barang disimpan.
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

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
