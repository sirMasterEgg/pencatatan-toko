<?php

namespace App\Enums;

/**
 * Hak akses yang bisa diberikan lewat grup atau khusus untuk satu orang.
 * Kelola pengguna dan grup sengaja tidak ada di sini: hanya grup Pemilik yang boleh (Gate "users.manage"), karena orang
 * yang bisa mengatur hak akses bisa memberi dirinya sendiri semua akses.
 * Nilainya sama dengan tipe Permission di resources/js/types/index.ts.
 */
enum Permission: string
{
    case RecordTransactions = 'transactions.record';
    case CustomNotePrices = 'transactions.prices';
    case CancelTransactions = 'transactions.cancel';
    case BulkTransactions = 'transactions.bulk';
    case ViewProducts = 'products.view';
    case ViewCost = 'products.cost';
    case ManageProducts = 'products.manage';
    case ManageCustomers = 'customers.manage';
    case ManageCustomerPrices = 'customers.prices';
    case ViewReports = 'reports.view';
    case ManageSettings = 'settings.manage';

    public function label(): string
    {
        return match ($this) {
            self::RecordTransactions => 'Lihat dan catat transaksi',
            self::CustomNotePrices => 'Barang baru, harga khusus, dan diskon di nota',
            self::CancelTransactions => 'Batalkan dan arsipkan transaksi',
            self::BulkTransactions => 'Input transaksi terlewat',
            self::ViewProducts => 'Lihat barang dan harga jual',
            self::ViewCost => 'Lihat harga modal',
            self::ManageProducts => 'Kelola barang dan harga',
            self::ManageCustomers => 'Lihat, tambah, dan ubah pelanggan',
            self::ManageCustomerPrices => 'Hapus pelanggan dan atur harga pelanggan',
            self::ViewReports => 'Lihat omzet, piutang, dan laporan',
            self::ManageSettings => 'Pengaturan satuan dan ongkos',
        };
    }

    public function description(): ?string
    {
        return match ($this) {
            self::RecordTransactions => 'Termasuk mengubah status bayar dan mengubah nota yang belum dibayar.',
            self::CustomNotePrices => 'Tanpa ini, nota hanya bisa memakai harga yang berlaku.',
            self::ManageProducts => 'Harga massal, CSV, dan lengkapi data juga butuh "Lihat harga modal".',
            default => null,
        };
    }

    /**
     * Hak akses yang harus dimiliki lebih dulu. Tanpa itu, hak akses ini tidak berlaku.
     */
    public function requires(): ?self
    {
        return match ($this) {
            self::CustomNotePrices, self::CancelTransactions, self::BulkTransactions => self::RecordTransactions,
            self::ViewCost, self::ManageProducts => self::ViewProducts,
            self::ManageCustomerPrices => self::ManageCustomers,
            default => null,
        };
    }

    /**
     * Semua hak akses untuk form grup dan pengguna.
     *
     * @return list<array{value: string, label: string, description: string|null, requires: string|null}>
     */
    public static function options(): array
    {
        return array_map(fn (self $permission) => [
            'value' => $permission->value,
            'label' => $permission->label(),
            'description' => $permission->description(),
            'requires' => $permission->requires()?->value,
        ], self::cases());
    }
}
