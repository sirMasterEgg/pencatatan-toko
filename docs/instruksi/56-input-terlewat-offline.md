# Tugas 56: Input Transaksi Terlewat React yang Bekerja Offline

Baca dulu: `00-aturan-umum.md`, lalu `00b-aturan-react-offline.md`
Prasyarat: tugas 01 sampai 55 selesai.

## Tujuan

Halaman input transaksi terlewat (`/transactions/bulk`) dipindah dari Livewire (`BulkTransactionForm`) ke React dan menjadi offline-first, dengan pola yang sama seperti form transaksi di tugas 55:

| Bagian | Perilaku |
|---|---|
| Tabel | Sama seperti tugas 30 dan 38: satu baris satu barang, nomor nota, baris kepala (tanggal, pelanggan, jenis penjualan, status bayar), "Ikut nota N", baris kosong otomatis, "+ Nota baru", maksimal 100 baris, status bayar bawaan |
| Harga | Harga acuan pada tanggal nota (harga pelanggan lebih dulu, lalu harga umum; harga pertama jika tanggalnya lebih awal), dibaca dari database lokal. Harga ketikan tidak ditimpa saat tanggal, pelanggan, atau nota berubah |
| Simpan semua | Setiap nota menjadi satu operasi `transaction.create` dengan `input_source` `bulk`, disimpan sendiri-sendiri (aturan 18). Online: nota yang diterima server hilang dari tabel, nota yang salah tetap dengan tanda merah. Semua berhasil: pesan "N transaksi terlewat berhasil disimpan." di daftar transaksi. Offline: "N nota tersimpan di HP. Nomor transaksi dibuat saat terhubung ke internet." |
| Draf (tugas 39) | **Disimpan di perangkat** (tabel `meta` di database lokal, kunci `bulk_draft`), bukan di server. Teks dan tombol sama: "Simpan draf", "Draf tersimpan dd/mm/yyyy hh:mm", "Buang draf" |
| Draf lama di server | Jika tabel `bulk_transaction_drafts` masih berisi draf dari sebelum tugas ini, halaman mengirimnya sebagai prop `legacyDraft`. Perangkat memakainya sekali jika belum punya draf sendiri |

Setelah tugas ini **tidak ada lagi komponen Livewire** dan tidak ada lagi halaman Blade selain `inertia.blade.php` (dan `layouts/app.blade.php` yang dihapus di tugas 59).

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 00, bagian 8 aturan 26 | Satu draf di tabel `bulk_transaction_drafts` | Satu draf per perangkat, di database lokal. Tabel server tidak ditulis lagi |
| 30, `BulkTransactionForm` | Livewire | Halaman React `transactions/bulk`, logika di `lib/bulk-form.ts` dan `lib/bulk-save.ts` |
| 43, `FullReloadForBladePages` | Dites dengan halaman Blade sungguhan | Tidak ada halaman Blade lagi; tesnya memakai rute HTML buatan tes. Middleware dihapus di tugas 59 |

### Tes lama yang diubah atau dihapus

Pengecualian yang diizinkan (perilakunya kini diuji di `tests/js/bulk-form.test.ts`, `tests/Feature/BulkPageTest.php`, dan tes e2e):

**File dihapus seluruhnya:** `tests/Feature/AutoRowTest.php` (tinggal tes bulk Livewire), `tests/Feature/BulkTransactionDraftTest.php`.

**Method yang dihapus dari `tests/Feature/BulkTransactionTest.php`** (yang tersisa hanya `test_guest_is_redirected_to_login` dan `test_product_price_at_falls_back_to_first_price`): `test_page_contains_component_and_index_links_to_it`, `test_new_form_has_one_row_dated_yesterday`, `test_product_search_uses_typo_tolerant_search`, `test_selecting_product_fills_price_on_that_date`, `test_typed_price_is_kept_when_date_changes`, `test_customer_price_on_that_date_is_used`, `test_save_one_row_creates_confirmed_bulk_transaction`, `test_rows_with_same_nota_become_one_transaction`, `test_add_row_copies_header_and_add_nota_increments_number`, `test_follower_rows_use_header_values`, `test_removing_header_row_hands_header_to_next_row`, `test_bulk_save_does_not_add_price_history`, `test_customer_price_copy_is_taken_on_transaction_date`, `test_today_uses_current_time`, `test_valid_notas_are_saved_and_invalid_nota_stays`, `test_one_wrong_row_rejects_its_whole_nota`, `test_future_date_is_rejected`, `test_empty_date_and_invalid_nota_are_rejected`, `test_empty_price_is_rejected`, `test_empty_form_shows_error`, `test_empty_rows_are_ignored`, `test_changing_default_payment_status_updates_untouched_notas`, `test_row_limit`.

**Method yang dihapus dari `tests/Feature/SaleTypeTest.php`:** `test_bulk_form_follows_customer_per_nota`.

**Baris yang diubah:** lihat bagian "Tes lama yang diubah" di bawah. Tes e2e lama tidak diubah dan harus tetap lulus.

## Yang dibuat

- `resources/js/lib/bulk-form.ts`
- `resources/js/lib/bulk-save.ts`
- `resources/js/pages/transactions/bulk.tsx`
- `tests/js/bulk-form.test.ts`
- `tests/Feature/BulkPageTest.php`
- `tests/e2e/input-terlewat-offline.spec.js`

## Yang diubah

- `app/Http/Controllers/TransactionController.php`
- `resources/js/components/transaction-form.tsx` (`ClearDefaultInput` dan `ProductResults` diekspor)
- tes yang disebut di atas
- `README.md` di akar proyek

## Yang dihapus

- `app/Livewire/BulkTransactionForm.php` (folder `app/Livewire` ikut hilang)
- `resources/views/livewire/bulk-transaction-form.blade.php`
- `resources/views/livewire/_product-results.blade.php` (folder `resources/views/livewire` ikut hilang)
- `resources/views/transactions/bulk.blade.php` (folder `resources/views/transactions` ikut hilang)

Paket `livewire/livewire` belum dicopot di tugas ini (tugas 59).

## Langkah

### 1. Controller

Ganti seluruh isi `app/Http/Controllers/TransactionController.php` dengan isi berikut. Yang berubah: `use` (tambah `BulkTransactionDraft`, `Customer`, `Product`, `Str`; buang `Illuminate\View\View`), method `bulk`, dan method baru `legacyBulkDraft`:

```php
<?php

namespace App\Http\Controllers;

use App\Enums\PaymentStatus;
use App\Enums\TransactionStatus;
use App\Models\BulkTransactionDraft;
use App\Models\Customer;
use App\Models\Product;
use App\Models\Transaction;
use App\Services\SyncService;
use App\Services\TransactionService;
use App\Support\Parse;
use App\Support\Props;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class TransactionController extends Controller
{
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

    public function create(): Response
    {
        // Form transaksi React yang menyimpan ke database lokal lalu sinkron (tugas 55).
        return Inertia::render('transactions/create');
    }

    public function bulk(): Response
    {
        // Input transaksi terlewat React; draf disimpan di perangkat (tugas 56).
        return Inertia::render('transactions/bulk', ['legacyDraft' => self::legacyBulkDraft()]);
    }

    /**
     * Draf lama dari server (tabel bulk_transaction_drafts, tugas 39) dalam bentuk draf perangkat.
     * Perangkat memakainya sekali jika belum punya draf sendiri (tugas 56).
     */
    private static function legacyBulkDraft(): ?array
    {
        $draft = BulkTransactionDraft::current();

        if ($draft === null) {
            return null;
        }

        $products = Product::query()->whereIn('id', array_filter(array_column($draft->rows, 'product_id')))->pluck('uuid', 'id');
        $customers = Customer::query()->whereIn('id', array_filter(array_column($draft->rows, 'customer_id')))->pluck('uuid', 'id');

        return [
            'saved_at' => $draft->updated_at->toIso8601String(),
            'state' => [
                'defaultPaymentStatus' => $draft->default_payment_status === 'unpaid' ? 'unpaid' : 'paid',
                'rows' => array_map(fn (array $row) => [
                    'key' => (string) Str::uuid(),
                    'nota' => (string) ($row['nota'] ?? '1'),
                    'date' => (string) ($row['date'] ?? ''),
                    'customer_uuid' => $customers[$row['customer_id'] ?? 0] ?? null,
                    'customer_label' => isset($customers[$row['customer_id'] ?? 0]) ? (string) ($row['customer_label'] ?? '') : '',
                    'customer_search' => (string) ($row['customer_search'] ?? ''),
                    'sale_type' => ($row['sale_type'] ?? 'retail') === 'wholesale' ? 'wholesale' : 'retail',
                    'payment_status' => ($row['payment_status'] ?? 'paid') === 'unpaid' ? 'unpaid' : 'paid',
                    'product_search' => (string) ($row['product_search'] ?? ''),
                    'product_uuid' => $products[$row['product_id'] ?? 0] ?? null,
                    'name' => (string) ($row['name'] ?? ''),
                    'unit' => (string) ($row['unit'] ?? ''),
                    'quantity' => (string) ($row['quantity'] ?? '1'),
                    'unit_price' => (string) ($row['unit_price'] ?? ''),
                    'reference_price' => $row['reference_price'] ?? null,
                ], $draft->rows),
            ],
        ];
    }

    public function show(Transaction $transaction): Response
    {
        $transaction->load('items.product', 'customer');

        return Inertia::render('transactions/show', [
            'transaction' => Props::transactionDetail($transaction),
            'paymentStatuses' => Props::paymentStatuses(),
        ]);
    }

    public function edit(Transaction $transaction): Response|RedirectResponse
    {
        if (! $transaction->isEditable()) {
            return redirect()->route('transactions.show', $transaction)
                ->with('error', 'Transaksi ini tidak bisa diubah karena sudah dibayar atau dibatalkan.');
        }

        // Bentuknya sama dengan /sync/pull: form membaca dan menyimpan lewat database lokal (tugas 55).
        return Inertia::render('transactions/edit', [
            'transaction' => SyncService::transactionRecord($transaction->load('items.product', 'customer')),
        ]);
    }

    public function destroy(Transaction $transaction, TransactionService $service): RedirectResponse
    {
        $service->deleteDraft($transaction);

        return redirect()->route('transactions.index')->with('success', 'Draf '.$transaction->number.' berhasil dihapus.');
    }

    public function cancel(Request $request, Transaction $transaction, TransactionService $service): RedirectResponse
    {
        $request->validate(['reason' => ['nullable', 'string', 'max:255']]);

        $service->cancel($transaction, $request->input('reason'));

        return redirect()->route('transactions.show', $transaction)->with('success', 'Transaksi dibatalkan.');
    }

    public function archive(Transaction $transaction, TransactionService $service): RedirectResponse
    {
        $service->archive($transaction);

        return redirect()->route('transactions.index')->with('success', 'Transaksi '.$transaction->number.' dipindah ke arsip.');
    }

    public function unarchive(Transaction $transaction, TransactionService $service): RedirectResponse
    {
        $service->unarchive($transaction);

        return redirect()->route('transactions.show', $transaction)->with('success', 'Transaksi dikeluarkan dari arsip.');
    }

    public function updatePaymentStatus(Request $request, Transaction $transaction, TransactionService $service): RedirectResponse
    {
        $request->merge(['paid_amount' => Parse::rupiah($request->input('paid_amount'))]);

        $data = $request->validate([
            'payment_status' => ['required', Rule::enum(PaymentStatus::class)],
            'paid_amount' => ['nullable', 'integer', 'min:0'],
        ], [], ['paid_amount' => 'nominal dibayar']);

        $service->updatePaymentStatus($transaction, PaymentStatus::from($data['payment_status']), $data['paid_amount'] ?? null);

        return redirect()->route('transactions.show', $transaction)->with('success', 'Status bayar diperbarui.');
    }

    private function parseDate(mixed $value): ?Carbon
    {
        if (! is_string($value) || ! preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) {
            return null;
        }

        try {
            return Carbon::parse($value);
        } catch (\Throwable) {
            return null;
        }
    }
}
```

