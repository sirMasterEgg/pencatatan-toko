<?php

namespace App\Services;

use App\Enums\PaymentStatus;
use App\Enums\ProductStatus;
use App\Enums\SaleType;
use App\Enums\TransactionStatus;
use App\Models\Product;
use App\Models\Transaction;
use App\Models\TransactionItem;
use Carbon\CarbonInterface;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class DailyReportService
{
    /**
     * Semua transaksi dikonfirmasi yang belum lunas (Belum bayar atau Sebagian) dari tanggal berapa pun,
     * untuk peringatan di laporan harian dan beranda (tugas 36).
     * 'transactions' berisi paling banyak $limit transaksi, yang terlama lebih dulu.
     *
     * @return array{count: int, total: int, transactions: Collection<int, Transaction>}
     */
    public function outstanding(int $limit = 10): array
    {
        $query = fn () => Transaction::query()
            ->where('status', TransactionStatus::Confirmed)
            ->whereIn('payment_status', [PaymentStatus::Unpaid, PaymentStatus::Partial]);

        return [
            'count' => $query()->count(),
            'total' => (int) $query()->sum('total') - (int) $query()->sum('paid_amount'),
            'transactions' => $query()->with('customer')->orderBy('transacted_at')->orderBy('id')->limit($limit)->get(),
        ];
    }

    /**
     * Paling banyak 10 barang dengan omzet terbesar dari transaksi dikonfirmasi pada rentang waktu itu.
     * $saleType null: semua nota. Eceran atau Grosir: hanya nota dengan jenis penjualan itu (tugas 37).
     */
    private function topProducts(CarbonInterface $start, CarbonInterface $end, ?SaleType $saleType = null): array
    {
        return TransactionItem::query()
            ->join('transactions', 'transactions.id', '=', 'transaction_items.transaction_id')
            ->join('products', 'products.id', '=', 'transaction_items.product_id')
            ->where('transactions.status', TransactionStatus::Confirmed->value)
            ->whereBetween('transactions.transacted_at', [$start, $end])
            ->when($saleType, fn ($query) => $query->where('transactions.sale_type', $saleType->value))
            ->groupBy('transaction_items.product_id', 'products.name', 'products.unit')
            ->orderByDesc('revenue')
            ->limit(10)
            ->get([
                'transaction_items.product_id',
                'products.name',
                'products.unit',
                DB::raw('SUM(transaction_items.quantity) as quantity'),
                DB::raw('SUM(transaction_items.subtotal) as revenue'),
            ])
            ->map(fn ($row) => [
                'product_id' => $row->product_id,
                'name' => $row->name,
                'unit' => $row->unit,
                'quantity' => (float) $row->quantity,
                'revenue' => (int) $row->revenue,
            ])
            ->all();
    }

    public function forDate(CarbonInterface $date): array
    {
        $start = $date->copy()->startOfDay();
        $end = $date->copy()->endOfDay();

        $confirmed = fn () => Transaction::query()
            ->where('status', TransactionStatus::Confirmed)
            ->whereBetween('transacted_at', [$start, $end]);

        $revenue = (int) $confirmed()->sum('total');
        $count = $confirmed()->count();

        $unpaid = $confirmed()->whereIn('payment_status', [PaymentStatus::Unpaid, PaymentStatus::Partial]);
        $unpaidTotal = (int) (clone $unpaid)->sum('total') - (int) (clone $unpaid)->sum('paid_amount');
        $unpaidCount = (clone $unpaid)->count();

        $cancelledCount = Transaction::query()
            ->where('status', TransactionStatus::Cancelled)
            ->whereNull('archived_at')
            ->whereBetween('transacted_at', [$start, $end])
            ->count();

        $newProductsCount = Product::query()
            ->where('status', ProductStatus::NeedsReview)
            ->whereBetween('created_at', [$start, $end])
            ->count();

        return [
            'date' => $date->copy(),
            'revenue' => $revenue,
            'transaction_count' => $count,
            'average' => $count > 0 ? (int) round($revenue / $count) : 0,
            'unpaid_total' => $unpaidTotal,
            'unpaid_count' => $unpaidCount,
            'cancelled_count' => $cancelledCount,
            'top_products' => $this->topProducts($start, $end),
            'top_products_retail' => $this->topProducts($start, $end, SaleType::Retail),
            'top_products_wholesale' => $this->topProducts($start, $end, SaleType::Wholesale),
            'new_products_count' => $newProductsCount,
            'transactions' => $confirmed()->with('customer')->orderByDesc('transacted_at')->orderByDesc('id')->get(),
        ];
    }
}
