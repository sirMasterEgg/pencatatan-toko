# Tugas 49: Daftar dan Detail Transaksi di React

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, lalu `00b-aturan-react-offline.md`
Prasyarat: tugas 01 sampai 48 selesai.

## Tujuan

Memindahkan daftar transaksi (`/transactions`) dan detail transaksi (`/transactions/{transaction}`) ke React.

| Halaman | Isi (sama seperti versi Blade) |
|---|---|
| Daftar (`transactions/index`) | Tombol "Input terlewat" dan "Transaksi baru". Filter: cari nomor atau nama pelanggan, Dari, Sampai, status (termasuk "Arsip"), status bayar, tombol "Terapkan" dan tautan "Reset". Baris: nomor, total (dicoret jika dibatalkan), tanggal, pelanggan, lencana Arsip/Dibatalkan/Draf/Grosir/status bayar, "Kurang RpX" untuk Sebagian |
| Detail (`transactions/show`) | Pesan draf, dibatalkan, dan arsip. Data transaksi, daftar item (harga daftar, harga pelanggan, barang baru, diskon), total. Tombol "Ubah transaksi" jika bisa diubah. Arsipkan / Keluarkan dari arsip untuk transaksi dibatalkan. "Hapus draf" untuk draf. Form status bayar (dengan nominal dibayar) dan form pembatalan untuk transaksi dikonfirmasi |

Konfirmasi tetap `window.confirm`: "Batalkan transaksi ini? Tindakan ini tidak bisa dibatalkan." dan "Hapus draf ini? Tindakan ini tidak bisa dibatalkan.".

Halaman transaksi baru, ubah transaksi, dan input transaksi terlewat **tetap Livewire** sampai tugas 55 dan 56. Setelah Livewire menyimpan, browser membuka detail transaksi React lewat muat ulang penuh seperti biasa.

`TransactionService` dan method `edit`, `destroy`, `cancel`, `archive`, `unarchive`, `updatePaymentStatus` tidak diubah.

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 08, 15, 26, 35, view | `transactions/index`, `show`, `_payment_badge` (Blade) | Dihapus. Diganti halaman React; lencana status bayar memakai `PaymentBadge` dari tugas 44 |
| 08, galat di detail | `$errors->all()` | Semua galat dari `errors` (kecuali `paid_amount`, yang tampil di bawah kolomnya) |

### Tes lama yang diubah

Pengecualian yang diizinkan:

- `tests/Feature/BulkTransactionTest.php` (1 baris)
- `tests/Feature/CustomerPriceTransactionTest.php` (1 tes)
- `tests/Feature/FullFlowTest.php` (1 bagian)
- `tests/Feature/PartialPaymentTest.php` (2 tes)
- `tests/Feature/SaleTypeTest.php` (1 tes)
- `tests/Feature/TransactionArchiveTest.php` (2 tes)
- `tests/Feature/TransactionDraftAndEditTest.php` (3 tes)
- `tests/Feature/TransactionPageTest.php` (2 tes)
- `tests/e2e/draf-dan-ubah.spec.js`: penanda `.badge` diganti `[data-transaction-row] [data-slot="badge"]`

## Yang dibuat

- `resources/js/pages/transactions/index.tsx`
- `resources/js/pages/transactions/show.tsx`
- `tests/Feature/TransactionPagesTest.php`

## Yang diubah

- `app/Support/Props.php`
- `app/Http/Controllers/TransactionController.php`
- `resources/js/types/index.ts`
- tes yang disebut di atas
- `README.md` di akar proyek

## Yang dihapus

- `resources/views/transactions/index.blade.php`
- `resources/views/transactions/show.blade.php`
- `resources/views/transactions/_payment_badge.blade.php`

## Langkah

### 1. Props

Tambahkan `use App\Enums\PaymentStatus;` dan tiga method baru (`transactionRow`, `transactionDetail`, `paymentStatuses`), sehingga seluruh `app/Support/Props.php` menjadi:

```php
<?php

namespace App\Support;

use App\Enums\PaymentStatus;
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
     * Detail transaksi beserta itemnya (tugas 49). Butuh relasi items.product dan customer.
     */
    public static function transactionDetail(Transaction $transaction): array
    {
        return [
            ...self::transactionRow($transaction),
            'paid_amount' => $transaction->paid_amount,
            'note' => $transaction->note,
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
     * Pilihan status bayar (Lunas, Sebagian, Belum bayar) untuk <select> (tugas 49).
     */
    public static function paymentStatuses(): array
    {
        return collect(PaymentStatus::cases())->map(fn (PaymentStatus $status) => ['value' => $status->value, 'label' => $status->label()])->all();
    }
}
```

