<?php

namespace App\Support;

use App\Enums\SaleType;
use App\Models\Customer;
use App\Models\CustomerPrice;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\TransactionItem;
use App\Models\Transaction;
use Illuminate\Pagination\LengthAwarePaginator;

/**
 * Mengubah model menjadi array sederhana untuk halaman React (sejak tugas 44).
 *
 * Aturan: tanggal sudah diformat di sini (zona Asia/Jakarta), uang dikirim sebagai bilangan bulat
 * dan diformat di React dengan rupiah() dari resources/js/lib/format.ts.
 * Jangan mengirim model Eloquent langsung ke Inertia::render().
 */
class Props
{
    /**
     * Ringkasan transaksi untuk daftar (beranda, laporan, peringatan belum lunas).
     */
    public static function transactionSummary(Transaction $transaction): array
    {
        return [
            'id' => $transaction->id,
            'number' => $transaction->number,
            'total' => $transaction->total,
            'remaining' => $transaction->remainingAmount(),
            'date' => $transaction->transacted_at->format('d/m/Y'),
            'time' => $transaction->transacted_at->format('H:i'),
            'customer_name' => $transaction->customer?->displayName(),
            'payment_status' => $transaction->payment_status->value,
            'payment_status_label' => $transaction->payment_status->label(),
        ];
    }

    /**
     * Hasil DailyReportService::forDate() untuk React.
     */
    public static function dailyReport(array $report): array
    {
        return [
            'date' => $report['date']->format('Y-m-d'),
            'date_label' => $report['date']->format('d/m/Y'),
            'revenue' => $report['revenue'],
            'transaction_count' => $report['transaction_count'],
            'average' => $report['average'],
            'unpaid_total' => $report['unpaid_total'],
            'unpaid_count' => $report['unpaid_count'],
            'cancelled_count' => $report['cancelled_count'],
            'new_products_count' => $report['new_products_count'],
            'top_products_retail' => $report['top_products_retail'],
            'top_products_wholesale' => $report['top_products_wholesale'],
            'transactions' => $report['transactions']->map(fn (Transaction $t) => self::transactionSummary($t))->values()->all(),
        ];
    }

    /**
     * Hasil DailyReportService::outstanding() untuk React (peringatan belum lunas, tugas 36).
     */
    public static function outstanding(array $outstanding): array
    {
        return [
            'count' => $outstanding['count'],
            'total' => $outstanding['total'],
            'transactions' => $outstanding['transactions']->map(fn (Transaction $t) => self::transactionSummary($t))->values()->all(),
        ];
    }

    /**
     * Hasil paginate() untuk React: data per halaman lewat $map, ditambah info halaman (tugas 45).
     */
    public static function paginated(LengthAwarePaginator $paginator, callable $map): array
    {
        return [
            'data' => collect($paginator->items())->map($map)->values()->all(),
            'current_page' => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'total' => $paginator->total(),
            'prev_page_url' => $paginator->previousPageUrl(),
            'next_page_url' => $paginator->nextPageUrl(),
        ];
    }

    /**
     * Pilihan <select> dari array nilai => label (tugas 45).
     *
     * @param  array<string, string>  $labels
     */
    public static function options(array $labels): array
    {
        return collect($labels)->map(fn ($label, $value) => ['value' => (string) $value, 'label' => $label])->values()->all();
    }

    /**
     * Satu baris daftar barang (tugas 45). Butuh relasi currentPrice dan tags sudah dimuat.
     */
    public static function productRow(Product $product): array
    {
        return [
            'id' => $product->id,
            'name' => $product->name,
            'unit' => $product->unit,
            'status' => $product->status->value,
            'status_label' => $product->status->label(),
            'sell_price' => $product->currentPrice?->sell_price,
            'tags' => $product->tags->pluck('name')->all(),
            'sold_quantity' => isset($product->sold_quantity) ? (float) $product->sold_quantity : null,
        ];
    }

    /**
     * Barang untuk halaman detail dan form ubah (tugas 46). Butuh relasi currentPrice dan tags sudah dimuat.
     */
    public static function product(Product $product): array
    {
        return [
            'id' => $product->id,
            'name' => $product->name,
            'unit' => $product->unit,
            'code' => $product->code,
            'status' => $product->status->value,
            'status_label' => $product->status->label(),
            'tags' => $product->tags->pluck('name')->all(),
            'sell_price' => $product->currentPrice?->sell_price,
            'cost_price' => $product->currentPrice?->cost_price,
        ];
    }

    /**
     * Satu baris riwayat harga barang (tugas 46).
     */
    public static function productPrice(ProductPrice $price): array
    {
        return [
            'id' => $price->id,
            'effective_from' => $price->effective_from->format('d/m/Y H:i'),
            'sell_price' => $price->sell_price,
            'cost_price' => $price->cost_price,
            'note' => $price->note,
        ];
    }

    /**
     * Satu item transaksi untuk "Transaksi terakhir" di detail barang (tugas 46). Butuh relasi transaction.
     */
    public static function productSale(TransactionItem $item): array
    {
        return [
            'id' => $item->id,
            'transaction_id' => $item->transaction_id,
            'date' => $item->transaction->transacted_at->format('d/m/Y H:i'),
            'number' => $item->transaction->number,
            'quantity' => (float) $item->quantity,
            'unit' => $item->unit,
            'unit_price' => $item->unit_price,
        ];
    }

    /**
     * Pelanggan untuk daftar, detail, dan form ubah (tugas 48).
     */
    public static function customer(Customer $customer): array
    {
        return [
            'id' => $customer->id,
            'name' => $customer->name,
            'display_name' => $customer->displayName(),
            'phone' => $customer->phone,
            'address' => $customer->address,
            'note' => $customer->note,
            'sale_type' => $customer->sale_type->value,
            'sale_type_label' => $customer->sale_type->label(),
        ];
    }

    /**
     * Satu baris riwayat harga pelanggan (tugas 48). Butuh relasi product. sell_price null berarti dihentikan.
     */
    public static function customerPrice(CustomerPrice $price): array
    {
        return [
            'id' => $price->id,
            'effective_from' => $price->effective_from->format('d/m/Y H:i'),
            'product_name' => $price->product->name,
            'sell_price' => $price->sell_price,
            'note' => $price->note,
        ];
    }

    /**
     * Transaksi di halaman pelanggan (tugas 48): tanggal, nomor, total, status transaksi.
     */
    public static function customerTransaction(Transaction $transaction): array
    {
        return [
            'id' => $transaction->id,
            'number' => $transaction->number,
            'transacted_at' => $transaction->transacted_at->format('d/m/Y H:i'),
            'total' => $transaction->total,
            'status' => $transaction->status->value,
            'status_label' => $transaction->status->label(),
        ];
    }

    /**
     * Pilihan jenis penjualan (Eceran, Grosir) untuk <select> (tugas 48).
     */
    public static function saleTypes(): array
    {
        return collect(SaleType::cases())->map(fn (SaleType $type) => ['value' => $type->value, 'label' => $type->label()])->all();
    }
}
