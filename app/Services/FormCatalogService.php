<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\CustomerPrice;
use App\Models\Product;
use App\Models\ProductPrice;
use Carbon\Carbon;

/**
 * Daftar barang, harga, dan pelanggan yang dimuat bersama form transaksi dan input transaksi terlewat (tugas 81).
 * Pencarian dan harga acuan dihitung di browser dari data ini (resources/js/lib/catalog.ts), tanpa permintaan ke server
 * setiap kali mengetik.
 */
class FormCatalogService
{
    /**
     * $withHistory false (form transaksi): hanya harga yang berlaku sekarang.
     * $withHistory true (input transaksi terlewat): semua harga sampai sekarang, karena harga acuan mengikuti tanggal nota.
     * Harga selalu urut dari yang terbaru. Harga terjadwal tidak dikirim.
     *
     * @return array{products: list<array<string, mixed>>, customers: list<array<string, mixed>>, customer_prices: list<array<string, mixed>>}
     */
    public function build(bool $withHistory = false): array
    {
        return [
            'products' => $this->products($withHistory),
            'customers' => $this->customers(),
            'customer_prices' => $this->customerPrices($withHistory),
        ];
    }

    /**
     * Barang yang bisa dipilih di transaksi (Aktif atau Perlu dirapikan), urut nama.
     *
     * @return list<array<string, mixed>>
     */
    private function products(bool $withHistory): array
    {
        $prices = [];

        foreach (ProductPrice::query()
            ->whereIn('product_id', Product::selectable()->select('id'))
            ->where('effective_from', '<=', now())
            ->orderByDesc('effective_from')
            ->orderByDesc('id')
            ->toBase()
            ->get(['product_id', 'sell_price', 'effective_from']) as $row) {
            if ($withHistory || ! isset($prices[$row->product_id])) {
                $prices[$row->product_id][] = [
                    'sell_price' => (int) $row->sell_price,
                    'effective_from' => Carbon::parse($row->effective_from)->toIso8601String(),
                ];
            }
        }

        $result = [];

        foreach (Product::selectable()->orderBy('name')->orderBy('id')->toBase()->get(['id', 'name', 'unit']) as $row) {
            $result[] = [
                'id' => (int) $row->id,
                'name' => $row->name,
                'unit' => $row->unit,
                'prices' => $prices[$row->id] ?? [],
            ];
        }

        return $result;
    }

    /**
     * Semua pelanggan, urut nama.
     *
     * @return list<array<string, mixed>>
     */
    private function customers(): array
    {
        $result = [];

        foreach (Customer::query()->orderBy('name')->orderBy('id')->toBase()->get(['id', 'name', 'phone', 'address', 'sale_type']) as $row) {
            $result[] = [
                'id' => (int) $row->id,
                'name' => $row->name,
                'phone' => $row->phone,
                'address' => $row->address,
                'sale_type' => $row->sale_type,
            ];
        }

        return $result;
    }

    /**
     * Harga pelanggan. sell_price null berarti harga khusus dihentikan sejak waktu itu (hanya dikirim dengan riwayat).
     *
     * @return list<array<string, mixed>>
     */
    private function customerPrices(bool $withHistory): array
    {
        $result = [];
        $seen = [];

        foreach (CustomerPrice::query()
            ->where('effective_from', '<=', now())
            ->orderByDesc('effective_from')
            ->orderByDesc('id')
            ->toBase()
            ->get(['customer_id', 'product_id', 'sell_price', 'effective_from']) as $row) {
            $key = $row->customer_id.':'.$row->product_id;

            if (! $withHistory && (isset($seen[$key]) || $row->sell_price === null)) {
                $seen[$key] = true;

                continue;
            }

            $seen[$key] = true;
            $result[] = [
                'customer_id' => (int) $row->customer_id,
                'product_id' => (int) $row->product_id,
                'sell_price' => $row->sell_price === null ? null : (int) $row->sell_price,
                'effective_from' => Carbon::parse($row->effective_from)->toIso8601String(),
            ];
        }

        return $result;
    }
}