### 2. Controller

Di `app/Http/Controllers/TransactionController.php`:

1. Di bawah `use App\Support\Parse;` tambahkan `use App\Support\Props;`.
2. Di bawah `use Illuminate\View\View;` tambahkan `use Inertia\Inertia;` dan `use Inertia\Response;`. Baris `use Illuminate\View\View;` tetap ada karena `create`, `bulk`, dan `edit` masih mengembalikan view Livewire.
3. Ganti method `index` dan `show` sehingga menjadi persis seperti ini:

```php
    public function index(Request $request): Response
    {
        $query = Transaction::query()->with('customer');

        $q = trim((string) $request->query('q', ''));
        if ($q !== '') {
            $query->where(function ($query) use ($q) {
                $query->where('number', 'like', '%'.$q.'%')
                    ->orWhereHas('customer', fn ($c) => $c->where('name', 'like', '%'.$q.'%'));
            });
        }

        if ($from = $this->parseDate($request->query('from'))) {
            $query->where('transacted_at', '>=', $from->startOfDay());
        }

        if ($to = $this->parseDate($request->query('to'))) {
            $query->where('transacted_at', '<=', $to->endOfDay());
        }

        // Transaksi di arsip hanya tampil jika memilih status "Arsip" (tugas 35).
        if ($request->query('status') === 'archived') {
            $query->whereNotNull('archived_at');
        } else {
            $query->notArchived();

            if ($status = TransactionStatus::tryFrom((string) $request->query('status', ''))) {
                $query->where('status', $status);
            }
        }

        if ($paymentStatus = PaymentStatus::tryFrom((string) $request->query('payment_status', ''))) {
            $query->where('payment_status', $paymentStatus);
        }

        $statuses = collect(TransactionStatus::cases())
            ->map(fn (TransactionStatus $status) => ['value' => $status->value, 'label' => $status->label()])
            ->push(['value' => 'archived', 'label' => 'Arsip']);

        return Inertia::render('transactions/index', [
            'transactions' => Props::paginated(
                $query->orderByDesc('transacted_at')->orderByDesc('id')->paginate(20)->withQueryString(),
                fn (Transaction $transaction) => Props::transactionRow($transaction),
            ),
            'filters' => [
                'q' => $q,
                'from' => (string) $request->query('from', ''),
                'to' => (string) $request->query('to', ''),
                'status' => (string) $request->query('status', ''),
                'payment_status' => (string) $request->query('payment_status', ''),
            ],
            'statuses' => $statuses->all(),
            'paymentStatuses' => Props::paymentStatuses(),
        ]);
    }
```

```php
    public function show(Transaction $transaction): Response
    {
        $transaction->load('items.product', 'customer');

        return Inertia::render('transactions/show', [
            'transaction' => Props::transactionDetail($transaction),
            'paymentStatuses' => Props::paymentStatuses(),
        ]);
    }
```

Method lain tidak diubah.

### 3. Tipe data

Tambahkan di akhir `resources/js/types/index.ts`:

```ts
/** Satu baris daftar transaksi dari App\Support\Props::transactionRow() (tugas 49). */
export type TransactionRow = {
    id: number;
    number: string;
    total: number;
    remaining: number;
    transacted_at: string;
    customer_name: string | null;
    status: 'draft' | 'confirmed' | 'cancelled';
    status_label: string;
    payment_status: 'paid' | 'partial' | 'unpaid';
    payment_status_label: string;
    sale_type: 'retail' | 'wholesale';
    sale_type_label: string;
    archived: boolean;
};

/** Item transaksi di halaman detail (tugas 49). */
export type TransactionItemDetail = {
    id: number;
    product_id: number;
    product_name: string;
    quantity: number;
    unit: string;
    unit_price: number;
    list_price: number | null;
    customer_price: number | null;
    discount: number;
    subtotal: number;
};

/** Detail transaksi dari App\Support\Props::transactionDetail() (tugas 49). */
export type TransactionDetail = TransactionRow & {
    paid_amount: number;
    note: string | null;
    customer: { id: number; display_name: string; phone: string | null } | null;
    cancelled_at: string | null;
    cancel_reason: string | null;
    archived_at: string | null;
    editable: boolean;
    items: TransactionItemDetail[];
};
```

### 4. Halaman

Buat `resources/js/pages/transactions/index.tsx`:

```tsx
import { Head, Link, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Field } from '@/components/field';
import { Pagination } from '@/components/pagination';
import { PaymentBadge } from '@/components/payment-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { rupiah } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Option, Paginated, TransactionRow } from '@/types';

type Filters = { q: string; from: string; to: string; status: string; payment_status: string };

// Daftar transaksi (tugas 08 dan 35, React sejak tugas 49). Arsip hanya tampil dengan status "Arsip".
export default function TransactionIndex({
    transactions,
    filters,
    statuses,
    paymentStatuses,
}: {
    transactions: Paginated<TransactionRow>;
    filters: Filters;
    statuses: Option[];
    paymentStatuses: Option[];
}) {
    const [values, setValues] = useState<Filters>(filters);
    const set = (key: keyof Filters, value: string) => setValues((current) => ({ ...current, [key]: value }));

    function submit(event: FormEvent) {
        event.preventDefault();
        router.get('/transactions', Object.fromEntries(Object.entries(values).filter(([, value]) => value !== '')));
    }

    return (
        <AppLayout>
            <Head title="Transaksi" />
            <div className="mb-3 flex items-center justify-between gap-2">
                <h1 className="text-2xl font-semibold">Transaksi</h1>
                <div className="flex gap-2">
                    <Button asChild variant="outline" size="sm">
                        <Link href="/transactions/bulk">Input terlewat</Link>
                    </Button>
                    <Button asChild size="sm">
                        <Link href="/transactions/create">Transaksi baru</Link>
                    </Button>
                </div>
            </div>

            <Card className="mb-3">
                <CardContent>
                    <form key={JSON.stringify(filters)} onSubmit={submit} className="grid grid-cols-2 gap-2">
                        <Input
                            className="col-span-2"
                            value={values.q}
                            onChange={(e) => set('q', e.target.value)}
                            placeholder="Cari nomor atau nama pelanggan"
                            aria-label="Cari"
                        />
                        <Field id="from" label="Dari">
                            <Input id="from" type="date" value={values.from} onChange={(e) => set('from', e.target.value)} />
                        </Field>
                        <Field id="to" label="Sampai">
                            <Input id="to" type="date" value={values.to} onChange={(e) => set('to', e.target.value)} />
                        </Field>
                        <NativeSelect value={values.status} onChange={(e) => set('status', e.target.value)} aria-label="Status">
                            <option value="">Semua status</option>
                            {statuses.map((status) => (
                                <option key={status.value} value={status.value}>
                                    {status.label}
                                </option>
                            ))}
                        </NativeSelect>
                        <NativeSelect value={values.payment_status} onChange={(e) => set('payment_status', e.target.value)} aria-label="Status bayar">
                            <option value="">Semua status bayar</option>
                            {paymentStatuses.map((status) => (
                                <option key={status.value} value={status.value}>
                                    {status.label}
                                </option>
                            ))}
                        </NativeSelect>
                        <div className="col-span-2 flex items-center gap-2">
                            <Button type="submit" variant="outline">
                                Terapkan
                            </Button>
                            <Link href="/transactions" className="text-sm underline">
                                Reset
                            </Link>
                        </div>
                    </form>
                </CardContent>
            </Card>

            {transactions.data.length === 0 ? (
                <p className="text-muted-foreground">Belum ada transaksi.</p>
            ) : (
                <>
                    <div className="mb-3 divide-y rounded-xl border bg-card">
                        {transactions.data.map((transaction) => {
                            const cancelled = transaction.status === 'cancelled';

                            return (
                                <Link key={transaction.id} href={`/transactions/${transaction.id}`} className="block p-3 hover:bg-accent" data-transaction-row>
                                    <div className="flex justify-between">
                                        <span className="font-semibold">{transaction.number}</span>
                                        <span className={cn(cancelled && 'line-through')}>{rupiah(transaction.total)}</span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                                        <span>{transaction.transacted_at}</span>
                                        <span>{transaction.customer_name ?? 'Pembeli umum'}</span>
                                        {transaction.archived && <Badge className="bg-foreground">Arsip</Badge>}
                                        {cancelled && <Badge variant="destructive">{transaction.status_label}</Badge>}
                                        {transaction.status === 'draft' && <Badge variant="secondary">{transaction.status_label}</Badge>}
                                        {transaction.sale_type === 'wholesale' && <Badge variant="outline">{transaction.sale_type_label}</Badge>}
                                        <PaymentBadge status={transaction.payment_status} label={transaction.payment_status_label} />
                                        {transaction.payment_status === 'partial' && !cancelled && <span>Kurang {rupiah(transaction.remaining)}</span>}
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                    <Pagination
                        currentPage={transactions.current_page}
                        lastPage={transactions.last_page}
                        prevUrl={transactions.prev_page_url}
                        nextUrl={transactions.next_page_url}
                    />
                </>
            )}
        </AppLayout>
    );
}
```

Buat `resources/js/pages/transactions/show.tsx`:

```tsx
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Field } from '@/components/field';
import { PaymentBadge } from '@/components/payment-badge';
import { RupiahInput } from '@/components/rupiah-input';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { quantity, rupiah, thousands } from '@/lib/format';
import type { Option, SharedProps, TransactionDetail } from '@/types';

function PaymentForm({ transaction, paymentStatuses }: { transaction: TransactionDetail; paymentStatuses: Option[] }) {
    const form = useForm({
        payment_status: transaction.payment_status as string,
        paid_amount: transaction.payment_status === 'partial' ? thousands(transaction.paid_amount) : '',
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post(`/transactions/${transaction.id}/payment-status`, { preserveScroll: true });
    }

    return (
        <form onSubmit={submit} className="mb-4 grid gap-2">
            <Field id="payment_status" label="Status bayar">
                <NativeSelect id="payment_status" value={form.data.payment_status} onChange={(e) => form.setData('payment_status', e.target.value)}>
                    {paymentStatuses.map((status) => (
                        <option key={status.value} value={status.value}>
                            {status.label}
                        </option>
                    ))}
                </NativeSelect>
            </Field>
            <Field
                id="paid_amount"
                label="Nominal dibayar"
                error={form.errors.paid_amount}
                hint="Wajib diisi jika status bayar Sebagian. Isi total yang sudah dibayar sampai sekarang."
            >
                <RupiahInput
                    id="paid_amount"
                    value={form.data.paid_amount}
                    onValueChange={(value) => form.setData('paid_amount', value)}
                    aria-invalid={!!form.errors.paid_amount}
                />
            </Field>
            <Button type="submit" variant="outline" disabled={form.processing}>
                Simpan status bayar
            </Button>
        </form>
    );
}

function CancelForm({ transaction }: { transaction: TransactionDetail }) {
    const [reason, setReason] = useState('');

    function submit(event: FormEvent) {
        event.preventDefault();

        if (window.confirm('Batalkan transaksi ini? Tindakan ini tidak bisa dibatalkan.')) {
            router.post(`/transactions/${transaction.id}/cancel`, { reason }, { preserveScroll: true });
        }
    }

    return (
        <form onSubmit={submit} className="grid gap-2">
            <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Alasan pembatalan (opsional)" aria-label="Alasan pembatalan" />
            <Button type="submit" variant="destructive">
                Batalkan transaksi
            </Button>
        </form>
    );
}

// Detail transaksi (tugas 08, 15, 18, 26, 35; React sejak tugas 49).
export default function TransactionShow({ transaction, paymentStatuses }: { transaction: TransactionDetail; paymentStatuses: Option[] }) {
    const { errors } = usePage<SharedProps>().props;
    const cancelled = transaction.status === 'cancelled';
    const draft = transaction.status === 'draft';
    const errorMessages = Object.entries(errors)
        .filter(([key]) => key !== 'paid_amount')
        .map(([, message]) => message);

    function destroyDraft() {
        if (window.confirm('Hapus draf ini? Tindakan ini tidak bisa dibatalkan.')) {
            router.delete(`/transactions/${transaction.id}`);
        }
    }

    return (
        <AppLayout>
            <Head title={transaction.number} />
            <h1 className="mb-3 text-2xl font-semibold">{transaction.number}</h1>

            {draft && (
                <Alert className="mb-3">Ini draf. Draf belum masuk laporan sampai disimpan sebagai transaksi.</Alert>
            )}
            {cancelled && (
                <Alert variant="destructive" className="mb-3">
                    Dibatalkan pada {transaction.cancelled_at}
                    {transaction.cancel_reason ? `: ${transaction.cancel_reason}` : ''}
                </Alert>
            )}
            {transaction.archived && (
                <Alert className="mb-3">Diarsipkan pada {transaction.archived_at}. Transaksi ini tidak tampil di daftar transaksi.</Alert>
            )}
            {errorMessages.length > 0 && (
                <Alert variant="destructive" className="mb-3">
                    {errorMessages.map((message) => (
                        <div key={message}>{message}</div>
                    ))}
                </Alert>
            )}

            <Card className="mb-3">
                <CardContent>
                    <dl className="grid grid-cols-[2fr_3fr] gap-y-2">
                        <dt className="font-medium">Tanggal</dt>
                        <dd>{transaction.transacted_at}</dd>
                        <dt className="font-medium">Jenis penjualan</dt>
                        <dd>{transaction.sale_type_label}</dd>
                        <dt className="font-medium">Status</dt>
                        <dd>{transaction.status_label}</dd>
                        <dt className="font-medium">Status bayar</dt>
                        <dd>
                            <PaymentBadge status={transaction.payment_status} label={transaction.payment_status_label} />
                        </dd>
                        {transaction.payment_status === 'partial' && (
                            <>
                                <dt className="font-medium">Dibayar</dt>
                                <dd>{rupiah(transaction.paid_amount)}</dd>
                            </>
                        )}
                        {transaction.payment_status !== 'paid' && !cancelled && (
                            <>
                                <dt className="font-medium">Kurang</dt>
                                <dd className="font-semibold text-destructive">{rupiah(transaction.remaining)}</dd>
                            </>
                        )}
                        <dt className="font-medium">Pelanggan</dt>
                        <dd>
                            {transaction.customer ? (
                                <>
                                    <Link href={`/customers/${transaction.customer.id}`} className="underline">
                                        {transaction.customer.display_name}
                                    </Link>
                                    {transaction.customer.phone && <div className="text-sm text-muted-foreground">{transaction.customer.phone}</div>}
                                </>
                            ) : (
                                'Pembeli umum'
                            )}
                        </dd>
                        {transaction.note && (
                            <>
                                <dt className="font-medium">Catatan</dt>
                                <dd>{transaction.note}</dd>
                            </>
                        )}
                    </dl>
                </CardContent>
            </Card>

            <ul className="mb-3 divide-y rounded-xl border bg-card">
                {transaction.items.map((item) => (
                    <li key={item.id} className="flex justify-between gap-2 p-3" data-transaction-item>
                        <div>
                            <Link href={`/products/${item.product_id}`} className="font-semibold underline">
                                {item.product_name}
                            </Link>
                            <div>
                                {quantity(item.quantity)} {item.unit} × {rupiah(item.unit_price)}
                            </div>
                            {item.list_price === null ? (
                                <Badge variant="warning">Barang baru</Badge>
                            ) : item.customer_price !== null ? (
                                <small className="text-muted-foreground">
                                    Harga pelanggan: {rupiah(item.customer_price)} · Harga umum: {rupiah(item.list_price)}
                                </small>
                            ) : item.list_price !== item.unit_price ? (
                                <small className="text-muted-foreground">Harga daftar: {rupiah(item.list_price)}</small>
                            ) : null}
                            {item.discount > 0 && <div className="text-sm text-muted-foreground">Diskon: {rupiah(item.discount)}</div>}
                        </div>
                        <div className="font-semibold">{rupiah(item.subtotal)}</div>
                    </li>
                ))}
                <li className="flex justify-between p-3">
                    <strong>Total</strong>
                    <strong>{rupiah(transaction.total)}</strong>
                </li>
            </ul>

            {transaction.editable && (
                <Button asChild className="mb-3 w-full">
                    <Link href={`/transactions/${transaction.id}/edit`}>Ubah transaksi</Link>
                </Button>
            )}

            {cancelled &&
                (transaction.archived ? (
                    <Button
                        type="button"
                        variant="outline"
                        className="w-full"
                        onClick={() => router.post(`/transactions/${transaction.id}/unarchive`)}
                    >
                        Keluarkan dari arsip
                    </Button>
                ) : (
                    <>
                        <Button type="button" variant="outline" className="w-full" onClick={() => router.post(`/transactions/${transaction.id}/archive`)}>
                            Arsipkan
                        </Button>
                        <p className="mt-2 text-sm text-muted-foreground">
                            Transaksi yang diarsipkan tidak tampil di daftar transaksi. Lihat lagi lewat status "Arsip".
                        </p>
                    </>
                ))}

            {draft ? (
                <Button type="button" variant="outline" className="w-full text-destructive" onClick={destroyDraft}>
                    Hapus draf
                </Button>
            ) : (
                !cancelled && (
                    <Card className="mb-3">
                        <CardContent>
                            {/* key: isian kembali sesuai data terbaru setelah status bayar disimpan. */}
                            <PaymentForm
                                key={`${transaction.payment_status}-${transaction.paid_amount}`}
                                transaction={transaction}
                                paymentStatuses={paymentStatuses}
                            />
                            <CancelForm transaction={transaction} />
                            <p className="mt-2 text-sm text-muted-foreground">
                                {transaction.editable
                                    ? 'Transaksi ini masih bisa diubah selama status bayarnya Belum bayar.'
                                    : 'Transaksi yang sudah dibayar tidak bisa diubah. Untuk koreksi, ubah status bayar ke Belum bayar, atau batalkan lalu buat transaksi baru.'}
                            </p>
                        </CardContent>
                    </Card>
                )
            )}
        </AppLayout>
    );
}
```