### 2. Komponen form transaksi

Di `resources/js/components/transaction-form.tsx`, ganti `function ClearDefaultInput(` menjadi `export function ClearDefaultInput(`, dan `function ProductResults(` menjadi `export function ProductResults(`.

### 3. Logika tabel dan simpan

Buat `resources/js/lib/bulk-form.ts`:

```ts
// Logika tabel input transaksi terlewat (tugas 30, 38, 39; React dan offline-first sejak tugas 56).
// Padanan App\Livewire\BulkTransactionForm yang dihapus di tugas 56. Tidak menyentuh database.
//
// Satu baris = satu barang. Baris dengan nomor nota yang sama menjadi satu transaksi. Baris pertama
// sebuah nomor nota adalah "baris kepala": tanggal, pelanggan, jenis penjualan, dan status bayar nota diambil dari sana.
import { parseQuantity, parseRupiah } from '@/lib/format';
import { calculateSubtotal, localDateTime } from '@/lib/transaction-form';

export const MAX_ROWS = 100;

export type BulkPaymentStatus = 'paid' | 'unpaid';

export type BulkRow = {
    key: string;
    nota: string;
    date: string; // "YYYY-MM-DD"
    customer_uuid: string | null;
    customer_label: string;
    customer_search: string;
    sale_type: 'retail' | 'wholesale';
    payment_status: BulkPaymentStatus;
    product_search: string;
    product_uuid: string | null;
    name: string;
    unit: string;
    quantity: string;
    unit_price: string;
    reference_price: number | null; // harga acuan saat harga diisi otomatis
};

export type BulkState = {
    defaultPaymentStatus: BulkPaymentStatus;
    rows: BulkRow[];
};

/** Galat per baris: [key baris] => [kolom => pesan]. */
export type BulkErrors = Record<string, Record<string, string>>;

const pad = (n: number) => String(n).padStart(2, '0');

export function dateOnly(date: Date): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function yesterday(now: Date = new Date()): string {
    const day = new Date(now);
    day.setDate(day.getDate() - 1);

    return dateOnly(day);
}

export function newRow(values: Partial<BulkRow> = {}, defaultPaymentStatus: BulkPaymentStatus = 'paid'): BulkRow {
    return {
        key: crypto.randomUUID(),
        nota: '1',
        date: '',
        customer_uuid: null,
        customer_label: '',
        customer_search: '',
        sale_type: 'retail',
        payment_status: defaultPaymentStatus,
        product_search: '',
        product_uuid: null,
        name: '',
        unit: '',
        quantity: '1',
        unit_price: '',
        reference_price: null,
        ...values,
    };
}

/** Tabel kosong: satu baris nota 1 bertanggal kemarin. */
export function freshState(now: Date = new Date(), defaultPaymentStatus: BulkPaymentStatus = 'paid'): BulkState {
    return { defaultPaymentStatus, rows: [newRow({ nota: '1', date: yesterday(now) }, defaultPaymentStatus)] };
}

/** "1", " 01 " menjadi "1". Isian yang bukan bilangan bulat lebih dari 0 menjadi null. */
export function notaKey(value: string): string | null {
    const text = value.trim();

    return /^\d+$/.test(text) && Number(text) > 0 ? String(Number(text)) : null;
}

function groupKey(row: BulkRow): string {
    return notaKey(row.nota) ?? `baris-${row.key}`;
}

/** [kunci nota => index baris kepala]. Baris dengan nomor nota tidak sah menjadi kepala bagi dirinya sendiri. */
export function headerIndexes(rows: BulkRow[]): Map<string, number> {
    const headers = new Map<string, number>();
    rows.forEach((row, i) => {
        if (!headers.has(groupKey(row))) {
            headers.set(groupKey(row), i);
        }
    });

    return headers;
}

export function headerIndexFor(rows: BulkRow[], index: number): number {
    return headerIndexes(rows).get(groupKey(rows[index]))!;
}

export function isHeader(rows: BulkRow[], index: number): boolean {
    return headerIndexFor(rows, index) === index;
}

/** Baris yang barangnya belum dipilih dan belum diketik. */
export function isBlankRow(row: BulkRow): boolean {
    return row.product_uuid === null && row.product_search.trim() === '';
}

function headerValues(row: BulkRow): Pick<BulkRow, 'date' | 'customer_uuid' | 'customer_label' | 'sale_type' | 'payment_status'> {
    return { date: row.date, customer_uuid: row.customer_uuid, customer_label: row.customer_label, sale_type: row.sale_type, payment_status: row.payment_status };
}

/** Tambah baris kosong yang ikut nota baris terakhir (tidak lebih dari MAX_ROWS). */
export function addRow(state: BulkState): BulkRow[] {
    const rows = state.rows;

    if (rows.length >= MAX_ROWS) {
        return rows;
    }

    const last = rows[rows.length - 1];
    const header = rows[headerIndexFor(rows, rows.length - 1)];

    return [...rows, newRow({ ...headerValues(header), nota: last.nota }, state.defaultPaymentStatus)];
}

/** Pastikan baris terakhir adalah baris kosong (tugas 38). */
export function ensureTrailingRow(state: BulkState): BulkRow[] {
    return isBlankRow(state.rows[state.rows.length - 1]) ? state.rows : addRow(state);
}

/** "+ Nota baru": baris kosong yang hanya ikut nota sebelumnya diganti baris nota berikutnya. */
export function addNota(state: BulkState): BulkRow[] {
    let rows = state.rows;

    if (rows.length >= MAX_ROWS) {
        return rows;
    }

    const lastIndex = rows.length - 1;
    if (rows.length > 1 && isBlankRow(rows[lastIndex]) && !isHeader(rows, lastIndex)) {
        rows = rows.slice(0, -1);
    }

    const numbers = rows.map((row) => notaKey(row.nota)).filter((key): key is string => key !== null).map(Number);
    const next = numbers.length === 0 ? 1 : Math.max(...numbers) + 1;
    const header = rows[headerIndexFor(rows, rows.length - 1)];

    return [...rows, newRow({ nota: String(next), date: header.date }, state.defaultPaymentStatus)];
}

/** Jika baris ini kepala nota, data kepalanya diberikan ke baris berikutnya dengan nomor nota yang sama. */
export function handOverHeader(rows: BulkRow[], index: number): BulkRow[] {
    if (!isHeader(rows, index)) {
        return rows;
    }

    const key = notaKey(rows[index].nota);
    const next = rows.findIndex((row, i) => i > index && key !== null && notaKey(row.nota) === key);

    return next === -1 ? rows : rows.map((row, i) => (i === next ? { ...row, ...headerValues(rows[index]) } : row));
}

export function removeRow(state: BulkState, index: number, now: Date = new Date()): BulkRow[] {
    const rows = handOverHeader(state.rows, index).filter((_, i) => i !== index);

    if (rows.length === 0) {
        return freshState(now, state.defaultPaymentStatus).rows;
    }

    return ensureTrailingRow({ ...state, rows });
}

/** Ganti nomor nota satu baris. Jika baris itu kepala nota, datanya diwariskan dulu ke baris berikutnya. */
export function changeNota(rows: BulkRow[], index: number, nota: string): BulkRow[] {
    return handOverHeader(rows, index).map((row, i) => (i === index ? { ...row, nota } : row));
}

/** Bawaan status bayar ikut mengubah nota yang masih memakai bawaan lama. */
export function changeDefaultPaymentStatus(state: BulkState, value: BulkPaymentStatus): BulkState {
    return {
        defaultPaymentStatus: value,
        rows: state.rows.map((row) => (row.payment_status === state.defaultPaymentStatus ? { ...row, payment_status: value } : row)),
    };
}

/** Tanggal "YYYY-MM-DD" menjadi waktu transaksi: hari ini memakai jam sekarang, tanggal lain jam 12:00. */
export function transactedAtFor(date: string, now: Date = new Date()): Date | null {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return null;
    }

    const [year, month, day] = date.split('-').map(Number);
    const value = new Date(year, month - 1, day, 12, 0, 0);

    if (dateOnly(value) !== date) {
        return null;
    }

    return date === dateOnly(now) ? now : value;
}

export function rowSubtotal(row: BulkRow): number {
    const quantity = parseQuantity(row.quantity);
    const unitPrice = parseRupiah(row.unit_price);

    if (quantity === null || Number.isNaN(quantity) || unitPrice === null || Number.isNaN(unitPrice)) {
        return 0;
    }

    return calculateSubtotal(quantity, unitPrice);
}

export function total(rows: BulkRow[]): number {
    return rows.reduce((sum, row) => sum + rowSubtotal(row), 0);
}

/** Jumlah nota yang punya minimal satu barang. */
export function notaCount(rows: BulkRow[]): number {
    return new Set(rows.filter((row) => !isBlankRow(row)).map(groupKey)).size;
}

export function filledRowCount(rows: BulkRow[]): number {
    return rows.filter((row) => !isBlankRow(row)).length;
}

/** Baris yang disimpan sebagai draf: semua kecuali baris kosong yang hanya ikut nota lain. */
export function draftRows(rows: BulkRow[]): BulkRow[] {
    return rows.filter((row, i) => !isBlankRow(row) || isHeader(rows, i));
}

/** Kelompok baris per nota, sesuai urutan di tabel. Baris kosong tidak ikut. */
export function notaGroups(rows: BulkRow[]): BulkRow[][] {
    const groups = new Map<string, BulkRow[]>();

    rows.filter((row) => !isBlankRow(row)).forEach((row) => {
        const key = groupKey(row);
        groups.set(key, [...(groups.get(key) ?? []), row]);
    });

    return [...groups.values()];
}

/** Validasi satu nota di perangkat. Pesan sama dengan BulkTransactionForm dan TransactionService. */
export function validateNota(rows: BulkRow[], decimalUnits: string[], now: Date = new Date()): BulkErrors {
    const header = rows[0];
    const errors: BulkErrors = {};
    const add = (row: BulkRow, field: string, message: string) => {
        errors[row.key] = { ...(errors[row.key] ?? {}), [field]: errors[row.key]?.[field] ?? message };
    };

    if (notaKey(header.nota) === null) {
        add(header, 'nota', 'Nomor nota harus angka 1 atau lebih.');
    }

    const at = transactedAtFor(header.date, now);
    if (at === null) {
        add(header, 'date', 'Isi tanggal transaksi.');
    } else if (at.getTime() > now.getTime()) {
        add(header, 'date', 'Tanggal transaksi tidak boleh di masa depan.');
    }

    rows.forEach((row) => {
        if (row.product_uuid === null) {
            add(row, 'product_search', 'Pilih barang dari daftar.');

            return;
        }

        const quantity = parseQuantity(row.quantity);
        if (quantity === null) {
            add(row, 'quantity', 'Kolom jumlah wajib diisi.');
        } else if (Number.isNaN(quantity)) {
            add(row, 'quantity', 'Kolom jumlah harus berupa angka.');
        } else if (quantity <= 0) {
            add(row, 'quantity', 'Kolom jumlah harus lebih dari 0.');
        } else if (/\.\d{4,}$/.test(row.quantity.replace(',', '.'))) {
            add(row, 'quantity', 'Jumlah paling banyak 3 angka di belakang koma.');
        } else if (!decimalUnits.includes(row.unit) && !Number.isInteger(quantity)) {
            add(row, 'quantity', `Jumlah untuk satuan ${row.unit} harus bilangan bulat.`);
        }

        const price = parseRupiah(row.unit_price);
        if (price === null) {
            add(row, 'unit_price', 'Kolom harga satuan wajib diisi.');
        } else if (Number.isNaN(price)) {
            add(row, 'unit_price', 'Kolom harga satuan harus berupa bilangan bulat.');
        }
    });

    return errors;
}

/** Isian "data" untuk transaction.create dengan input_source "bulk". */
export function notaOperationData(rows: BulkRow[], now: Date = new Date()): Record<string, unknown> {
    const header = rows[0];

    return {
        transacted_at: (transactedAtFor(header.date, now) ?? now).toISOString(),
        sale_type: header.sale_type,
        payment_status: header.payment_status,
        paid_amount: null,
        note: null,
        customer: header.customer_uuid ? { uuid: header.customer_uuid } : null,
        items: rows.map((row) => ({
            product_uuid: row.product_uuid,
            quantity: String(parseQuantity(row.quantity)),
            unit_price: parseRupiah(row.unit_price),
            discount: 0,
        })),
    };
}

/**
 * Galat dari server ("items.0.quantity", "transacted_at", ...) menjadi [key baris, kolom].
 * Padanan BulkTransactionForm::errorTarget.
 */
export function errorTarget(field: string, rows: BulkRow[]): [string, string] {
    const headerKey = rows[0].key;
    const item = /^items\.(\d+)\.(\w+)/.exec(field);

    if (item && rows[Number(item[1])]) {
        const column = item[2] === 'quantity' ? 'quantity' : item[2] === 'product_id' ? 'product_search' : 'unit_price';

        return [rows[Number(item[1])].key, column];
    }

    if (field === 'transacted_at') return [headerKey, 'date'];
    if (field.startsWith('customer')) return [headerKey, 'customer_search'];
    if (field === 'payment_status') return [headerKey, 'payment_status'];
    if (field === 'sale_type') return [headerKey, 'sale_type'];

    return [headerKey, 'nota'];
}

/** Waktu draf disimpan, untuk teks "Draf tersimpan dd/mm/yyyy hh:mm". */
export function draftTimeLabel(iso: string): string {
    const value = localDateTime(new Date(iso));

    return `${value.slice(8, 10)}/${value.slice(5, 7)}/${value.slice(0, 4)} ${value.slice(11, 16)}`;
}
```

