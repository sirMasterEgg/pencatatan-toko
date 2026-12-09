<?php

namespace App\Enums;

/**
 * Sejak tugas 32 semua pemesanan lewat satu pintu. Hanya ada satu saluran, "Toko".
 * Kolom transactions.channel tetap ada dan selalu berisi 'store'.
 */
enum Channel: string
{
    case Store = 'store';

    public function label(): string
    {
        return match ($this) {
            self::Store => 'Toko',
        };
    }
}
