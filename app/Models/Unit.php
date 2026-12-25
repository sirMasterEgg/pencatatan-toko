<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Satuan barang, diatur di halaman Pengaturan. Barang dan item transaksi menyimpan nama satuannya, bukan id-nya.
 * Urutan satuan di semua pilihan mengikuti urutan ditambahkan.
 */
#[Fillable(['name', 'allows_decimal', 'color'])]
class Unit extends Model
{
    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'allows_decimal' => 'boolean',
        ];
    }

    /**
     * @return HasMany<Product, $this>
     */
    public function products(): HasMany
    {
        return $this->hasMany(Product::class, 'unit', 'name');
    }

    /**
     * Nama semua satuan.
     *
     * @return list<string>
     */
    public static function names(): array
    {
        return array_values(self::query()->orderBy('id')->pluck('name')->all());
    }

    /**
     * Nama satuan yang jumlahnya boleh desimal. Satuan lain wajib bilangan bulat.
     *
     * @return list<string>
     */
    public static function decimalNames(): array
    {
        return array_values(self::query()->where('allows_decimal', true)->orderBy('id')->pluck('name')->all());
    }

    /**
     * Warna lencana per nama satuan ("#rrggbb"). Satuan tanpa warna tidak ikut dan tampil abu-abu.
     *
     * @return array<string, string>
     */
    public static function colors(): array
    {
        return self::query()->whereNotNull('color')->orderBy('id')->pluck('color', 'name')->all();
    }
}