Buat `resources/js/lib/bulk-save.ts`:

```ts
// Harga acuan, draf, dan simpan untuk input transaksi terlewat (tugas 56).
import type { LocalDatabase } from '@/lib/db';
import { parseQuantity, parseRupiah, thousands } from '@/lib/format';
import { customerPriceAt, priceOnDate } from '@/lib/local-queries';
import { enqueue, type SyncEngine } from '@/lib/sync';
import {
    errorTarget,
    headerIndexFor,
    notaGroups,
    notaOperationData,
    rowSubtotal,
    transactedAtFor,
    validateNota,
    type BulkErrors,
    type BulkRow,
    type BulkState,
} from '@/lib/bulk-form';

/** Kunci draf di tabel meta. Draf input transaksi terlewat disimpan per perangkat sejak tugas 56. */
export const DRAFT_KEY = 'bulk_draft';

export type StoredDraft = { saved_at: string; state: BulkState };

/**
 * Harga acuan satu barang pada tanggal nota: harga pelanggan pada tanggal itu, atau harga umum pada tanggal itu
 * (harga pertama jika tanggalnya sebelum harga pertama). Padanan BulkTransactionForm::referencePrice.
 */
export async function referencePrice(db: LocalDatabase, productUuid: string, header: BulkRow, now: Date = new Date()): Promise<number | null> {
    const at = transactedAtFor(header.date, now) ?? now;

    if (header.customer_uuid) {
        const rows = await db.customerPrices.where('customer_uuid').equals(header.customer_uuid).filter((row) => row.product_uuid === productUuid).toArray();
        const customerPrice = customerPriceAt(rows, at);

        if (customerPrice !== null) {
            return customerPrice;
        }
    }

    return priceOnDate(db, productUuid, at);
}

/** Baris yang harganya kosong atau belum diubah mengikuti harga acuan terbaru (setelah barang, tanggal, pelanggan, atau nota berubah). */
export async function refreshPrices(db: LocalDatabase, rows: BulkRow[], now: Date = new Date()): Promise<BulkRow[]> {
    return Promise.all(
        rows.map(async (row, i) => {
            if (row.product_uuid === null) {
                return row;
            }

            const reference = await referencePrice(db, row.product_uuid, rows[headerIndexFor(rows, i)], now);
            const untouched = row.unit_price.trim() === '' || parseRupiah(row.unit_price) === row.reference_price;

            return { ...row, unit_price: untouched ? thousands(reference) : row.unit_price, reference_price: reference };
        }),
    );
}

/**
 * Gabungkan hasil refreshPrices ke baris terbaru (pengguna mungkin sudah mengetik lagi selama harga dihitung).
 * Hanya baris dengan barang yang sama yang diperbarui, dan harga ketikan pengguna tidak ditimpa.
 */
export function mergePrices(current: BulkRow[], refreshed: BulkRow[]): BulkRow[] {
    const byKey = new Map(refreshed.map((row) => [row.key, row]));

    return current.map((row) => {
        const next = byKey.get(row.key);

        if (!next || next.product_uuid !== row.product_uuid || row.product_uuid === null) {
            return row;
        }

        const untouched = row.unit_price.trim() === '' || parseRupiah(row.unit_price) === row.reference_price;

        return { ...row, reference_price: next.reference_price, unit_price: untouched ? thousands(next.reference_price) : row.unit_price };
    });
}

export async function loadDraft(db: LocalDatabase): Promise<StoredDraft | null> {
    const value = (await db.meta.get(DRAFT_KEY))?.value;

    return value ? (JSON.parse(value) as StoredDraft) : null;
}

export async function saveDraft(db: LocalDatabase, state: BulkState, now: Date = new Date()): Promise<StoredDraft> {
    const draft = { saved_at: now.toISOString(), state };
    await db.meta.put({ key: DRAFT_KEY, value: JSON.stringify(draft) });

    return draft;
}

export async function discardDraft(db: LocalDatabase): Promise<void> {
    await db.meta.delete(DRAFT_KEY);
}

export type BulkSubmitResult = {
    saved: { id: number; number: string }[];
    queued: number;
    failedKeys: string[]; // key baris yang belum tersimpan
    errors: BulkErrors;
};

/**
 * Simpan semua nota. Setiap nota menjadi satu operasi transaction.create (input_source "bulk") dan disimpan
 * sendiri-sendiri: nota yang salah tidak membatalkan nota lain (aturan 18).
 */
export async function submitBulk(
    db: LocalDatabase,
    engine: Pick<SyncEngine, 'syncNow'>,
    state: BulkState,
    decimalUnits: string[],
    online: boolean = navigator.onLine,
    now: Date = new Date(),
): Promise<BulkSubmitResult> {
    const startedAt = now.toISOString();
    const result: BulkSubmitResult = { saved: [], queued: 0, failedKeys: [], errors: {} };
    const sent: { uuid: string; rows: BulkRow[] }[] = [];

    for (const rows of notaGroups(state.rows)) {
        const errors = validateNota(rows, decimalUnits, now);

        if (Object.keys(errors).length > 0) {
            Object.assign(result.errors, errors);
            result.failedKeys.push(...rows.map((row) => row.key));
            continue;
        }

        const uuid = crypto.randomUUID();
        const data = notaOperationData(rows, now);
        const sum = rows.reduce((total, row) => total + rowSubtotal(row), 0);
        const header = rows[0];

        await db.transaction('rw', [db.transactions, db.outbox], async () => {
            await db.transactions.put({
                uuid,
                id: null,
                number: null,
                transacted_at: String(data.transacted_at),
                customer_uuid: header.customer_uuid,
                sale_type: header.sale_type,
                status: 'confirmed',
                payment_status: header.payment_status,
                total: sum,
                paid_amount: header.payment_status === 'paid' ? sum : 0,
                note: null,
                input_source: 'bulk',
                archived: false,
                version: 1,
                items: rows.map((row) => ({
                    product_uuid: row.product_uuid!,
                    quantity: parseQuantity(row.quantity) ?? 0,
                    unit: row.unit,
                    unit_price: parseRupiah(row.unit_price) ?? 0,
                    list_price: row.reference_price,
                    customer_price: null,
                    discount: 0,
                    subtotal: rowSubtotal(row),
                })),
            });
            await enqueue(db, 'transaction.create', uuid, { uuid, status: 'confirmed', input_source: 'bulk', data });
        });
        sent.push({ uuid, rows });
    }

    if (online && sent.length > 0) {
        await engine.syncNow();
    }

    const problems = await db.problems.toArray();

    for (const { uuid, rows } of sent) {
        if ((await db.outbox.where('entity_uuid').equals(uuid).count()) > 0) {
            result.queued++;
            continue;
        }

        const problem = problems.filter((row) => row.payload.uuid === uuid && row.created_at >= startedAt).at(-1);

        if (problem) {
            await db.problems.delete(problem.id!);
            await db.transactions.delete(uuid);
            result.failedKeys.push(...rows.map((row) => row.key));

            const errors = Object.entries(problem.errors ?? {});
            for (const [field, messages] of errors.length > 0 ? errors : [['nota', [problem.message]] as [string, string[]]]) {
                const [key, column] = errorTarget(field, rows);
                result.errors[key] = { ...(result.errors[key] ?? {}), [column]: result.errors[key]?.[column] ?? messages[0] };
            }
            continue;
        }

        const record = await db.transactions.get(uuid);
        if (record?.id && record.number) {
            result.saved.push({ id: record.id, number: record.number });
        } else {
            result.queued++;
        }
    }

    return result;
}
```