### 5. Hapus view Blade

Hapus tiga file di bagian "Yang dihapus". `transactions/create.blade.php`, `edit.blade.php`, dan `bulk.blade.php` tetap ada.

### 6. README proyek

Perbarui `README.md` di akar proyek: pada baris `Status`, ganti `Tugas 01 sampai 48` menjadi `Tugas 01 sampai 49`.

## Tes yang wajib ada

### Tes lama yang diubah

`FullFlowTest.php` dan `SaleTypeTest.php` sudah punya `use Inertia\Testing\AssertableInertia as Assert;`. Untuk file lain, baris itu ditambahkan seperti di bawah.

Di `tests/Feature/BulkTransactionTest.php`, ganti:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
```

dengan:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
```

Masih di file itu, ganti:

```php
        $this->get('/transactions')->assertOk()->assertSee(route('transactions.bulk'));
```

dengan:

```php
        // Tombol "Input terlewat" ada di pages/transactions/index.tsx (React sejak tugas 49, diperiksa di tes e2e).
        $this->get('/transactions')->assertOk()->assertInertia(fn (Assert $page) => $page->component('transactions/index'));
```

Di `tests/Feature/CustomerPriceTransactionTest.php`, ganti:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
```

dengan:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
```

Masih di file itu, ganti:

```php
            ->assertOk()
            ->assertSee('Harga pelanggan: Rp17.000')
            ->assertSee('Harga umum: Rp18.000');
```

dengan:

```php
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('transaction.items.0.customer_price', 17000)
                ->where('transaction.items.0.list_price', 18000));
```

Di `tests/Feature/FullFlowTest.php`, ganti:

```php
        $this->get("/transactions/{$transaction->id}")
            ->assertOk()
            ->assertSee('Rp248.000')
            ->assertSee('BU SARI')
            ->assertSee('Harga daftar');
```

dengan:

```php
        $this->get("/transactions/{$transaction->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('transaction.total', 248000)
                ->where('transaction.customer.display_name', 'BU SARI')
                ->where('transaction.items.0.list_price', 118000)
                ->where('transaction.items.0.unit_price', 115000));
```

Di `tests/Feature/PartialPaymentTest.php`, ganti:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
```

dengan:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
```

Masih di file itu, ganti:

```php
        $this->get("/transactions/{$transaction->id}")
            ->assertOk()
            ->assertSee('Dibayar')
            ->assertSee('Rp30.000')
            ->assertSee('Kurang')
            ->assertSee('Rp70.000')
            ->assertSee('value="30.000"', false);
```

dengan:

```php
        $this->get("/transactions/{$transaction->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('transaction.payment_status', 'partial')
                ->where('transaction.paid_amount', 30000)
                ->where('transaction.remaining', 70000));
```

Masih di file itu, ganti:

```php
        $this->get('/transactions')->assertOk()->assertSee('Kurang Rp60.000');
```

dengan:

```php
        $this->get('/transactions')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('transactions.data.0.payment_status', 'partial')
            ->where('transactions.data.0.remaining', 60000));
```

Di `tests/Feature/SaleTypeTest.php`, ganti:

```php
        $this->get('/transactions/'.$transaction->id)->assertOk()->assertSeeInOrder(['Jenis penjualan', 'Grosir']);
        $this->get('/transactions')->assertOk()->assertSee('badge text-bg-info">Grosir', false);
```

dengan:

```php
        $this->get('/transactions/'.$transaction->id)->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('transaction.sale_type', 'wholesale')
            ->where('transaction.sale_type_label', 'Grosir'));
        $this->get('/transactions')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('transactions.data.0.sale_type', 'wholesale'));
```

Di `tests/Feature/TransactionArchiveTest.php`, ganti:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
```

dengan:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
```

Masih di file itu, ganti:

```php
        // Pesan sukses masih memuat nomor transaksi, jadi yang diperiksa tautannya.
        $this->get('/transactions')->assertOk()
            ->assertDontSee(route('transactions.show', $archived).'"', false)
            ->assertSee(route('transactions.show', $visible).'"', false);
        $this->get('/transactions?status=cancelled')->assertOk()
            ->assertDontSee(route('transactions.show', $archived).'"', false)
            ->assertSee(route('transactions.show', $visible).'"', false);
        $this->get('/transactions?status=archived')->assertOk()->assertSee($archived->number)->assertDontSee($visible->number)
            ->assertSee('<option value="archived" selected>Arsip</option>', false);
```

dengan:

```php
        $ids = fn (string $url) => array_column($this->get($url)->assertOk()->inertiaProps('transactions.data'), 'id');

        $this->assertSame([$visible->id], $ids('/transactions'));
        $this->assertSame([$visible->id], $ids('/transactions?status=cancelled'));
        $this->assertSame([$archived->id], $ids('/transactions?status=archived'));
        $this->get('/transactions?status=archived')->assertInertia(fn (Assert $page) => $page
            ->where('filters.status', 'archived')
            ->where('transactions.data.0.archived', true)
            ->where('statuses.3', ['value' => 'archived', 'label' => 'Arsip']));
```

