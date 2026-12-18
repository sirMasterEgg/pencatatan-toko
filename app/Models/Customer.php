<?php

namespace App\Models;

use App\Enums\SaleType;
use App\Models\Concerns\Syncable;
use Database\Factories\CustomerFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['uuid', 'name', 'phone', 'address', 'note', 'sale_type'])]
class Customer extends Model
{
    use Syncable;

    /** @use HasFactory<CustomerFactory> */
    use HasFactory;

    /**
     * Pelanggan baru bawaannya Eceran (tugas 34).
     */
    protected $attributes = [
        'sale_type' => 'retail',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'sale_type' => SaleType::class,
        ];
    }

    /**
     * Tampilan pelanggan di layar: "NAMA - ALAMAT", atau "NAMA" jika alamat kosong.
     */
    public function displayName(): string
    {
        return $this->address ? $this->name.' - '.$this->address : $this->name;
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class);
    }

    public function prices(): HasMany
    {
        return $this->hasMany(CustomerPrice::class);
    }
}