### 4. Halaman

Buat `resources/js/pages/transactions/bulk.tsx`:

```tsx
import { Head, router, usePage } from '@inertiajs/react';
import { liveQuery } from 'dexie';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { ClearDefaultInput, ProductResults } from '@/components/transaction-form';
import { RupiahInput } from '@/components/rupiah-input';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { useSyncStatus } from '@/hooks/use-sync-status';
import {
    addNota,
    changeDefaultPaymentStatus,
    changeNota,
    dateOnly,
    draftRows,
    draftTimeLabel,
    ensureTrailingRow,
    filledRowCount,
    freshState,
    headerIndexes,
    headerIndexFor,
    MAX_ROWS,
    notaCount,
    removeRow,
    rowSubtotal,
    total,
    type BulkErrors,
    type BulkPaymentStatus,
    type BulkRow,
    type BulkState,
} from '@/lib/bulk-form';
import { discardDraft, loadDraft, mergePrices, referencePrice, refreshPrices, saveDraft, submitBulk, type StoredDraft } from '@/lib/bulk-save';
import { db } from '@/lib/db';
import { rupiah, thousands } from '@/lib/format';
import { setLocalFlash } from '@/lib/local-flash';
import { customerDisplayName, searchCustomers, searchProducts, settings, type ProductOption, type Settings } from '@/lib/local-queries';
import { syncEngine } from '@/lib/sync-engine';
import { cn } from '@/lib/utils';
import type { SharedProps } from '@/types';
import type { LocalCustomer } from '@/types/local';

const PAYMENT_STATUSES = [
    { value: 'paid', label: 'Lunas' },
    { value: 'unpaid', label: 'Belum bayar' },
] as const;

const SALE_TYPES = [
    { value: 'retail', label: 'Eceran' },
    { value: 'wholesale', label: 'Grosir' },
] as const;

/**
 * Input transaksi terlewat (tugas 30, 38, 39; React dan offline-first sejak tugas 56).
 * legacyDraft: draf lama dari server (tabel bulk_transaction_drafts, tugas 39), dipakai sekali jika perangkat belum punya draf.
 */
export default function BulkTransactions({ legacyDraft }: { legacyDraft: StoredDraft | null }) {
    const shop = usePage<SharedProps>().props.shop;
    const syncing = useSyncStatus().state === 'syncing';
    const [config, setConfig] = useState<Settings>(shop ?? { units: [], decimal_units: [] });
    const [state, setState] = useState<BulkState>(() => freshState());
    const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
    const [errors, setErrors] = useState<BulkErrors>({});
    const [message, setMessage] = useState<{ variant: 'success' | 'destructive'; text: string } | null>(null);
    const [tableError, setTableError] = useState<string | null>(null);
    const [saved, setSaved] = useState<{ id: number; number: string }[]>([]);
    const [productResults, setProductResults] = useState<Record<string, { term: string; items: ProductOption[] }>>({});
    const [customerResults, setCustomerResults] = useState<Record<string, LocalCustomer[]>>({});
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!shop) {
            void settings(db).then(setConfig);
        }
    }, [shop]);

    // Draf di perangkat dimuat otomatis (tugas 39). Barang yang sudah tidak bisa dipilih dikosongkan.
    useEffect(() => {
        void (async () => {
            let draft = await loadDraft(db);

            if (!draft && legacyDraft && !(await db.meta.get('legacy_bulk_draft_imported'))) {
                draft = await saveDraft(db, legacyDraft.state, new Date(legacyDraft.saved_at));
                await db.meta.put({ key: 'legacy_bulk_draft_imported', value: '1' });
            }

            if (!draft) {
                return;
            }

            const rows = await Promise.all(
                draft.state.rows.map(async (row) => {
                    const product = row.product_uuid ? await db.products.get(row.product_uuid) : undefined;
                    const selectable = product && (product.status === 'active' || product.status === 'needs_review');

                    return row.product_uuid && !selectable
                        ? { ...row, product_search: row.name, product_uuid: null, name: '', unit: '', unit_price: '', reference_price: null }
                        : row;
                }),
            );
            const loaded = { ...draft.state, rows: rows.length === 0 ? freshState().rows : rows };
            setState({ ...loaded, rows: ensureTrailingRow(loaded) });
            setDraftSavedAt(draft.saved_at);
        })();
    }, [legacyDraft]);

    // Cari barang dan pelanggan per baris (300 ms, sejak huruf pertama), dari database lokal.
    const searchKey = state.rows.map((row) => `${row.key}:${row.product_uuid ?? ''}:${row.product_search}:${row.customer_uuid ?? ''}:${row.customer_search}`).join('|');
    useEffect(() => {
        const subscriptions: { unsubscribe(): void }[] = [];
        const timer = setTimeout(() => {
            state.rows.forEach((row) => {
                if (row.product_uuid === null && row.product_search.trim() !== '') {
                    subscriptions.push(
                        liveQuery(() => searchProducts(db, row.product_search)).subscribe({
                            next: (items) => setProductResults((current) => ({ ...current, [row.key]: { term: row.product_search, items } })),
                        }),
                    );
                }
                if (row.customer_uuid === null) {
                    subscriptions.push(
                        liveQuery(() => searchCustomers(db, row.customer_search)).subscribe({
                            next: (items) => setCustomerResults((current) => ({ ...current, [row.key]: items })),
                        }),
                    );
                }
            });
        }, 300);

        return () => {
            clearTimeout(timer);
            subscriptions.forEach((subscription) => subscription.unsubscribe());
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchKey]);

    // Keadaan terbaru untuk perubahan beruntun (harga acuan dihitung asinkron dari database lokal).
    const stateRef = useRef(state);
    stateRef.current = state;

    /**
     * Ubah baris berdasarkan keadaan terbaru, lalu (jika diminta) perbarui harga acuan:
     * setelah barang, tanggal, pelanggan, atau nota berubah.
     */
    function updateRows(change: (rows: BulkRow[]) => BulkRow[], withPrices = false) {
        const rows = change(stateRef.current.rows);
        stateRef.current = { ...stateRef.current, rows };
        setState(stateRef.current);

        if (withPrices) {
            void refreshPrices(db, rows).then((refreshed) => {
                stateRef.current = { ...stateRef.current, rows: mergePrices(stateRef.current.rows, refreshed) };
                setState(stateRef.current);
            });
        }
    }

    const setRow = (index: number, patch: Partial<BulkRow>, withPrices = false) =>
        updateRows((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)), withPrices);

    function typeProduct(index: number, value: string) {
        updateRows((current) => {
            const rows = current.map((row, i) => (i === index ? { ...row, product_search: value } : row));

            // Mengetik barang memunculkan baris kosong baru di bawah (tugas 38).
            return value.trim() === '' ? rows : ensureTrailingRow({ ...stateRef.current, rows });
        });
    }

    // Harga acuan dihitung dulu, lalu barang dan harganya tampil bersamaan, agar ketikan harga tidak tertimpa.
    async function pickProduct(index: number, product: ProductOption) {
        const rows = stateRef.current.rows;
        const reference = await referencePrice(db, product.uuid, rows[headerIndexFor(rows, index)]);

        updateRows((current) => {
            const next = current.map((row, i) =>
                i === index
                    ? { ...row, product_uuid: product.uuid, name: product.name, unit: product.unit, unit_price: thousands(reference), reference_price: reference, product_search: '' }
                    : row,
            );

            return ensureTrailingRow({ ...stateRef.current, rows: next });
        });
    }

    function pickCustomer(index: number, customer: LocalCustomer) {
        setRow(index, { customer_uuid: customer.uuid, customer_label: customerDisplayName(customer), customer_search: '', sale_type: customer.sale_type }, true);
    }

    async function storeDraft() {
        setMessage(null);
        setTableError(null);

        if (filledRowCount(state.rows) === 0) {
            setTableError('Belum ada barang untuk disimpan sebagai draf.');

            return;
        }

        const draft = await saveDraft(db, { ...state, rows: draftRows(state.rows) });
        setDraftSavedAt(draft.saved_at);
    }

    async function throwDraft() {
        if (!window.confirm('Buang draf? Semua isian tabel akan dikosongkan.')) {
            return;
        }

        await discardDraft(db);
        setDraftSavedAt(null);
        setErrors({});
        setSaved([]);
        setTableError(null);
        setState(freshState());
    }

    async function submit(event: FormEvent) {
        event.preventDefault();
        setMessage(null);
        setTableError(null);
        setSaved([]);

        if (filledRowCount(state.rows) === 0) {
            setState(freshState(new Date(), state.defaultPaymentStatus));
            setTableError('Isi minimal satu barang.');

            return;
        }

        setSaving(true);
        const result = await submitBulk(db, syncEngine, state, config.decimal_units);
        setSaving(false);

        if (result.failedKeys.length === 0) {
            await discardDraft(db);

            if (result.queued === 0) {
                setLocalFlash(`${result.saved.length} transaksi terlewat berhasil disimpan.`);
                router.visit('/transactions');

                return;
            }

            setDraftSavedAt(null);
            setErrors({});
            setState(freshState(new Date(), state.defaultPaymentStatus));
            setMessage({ variant: 'success', text: `${result.saved.length + result.queued} nota tersimpan di HP. Nomor transaksi dibuat saat terhubung ke internet.` });

            return;
        }

        // Nota yang belum tersimpan tetap di layar, nota lain sudah tersimpan.
        const failed = state.rows.filter((row) => result.failedKeys.includes(row.key));
        const rows = ensureTrailingRow({ ...state, rows: failed });
        setState({ ...state, rows });
        setErrors(result.errors);
        setSaved(result.saved);
        setTableError('Nota yang ditandai merah belum tersimpan. Perbaiki lalu tekan "Simpan semua" lagi.');

        if (draftSavedAt !== null && (result.saved.length > 0 || result.queued > 0)) {
            setDraftSavedAt((await saveDraft(db, { ...state, rows: draftRows(rows) })).saved_at);
        }
    }

    const headers = new Set(headerIndexes(state.rows).values());
    const today = dateOnly(new Date());
    const fieldError = (row: BulkRow, field: string) => errors[row.key]?.[field];

    return (
        <AppLayout>
            <Head title="Input transaksi terlewat" />
            <h1 className="mb-3 text-2xl font-semibold">Input transaksi terlewat</h1>

            <form onSubmit={submit}>
                <Card className="mb-3">
                    <CardContent className="grid gap-2">
                        <p className="text-sm text-muted-foreground">
                            Satu baris untuk satu barang. Baris dengan nomor nota yang sama menjadi satu transaksi. Tanggal, pelanggan, jenis penjualan, dan
                            status bayar diisi di baris pertama nota.
                        </p>
                        <div className="grid max-w-xs gap-1">
                            <Label htmlFor="defaultPaymentStatus">Status bayar bawaan</Label>
                            <NativeSelect
                                id="defaultPaymentStatus"
                                value={state.defaultPaymentStatus}
                                onChange={(e) => setState(changeDefaultPaymentStatus(state, e.target.value as BulkPaymentStatus))}
                            >
                                {PAYMENT_STATUSES.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </NativeSelect>
                        </div>
                    </CardContent>
                </Card>

                {draftSavedAt !== null && (
                    <Alert className="mb-3 flex flex-wrap items-center justify-between gap-2" data-draft-info>
                        <span>Draf tersimpan {draftTimeLabel(draftSavedAt)}. Buka halaman ini lagi kapan saja untuk melanjutkan.</span>
                        <Button type="button" variant="outline" size="sm" className="text-destructive" onClick={() => void throwDraft()}>
                            Buang draf
                        </Button>
                    </Alert>
                )}
                {message && (
                    <Alert variant={message.variant} className="mb-3">
                        {message.text}
                    </Alert>
                )}
                {saved.length > 0 && (
                    <Alert variant="success" className="mb-3">
                        {saved.length} transaksi tersimpan:{' '}
                        {saved.map((t, i) => (
                            <span key={t.id}>
                                <a href={`/transactions/${t.id}`} className="underline">
                                    {t.number}
                                </a>
                                {i < saved.length - 1 ? ', ' : ''}
                            </span>
                        ))}
                    </Alert>
                )}
                {tableError && (
                    <Alert variant="destructive" className="mb-3">
                        {tableError}
                    </Alert>
                )}

                <div className="mb-1 hidden grid-cols-12 gap-2 px-2 text-sm font-semibold text-muted-foreground lg:grid">
                    <div className="col-span-1">Nota</div>
                    <div className="col-span-2">Tanggal</div>
                    <div className="col-span-3">Pelanggan</div>
                    <div className="col-span-3">Barang</div>
                    <div className="col-span-1">Jumlah</div>
                    <div className="col-span-2">Harga satuan</div>
                </div>

                {state.rows.map((row, i) => {
                    const n = i + 1;
                    const header = headers.has(i);
                    const searched = productResults[row.key];
                    const searchReady = searched?.term === row.product_search && !syncing;
                    const invalid = (field: string) => (fieldError(row, field) ? 'border-destructive' : '');

                    return (
                        <div key={row.key} className="mb-2 grid grid-cols-12 items-start gap-2 rounded-md border bg-card p-2" data-bulk-row>
                            <div className="col-span-4 lg:col-span-1">
                                <span className="text-xs text-muted-foreground lg:hidden">Nota</span>
                                <Input
                                    aria-label={`Nota baris ${n}`}
                                    inputMode="numeric"
                                    autoComplete="off"
                                    className={invalid('nota')}
                                    value={row.nota}
                                    onChange={(e) => updateRows((rows) => changeNota(rows, i, e.target.value))}
                                    onBlur={() => updateRows((rows) => rows, true)}
                                />
                                {fieldError(row, 'nota') && <p className="text-xs text-destructive">{fieldError(row, 'nota')}</p>}
                                <Button type="button" variant="link" size="sm" className="h-auto px-0 text-destructive" onClick={() => updateRows((rows) => removeRow({ ...stateRef.current, rows }, i), true)}>
                                    Hapus
                                </Button>
                            </div>

                            {header ? (
                                <>
                                    <div className="col-span-8 lg:col-span-2">
                                        <span className="text-xs text-muted-foreground lg:hidden">Tanggal</span>
                                        <Input
                                            type="date"
                                            aria-label={`Tanggal baris ${n}`}
                                            max={today}
                                            className={invalid('date')}
                                            value={row.date}
                                            onChange={(e) => setRow(i, { date: e.target.value }, true)}
                                        />
                                        {fieldError(row, 'date') && <p className="text-xs text-destructive">{fieldError(row, 'date')}</p>}
                                    </div>
                                    <div className="col-span-12 lg:col-span-3">
                                        <span className="text-xs text-muted-foreground lg:hidden">Pelanggan</span>
                                        {row.customer_uuid !== null ? (
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-sm">{row.customer_label}</span>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => setRow(i, { customer_uuid: null, customer_label: '', customer_search: '', sale_type: 'retail' }, true)}
                                                >
                                                    Ganti
                                                </Button>
                                            </div>
                                        ) : (
                                            <>
                                                <Input
                                                    aria-label={`Pelanggan baris ${n}`}
                                                    placeholder="Pembeli umum"
                                                    autoComplete="off"
                                                    className={invalid('customer_search')}
                                                    value={row.customer_search}
                                                    onChange={(e) => setRow(i, { customer_search: e.target.value })}
                                                />
                                                {fieldError(row, 'customer_search') && <p className="text-xs text-destructive">{fieldError(row, 'customer_search')}</p>}
                                                {row.customer_search.trim() !== '' && (customerResults[row.key] ?? []).length > 0 && (
                                                    <div className="mt-1 divide-y rounded-md border">
                                                        {customerResults[row.key].map((customer) => (
                                                            <button
                                                                key={customer.uuid}
                                                                type="button"
                                                                className="block w-full px-2 py-1 text-left text-sm hover:bg-accent"
                                                                onClick={() => pickCustomer(i, customer)}
                                                            >
                                                                {customerDisplayName(customer)}
                                                                {customer.phone && <span className="text-muted-foreground"> ({customer.phone})</span>}
                                                            </button>
                                                        ))}
                                                    </div>
                                                )}
                                            </>
                                        )}
                                        <div className="mt-1 grid grid-cols-2 gap-1">
                                            <NativeSelect
                                                aria-label={`Jenis penjualan baris ${n}`}
                                                className={cn('h-8 text-sm', invalid('sale_type'))}
                                                value={row.sale_type}
                                                onChange={(e) => setRow(i, { sale_type: e.target.value as BulkRow['sale_type'] })}
                                            >
                                                {SALE_TYPES.map((option) => (
                                                    <option key={option.value} value={option.value}>
                                                        {option.label}
                                                    </option>
                                                ))}
                                            </NativeSelect>
                                            <NativeSelect
                                                aria-label={`Status bayar baris ${n}`}
                                                className={cn('h-8 text-sm', invalid('payment_status'))}
                                                value={row.payment_status}
                                                onChange={(e) => setRow(i, { payment_status: e.target.value as BulkPaymentStatus })}
                                            >
                                                {PAYMENT_STATUSES.map((option) => (
                                                    <option key={option.value} value={option.value}>
                                                        {option.label}
                                                    </option>
                                                ))}
                                            </NativeSelect>
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <div className="col-span-8 py-2 text-sm text-muted-foreground lg:col-span-5">Ikut nota {row.nota}</div>
                            )}

                            <div className="col-span-12 lg:col-span-3">
                                <span className="text-xs text-muted-foreground lg:hidden">Barang</span>
                                {row.product_uuid !== null ? (
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-sm font-semibold">
                                            {row.name} <span className="font-normal text-muted-foreground">({row.unit})</span>
                                        </span>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setRow(i, { product_uuid: null, name: '', unit: '', unit_price: '', reference_price: null })}
                                        >
                                            Ganti
                                        </Button>
                                    </div>
                                ) : (
                                    <>
                                        <Input
                                            aria-label={`Barang baris ${n}`}
                                            placeholder="Ketik nama barang"
                                            autoComplete="off"
                                            className={invalid('product_search')}
                                            value={row.product_search}
                                            onChange={(e) => typeProduct(i, e.target.value)}
                                        />
                                        {fieldError(row, 'product_search') && <p className="text-xs text-destructive">{fieldError(row, 'product_search')}</p>}
                                        {row.product_search.trim() !== '' && searchReady && searched.items.length > 0 && (
                                            <ProductResults results={searched.items} onPick={(product) => void pickProduct(i, product)} />
                                        )}
                                    </>
                                )}
                            </div>

                            <div className="col-span-4 lg:col-span-1">
                                <span className="text-xs text-muted-foreground lg:hidden">Jumlah</span>
                                <ClearDefaultInput
                                    aria-label={`Jumlah baris ${n}`}
                                    defaultValue="1"
                                    inputMode={config.decimal_units.includes(row.unit) ? 'decimal' : 'numeric'}
                                    autoComplete="off"
                                    className={invalid('quantity')}
                                    value={row.quantity}
                                    onValueChange={(value) => setRow(i, { quantity: value })}
                                />
                                {fieldError(row, 'quantity') && <p className="text-xs text-destructive">{fieldError(row, 'quantity')}</p>}
                            </div>

                            <div className="col-span-8 lg:col-span-2">
                                <span className="text-xs text-muted-foreground lg:hidden">Harga satuan</span>
                                <RupiahInput
                                    aria-label={`Harga baris ${n}`}
                                    className={invalid('unit_price')}
                                    value={row.unit_price}
                                    onValueChange={(value) => setRow(i, { unit_price: value })}
                                />
                                {fieldError(row, 'unit_price') && <p className="text-xs text-destructive">{fieldError(row, 'unit_price')}</p>}
                                <p className="text-xs text-muted-foreground">Subtotal: {rupiah(rowSubtotal(row))}</p>
                            </div>
                        </div>
                    );
                })}

                <div className="mb-3 flex flex-wrap gap-2">
                    <Button type="button" variant="outline" disabled={state.rows.length >= MAX_ROWS} onClick={() => updateRows((rows) => addNota({ ...stateRef.current, rows }))}>
                        + Nota baru
                    </Button>
                </div>
                {state.rows.length >= MAX_ROWS && <p className="text-sm text-muted-foreground">Maksimal {MAX_ROWS} baris sekali simpan.</p>}

                <div className="sticky bottom-0 z-10 -mx-3 border-t bg-background p-3">
                    <div className="mb-2 flex items-center justify-between">
                        <span>
                            {notaCount(state.rows)} nota, {filledRowCount(state.rows)} baris
                        </span>
                        <strong>{rupiah(total(state.rows))}</strong>
                    </div>
                    <div className="flex gap-2">
                        <Button type="button" variant="outline" className="flex-1" disabled={saving} onClick={() => void storeDraft()}>
                            Simpan draf
                        </Button>
                        <Button type="submit" className="flex-1" disabled={saving}>
                            Simpan semua
                        </Button>
                    </div>
                </div>
            </form>
        </AppLayout>
    );
}
```