Masih di file itu, ganti:

```php
        $this->get('/transactions/'.$transaction->id)->assertOk()->assertSee('Arsipkan')->assertDontSee('Keluarkan dari arsip');

        $this->post('/transactions/'.$transaction->id.'/archive');
        $this->get('/transactions/'.$transaction->id)->assertOk()->assertSee('Diarsipkan pada')->assertSee('Keluarkan dari arsip');
```

dengan:

```php
        // Tombol "Arsipkan" / "Keluarkan dari arsip" dipilih dari transaction.archived (diperiksa di tes e2e).
        $this->get('/transactions/'.$transaction->id)->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('transaction.status', 'cancelled')
            ->where('transaction.archived', false)
            ->where('transaction.archived_at', null));

        $this->post('/transactions/'.$transaction->id.'/archive');
        $this->get('/transactions/'.$transaction->id)->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('transaction.archived', true)
            ->where('transaction.archived_at', $transaction->fresh()->archived_at->format('d/m/Y H:i')));
```

Masih di file itu, ganti:

```php
        $this->get('/transactions')->assertSee($transaction->number);
```

dengan:

```php
        $this->get('/transactions')->assertInertia(fn (Assert $page) => $page->where('transactions.data.0.id', $transaction->id));
```

Di `tests/Feature/TransactionDraftAndEditTest.php`, ganti:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
```

dengan:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
```

Masih di file itu, ganti:

```php
        $this->get("/transactions/{$unpaid->id}")->assertOk()->assertSee('Ubah transaksi');
        $this->get("/transactions/{$paid->id}")->assertOk()->assertDontSee('Ubah transaksi');
```

dengan:

```php
        $this->get("/transactions/{$unpaid->id}")->assertOk()->assertInertia(fn (Assert $page) => $page->where('transaction.editable', true));
        $this->get("/transactions/{$paid->id}")->assertOk()->assertInertia(fn (Assert $page) => $page->where('transaction.editable', false));
```

Masih di file itu, ganti:

```php
        $this->get("/transactions/{$draft->id}")
            ->assertOk()
            ->assertSee('Ini draf.')
            ->assertSee('Hapus draf')
            ->assertSee('Ubah transaksi')
            ->assertDontSee('Batalkan transaksi')
            ->assertDontSee('Simpan status bayar');
```

dengan:

```php
        // Tombol "Hapus draf" dan tidak adanya form batal/status bayar diperiksa di tes e2e.
        $this->get("/transactions/{$draft->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('transaction.status', 'draft')
                ->where('transaction.status_label', 'Draf')
                ->where('transaction.editable', true));
```

Masih di file itu, ganti:

```php
        $this->get('/transactions?status=draft')->assertOk()->assertSee('badge text-bg-secondary">Draf', false);
```

dengan:

```php
        $this->get('/transactions?status=draft')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('transactions.data.0.status', 'draft')
            ->where('transactions.data.0.status_label', 'Draf'));
```

Di `tests/Feature/TransactionPageTest.php`, ganti:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
```

dengan:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
```

Masih di file itu, ganti:

```php
        $this->get("/transactions/{$t->id}")
            ->assertOk()
            ->assertSee('GULA PASIR')
            ->assertSee('Rp18.000')
            ->assertSee('BU SARI');
```

dengan:

```php
        $this->get("/transactions/{$t->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('transactions/show')
                ->where('transaction.items.0.product_name', 'GULA PASIR')
                ->where('transaction.total', 18000)
                ->where('transaction.customer.display_name', 'BU SARI'));
```

Masih di file itu, ganti:

```php
        $this->get("/transactions/{$t->id}")->assertSee('Harga daftar');
```

dengan:

```php
        $this->get("/transactions/{$t->id}")->assertInertia(fn (Assert $page) => $page
            ->where('transaction.items.0.list_price', 118000)
            ->where('transaction.items.0.unit_price', 115000));
```

Di `tests/e2e/draf-dan-ubah.spec.js`, ganti:

```js
    await expect(page.locator('.badge', { hasText: 'Draf' }).first()).toBeVisible();
```

dengan:

```js
    // Daftar transaksi React (sejak tugas 49): lencana shadcn ditandai data-slot="badge".
    await expect(page.locator('[data-transaction-row] [data-slot="badge"]', { hasText: 'Draf' }).first()).toBeVisible();
```

