<?php

namespace App\Services;

use App\Enums\SaleType;
use App\Models\Customer;
use App\Support\Phone;

class CustomerService
{
    /**
     * Nama dan alamat pelanggan disimpan huruf besar. Teks kosong menjadi null.
     */
    public static function normalizeText(?string $value): ?string
    {
        $value = trim((string) $value);

        return $value === '' ? null : mb_strtoupper($value);
    }

    /**
     * Pelanggan baru diberi jenis penjualan bawaan $saleType (sejak tugas 34: jenis nota tempat ia dibuat).
     * Pelanggan lama yang ditemukan lewat nomor HP tidak diubah.
     */
    public function findOrCreate(string $name, ?string $phone = null, ?string $address = null, SaleType $saleType = SaleType::Retail, ?string $uuid = null): Customer
    {
        $normalized = Phone::normalize($phone);

        if ($normalized !== null) {
            $existing = Customer::where('phone', $normalized)->first();

            if ($existing) {
                return $existing;
            }
        }

        return Customer::create([
            'uuid' => $uuid,
            'name' => self::normalizeText($name),
            'phone' => $normalized,
            'address' => self::normalizeText($address),
            'sale_type' => $saleType,
        ]);
    }
}
