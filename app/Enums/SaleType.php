<?php

namespace App\Enums;

/**
 * Jenis penjualan per nota (tugas 34). Pelanggan punya jenis bawaan yang mengisi pilihan di form.
 */
enum SaleType: string
{
    case Retail = 'retail';
    case Wholesale = 'wholesale';

    public function label(): string
    {
        return match ($this) {
            self::Retail => 'Eceran',
            self::Wholesale => 'Grosir',
        };
    }
}
