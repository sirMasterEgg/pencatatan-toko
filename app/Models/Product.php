<?php

namespace App\Models;

use App\Enums\ProductStatus;
use Database\Factories\ProductFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable(['name', 'unit', 'code', 'status', 'merged_into_id', 'created_from_transaction_id', 'include_handling_cost', 'handling_cost_override'])]
class Product extends Model
{
    /** @use HasFactory<ProductFactory> */
    use HasFactory;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => ProductStatus::class,
            'include_handling_cost' => 'boolean',
            'handling_cost_override' => 'integer',
        ];
    }

    public function prices(): HasMany
    {
        return $this->hasMany(ProductPrice::class);
    }

    /**
     * Tag barang (chip), urut nama. Sejak tugas 33, bernama "tag" sejak tugas 41.
     */
    public function tags(): BelongsToMany
    {
        return $this->belongsToMany(Tag::class)->orderBy('tags.name');
    }

    /**
     * Keadaan di halaman "Lengkapi data barang" (dilewati atau draf), jika ada.
     *
     * @return HasOne<ProductCompletion, $this>
     */
    public function completion(): HasOne
    {
        return $this->hasOne(ProductCompletion::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(TransactionItem::class);
    }

    public function currentPrice(): HasOne
    {
        return $this->hasOne(ProductPrice::class)->ofMany(
            ['effective_from' => 'max', 'id' => 'max'],
            fn (Builder $query) => $query->where('effective_from', '<=', now()),
        );
    }

    public function scopeSelectable(Builder $query): void
    {
        $query->whereIn('status', [ProductStatus::Active, ProductStatus::NeedsReview]);
    }
}