### 5. Hapus Livewire BulkTransactionForm

Hapus empat file di bagian "Yang dihapus", lalu folder yang menjadi kosong.

### 6. README proyek

Perbarui `README.md` di akar proyek: pada baris `Status`, ganti `Tugas 01 sampai 55` menjadi `Tugas 01 sampai 56`.

## Tes yang wajib ada

### Tes lama yang dihapus

Hapus dua file dan semua method yang disebut di atas.

### Tes lama yang diubah

Di `tests/Feature/BulkTransactionTest.php`, ganti:

```php
use App\Livewire\BulkTransactionForm;
```

dengan:

```php

```

Masih di file itu, ganti:

```php
use Livewire\Livewire;
```

dengan:

```php

```

Di `tests/Feature/SaleTypeTest.php`, ganti:

```php
use App\Livewire\BulkTransactionForm;
```

dengan:

```php

```

Masih di file itu, ganti:

```php
use Livewire\Livewire;
```

dengan:

```php

```

Di `tests/Feature/SingleChannelTest.php`, ganti:

```php
use App\Livewire\BulkTransactionForm;
```

dengan:

```php

```

Masih di file itu, ganti:

```php
use Livewire\Livewire;
```

dengan:

```php

```

Masih di file itu, ganti:

```php
        // Form transaksi React (sejak tugas 55) tidak punya pilihan saluran (diperiksa di tes e2e satu-saluran.spec.js).
        Livewire::test(BulkTransactionForm::class)->assertDontSee('Saluran');
```

