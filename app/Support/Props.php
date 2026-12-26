<?php

namespace App\Support;

use App\Enums\PaymentStatus;
use App\Enums\ProductStatus;
use App\Enums\SaleType;
use App\Models\BulkPriceChange;
use App\Models\BulkPriceChangeItem;
use App\Models\Customer;
use App\Models\CustomerPrice;
use App\Models\HandlingCost;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\Transaction;
use App\Models\TransactionItem;
use App\Models\Unit;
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
     * Ongkos kirim + bongkar hanya dihitung jika barang menyalakannya: ongkos khusus barang, atau ongkos umum toko.
     * $withCost false (tanpa hak "Lihat harga modal"): harga modal dan ongkos tidak dikirim sama sekali.
     */
    public static function product(Product $product, ?HandlingCost $handlingCost = null, bool $withCost = true): array
    {
        $handlingCost ??= HandlingCost::current();
        $costPrice = $product->currentPrice?->cost_price;
        $extra = $product->include_handling_cost ? ($product->handling_cost_override ?? $handlingCost->amount) : 0;

        $props = [
            'id' => $product->id,
            'name' => $product->name,
            'unit' => $product->unit,
            'code' => $product->code,
            'status' => $product->status->value,
            'status_label' => $product->status->label(),
            'tags' => $product->tags->pluck('name')->all(),
            'sell_price' => $product->currentPrice?->sell_price,
            'cost_price' => $costPrice,
            'include_handling_cost' => $product->include_handling_cost,
            'handling_cost_override' => $product->handling_cost_override,
            'default_handling_cost' => $handlingCost->amount,
            'handling_cost' => $extra,
            'cost_with_handling' => $costPrice === null ? null : $costPrice + $extra,
        ];

        return $withCost ? $props : [
            ...$props,
            'cost_price' => null,
            'include_handling_cost' => false,
            'handling_cost_override' => null,
            'default_handling_cost' => 0,
            'handling_cost' => 0,
            'cost_with_handling' => null,
        ];
    }

    /**
     * Barang di halaman "Lengkapi data barang". Butuh relasi currentPrice, tags, dan completion sudah dimuat.
     * Jika ada draf, isian form diambil dari draf; nilai asli barang tetap ada di "product".
     *
     * @return array<string, mixed>
     */
    public static function productCompletion(Product $product): array
    {
        $completion = $product->completion;
        $draft = $completion?->draft;

        $missing = [];
        if ($product->status === ProductStatus::NeedsReview) {
            $missing[] = 'Perlu dirapikan';
        }
        if ($product->tags->isEmpty()) {
            $missing[] = 'Belum ada tag';
        }

        $base = self::product($product);

        return [
            'product' => $base,
            'missing' => $missing,
            'used_in_transactions' => $product->items()->exists(),
            'is_draft' => $draft !== null,
            'was_skipped' => $completion?->skipped_at !== null,
            'form' => [
                'name' => $draft['name'] ?? $product->name,
                // Satuan di draf bisa sudah dihapus dari Pengaturan: kembali ke satuan barangnya.
                'unit' => in_array($draft['unit'] ?? null, Unit::names(), true) ? $draft['unit'] : $product->unit,
                'code' => $draft['code'] ?? ($product->code ?? ''),
                'tags' => $draft['tags'] ?? $product->tags->pluck('name')->all(),
                'cost_price' => $draft['cost_price'] ?? Format::thousands($base['cost_price']),
                'include_handling_cost' => $draft['include_handling_cost'] ?? $product->include_handling_cost,
                'handling_cost_override' => $draft['handling_cost_override'] ?? Format::thousands($product->handling_cost_override),
            ],
        ];
    }

    /**
     * Satu baris riwayat harga barang (tugas 46).
     */
    public static function productPrice(ProductPrice $price, bool $withCost = true): array
    {
        return [
            'id' => $price->id,
            'effective_from' => $price->effective_from->format('d/m/Y H:i'),
            'sell_price' => $price->sell_price,
            'cost_price' => $withCost ? $price->cost_price : null,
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

    /**
     * Satu baris daftar transaksi (tugas 49). Butuh relasi customer.
     */
    public static function transactionRow(Transaction $transaction): array
    {
        return [
            'id' => $transaction->id,
            'number' => $transaction->number,
            'total' => $transaction->total,
            'remaining' => $transaction->remainingAmount(),
            'transacted_at' => $transaction->transacted_at->format('d/m/Y H:i'),
            'customer_name' => $transaction->customer?->displayName(),
            'status' => $transaction->status->value,
            'status_label' => $transaction->status->label(),
            'payment_status' => $transaction->payment_status->value,
            'payment_status_label' => $transaction->payment_status->label(),
            'sale_type' => $transaction->sale_type->value,
            'sale_type_label' => $transaction->sale_type->label(),
            'archived' => $transaction->isArchived(),
        ];
    }

    /**
     * Detail transaksi beserta itemnya (tugas 49). Butuh relasi items.product, customer, dan creator.
     */
    public static function transactionDetail(Transaction $transaction): array
    {
        return [
            ...self::transactionRow($transaction),
            'paid_amount' => $transaction->paid_amount,
            'note' => $transaction->note,
            'created_by' => $transaction->creator?->name,
            'customer' => $transaction->customer ? [
                'id' => $transaction->customer->id,
                'display_name' => $transaction->customer->displayName(),
                'phone' => $transaction->customer->phone,
            ] : null,
            'cancelled_at' => $transaction->cancelled_at?->format('d/m/Y H:i'),
            'cancel_reason' => $transaction->cancel_reason,
            'archived_at' => $transaction->archived_at?->format('d/m/Y H:i'),
            'editable' => $transaction->isEditable(),
            'items' => $transaction->items->map(fn (TransactionItem $item) => [
                'id' => $item->id,
                'product_id' => $item->product_id,
                'product_name' => $item->product->name,
                'quantity' => (float) $item->quantity,
                'unit' => $item->unit,
                'unit_price' => $item->unit_price,
                'list_price' => $item->list_price,
                'customer_price' => $item->customer_price,
                'discount' => $item->discount,
                'subtotal' => $item->subtotal,
            ])->values()->all(),
        ];
    }

    /**
     * Transaksi untuk form ubah (tugas 83). Butuh relasi items.product.currentPrice dan customer.
     * list_price dan customer_price adalah harga saat ini, bukan salinan di nota.
     *
     * @param  array<int, int>  $customerPrices  harga pelanggan saat ini: [product_id => sell_price]
     * @return array<string, mixed>
     */
    public static function transactionForm(Transaction $transaction, array $customerPrices): array
    {
        $customer = $transaction->getRelation('customer');
        $items = [];

        foreach ($transaction->getRelation('items') as $item) {
            $items[] = [
                'product_id' => $item->product_id,
                'product_name' => $item->product->name,
                'unit' => $item->product->unit,
                'quantity' => (float) $item->quantity,
                'unit_price' => $item->unit_price,
                'discount' => $item->discount,
                'list_price' => $item->product->currentPrice?->sell_price,
                'customer_price' => $customerPrices[$item->product_id] ?? null,
            ];
        }

        return [
            'id' => $transaction->id,
            'uuid' => $transaction->getAttribute('uuid'),
            'version' => $transaction->getAttribute('version'),
            'number' => $transaction->number,
            'status' => $transaction->getAttribute('status')->value,
            'transacted_at' => $transaction->getAttribute('transacted_at')->format('Y-m-d\TH:i'),
            'sale_type' => $transaction->getAttribute('sale_type')->value,
            'payment_status' => $transaction->getAttribute('payment_status')->value,
            'paid_amount' => $transaction->paid_amount,
            'note' => $transaction->note,
            'customer' => $customer ? [
                'id' => $customer->id,
                'display_name' => $customer->displayName(),
                'phone' => $customer->phone,
            ] : null,
            'items' => $items,
        ];
    }

    /**
     * Pilihan status bayar (Lunas, Sebagian, Belum bayar) untuk <select> (tugas 49).
     */
    public static function paymentStatuses(): array
    {
        return collect(PaymentStatus::cases())->map(fn (PaymentStatus $status) => ['value' => $status->value, 'label' => $status->label()])->all();
    }

    /**
     * Ringkasan satu log ubah harga massal (tugas 78). Butuh relasi items sudah dimuat.
     *
     * @return array<string, mixed>
     */
    public static function bulkPriceChange(BulkPriceChange $change): array
    {
        return [
            'id' => $change->id,
            'created_at' => $change->created_at?->format('d/m/Y H:i'),
            'effective_from' => $change->effective_from->format('d/m/Y H:i'),
            'include_customer_prices' => $change->include_customer_prices,
            'product_count' => $change->product_count,
            'status' => $change->status(),
            'status_label' => $change->statusLabel(),
            'groups' => $change->items->groupBy('group_number')->sortKeys()
                ->map(fn ($items, $number) => [
                    'number' => (int) $number,
                    'sell_change' => $items->first()->sell_change,
                    'cost_change' => $items->first()->cost_change,
                    'count' => $items->count(),
                ])->values()->all(),
        ];
    }

    /**
     * Satu barang di detail log ubah harga massal (tugas 78). Butuh relasi product sudah dimuat.
     *
     * @return array<string, mixed>
     */
    public static function bulkPriceChangeItem(BulkPriceChangeItem $item): array
    {
        return [
            'id' => $item->id,
            'group' => $item->group_number,
            'product_id' => $item->product_id,
            'name' => $item->product->name,
            'unit' => $item->product->unit,
            'old_sell' => $item->old_sell,
            'new_sell' => $item->new_sell,
            'old_cost' => $item->old_cost,
            'new_cost' => $item->new_cost,
            'customer_price_count' => count($item->customer_prices),
            'cancelled_at' => $item->cancelled_at?->format('d/m/Y H:i'),
            'cancel_note' => $item->cancel_note,
        ];
    }
}