### Tes baru

Buat `tests/Feature/TransactionPagesTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\User;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 49: daftar dan detail transaksi sebagai halaman React.
class TransactionPagesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        // Waktu tetap siang hari, agar transaksi "pagi ini" tidak berada di masa depan saat tes dijalankan dini hari.
        $this->travelTo(today()->setTime(14, 0));
        $this->actingAs(User::factory()->create());
    }

    private function make(array $extra = [])
    {
        $product = Product::factory()->create(['name' => 'GULA', 'unit' => 'kg']);
        ProductPrice::factory()->for($product)->create(['sell_price' => 18000, 'effective_from' => now()->subDay()]);

        return app(TransactionService::class)->create(array_merge([
            'transacted_at' => now()->setTime(10, 15)->format('Y-m-d H:i'),
            'payment_status' => 'unpaid',
            'customer' => null,
            'note' => 'antar sore',
            'items' => [['product_id' => $product->id, 'quantity' => '1,5', 'unit_price' => 18000, 'discount' => 1000]],
        ], $extra));
    }

    public function test_list_row_shape_and_filters(): void
    {
        $transaction = $this->make();

        $q = substr($transaction->number, 0, 4);

        $this->get('/transactions?q='.$q.'&payment_status=unpaid')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('transactions/index')
            ->where('filters', ['q' => $q, 'from' => '', 'to' => '', 'status' => '', 'payment_status' => 'unpaid'])
            ->where('transactions.data.0', [
                'id' => $transaction->id,
                'number' => $transaction->number,
                'total' => 26000,
                'remaining' => 26000,
                'transacted_at' => now()->format('d/m/Y').' 10:15',
                'customer_name' => null,
                'status' => 'confirmed',
                'status_label' => 'Dikonfirmasi',
                'payment_status' => 'unpaid',
                'payment_status_label' => 'Belum bayar',
                'sale_type' => 'retail',
                'sale_type_label' => 'Eceran',
                'archived' => false,
            ])
            ->has('statuses', 4)
            ->has('paymentStatuses', 3));
    }

    public function test_detail_shape(): void
    {
        $customer = Customer::factory()->create(['name' => 'BU SARI', 'address' => null, 'phone' => '628123']);
        $transaction = $this->make(['customer' => ['id' => $customer->id]]);

        $this->get("/transactions/{$transaction->id}")->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('transactions/show')
            ->where('transaction.note', 'antar sore')
            ->where('transaction.paid_amount', 0)
            ->where('transaction.editable', true)
            ->where('transaction.cancelled_at', null)
            ->where('transaction.customer', ['id' => $customer->id, 'display_name' => 'BU SARI', 'phone' => '628123'])
            ->where('transaction.items.0.product_name', 'GULA')
            ->where('transaction.items.0.quantity', 1.5)
            ->where('transaction.items.0.unit', 'kg')
            ->where('transaction.items.0.discount', 1000)
            ->where('transaction.items.0.subtotal', 26000)
            ->where('paymentStatuses.0', ['value' => 'paid', 'label' => 'Lunas']));
    }

    public function test_cancelled_detail_has_reason_and_time(): void
    {
        $transaction = $this->make();
        app(TransactionService::class)->cancel($transaction, 'Salah input');

        $this->get("/transactions/{$transaction->id}")->assertInertia(fn (Assert $page) => $page
            ->where('transaction.status', 'cancelled')
            ->where('transaction.cancel_reason', 'Salah input')
            ->where('transaction.cancelled_at', $transaction->fresh()->cancelled_at->format('d/m/Y H:i'))
            ->where('transaction.editable', false));
    }

    public function test_old_blade_views_are_removed(): void
    {
        foreach (['index', 'show', '_payment_badge'] as $view) {
            $this->assertFileDoesNotExist(resource_path("views/transactions/{$view}.blade.php"));
        }
    }
}
```

## Kriteria selesai

- [ ] `npm run typecheck` berhasil.
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua: 419 tes (bertambah 4).
- [ ] `npm run test:e2e` lulus semua: 59 tes (tidak bertambah).
- [ ] Simpan transaksi dari form Livewire lalu membuka detail React berjalan normal.
- [ ] Tiga file Blade di bagian "Yang dihapus" sudah tidak ada.
- [ ] `README.md` proyek sudah diperbarui.

## Jangan lakukan

- Jangan mengubah `TransactionService` atau method controller selain `index` dan `show`.
- Jangan memindahkan form transaksi (Livewire) di tugas ini.
- Jangan menampilkan transaksi arsip di daftar kecuali status "Arsip" dipilih.
- Jangan menghapus atau melemahkan tes selain perubahan yang disebut di atas.