dengan:

```php
        // Form transaksi dan input transaksi terlewat React (sejak tugas 55 dan 56) tidak punya pilihan saluran
        // (diperiksa di tes e2e satu-saluran.spec.js).
```

Di `tests/Feature/InertiaSetupTest.php`, ganti:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
```

dengan:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
```

Masih di file itu, ganti:

```php
        // Halaman input transaksi terlewat masih Blade (sampai tugas 56): kunjungan Inertia dijawab
        // halaman React "full-reload" yang memuat ulang alamat itu secara penuh.
        $version = app(\App\Http\Middleware\HandleInertiaRequests::class)->version(request());

        $this->actingAs($user)
            ->get('/transactions/bulk?x=1', ['X-Inertia' => 'true', 'X-Inertia-Version' => $version, 'X-Requested-With' => 'XMLHttpRequest'])
            ->assertOk()
            ->assertHeader('X-Inertia', 'true')
            ->assertJsonPath('component', 'full-reload')
            ->assertJsonPath('props.url', url('/transactions/bulk?x=1'));
```

dengan:

```php
        // Sejak tugas 56 tidak ada lagi halaman Blade, jadi tes ini memakai rute HTML biasa buatan tes.
        // Kunjungan Inertia ke halaman HTML dijawab halaman React "full-reload" yang memuat ulang alamat itu.
        Route::middleware('web')->get('/tes-html', fn () => response('<!DOCTYPE html><html lang="id"></html>'));
        $version = app(\App\Http\Middleware\HandleInertiaRequests::class)->version(request());

        $this->actingAs($user)
            ->get('/tes-html?x=1', ['X-Inertia' => 'true', 'X-Inertia-Version' => $version, 'X-Requested-With' => 'XMLHttpRequest'])
            ->assertOk()
            ->assertHeader('X-Inertia', 'true')
            ->assertJsonPath('component', 'full-reload')
            ->assertJsonPath('props.url', url('/tes-html?x=1'));
```

Masih di file itu, ganti:

```php
        $this->actingAs(User::factory()->create())
            ->get('/transactions/bulk')
            ->assertOk()
            ->assertSee('<html lang="id">', false);
```

dengan:

```php
        Route::middleware('web')->get('/tes-html', fn () => response('<!DOCTYPE html><html lang="id"></html>'));

        $this->actingAs(User::factory()->create())
            ->get('/tes-html')
            ->assertOk()
            ->assertSee('<html lang="id">', false);
```

Di `tests/Feature/ReactPagesCheckTest.php`, ganti:

```php
// Tugas 50: pemeriksaan akhir tahap migrasi halaman. Semua halaman GET sudah React,
// kecuali input transaksi terlewat (Livewire) yang dipindah di tugas 56. Form transaksi React sejak tugas 55.
```

dengan:

```php
// Tugas 50: pemeriksaan akhir tahap migrasi halaman. Sejak tugas 56 semua halaman GET adalah React.
```

Masih di file itu, ganti:

```php
            '/transactions/create', "/transactions/{$transaction->id}/edit",
        ];
```

dengan:

```php
            '/transactions/create', "/transactions/{$transaction->id}/edit", '/transactions/bulk',
        ];
```

Masih di file itu, ganti:

```php
        foreach (['/transactions/bulk'] as $url) {
            $this->get($url)->assertOk()->assertDontSee('data-page="app"', false)->assertSee('wire:', false);
        }
```

dengan:

```php

```

Di `tests/Feature/ReactPagesCheckTest.php`, ganti:

```php
        $this->assertSame(['inertia.blade.php', 'layouts', 'livewire', 'transactions'], collect(scandir(resource_path('views')))
```

dengan:

```php
        // Sejak tugas 56 view Livewire dan transaksi Blade sudah dihapus. layouts/app.blade.php dihapus di tugas 59.
        $this->assertSame(['inertia.blade.php', 'layouts'], collect(scandir(resource_path('views')))
```

### Tes baru

Buat `tests/js/bulk-form.test.ts` dengan isi persis ini:

```ts
import { beforeEach, describe, expect, it } from 'vitest';
import { LocalDatabase } from '@/lib/db';
import {
    addNota,
    changeDefaultPaymentStatus,
    changeNota,
    draftRows,
    ensureTrailingRow,
    errorTarget,
    filledRowCount,
    freshState,
    headerIndexFor,
    isHeader,
    MAX_ROWS,
    newRow,
    notaCount,
    notaGroups,
    notaOperationData,
    removeRow,
    total,
    transactedAtFor,
    validateNota,
    type BulkRow,
    type BulkState,
} from '@/lib/bulk-form';
import { discardDraft, loadDraft, mergePrices, referencePrice, refreshPrices, saveDraft, submitBulk } from '@/lib/bulk-save';

// Tugas 56: input transaksi terlewat. Menggantikan tes Livewire BulkTransactionForm
// (BulkTransactionTest, BulkTransactionDraftTest, dan bagian bulk AutoRowTest).

const NOW = new Date('2026-12-05T09:30:00');
const filled = (values: Partial<BulkRow>): BulkRow => newRow({ product_uuid: 'gula', name: 'GULA PASIR', unit: 'kg', unit_price: '18.000', ...values });
const state = (rows: BulkRow[], defaultPaymentStatus: 'paid' | 'unpaid' = 'paid'): BulkState => ({ defaultPaymentStatus, rows });

describe('tabel nota', () => {
    it('tabel baru: satu baris nota 1 bertanggal kemarin', () => {
        const fresh = freshState(NOW);
        expect(fresh.rows).toHaveLength(1);
        expect(fresh.rows[0]).toMatchObject({ nota: '1', date: '2026-12-04', payment_status: 'paid' });
    });

    it('baris kosong baru ikut nota terakhir dan menyalin data kepala', () => {
        const header = filled({ nota: '1', date: '2026-12-01', customer_uuid: 'c1', customer_label: 'BU SARI', sale_type: 'wholesale', payment_status: 'unpaid' });
        const rows = ensureTrailingRow(state([header]));
        expect(rows).toHaveLength(2);
        expect(rows[1]).toMatchObject({ nota: '1', date: '2026-12-01', customer_uuid: 'c1', sale_type: 'wholesale', payment_status: 'unpaid', product_uuid: null });
        expect(isHeader(rows, 1)).toBe(false);
        expect(ensureTrailingRow(state(rows))).toHaveLength(2);
    });

    it('nota baru menggantikan baris kosong pengikut dan nomornya berlanjut', () => {
        const rows = ensureTrailingRow(state([filled({ nota: '1', date: '2026-12-01' })]));
        const next = addNota(state(rows));
        expect(next).toHaveLength(2);
        expect(next[1]).toMatchObject({ nota: '2', date: '2026-12-01', customer_uuid: null });
        expect(isHeader(next, 1)).toBe(true);
    });

    it('baris tidak pernah lebih dari batas', () => {
        const many = Array.from({ length: MAX_ROWS }, () => filled({}));
        expect(addNota(state(many))).toHaveLength(MAX_ROWS);
        expect(ensureTrailingRow(state(many))).toHaveLength(MAX_ROWS);
    });

    it('menghapus baris kepala mewariskan data kepala ke baris berikutnya; tabel tidak pernah kosong', () => {
        const rows = [filled({ key: 'a', nota: '1', date: '2026-12-01', customer_uuid: 'c1' }), filled({ key: 'b', nota: '1', date: '' })];
        const left = removeRow(state(rows), 0, NOW);
        expect(left[0]).toMatchObject({ key: 'b', date: '2026-12-01', customer_uuid: 'c1' });

        expect(removeRow(state([filled({})]), 0, NOW)).toHaveLength(1);
    });

    it('mengganti nomor nota kepala mewariskan datanya lebih dulu', () => {
        const rows = [filled({ key: 'a', nota: '1', date: '2026-12-01' }), filled({ key: 'b', nota: '1', date: '' })];
        const changed = changeNota(rows, 0, '2');
        expect(changed[1].date).toBe('2026-12-01');
        expect(headerIndexFor(changed, 1)).toBe(1);
    });

    it('status bayar bawaan mengubah nota yang belum diubah sendiri', () => {
        const rows = [filled({ key: 'a', payment_status: 'paid' }), filled({ key: 'b', nota: '2', payment_status: 'unpaid' })];
        const next = changeDefaultPaymentStatus(state(rows, 'paid'), 'unpaid');
        expect(next.defaultPaymentStatus).toBe('unpaid');
        expect(next.rows.map((r) => r.payment_status)).toEqual(['unpaid', 'unpaid']);
    });

    it('hitungan nota, baris, total, dan kelompok nota', () => {
        const rows = [filled({ nota: '1', quantity: '2' }), filled({ nota: '1', unit_price: '2.500' }), filled({ nota: '2' }), newRow({ nota: '2' })];
        expect(notaCount(rows)).toBe(2);
        expect(filledRowCount(rows)).toBe(3);
        expect(total(rows)).toBe(56500);
        expect(notaGroups(rows).map((group) => group.length)).toEqual([2, 1]);
        expect(draftRows(rows)).toHaveLength(3);
    });
});

describe('validasi dan isian operasi', () => {
    it('hari ini memakai jam sekarang, tanggal lain jam 12:00', () => {
        expect(transactedAtFor('2026-12-05', NOW)).toBe(NOW);
        expect(transactedAtFor('2026-12-03', NOW)?.getHours()).toBe(12);
        expect(transactedAtFor('2026-02-30', NOW)).toBeNull();
        expect(transactedAtFor('', NOW)).toBeNull();
    });

    it('nota salah: nomor, tanggal, barang, harga, dan masa depan', () => {
        const header = filled({ key: 'h', nota: 'x', date: '' });
        const noProduct = newRow({ key: 'p', product_search: 'tidak dipilih' });
        const noPrice = filled({ key: 'q', unit_price: '' });
        expect(validateNota([header, noProduct, noPrice], ['kg'], NOW)).toEqual({
            h: { nota: 'Nomor nota harus angka 1 atau lebih.', date: 'Isi tanggal transaksi.' },
            p: { product_search: 'Pilih barang dari daftar.' },
            q: { unit_price: 'Kolom harga satuan wajib diisi.' },
        });
        expect(validateNota([filled({ key: 'f', date: '2026-12-06' })], ['kg'], NOW)).toEqual({ f: { date: 'Tanggal transaksi tidak boleh di masa depan.' } });
        expect(validateNota([filled({ key: 'k', date: '2026-12-04', unit: 'pcs', quantity: '1,5' })], ['kg'], NOW)).toEqual({
            k: { quantity: 'Jumlah untuk satuan pcs harus bilangan bulat.' },
        });
    });

    it('isian operasi memakai data kepala nota', () => {
        const rows = [filled({ date: '2026-12-03', customer_uuid: 'c1', payment_status: 'unpaid', sale_type: 'wholesale', quantity: '1,5' })];
        expect(notaOperationData(rows, NOW)).toEqual({
            transacted_at: new Date('2026-12-03T12:00:00').toISOString(),
            sale_type: 'wholesale',
            payment_status: 'unpaid',
            paid_amount: null,
            note: null,
            customer: { uuid: 'c1' },
            items: [{ product_uuid: 'gula', quantity: '1.5', unit_price: 18000, discount: 0 }],
        });
    });

    it('galat dari server diarahkan ke baris dan kolomnya', () => {
        const rows = [filled({ key: 'a' }), filled({ key: 'b' })];
        expect(errorTarget('items.1.quantity', rows)).toEqual(['b', 'quantity']);
        expect(errorTarget('items.0.product_id', rows)).toEqual(['a', 'product_search']);
        expect(errorTarget('items.0.discount', rows)).toEqual(['a', 'unit_price']);
        expect(errorTarget('transacted_at', rows)).toEqual(['a', 'date']);
        expect(errorTarget('customer.id', rows)).toEqual(['a', 'customer_search']);
        expect(errorTarget('lain', rows)).toEqual(['a', 'nota']);
    });
});

describe('database lokal', () => {
    let db: LocalDatabase;
    let counter = 0;

    beforeEach(async () => {
        db = new LocalDatabase(`tes-bulk-${++counter}`);
        await db.open();
        // Harga gula: 15.000 sejak 30 hari lalu, 18.000 sejak 2 hari lalu (sama dengan BulkTransactionTest).
        await db.productPrices.bulkPut([
            { key: 's:1', id: 1, product_uuid: 'gula', sell_price: 15000, cost_price: null, effective_from: '2026-11-05T09:30:00', note: null },
            { key: 's:2', id: 2, product_uuid: 'gula', sell_price: 18000, cost_price: null, effective_from: '2026-12-03T09:30:00', note: null },
        ]);
    });

    it('harga acuan pada tanggal nota, harga pelanggan lebih dulu', async () => {
        expect(await referencePrice(db, 'gula', newRow({ date: '2026-12-01' }), NOW)).toBe(15000);
        expect(await referencePrice(db, 'gula', newRow({ date: '2026-12-04' }), NOW)).toBe(18000);
        expect(await referencePrice(db, 'gula', newRow({ date: '2026-10-01' }), NOW)).toBe(15000);

        await db.customerPrices.put({ key: 's:9', id: 9, customer_uuid: 'c1', product_uuid: 'gula', sell_price: 14000, effective_from: '2026-11-20T00:00:00', note: null });
        expect(await referencePrice(db, 'gula', newRow({ date: '2026-12-01', customer_uuid: 'c1' }), NOW)).toBe(14000);
        expect(await referencePrice(db, 'gula', newRow({ date: '2026-11-10', customer_uuid: 'c1' }), NOW)).toBe(15000);
    });

    it('harga ketikan tidak berubah saat tanggal berubah; harga bawaan mengikuti', async () => {
        const auto = filled({ key: 'a', date: '2026-12-01', unit_price: '', reference_price: null });
        const [filledAuto] = await refreshPrices(db, [auto], NOW);
        expect(filledAuto).toMatchObject({ unit_price: '15.000', reference_price: 15000 });

        const [moved] = await refreshPrices(db, [{ ...filledAuto, date: '2026-12-04' }], NOW);
        expect(moved.unit_price).toBe('18.000');

        const [typed] = await refreshPrices(db, [{ ...filledAuto, unit_price: '16.000', date: '2026-12-04' }], NOW);
        expect(typed.unit_price).toBe('16.000');

        // Pengguna mengetik harga selama harga dihitung: ketikannya tidak ditimpa.
        expect(mergePrices([{ ...filledAuto, unit_price: '9.000' }], [moved])[0].unit_price).toBe('9.000');
    });

    it('draf disimpan, dimuat, dan dibuang di perangkat', async () => {
        const draftState = state([filled({ quantity: '3' })], 'unpaid');
        await saveDraft(db, draftState, NOW);
        expect(await loadDraft(db)).toEqual({ saved_at: NOW.toISOString(), state: draftState });

        await discardDraft(db);
        expect(await loadDraft(db)).toBeNull();
    });

    it('simpan semua: nota benar dikirim, nota salah tetap; offline menunggu', async () => {
        const good = filled({ key: 'g', nota: '1', date: '2026-12-04' });
        const bad = newRow({ key: 'b', nota: '2', date: '2026-12-04', product_search: 'tidak dipilih' });

        const offline = await submitBulk(db, { syncNow: async () => undefined }, state([good, bad, newRow()]), ['kg'], false, NOW);
        expect(offline).toMatchObject({ saved: [], queued: 1, failedKeys: ['b'], errors: { b: { product_search: 'Pilih barang dari daftar.' } } });
        const [op] = await db.outbox.toArray();
        expect(op.payload).toMatchObject({ input_source: 'bulk', status: 'confirmed' });
        expect(await db.transactions.count()).toBe(1);
    });

    it('simpan semua online: nomor dari server, nota yang ditolak server tetap di layar', async () => {
        const first = filled({ key: 'a', nota: '1', date: '2026-12-04' });
        const second = filled({ key: 'b', nota: '2', date: '2026-12-04', quantity: '2' });
        const engine = {
            syncNow: async () => {
                const ops = await db.outbox.orderBy('seq').toArray();
                await db.outbox.clear();
                await db.transactions.update(ops[0].entity_uuid, { id: 11, number: 'TRX-20261204-001' });
                await db.problems.add({
                    op_id: ops[1].id, type: 'transaction.create', status: 'rejected', message: 'Jumlah salah.',
                    errors: { 'items.0.quantity': ['Jumlah salah.'] }, payload: ops[1].payload, created_at: new Date().toISOString(),
                });
            },
        };

        const result = await submitBulk(db, engine, state([first, second]), ['kg'], true, new Date());

        expect(result.saved).toEqual([{ id: 11, number: 'TRX-20261204-001' }]);
        expect(result.failedKeys).toEqual(['b']);
        expect(result.errors).toEqual({ b: { quantity: 'Jumlah salah.' } });
        expect(await db.transactions.count()).toBe(1);
        expect(await db.problems.count()).toBe(0);
    });
});
```

Buat `tests/Feature/BulkPageTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Models\BulkTransactionDraft;
use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\Transaction;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 56: input transaksi terlewat sebagai halaman React, disimpan lewat /sync/push.
class BulkPageTest extends TestCase
{
    use RefreshDatabase;

    private Product $gula;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow(Carbon::parse('2026-12-05 09:30:00'));
        $this->actingAs(User::factory()->create());

        $this->gula = Product::factory()->create(['name' => 'GULA PASIR', 'unit' => 'kg']);
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 15000, 'effective_from' => now()->subDays(30)]);
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 18000, 'effective_from' => now()->subDays(2)]);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_page_is_react_without_legacy_draft(): void
    {
        $this->get('/transactions/bulk')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('transactions/bulk')
            ->where('legacyDraft', null));
    }

    public function test_old_server_draft_is_sent_with_uuids(): void
    {
        $customer = Customer::factory()->create();
        BulkTransactionDraft::replaceWith([
            ['nota' => '1', 'date' => '2026-12-01', 'customer_id' => $customer->id, 'customer_label' => 'BU SARI', 'customer_search' => '',
                'sale_type' => 'wholesale', 'payment_status' => 'unpaid', 'product_search' => '', 'product_id' => $this->gula->id,
                'name' => 'GULA PASIR', 'unit' => 'kg', 'quantity' => '3', 'unit_price' => '15.000', 'reference_price' => 15000],
            ['nota' => '1', 'date' => '', 'customer_id' => 999, 'customer_label' => 'HILANG', 'product_id' => 999, 'name' => 'HILANG', 'unit' => 'pcs'],
        ], 'unpaid');

        $this->get('/transactions/bulk')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('legacyDraft.state.defaultPaymentStatus', 'unpaid')
            ->where('legacyDraft.state.rows.0.product_uuid', $this->gula->uuid)
            ->where('legacyDraft.state.rows.0.customer_uuid', $customer->uuid)
            ->where('legacyDraft.state.rows.0.customer_label', 'BU SARI')
            ->where('legacyDraft.state.rows.0.sale_type', 'wholesale')
            ->where('legacyDraft.state.rows.0.quantity', '3')
            ->where('legacyDraft.state.rows.1.product_uuid', null)
            ->where('legacyDraft.state.rows.1.customer_uuid', null)
            ->where('legacyDraft.state.rows.1.customer_label', ''));
    }

    public function test_bulk_nota_from_device_uses_prices_on_that_date_without_new_price_history(): void
    {
        $result = $this->postJson('/sync/push', ['operations' => [[
            'id' => (string) Str::uuid(),
            'type' => 'transaction.create',
            'payload' => [
                'uuid' => (string) Str::uuid(),
                'status' => 'confirmed',
                'input_source' => 'bulk',
                'data' => [
                    'transacted_at' => Carbon::parse('2026-12-01 12:00')->toIso8601String(),
                    'sale_type' => 'retail',
                    'payment_status' => 'paid',
                    'customer' => null,
                    'items' => [['product_uuid' => $this->gula->uuid, 'quantity' => '2', 'unit_price' => 14000, 'discount' => 0]],
                ],
            ],
        ]]])->assertOk()->json('results.0');

        $this->assertSame('applied', $result['status']);
        $transaction = Transaction::with('items')->sole();
        $this->assertSame('bulk', $transaction->input_source);
        $this->assertSame(15000, $transaction->items->first()->list_price);
        $this->assertSame(28000, $transaction->total);
        $this->assertSame(2, $this->gula->prices()->count());
    }

    public function test_livewire_is_no_longer_used_by_any_page(): void
    {
        $this->assertDirectoryDoesNotExist(app_path('Livewire'));
        $this->assertDirectoryDoesNotExist(resource_path('views/livewire'));
        $this->assertDirectoryDoesNotExist(resource_path('views/transactions'));
    }
}
```

Buat `tests/e2e/input-terlewat-offline.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

// Tugas 56: input transaksi terlewat menyimpan ke database lokal dulu; saat offline nota menunggu di perangkat.
test('input transaksi terlewat saat offline lalu terkirim saat online', async ({ page, context }) => {
    const suffix = Date.now();
    const name = `Bulk Offline ${suffix}`;

    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await page.getByLabel('Satuan').selectOption('pcs');
    await page.getByLabel('Harga jual').fill('4000');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
    await page.goto('/transactions/bulk');
    await expect(page.locator('[data-sync-status="idle"]')).toBeVisible();

    await context.setOffline(true);
    await page.getByLabel('Barang baris 1').fill(String(suffix));
    await page.getByRole('button', { name: new RegExp(name, 'i') }).click();
    await expect(page.getByLabel('Harga baris 1')).toHaveValue('4.000');
    await page.getByLabel('Jumlah baris 1').fill('5');
    await page.getByLabel('Status bayar baris 1').selectOption('unpaid');
    await page.getByRole('button', { name: 'Simpan semua' }).click();

    await expect(page.getByText('1 nota tersimpan di HP. Nomor transaksi dibuat saat terhubung ke internet.')).toBeVisible();
    await expect(page.getByLabel('Barang baris 1')).toHaveValue('');
    await expect(page.locator('[data-sync-status]')).toContainText('1 menunggu dikirim');

    await context.setOffline(false);
    await page.locator('[data-sync-status]').click();
    await expect(page.locator('[data-sync-status="idle"]')).toContainText('Tersinkron');

    await page.goto('/transactions?payment_status=unpaid');
    await expect(page.locator('[data-transaction-row]').filter({ hasText: 'Rp20.000' }).first()).toBeVisible();
});
```

## Kriteria selesai

- [ ] `npm run typecheck` berhasil.
- [ ] `npm run test:unit` lulus: 61 tes (bertambah 17).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua: 349 tes.
- [ ] `npm run test:e2e` lulus semua: 67 tes (bertambah 1). `input-transaksi-terlewat.spec.js`, `draf-input-terlewat.spec.js`, dan `baris-otomatis.spec.js` lulus tanpa diubah.
- [ ] Folder `app/Livewire`, `resources/views/livewire`, dan `resources/views/transactions` sudah tidak ada.
- [ ] `README.md` proyek sudah diperbarui.

## Jangan lakukan

- Jangan membuat barang atau pelanggan baru dari halaman ini (aturan 18).
- Jangan menyimpan draf ke server. Draf hanya di perangkat.
- Jangan menggabungkan semua nota dalam satu operasi. Satu nota satu operasi.
- Jangan mencopot paket Livewire di tugas ini.
- Jangan menghapus atau melemahkan tes selain yang disebut di atas.
