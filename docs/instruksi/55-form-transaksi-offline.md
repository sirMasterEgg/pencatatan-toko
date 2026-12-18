# Tugas 55: Form Transaksi React yang Bekerja Offline

Baca dulu: `00-aturan-umum.md`, lalu `00b-aturan-react-offline.md`
Prasyarat: tugas 01 sampai 54 selesai.

## Tujuan

Form transaksi baru (`/transactions/create`) dan ubah transaksi / draf (`/transactions/{transaction}/edit`) dipindah dari Livewire (`TransactionForm`) ke React, dan menjadi **offline-first**:

1. Form membaca barang, harga, dan pelanggan dari database lokal (tugas 53 dan 54).
2. Saat disimpan, transaksi **selalu** ditulis dulu ke database lokal dan dicatat di outbox.
3. Jika online, form langsung sinkron dan menunggu jawaban server:
   - diterima: pesan sukses dengan nomor dari server, lalu membuka detail transaksi (seperti dulu);
   - ditolak: perubahan lokal dibatalkan, galat tampil di kolomnya;
   - konflik (diubah dari perangkat lain atau sudah dibayar): pesan galat di atas form.
4. Jika offline (atau server tidak terjangkau): pesan "Tersimpan di HP. Nomor transaksi dibuat saat terhubung ke internet.", form kosong lagi, dan transaksi terkirim saat sinkron berikutnya.

Semua perilaku form lama tetap sama: tanggal berjalan (tugas 25), Jumlah dan Diskon kosong saat disentuh pertama kali (tugas 21), titik ribuan (tugas 13), jumlah desimal (tugas 12), cari tahan salah ketik sejak huruf pertama dan dikelompokkan per satuan (tugas 23, 27, 28), barang baru dan pelanggan baru (tugas 07, 29), harga pelanggan dan pilihan "Hanya nota ini / Jadikan harga baru / Jadikan harga pelanggan" (tugas 18), bayar sebagian (tugas 26), jenis penjualan (tugas 34), baris kosong otomatis (tugas 38), draf dan "Simpan & transaksi baru" (tugas 15, 16, 20). Teks dan label di layar sama.

Validasi di perangkat memakai pesan yang sama dengan `TransactionService::validate`, agar galat langsung tampil walaupun offline. Server tetap memvalidasi ulang.

Dua perubahan kecil perilaku:

| Hal | Dulu | Sekarang |
|---|---|---|
| Waktu otomatis | Waktu server saat simpan | Waktu perangkat saat simpan. Jika jam perangkat maju paling banyak 10 menit dari server, server memakai waktunya sendiri |
| Tombol "+ Tambah ... sebagai barang baru" dan hasil cari | Muncul bersamaan setelah server menjawab | Muncul bersamaan setelah pencarian lokal selesai dan data tidak sedang disinkronkan (sementara itu tampil "Mencari...") |

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 00, bagian 4 dan 6 | `TransactionForm` Livewire; `wire:model.live.debounce.300ms` | Komponen React `TransactionForm`; debounce 300 ms di React. Livewire hanya tersisa untuk `BulkTransactionForm` sampai tugas 56 |
| 00, bagian 6 | Semua penulisan transaksi lewat `TransactionService` | Tetap: perangkat mengirim operasi ke `/sync/push`, server menyimpannya lewat `TransactionService` |
| 00, bagian 8 aturan 17 | Waktu simpan di server | Waktu perangkat (lihat tabel di atas) |
| 20, "Simpan & transaksi baru" | Redirect ke `/transactions/create` dengan tautan "Lihat TRX-..." | Form baru tetap di halaman yang sama dengan tautan "Lihat TRX-...". Dari halaman ubah draf: membuka `/transactions/create` dengan pesan sukses |
| 53, `SyncEngine.syncNow()` | Memakai proses yang sedang berjalan | Jika sedang berjalan, satu putaran lagi dijadwalkan setelahnya, agar operasi yang baru dicatat ikut terkirim |

### Tes lama yang diubah atau dihapus

Tes Livewire untuk `TransactionForm` tidak bisa jalan lagi karena komponennya dihapus. Perilakunya kini diuji di `tests/js/transaction-form.test.ts` (Vitest), `tests/Feature/TransactionFormPageTest.php`, dan tes e2e. Pengecualian yang diizinkan:

**File dihapus seluruhnya:**

- `tests/Feature/TransactionFormTest.php`
- `tests/Feature/TransactionTimeTest.php`
- `tests/Feature/TransactionSaveAndNewTest.php`

**Method yang dihapus** (hapus seluruh method, termasuk komentar di atasnya jika ada):

| File | Method |
|---|---|
| `AutoRowTest.php` | `test_form_has_no_add_row_button`, `test_typing_in_last_row_adds_blank_row_below`, `test_clearing_search_does_not_add_row`, `test_removing_rows_keeps_one_blank_row_at_bottom`, `test_blank_bottom_row_is_ignored_on_save`, `test_blank_row_stays_after_validation_error`, `test_edit_form_has_blank_row_at_bottom` |
| `CustomerNameTest.php` | `test_transaction_form_uses_display_name` |
| `CustomerPriceTransactionTest.php` | `test_selecting_product_after_customer_uses_customer_price`, `test_selecting_customer_after_product_updates_untouched_price`, `test_selecting_customer_keeps_price_typed_for_this_note`, `test_customer_price_option_only_shown_with_customer`, `test_price_options_hidden_when_price_equals_customer_price`, `test_clearing_customer_resets_customer_price_mode`, `test_form_saves_customer_price_mode`, `test_edit_mode_loads_customer_price_for_rows` |
| `PartialPaymentTest.php` | `test_form_shows_amount_field_only_for_partial_and_computes_remaining`, `test_form_saves_partial_amount`, `test_form_shows_error_when_partial_amount_missing`, `test_edit_mode_loads_partial_amount_of_draft` |
| `ProductSearchTest.php` | `test_transaction_form_search_tolerates_typo_and_skips_inactive` |
| `SaleTypeTest.php` | `test_transaction_form_follows_customer_and_can_be_changed`, `test_edit_form_keeps_transaction_sale_type` |

**Baris yang diubah:** lihat bagian "Tes lama yang diubah" di bawah (`use App\Livewire\TransactionForm;` dibuang dari beberapa file, `FullFlowTest`, `SingleChannelTest`, `TransactionPageTest`, `TransactionDraftAndEditTest`, `ReactPagesCheckTest`, dan dua tes e2e yang memakai penanda `.list-group`).

## Yang dibuat

- `resources/js/lib/transaction-form.ts`
- `resources/js/lib/transaction-save.ts`
- `resources/js/lib/transaction-load.ts`
- `resources/js/lib/local-flash.ts`
- `resources/js/components/transaction-form.tsx`
- `resources/js/pages/transactions/create.tsx`
- `resources/js/pages/transactions/edit.tsx`
- `tests/js/transaction-form.test.ts`
- `tests/Feature/TransactionFormPageTest.php`
- `tests/e2e/transaksi-offline.spec.js`

## Yang diubah

- `app/Http/Controllers/TransactionController.php`
- `app/Http/Middleware/HandleInertiaRequests.php`
- `app/Services/SyncService.php`
- `resources/js/types/index.ts`
- `resources/js/types/local.ts`
- `resources/js/lib/sync.ts`
- `resources/js/components/flash-messages.tsx`
- tes yang disebut di atas
- `README.md` di akar proyek

## Yang dihapus

- `app/Livewire/TransactionForm.php`
- `resources/views/livewire/transaction-form.blade.php`
- `resources/views/transactions/create.blade.php`
- `resources/views/transactions/edit.blade.php`

`resources/views/livewire/_product-results.blade.php` tetap ada (dipakai `BulkTransactionForm` sampai tugas 56).

## Langkah

### 1. Server

Di `app/Http/Middleware/HandleInertiaRequests.php`, tambahkan prop bersama `shop` sehingga seluruh file menjadi:

```php
<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * View Blade pembungkus halaman React (tugas 43).
     */
    protected $rootView = 'inertia';

    /**
     * Data yang tersedia di semua halaman React lewat usePage().props.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'appName' => config('shop.name'),
            // Daftar satuan untuk form React (tugas 55). Saat offline, form memakai salinan dari /sync/pull.
            'shop' => [
                'units' => config('shop.units'),
                'decimal_units' => config('shop.decimal_units'),
            ],
            'auth' => [
                'user' => $request->user()?->only('id', 'name'),
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
        ];
    }
}
```

Di `app/Services/SyncService.php`, method `transactionData`, ganti:

```php
            'transacted_at' => isset($data['transacted_at']) ? self::deviceTime($data['transacted_at'])->format('Y-m-d H:i:s') : null,
```

dengan:

```php
            'transacted_at' => isset($data['transacted_at']) ? self::transactionTime($data['transacted_at'])->format('Y-m-d H:i:s') : null,
```

Lalu tambahkan method ini tepat di atas method `requireUuid`:

```php
    /**
     * Waktu transaksi dari perangkat (tugas 55). Jam perangkat bisa sedikit lebih cepat dari jam server:
     * jika lebih maju paling banyak 10 menit, dipakai waktu server. Lebih dari itu tetap ditolak validasi.
     */
    private static function transactionTime(string $value): Carbon
    {
        $time = self::deviceTime($value);

        return $time->isFuture() && $time->lte(now()->addMinutes(10)) ? now() : $time;
    }
```

Di `app/Http/Controllers/TransactionController.php`:

1. Tambahkan `use App\Services\SyncService;` di atas `use App\Services\TransactionService;`.
2. Ganti method `create` dan `edit` sehingga menjadi persis seperti ini (method `bulk` masih mengembalikan view Livewire):

```php
    public function create(): Response
    {
        // Form transaksi React yang menyimpan ke database lokal lalu sinkron (tugas 55).
        return Inertia::render('transactions/create');
    }
```

```php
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
```

### 2. Tipe dan mesin sinkron

Ganti seluruh isi `resources/js/types/index.ts` dengan (yang baru: `shop` di `SharedProps`):

```ts
// Tipe data bersama halaman React (tugas 43).

export type SharedProps = {
    appName: string;
    shop?: { units: string[]; decimal_units: string[] }; // tidak ada di cangkang halaman offline
    auth: { user: { id: number; name: string } | null };
    flash: { success: string | null; error: string | null };
    errors: Record<string, string>;
};

/** Pilihan untuk <select>: nilai yang dikirim dan label di layar. */
export type Option = { value: string; label: string };

/** Hasil paginate() Laravel yang dikirim ke React. */
export type Paginated<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    total: number;
    prev_page_url: string | null;
    next_page_url: string | null;
};

/** Ringkasan transaksi dari App\Support\Props::transactionSummary() (tugas 44). */
export type TransactionSummary = {
    id: number;
    number: string;
    total: number;
    remaining: number;
    date: string;
    time: string;
    customer_name: string | null;
    payment_status: 'paid' | 'partial' | 'unpaid';
    payment_status_label: string;
};

/** Satu baris barang terlaris dari DailyReportService (tugas 37). */
export type TopProduct = {
    product_id: number;
    name: string;
    unit: string;
    quantity: number;
    revenue: number;
};

/** Hasil App\Support\Props::dailyReport() (tugas 44). */
export type DailyReport = {
    date: string;
    date_label: string;
    revenue: number;
    transaction_count: number;
    average: number;
    unpaid_total: number;
    unpaid_count: number;
    cancelled_count: number;
    new_products_count: number;
    top_products_retail: TopProduct[];
    top_products_wholesale: TopProduct[];
    transactions: TransactionSummary[];
};

/** Hasil App\Support\Props::outstanding() (tugas 44). */
export type Outstanding = {
    count: number;
    total: number;
    transactions: TransactionSummary[];
};

/** Satu baris daftar barang dari App\Support\Props::productRow() (tugas 45). */
export type ProductRow = {
    id: number;
    name: string;
    unit: string;
    status: 'active' | 'needs_review' | 'merged' | 'inactive';
    status_label: string;
    sell_price: number | null;
    tags: string[];
    sold_quantity: number | null;
};

/** Barang dari App\Support\Props::product() (tugas 46). */
export type Product = {
    id: number;
    name: string;
    unit: string;
    code: string | null;
    status: 'active' | 'needs_review' | 'merged' | 'inactive';
    status_label: string;
    tags: string[];
    sell_price: number | null;
    cost_price: number | null;
};

/** Pelanggan dari App\Support\Props::customer() (tugas 48). */
export type Customer = {
    id: number;
    name: string;
    display_name: string;
    phone: string | null;
    address: string | null;
    note: string | null;
    sale_type: 'retail' | 'wholesale';
    sale_type_label: string;
};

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

Ganti seluruh isi `resources/js/types/local.ts` dengan (yang baru: `errors` di `SyncProblem`):

```ts
// Bentuk data di database lokal perangkat (tugas 53). Sama dengan data dari /sync/pull (SyncService di server),
// ditambah kunci lokal untuk baris yang belum tersinkron.

export type LocalProduct = {
    uuid: string;
    id: number | null; // null jika dibuat di perangkat dan belum tersinkron
    name: string;
    unit: string;
    code: string | null;
    status: 'active' | 'needs_review' | 'merged' | 'inactive';
    tags: string[];
    version: number;
    created_at: string | null;
};

export type LocalProductPrice = {
    key: string; // "s:<id server>" atau "l:<id operasi>" untuk harga yang belum tersinkron
    id: number | null;
    product_uuid: string;
    sell_price: number;
    cost_price: number | null;
    effective_from: string; // ISO 8601
    note: string | null;
};

export type LocalCustomer = {
    uuid: string;
    id: number | null;
    name: string;
    phone: string | null;
    address: string | null;
    note: string | null;
    sale_type: 'retail' | 'wholesale';
    version: number;
};

export type LocalCustomerPrice = {
    key: string;
    id: number | null;
    customer_uuid: string;
    product_uuid: string;
    sell_price: number | null; // null = harga khusus dihentikan
    effective_from: string;
    note: string | null;
};

export type LocalTransactionItem = {
    product_uuid: string;
    quantity: number;
    unit: string;
    unit_price: number;
    list_price: number | null;
    customer_price: number | null;
    discount: number;
    subtotal: number;
};

export type LocalTransaction = {
    uuid: string;
    id: number | null;
    number: string | null; // null sampai tersinkron: nomor dibuat server
    transacted_at: string;
    customer_uuid: string | null;
    sale_type: 'retail' | 'wholesale';
    status: 'draft' | 'confirmed' | 'cancelled';
    payment_status: 'paid' | 'partial' | 'unpaid';
    total: number;
    paid_amount: number;
    note: string | null;
    input_source: 'form' | 'bulk';
    archived: boolean;
    version: number;
    items: LocalTransactionItem[];
};

export type OperationType =
    | 'transaction.create'
    | 'transaction.update'
    | 'transaction.delete_draft'
    | 'product.create'
    | 'product.update'
    | 'product.add_price'
    | 'customer.create'
    | 'customer.update'
    | 'customer_price.set'
    | 'customer_price.stop';

/** Perubahan yang dicatat di perangkat dan menunggu dikirim ke /sync/push. */
export type OutboxOperation = {
    seq?: number;
    id: string; // uuid operasi, dipakai server agar tidak memproses dua kali
    type: OperationType;
    entity_uuid: string; // data yang diubah operasi ini
    payload: Record<string, unknown>;
    created_at: string;
};

/** Operasi yang ditolak server atau kalah konflik, untuk ditinjau pemilik (tugas 58). */
export type SyncProblem = {
    id?: number;
    op_id: string;
    type: OperationType;
    status: 'conflict' | 'rejected';
    message: string;
    errors?: Record<string, string[]>; // galat per kolom dari server (sejak tugas 55)
    payload: Record<string, unknown>;
    created_at: string;
};

export type MetaRow = { key: string; value: string | null };
```

Ganti seluruh isi `resources/js/lib/sync.ts` dengan isi berikut. Yang berubah dari tugas 53 dan 54: `errors` di `PushResult` dan saat menyimpan ke `problems`; setelah transaksi diterima, harga lokal `l:tx:<uuid transaksi>:` dibuang; `syncNow()` menjadwalkan satu putaran lagi jika sedang berjalan:

```ts
// Sinkronisasi database lokal dengan server (tugas 53).
//
// - enqueue(): catat perubahan di outbox. Data lokal diubah oleh pemanggil (tugas 55-57).
// - SyncEngine.syncNow(): kirim outbox ke /sync/push, lalu ambil perubahan dari /sync/pull.
// - Selama sebuah data masih punya operasi di outbox, data server untuk uuid itu tidak menimpa data lokal.
// - Hasil "conflict" dan "rejected" dari server dipindah ke tabel problems untuk ditinjau (tugas 58).
import type { LocalDatabase } from '@/lib/db';
import type {
    LocalCustomer,
    LocalCustomerPrice,
    LocalProduct,
    LocalProductPrice,
    LocalTransaction,
    OperationType,
    OutboxOperation,
} from '@/types/local';

/** Transaksi yang disimpan di perangkat: 90 hari terakhir, plus yang belum lunas dan draf. Sama dengan server. */
export const RECENT_DAYS = 90;
/** Paling banyak operasi per kiriman. Sama dengan SyncService::MAX_OPERATIONS. */
export const PUSH_BATCH = 100;
/** Jeda sinkron otomatis saat online. */
export const SYNC_INTERVAL_MS = 60_000;

type ServerPrice = Omit<LocalProductPrice, 'key'> & { id: number };
type ServerCustomerPrice = Omit<LocalCustomerPrice, 'key'> & { id: number };

export type PullResponse = {
    cursor: string;
    full: boolean;
    products: LocalProduct[];
    product_prices: ServerPrice[];
    customers: LocalCustomer[];
    customer_prices: ServerCustomerPrice[];
    transactions: LocalTransaction[];
    deleted: { entity: string; uuid: string }[];
    settings?: { units: string[]; decimal_units: string[] };
};

export type PushResult = {
    id: string;
    status: 'applied' | 'conflict' | 'rejected';
    entity?: 'transactions' | 'products' | 'customers' | 'product_prices' | 'customer_prices';
    record?: Record<string, unknown> | null;
    aliases?: Record<string, string>;
    deleted?: string;
    message?: string;
    errors?: Record<string, string[]>;
};

export class SyncHttpError extends Error {
    constructor(
        public status: number,
        message: string,
    ) {
        super(message);
    }
}

export type Http = {
    get<T>(url: string): Promise<T>;
    post<T>(url: string, body: unknown): Promise<T>;
};

function readCookie(name: string): string | null {
    const match = document.cookie.split('; ').find((row) => row.startsWith(`${name}=`));

    return match ? decodeURIComponent(match.split('=').slice(1).join('=')) : null;
}

/** fetch ke server dengan sesi login dan token CSRF Laravel (cookie XSRF-TOKEN). */
export const browserHttp: Http = {
    get: (url) => request('GET', url),
    post: (url, body) => request('POST', url, body),
};

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
    let response: Response;

    try {
        response = await fetch(url, {
            method,
            credentials: 'same-origin',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
                'X-XSRF-TOKEN': readCookie('XSRF-TOKEN') ?? '',
            },
            body: body === undefined ? undefined : JSON.stringify(body),
        });
    } catch {
        throw new SyncHttpError(0, 'Tidak ada koneksi ke server.');
    }

    if (response.status === 401 || response.status === 419) {
        throw new SyncHttpError(response.status, 'Sesi berakhir. Masuk lagi untuk sinkron.');
    }

    if (!response.ok) {
        throw new SyncHttpError(response.status, `Server menolak sinkron (kode ${response.status}).`);
    }

    return (await response.json()) as T;
}

export function newId(): string {
    return crypto.randomUUID();
}

// --------------------------------------------------------------- outbox

const UPDATE_OF_CREATE: Partial<Record<OperationType, OperationType>> = {
    'transaction.update': 'transaction.create',
    'product.update': 'product.create',
    'customer.update': 'customer.create',
};

/**
 * Catat satu perubahan di outbox. Agar konflik tidak muncul karena perubahan dari perangkat ini sendiri:
 * - Ubah data yang pembuatannya belum terkirim: isian digabung ke operasi pembuatan itu.
 * - Ubah data yang perubahannya belum terkirim: isian operasi lama diganti, base_version lama tetap dipakai.
 * - Hapus draf yang pembuatannya belum terkirim: operasi pembuatan dibuang, tidak ada yang dikirim.
 */
export async function enqueue(
    db: LocalDatabase,
    type: OperationType,
    entityUuid: string,
    payload: Record<string, unknown>,
): Promise<void> {
    await db.transaction('rw', db.outbox, async () => {
        const pending = await db.outbox.where('entity_uuid').equals(entityUuid).toArray();
        const create = pending.find((op) => op.type === UPDATE_OF_CREATE[type] || (type === 'transaction.delete_draft' && op.type === 'transaction.create'));

        if (type === 'transaction.delete_draft' && create) {
            await db.outbox.where('entity_uuid').equals(entityUuid).delete();

            return;
        }

        if (create && UPDATE_OF_CREATE[type]) {
            const { base_version: _ignored, ...rest } = payload;
            await db.outbox.update(create.seq!, { payload: { ...create.payload, ...rest } });

            return;
        }

        const sameUpdate = pending.find((op) => op.type === type && type.endsWith('.update'));

        if (sameUpdate) {
            await db.outbox.update(sameUpdate.seq!, {
                payload: { ...sameUpdate.payload, ...payload, base_version: sameUpdate.payload.base_version },
            });

            return;
        }

        await db.outbox.add({ id: newId(), type, entity_uuid: entityUuid, payload, created_at: new Date().toISOString() });
    });
}

async function pendingUuids(db: LocalDatabase): Promise<Set<string>> {
    return new Set((await db.outbox.toArray()).map((op) => op.entity_uuid));
}

// ----------------------------------------------------------------- pull

function oldAndSettled(transaction: LocalTransaction, now: Date): boolean {
    const limit = new Date(now);
    limit.setDate(limit.getDate() - RECENT_DAYS);

    if (transaction.archived) {
        return true;
    }

    if (transaction.status === 'draft') {
        return false;
    }

    const settled = transaction.status === 'cancelled' || transaction.payment_status === 'paid';

    return settled && new Date(transaction.transacted_at) < limit;
}

/** Simpan hasil /sync/pull ke database lokal. */
export async function applyPull(db: LocalDatabase, data: PullResponse, now = new Date()): Promise<void> {
    const pending = await pendingUuids(db);
    const keep = <T extends { uuid: string }>(rows: T[]) => rows.filter((row) => !pending.has(row.uuid));

    await db.transaction('rw', [db.products, db.productPrices, db.customers, db.customerPrices, db.transactions], async () => {
        if (data.full) {
            // Sinkron pertama: buang salinan lama kecuali yang masih punya perubahan belum terkirim.
            await db.products.filter((row) => !pending.has(row.uuid)).delete();
            await db.customers.filter((row) => !pending.has(row.uuid)).delete();
            await db.transactions.filter((row) => !pending.has(row.uuid)).delete();
            await db.productPrices.filter((row) => row.key.startsWith('s:')).delete();
            await db.customerPrices.filter((row) => row.key.startsWith('s:')).delete();
        }

        await db.products.bulkPut(keep(data.products));
        await db.customers.bulkPut(keep(data.customers));
        await db.transactions.bulkPut(keep(data.transactions));
        await db.productPrices.bulkPut(data.product_prices.map((row) => ({ ...row, key: `s:${row.id}` })));
        await db.customerPrices.bulkPut(data.customer_prices.map((row) => ({ ...row, key: `s:${row.id}` })));

        for (const row of data.deleted) {
            if (pending.has(row.uuid)) {
                continue;
            }

            if (row.entity === 'transactions') {
                await db.transactions.delete(row.uuid);
            } else if (row.entity === 'customers') {
                await db.customers.delete(row.uuid);
            } else if (row.entity === 'products') {
                await db.products.delete(row.uuid);
            }
        }

        await db.transactions.filter((row) => !pending.has(row.uuid) && oldAndSettled(row, now)).delete();
    });

    // Daftar satuan dari config/shop.php, dipakai form offline (tugas 54).
    if (data.settings) {
        await db.meta.put({ key: 'settings', value: JSON.stringify(data.settings) });
    }
}

// ----------------------------------------------------------------- push

/** uuid perangkat diganti uuid server di semua data lokal dan di outbox (barang atau pelanggan kembar). */
async function applyAliases(db: LocalDatabase, aliases: Record<string, string>): Promise<void> {
    for (const [from, to] of Object.entries(aliases)) {
        await db.products.delete(from);
        await db.customers.delete(from);

        await db.productPrices.where('product_uuid').equals(from).modify({ product_uuid: to });
        await db.customerPrices.where('product_uuid').equals(from).modify({ product_uuid: to });
        await db.customerPrices.where('customer_uuid').equals(from).modify({ customer_uuid: to });
        await db.transactions.toCollection().modify((transaction) => {
            if (transaction.customer_uuid === from) {
                transaction.customer_uuid = to;
            }

            transaction.items.forEach((item) => {
                if (item.product_uuid === from) {
                    item.product_uuid = to;
                }
            });
        });
        await db.outbox.toCollection().modify((op) => {
            if (op.entity_uuid === from) {
                op.entity_uuid = to;
            }

            op.payload = JSON.parse(JSON.stringify(op.payload).split(from).join(to));
        });
    }
}

async function applyRecord(db: LocalDatabase, op: OutboxOperation, result: PushResult): Promise<void> {
    const record = result.record;

    if (result.deleted) {
        await db.transactions.delete(result.deleted);
    }

    if (!record) {
        return;
    }

    switch (result.entity) {
        case 'transactions':
            await db.transactions.put(record as LocalTransaction);
            // Harga yang dicatat lokal oleh form transaksi ini (tugas 55) sudah ada di server: buang salinan lokalnya.
            await db.productPrices.where('key').startsWith(`l:tx:${op.entity_uuid}:`).delete();
            await db.customerPrices.where('key').startsWith(`l:tx:${op.entity_uuid}:`).delete();
            break;
        case 'products':
            await db.products.put(record as LocalProduct);
            break;
        case 'customers':
            await db.customers.put(record as LocalCustomer);
            break;
        case 'product_prices':
            await db.productPrices.delete(`l:${op.id}`);
            await db.productPrices.put({ ...(record as ServerPrice), key: `s:${record.id}` });
            break;
        case 'customer_prices':
            await db.customerPrices.delete(`l:${op.id}`);
            await db.customerPrices.put({ ...(record as ServerCustomerPrice), key: `s:${record.id}` });
            break;
    }
}

/** Terapkan jawaban /sync/push: data dari server disimpan, operasi dibuang dari outbox. */
export async function applyPushResults(db: LocalDatabase, operations: OutboxOperation[], results: PushResult[]): Promise<void> {
    const byId = new Map(operations.map((op) => [op.id, op]));

    await db.transaction('rw', [db.products, db.productPrices, db.customers, db.customerPrices, db.transactions, db.outbox, db.problems], async () => {
        for (const result of results) {
            const op = byId.get(result.id);

            if (!op) {
                continue;
            }

            await db.outbox.delete(op.seq!);

            if (result.status === 'applied') {
                await applyAliases(db, result.aliases ?? {});
                await applyRecord(db, op, result);
            } else {
                // Konflik: data server menggantikan data lokal. Ditolak: data lokal dibiarkan.
                if (result.status === 'conflict') {
                    await applyRecord(db, op, result);
                }

                await db.problems.add({
                    op_id: op.id,
                    type: op.type,
                    status: result.status,
                    message: result.message ?? '',
                    errors: result.errors ?? {},
                    payload: op.payload,
                    created_at: new Date().toISOString(),
                });
            }
        }
    });
}

// ----------------------------------------------------------- mesin sync

export type SyncStatus = {
    state: 'idle' | 'syncing' | 'error';
    lastSyncAt: string | null; // ISO
    error: string | null;
};

type Listener = (status: SyncStatus) => void;

export class SyncEngine {
    private running: Promise<void> | null = null;
    private next: Promise<void> | null = null;
    private listeners = new Set<Listener>();
    private timer: ReturnType<typeof setInterval> | null = null;
    status: SyncStatus = { state: 'idle', lastSyncAt: null, error: null };

    constructor(
        private db: LocalDatabase,
        private http: Http = browserHttp,
    ) {}

    subscribe(listener: Listener): () => void {
        this.listeners.add(listener);

        return () => this.listeners.delete(listener);
    }

    private setStatus(status: Partial<SyncStatus>): void {
        this.status = { ...this.status, ...status };
        this.listeners.forEach((listener) => listener(this.status));
    }

    /**
     * Kirim semua outbox lalu ambil perubahan. Jika sinkron sedang berjalan, satu putaran lagi dijadwalkan
     * setelahnya (operasi yang baru dicatat mungkin belum ikut terkirim). Panggilan bersamaan memakai putaran yang sama.
     */
    syncNow(): Promise<void> {
        if (this.running) {
            this.next ??= this.running.then(() => {
                this.next = null;

                return this.syncNow();
            });

            return this.next;
        }

        this.running = this.run().finally(() => {
            this.running = null;
        });

        return this.running;
    }

    private async run(): Promise<void> {
        this.setStatus({ state: 'syncing', error: null });

        try {
            await this.push();
            await this.pull();
            await this.db.meta.put({ key: 'last_sync_at', value: new Date().toISOString() });
            this.setStatus({ state: 'idle', lastSyncAt: new Date().toISOString(), error: null });
        } catch (error) {
            this.setStatus({ state: 'error', error: error instanceof Error ? error.message : String(error) });
        }
    }

    private async push(): Promise<void> {
        for (;;) {
            const operations = await this.db.outbox.orderBy('seq').limit(PUSH_BATCH).toArray();

            if (operations.length === 0) {
                return;
            }

            const response = await this.http.post<{ results: PushResult[] }>('/sync/push', {
                operations: operations.map(({ id, type, payload }) => ({ id, type, payload })),
            });
            await applyPushResults(this.db, operations, response.results);
        }
    }

    private async pull(): Promise<void> {
        const cursor = (await this.db.meta.get('cursor'))?.value ?? null;
        const data = await this.http.get<PullResponse>(cursor ? `/sync/pull?since=${encodeURIComponent(cursor)}` : '/sync/pull');
        await applyPull(this.db, data);
        await this.db.meta.put({ key: 'cursor', value: data.cursor });
    }

    /**
     * Mulai sinkron otomatis: sekarang, saat koneksi kembali, dan setiap SYNC_INTERVAL_MS.
     * Dipanggil setiap kali halaman berganti; panggilan berikutnya hanya meminta sinkron sekarang.
     */
    start(): void {
        if (this.timer) {
            void this.syncNow();

            return;
        }

        void this.db.meta.get('last_sync_at').then((row) => this.setStatus({ lastSyncAt: row?.value ?? null }));
        void this.syncNow();
        window.addEventListener('online', () => void this.syncNow());
        this.timer = setInterval(() => {
            if (navigator.onLine) {
                void this.syncNow();
            }
        }, SYNC_INTERVAL_MS);
    }
}
```

### 3. Pesan sukses dari browser

Buat `resources/js/lib/local-flash.ts`:

```ts
// Pesan sukses dari proses di browser (tugas 55), ditampilkan sekali di halaman berikutnya
// bersama pesan flash dari server. Disimpan di sessionStorage, jadi hilang saat tab ditutup.
const KEY = 'catatan-toko:flash';

export function setLocalFlash(message: string): void {
    sessionStorage.setItem(KEY, message);
}

export function takeLocalFlash(): string | null {
    const message = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);

    return message;
}
```

Ganti seluruh isi `resources/js/components/flash-messages.tsx` dengan:

```tsx
import { usePage } from '@inertiajs/react';
import { useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { takeLocalFlash } from '@/lib/local-flash';
import type { SharedProps } from '@/types';

// Pesan sukses dan galat dari session('success') dan session('error') (tugas 43),
// ditambah pesan dari proses di browser seperti simpan transaksi lokal (tugas 55).
export function FlashMessages() {
    const { flash } = usePage<SharedProps>().props;
    const [local] = useState(() => takeLocalFlash());
    const success = flash.success ?? local;

    return (
        <>
            {success && (
                <Alert variant="success" className="mb-3">
                    {success}
                </Alert>
            )}
            {flash.error && (
                <Alert variant="destructive" className="mb-3">
                    {flash.error}
                </Alert>
            )}
        </>
    );
}
```

### 4. Logika form

Buat `resources/js/lib/transaction-form.ts`:

```ts
// Logika form transaksi (tugas 55). Padanan App\Livewire\TransactionForm yang dihapus di tugas ini.
// Modul ini tidak menyentuh database: hanya keadaan form, hitungan, validasi, dan isian untuk sinkron.
// Pesan galat sama dengan TransactionService::validate di server, agar hasilnya sama saat online atau offline.
import { parseQuantity, parseRupiah, thousands } from '@/lib/format';

export type PriceMode = 'this_only' | 'new_price' | 'customer_price';

export type FormRow = {
    key: string; // kunci React, bukan uuid barang
    mode: 'search' | 'existing' | 'new';
    search: string;
    product_uuid: string | null; // barang lama, atau uuid baru untuk barang baru
    name: string;
    unit: string;
    list_price: number | null; // harga umum saat ini
    customer_price: number | null; // harga pelanggan saat ini
    cost_price: string; // barang baru
    quantity: string;
    unit_price: string;
    discount: string;
    price_mode: PriceMode;
};

export type CustomerMode = 'none' | 'existing' | 'new';

export type FormState = {
    uuid: string; // uuid transaksi (baru dibuat saat form kosong dibuka)
    editing: boolean;
    originalStatus: 'draft' | 'confirmed' | null;
    baseVersion: number | null;
    transactedAt: string; // nilai kolom datetime-local, "YYYY-MM-DDTHH:mm"
    autoTime: boolean;
    saleType: 'retail' | 'wholesale';
    paymentStatus: 'paid' | 'partial' | 'unpaid';
    paidAmount: string;
    note: string;
    customerMode: CustomerMode;
    customerUuid: string | null;
    customerLabel: string;
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    items: FormRow[];
};

export type FormErrors = Record<string, string>;

const pad = (n: number) => String(n).padStart(2, '0');

/** Waktu perangkat dalam format kolom datetime-local. */
export function localDateTime(date: Date = new Date()): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function newKey(): string {
    return crypto.randomUUID();
}

export function emptyRow(): FormRow {
    return {
        key: newKey(),
        mode: 'search',
        search: '',
        product_uuid: null,
        name: '',
        unit: '',
        list_price: null,
        customer_price: null,
        cost_price: '',
        quantity: '1',
        unit_price: '',
        discount: '0',
        price_mode: 'this_only',
    };
}

export function emptyForm(now: Date = new Date()): FormState {
    return {
        uuid: crypto.randomUUID(),
        editing: false,
        originalStatus: null,
        baseVersion: null,
        transactedAt: localDateTime(now),
        autoTime: true,
        saleType: 'retail',
        paymentStatus: 'paid',
        paidAmount: '',
        note: '',
        customerMode: 'none',
        customerUuid: null,
        customerLabel: '',
        customerName: '',
        customerPhone: '',
        customerAddress: '',
        items: [emptyRow()],
    };
}

/** Baris kosong: mode cari dan belum diketik (tugas 38). */
export function isBlankRow(row: FormRow): boolean {
    return row.mode === 'search' && row.search.trim() === '';
}

/** Selalu tepat satu baris kosong di paling bawah (tugas 38). */
export function ensureTrailingRow(items: FormRow[]): FormRow[] {
    const last = items.at(-1);

    return last && isBlankRow(last) ? items : [...items, emptyRow()];
}

/** Padanan TransactionService::calculateSubtotal. */
export function calculateSubtotal(quantity: number, unitPrice: number, discount = 0): number {
    return Math.round(quantity * unitPrice) - discount;
}

export function rowSubtotal(row: FormRow): number {
    const quantity = parseQuantity(row.quantity);
    const unitPrice = parseRupiah(row.unit_price);

    if (quantity === null || Number.isNaN(quantity) || unitPrice === null || Number.isNaN(unitPrice)) {
        return 0;
    }

    const discount = parseRupiah(row.discount);

    return calculateSubtotal(quantity, unitPrice, discount === null || Number.isNaN(discount) ? 0 : discount);
}

export function total(state: FormState): number {
    return state.items.reduce((sum, row) => sum + rowSubtotal(row), 0);
}

/** Sisa yang belum dibayar untuk status "Sebagian". */
export function remaining(state: FormState): number {
    const paid = parseRupiah(state.paidAmount);

    return Math.max(0, total(state) - (paid === null || Number.isNaN(paid) ? 0 : paid));
}

/** Pilihan "Hanya nota ini / Jadikan harga baru / Jadikan harga pelanggan" tampil jika harga diketik beda dari acuan. */
export function needsPriceChoice(row: FormRow): boolean {
    const typed = parseRupiah(row.unit_price);
    const reference = row.customer_price ?? row.list_price;

    return row.mode === 'existing' && row.list_price !== null && typed !== null && !Number.isNaN(typed) && typed !== reference;
}

/**
 * Setelah pelanggan berganti: baris yang harganya belum diubah mengikuti acuan baru
 * (harga pelanggan, atau harga umum). customerPrices: harga pelanggan baru per uuid barang.
 */
export function applyCustomerPrices(state: FormState, customerPrices: Record<string, number | null>): FormRow[] {
    return state.items.map((row) => {
        if (row.mode !== 'existing' || row.product_uuid === null) {
            return row;
        }

        const oldReference = row.customer_price ?? row.list_price;
        const customerPrice = customerPrices[row.product_uuid] ?? null;
        const next = { ...row, customer_price: customerPrice };

        if (parseRupiah(row.unit_price) === oldReference) {
            next.unit_price = thousands(customerPrice ?? row.list_price);
        }

        if (row.price_mode === 'customer_price' && state.customerMode === 'none') {
            next.price_mode = 'this_only';
        }

        return next;
    });
}

/** "+ Pelanggan baru": teks berupa angka masuk ke Nomor HP, selain itu ke Nama. */
export function newCustomerFromSearch(search: string): { customerName: string; customerPhone: string } {
    return /^[\d\s+-]+$/.test(search) ? { customerName: '', customerPhone: search } : { customerName: search, customerPhone: '' };
}

/** Baris yang akan disimpan: semua kecuali baris kosong. */
export function filledRows(items: FormRow[]): FormRow[] {
    return items.filter((row) => !isBlankRow(row));
}

/**
 * Validasi sebelum menyimpan. Kunci galat memakai nomor baris di antara baris terisi,
 * sama seperti kunci galat dari server (items.<n>.quantity).
 */
export function validateForm(state: FormState, decimalUnits: string[], now: Date = new Date()): FormErrors {
    const errors: FormErrors = {};
    const rows = filledRows(state.items);

    rows.forEach((row, i) => {
        if (row.mode === 'search') {
            errors[`items.${i}.search`] = 'Pilih barang dari daftar atau buat sebagai barang baru.';
        }
    });

    if (Object.keys(errors).length > 0) {
        return errors;
    }

    if (rows.length === 0) {
        return { items: 'Pilih atau buat barang terlebih dahulu.' };
    }

    if (!state.autoTime && Date.parse(state.transactedAt) > now.getTime()) {
        errors.transacted_at = 'Tanggal transaksi tidak boleh di masa depan.';
    }

    if (state.customerMode === 'new' && state.customerName.trim() === '') {
        errors['customer.name'] = 'Kolom nama pelanggan wajib diisi.';
    }

    rows.forEach((row, i) => {
        if (row.mode === 'new' && row.name.trim() === '') {
            errors[`items.${i}.new_product.name`] = 'Kolom nama barang wajib diisi.';
        }

        const quantity = parseQuantity(row.quantity);
        if (quantity === null) {
            errors[`items.${i}.quantity`] = 'Kolom jumlah wajib diisi.';
        } else if (Number.isNaN(quantity)) {
            errors[`items.${i}.quantity`] = 'Kolom jumlah harus berupa angka.';
        } else if (quantity <= 0) {
            errors[`items.${i}.quantity`] = 'Kolom jumlah harus lebih dari 0.';
        } else if (/\.\d{4,}$/.test(String(row.quantity).replace(',', '.'))) {
            errors[`items.${i}.quantity`] = 'Jumlah paling banyak 3 angka di belakang koma.';
        } else if (!decimalUnits.includes(row.unit) && !Number.isInteger(quantity)) {
            errors[`items.${i}.quantity`] = `Jumlah untuk satuan ${row.unit} harus bilangan bulat.`;
        }

        const unitPrice = parseRupiah(row.unit_price);
        if (unitPrice === null) {
            errors[`items.${i}.unit_price`] = 'Kolom harga satuan wajib diisi.';
        } else if (Number.isNaN(unitPrice)) {
            errors[`items.${i}.unit_price`] = 'Kolom harga satuan harus berupa bilangan bulat.';
        }

        const discount = parseRupiah(row.discount);
        if (discount !== null && Number.isNaN(discount)) {
            errors[`items.${i}.discount`] = 'Kolom diskon harus berupa bilangan bulat.';
        } else if (!errors[`items.${i}.quantity`] && !errors[`items.${i}.unit_price`] && rowSubtotal(row) < 0) {
            errors[`items.${i}.discount`] = 'Diskon melebihi nilai baris.';
        }

        if (row.price_mode === 'customer_price' && state.customerMode === 'none') {
            errors[`items.${i}.price_mode`] = 'Pilih pelanggan dulu untuk menyimpan harga pelanggan.';
        }
    });

    if (state.paymentStatus === 'partial') {
        const paid = parseRupiah(state.paidAmount);

        if (paid === null || Number.isNaN(paid) || paid < 1) {
            errors.paid_amount = 'Isi nominal yang sudah dibayar.';
        } else if (paid >= total(state)) {
            errors.paid_amount = 'Nominal dibayar harus kurang dari total. Pilih "Lunas" jika sudah dibayar penuh.';
        }
    }

    return errors;
}

/** Isian "data" untuk operasi transaction.create / transaction.update di /sync/push (tugas 51). */
export function operationData(state: FormState, savedAt: Date = new Date()): Record<string, unknown> {
    const transactedAt = state.autoTime ? savedAt : new Date(state.transactedAt);

    return {
        transacted_at: transactedAt.toISOString(),
        sale_type: state.saleType,
        payment_status: state.paymentStatus,
        paid_amount: state.paymentStatus === 'partial' ? parseRupiah(state.paidAmount) : null,
        note: state.note.trim() === '' ? null : state.note,
        customer:
            state.customerMode === 'existing'
                ? { uuid: state.customerUuid }
                : state.customerMode === 'new'
                  ? { uuid: state.customerUuid, name: state.customerName, phone: state.customerPhone, address: state.customerAddress }
                  : null,
        items: filledRows(state.items).map((row) => {
            const base = {
                quantity: String(parseQuantity(row.quantity)),
                unit_price: parseRupiah(row.unit_price),
                discount: parseRupiah(row.discount) ?? 0,
            };

            return row.mode === 'existing'
                ? { ...base, product_uuid: row.product_uuid, price_mode: row.price_mode }
                : { ...base, new_product: { uuid: row.product_uuid, name: row.name, unit: row.unit, cost_price: parseRupiah(row.cost_price) } };
        }),
    };
}
```

Buat `resources/js/lib/transaction-save.ts`:

```ts
// Menyimpan form transaksi ke database lokal lalu mengirimnya (tugas 55).
//
// 1. saveLocal(): transaksi (beserta barang baru, pelanggan baru, dan harga baru) ditulis ke database lokal,
//    dan satu operasi transaction.create / transaction.update dicatat di outbox. Ini selalu berhasil, online atau offline.
// 2. submitTransaction(): jika online, langsung sinkron dan melaporkan hasilnya:
//    - saved: server menerima; record berisi nomor dan id dari server.
//    - rejected / conflict: server menolak; perubahan lokal dibatalkan, galat ditampilkan di form.
//    - queued: belum bisa dikirim (offline atau server tidak terjangkau); tersimpan di perangkat dan dikirim nanti.
import type { LocalDatabase } from '@/lib/db';
import { enqueue, type SyncEngine } from '@/lib/sync';
import { parseQuantity, parseRupiah } from '@/lib/format';
import { normalizePhone } from '@/lib/phone';
import { filledRows, operationData, rowSubtotal, total, type FormErrors, type FormState } from '@/lib/transaction-form';
import type { LocalCustomer, LocalProduct, LocalTransaction } from '@/types/local';

export type SaveStatus = 'confirmed' | 'draft';

export type SubmitResult =
    | { kind: 'saved'; record: LocalTransaction }
    | { kind: 'queued' }
    | { kind: 'rejected'; errors: FormErrors; message: string }
    | { kind: 'conflict'; message: string };

type Snapshot = {
    transaction: LocalTransaction | undefined;
    createdProducts: string[];
    createdCustomer: string | null;
};

/** Tulis transaksi ke database lokal dan catat operasinya di outbox. */
export async function saveLocal(db: LocalDatabase, state: FormState, status: SaveStatus, now: Date = new Date()): Promise<Snapshot> {
    const data = operationData(state, now);
    const rows = filledRows(state.items);
    const priceKey = (productUuid: string) => `l:tx:${state.uuid}:${productUuid}`;
    const sum = total(state);
    const nowIso = now.toISOString();

    const snapshot: Snapshot = {
        transaction: await db.transactions.get(state.uuid),
        createdProducts: [],
        createdCustomer: null,
    };

    await db.transaction('rw', [db.transactions, db.products, db.productPrices, db.customers, db.customerPrices, db.outbox], async () => {
        // Barang baru: dibuat lokal berstatus "Perlu dirapikan" dengan harga jual dari baris ini (sama seperti server).
        for (const row of rows) {
            if (row.mode === 'new' && row.product_uuid && !(await db.products.get(row.product_uuid))) {
                const product: LocalProduct = {
                    uuid: row.product_uuid,
                    id: null,
                    name: row.name.trim().replace(/\s+/g, ' ').toUpperCase(),
                    unit: row.unit,
                    code: null,
                    status: 'needs_review',
                    tags: [],
                    version: 1,
                    created_at: nowIso,
                };
                await db.products.put(product);
                await db.productPrices.put({
                    key: priceKey(row.product_uuid),
                    id: null,
                    product_uuid: row.product_uuid,
                    sell_price: parseRupiah(row.unit_price) ?? 0,
                    cost_price: parseRupiah(row.cost_price),
                    effective_from: nowIso,
                    note: null,
                });
                snapshot.createdProducts.push(row.product_uuid);
            }

            // "Jadikan harga baru" dan "Jadikan harga pelanggan": langsung terlihat di perangkat.
            if (row.mode === 'existing' && row.product_uuid && row.price_mode === 'new_price') {
                await db.productPrices.put({
                    key: priceKey(row.product_uuid),
                    id: null,
                    product_uuid: row.product_uuid,
                    sell_price: parseRupiah(row.unit_price) ?? 0,
                    cost_price: null,
                    effective_from: nowIso,
                    note: null,
                });
            }

            if (row.mode === 'existing' && row.product_uuid && row.price_mode === 'customer_price' && state.customerUuid) {
                await db.customerPrices.put({
                    key: priceKey(row.product_uuid),
                    id: null,
                    customer_uuid: state.customerUuid,
                    product_uuid: row.product_uuid,
                    sell_price: parseRupiah(row.unit_price) ?? 0,
                    effective_from: nowIso,
                    note: null,
                });
            }
        }

        if (state.customerMode === 'new' && state.customerUuid && !(await db.customers.get(state.customerUuid))) {
            const customer: LocalCustomer = {
                uuid: state.customerUuid,
                id: null,
                name: state.customerName.trim().replace(/\s+/g, ' ').toUpperCase(),
                phone: normalizePhone(state.customerPhone),
                address: state.customerAddress.trim() === '' ? null : state.customerAddress.trim().replace(/\s+/g, ' ').toUpperCase(),
                note: null,
                sale_type: state.saleType,
                version: 1,
            };
            await db.customers.put(customer);
            snapshot.createdCustomer = state.customerUuid;
        }

        const paid = state.paymentStatus === 'paid' ? sum : state.paymentStatus === 'unpaid' ? 0 : (parseRupiah(state.paidAmount) ?? 0);

        await db.transactions.put({
            uuid: state.uuid,
            id: snapshot.transaction?.id ?? null,
            number: snapshot.transaction?.number ?? null,
            transacted_at: String(data.transacted_at),
            customer_uuid: state.customerMode === 'none' ? null : state.customerUuid,
            sale_type: state.saleType,
            status,
            payment_status: state.paymentStatus,
            total: sum,
            paid_amount: paid,
            note: state.note.trim() === '' ? null : state.note,
            input_source: snapshot.transaction?.input_source ?? 'form',
            archived: false,
            version: snapshot.transaction?.version ?? 1,
            items: rows.map((row) => ({
                product_uuid: row.product_uuid!,
                quantity: parseQuantity(row.quantity) ?? 0,
                unit: row.unit,
                unit_price: parseRupiah(row.unit_price) ?? 0,
                list_price: row.mode === 'new' ? null : row.list_price,
                customer_price: row.customer_price,
                discount: parseRupiah(row.discount) ?? 0,
                subtotal: rowSubtotal(row),
            })),
        });

        const payload = { uuid: state.uuid, status, input_source: 'form', data };

        if (state.editing) {
            await enqueue(db, 'transaction.update', state.uuid, { ...payload, base_version: state.baseVersion });
        } else {
            await enqueue(db, 'transaction.create', state.uuid, payload);
        }
    });

    return snapshot;
}

/** Batalkan perubahan lokal setelah server menolak. */
async function rollback(db: LocalDatabase, uuid: string, snapshot: Snapshot): Promise<void> {
    await db.transaction('rw', [db.transactions, db.products, db.productPrices, db.customers, db.customerPrices], async () => {
        if (snapshot.transaction) {
            await db.transactions.put(snapshot.transaction);
        } else {
            await db.transactions.delete(uuid);
        }

        await db.products.bulkDelete(snapshot.createdProducts);
        if (snapshot.createdCustomer) {
            await db.customers.delete(snapshot.createdCustomer);
        }

        await db.productPrices.where('key').startsWith(`l:tx:${uuid}:`).delete();
        await db.customerPrices.where('key').startsWith(`l:tx:${uuid}:`).delete();
    });
}

/** Simpan lokal, lalu (jika online) kirim sekarang dan laporkan hasilnya. */
export async function submitTransaction(
    db: LocalDatabase,
    engine: Pick<SyncEngine, 'syncNow'>,
    state: FormState,
    status: SaveStatus,
    online: boolean = navigator.onLine,
): Promise<SubmitResult> {
    const startedAt = new Date().toISOString();
    const snapshot = await saveLocal(db, state, status);

    if (!online) {
        return { kind: 'queued' };
    }

    await engine.syncNow();

    if ((await db.outbox.where('entity_uuid').equals(state.uuid).count()) > 0) {
        return { kind: 'queued' };
    }

    const problem = (await db.problems.where('op_id').notEqual('').toArray())
        .filter((row) => row.payload.uuid === state.uuid && row.created_at >= startedAt)
        .at(-1);

    if (problem) {
        await db.problems.delete(problem.id!);

        if (problem.status === 'conflict') {
            return { kind: 'conflict', message: problem.message };
        }

        await rollback(db, state.uuid, snapshot);
        const errors = Object.fromEntries(Object.entries(problem.errors ?? {}).map(([key, messages]) => [key, messages[0]]));

        return { kind: 'rejected', errors, message: problem.message };
    }

    const record = await db.transactions.get(state.uuid);

    return record && record.id !== null ? { kind: 'saved', record } : { kind: 'queued' };
}

/** Pesan sukses setelah tersimpan di server. Sama dengan pesan TransactionForm (Livewire) dulu. */
export function successMessage(record: LocalTransaction, status: SaveStatus, originalStatus: FormState['originalStatus']): string {
    if (status === 'draft') {
        return `Draf ${record.number} berhasil disimpan.`;
    }

    return originalStatus === 'confirmed' ? `Transaksi ${record.number} berhasil diperbarui.` : `Transaksi ${record.number} berhasil disimpan.`;
}
```

Buat `resources/js/lib/transaction-load.ts`:

```ts
// Mengisi form transaksi dari transaksi yang tersimpan di database lokal (tugas 55, ubah transaksi dan draf).
// Padanan TransactionForm::fillFromTransaction (Livewire) yang dihapus.
import type { LocalDatabase } from '@/lib/db';
import { quantityInput, thousands } from '@/lib/format';
import { currentCustomerPrice, currentPrice, customerDisplayName } from '@/lib/local-queries';
import { emptyForm, ensureTrailingRow, localDateTime, newKey, type FormState } from '@/lib/transaction-form';
import type { LocalTransaction } from '@/types/local';

export async function formFromTransaction(db: LocalDatabase, transaction: LocalTransaction): Promise<FormState> {
    const customer = transaction.customer_uuid ? await db.customers.get(transaction.customer_uuid) : undefined;
    const form = emptyForm();

    const items = await Promise.all(
        transaction.items.map(async (item) => {
            const product = await db.products.get(item.product_uuid);

            return {
                key: newKey(),
                mode: 'existing' as const,
                search: '',
                product_uuid: item.product_uuid,
                name: product?.name ?? '',
                unit: product?.unit ?? item.unit,
                list_price: (await currentPrice(db, item.product_uuid))?.sell_price ?? null,
                customer_price: customer ? await currentCustomerPrice(db, customer.uuid, item.product_uuid) : null,
                cost_price: '',
                quantity: quantityInput(item.quantity),
                unit_price: thousands(item.unit_price),
                discount: thousands(item.discount),
                price_mode: 'this_only' as const,
            };
        }),
    );

    return {
        ...form,
        uuid: transaction.uuid,
        editing: true,
        originalStatus: transaction.status === 'draft' ? 'draft' : 'confirmed',
        baseVersion: transaction.version,
        transactedAt: localDateTime(new Date(transaction.transacted_at)),
        autoTime: false,
        // Jenis penjualan asli nota, bukan jenis bawaan pelanggan.
        saleType: transaction.sale_type,
        paymentStatus: transaction.payment_status,
        paidAmount: transaction.payment_status === 'partial' ? thousands(transaction.paid_amount) : '',
        note: transaction.note ?? '',
        customerMode: customer ? 'existing' : 'none',
        customerUuid: customer?.uuid ?? null,
        customerLabel: customer ? (customer.phone ? `${customerDisplayName(customer)} (${customer.phone})` : customerDisplayName(customer)) : '',
        items: ensureTrailingRow(items),
    };
}

/**
 * Pastikan transaksi dari server dan data yang dirujuknya ada di database lokal.
 * Transaksi yang masih punya perubahan belum terkirim tidak ditimpa.
 */
export async function ensureLocalTransaction(
    db: LocalDatabase,
    record: LocalTransaction,
    syncNow: () => Promise<void>,
): Promise<LocalTransaction | undefined> {
    const pending = await db.outbox.where('entity_uuid').equals(record.uuid).count();

    if (pending === 0) {
        await db.transactions.put(record);
    }

    const missingProduct = (await Promise.all(record.items.map((item) => db.products.get(item.product_uuid)))).some((row) => !row);
    const missingCustomer = record.customer_uuid !== null && !(await db.customers.get(record.customer_uuid));

    if (missingProduct || missingCustomer) {
        await syncNow();
    }

    return db.transactions.get(record.uuid);
}
```

### 5. Komponen dan halaman

Buat `resources/js/components/transaction-form.tsx`:

```tsx
import { router, usePage } from '@inertiajs/react';
import { liveQuery } from 'dexie';
import { useEffect, useRef, useState, type ComponentProps, type FormEvent } from 'react';
import { Field } from '@/components/field';
import { RupiahInput } from '@/components/rupiah-input';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { db } from '@/lib/db';
import { rupiah, thousands } from '@/lib/format';
import { setLocalFlash } from '@/lib/local-flash';
import {
    currentCustomerPrice,
    currentPrice,
    customerDisplayName,
    searchCustomers,
    searchProducts,
    settings,
    type ProductOption,
    type Settings,
} from '@/lib/local-queries';
import { syncEngine } from '@/lib/sync-engine';
import { useSyncStatus } from '@/hooks/use-sync-status';
import {
    applyCustomerPrices,
    emptyForm,
    emptyRow,
    ensureTrailingRow,
    isBlankRow,
    localDateTime,
    needsPriceChoice,
    newCustomerFromSearch,
    remaining,
    rowSubtotal,
    total,
    validateForm,
    type FormErrors,
    type FormRow,
    type FormState,
    type PriceMode,
} from '@/lib/transaction-form';
import { submitTransaction, successMessage, type SaveStatus } from '@/lib/transaction-save';
import type { SharedProps } from '@/types';
import type { LocalCustomer } from '@/types/local';

// Kolom Jumlah dan Diskon (tugas 21): saat pertama kali disentuh dan isinya masih bawaan, langsung kosong.
// Jika ditinggal kosong, nilai bawaan kembali.
function ClearDefaultInput({
    value,
    defaultValue,
    onValueChange,
    rupiahFormat = false,
    ...props
}: Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'defaultValue'> & {
    value: string;
    defaultValue: string;
    onValueChange: (value: string) => void;
    rupiahFormat?: boolean;
}) {
    const touched = useRef(false);
    const handlers = {
        onFocus: () => {
            if (!touched.current) {
                touched.current = true;
                if (value === defaultValue) {
                    onValueChange('');
                }
            }
        },
        onBlur: () => {
            if (value.trim() === '') {
                onValueChange(defaultValue);
            }
        },
    };

    return rupiahFormat ? (
        <RupiahInput {...props} {...handlers} value={value} onValueChange={onValueChange} />
    ) : (
        <Input {...props} {...handlers} value={value} onChange={(event) => onValueChange(event.target.value)} />
    );
}

function ProductResults({ results, onPick }: { results: ProductOption[]; onPick: (product: ProductOption) => void }) {
    let unit: string | null = null;

    return (
        <div className="mt-2 divide-y rounded-md border" data-product-results>
            {results.flatMap((product) => {
                const header =
                    product.unit !== unit ? (
                        <div key={`unit-${product.unit}`} className="bg-muted px-3 py-1 text-sm font-semibold" data-result-line>
                            {product.unit}
                        </div>
                    ) : null;
                unit = product.unit;

                return [
                    header,
                    <button
                        key={product.uuid}
                        type="button"
                        className="flex w-full justify-between px-3 py-2 text-left hover:bg-accent"
                        onClick={() => onPick(product)}
                        data-result-line
                    >
                        <span>{product.name}</span>
                        <small className="text-muted-foreground">{rupiah(product.price)}</small>
                    </button>,
                ];
            })}
        </div>
    );
}

const PAYMENT_STATUSES = [
    { value: 'paid', label: 'Lunas' },
    { value: 'partial', label: 'Sebagian' },
    { value: 'unpaid', label: 'Belum bayar' },
] as const;

const SALE_TYPES = [
    { value: 'retail', label: 'Eceran' },
    { value: 'wholesale', label: 'Grosir' },
] as const;

/**
 * Form transaksi (tugas 07, 15-21, 23-29, 34, 38; React dan offline-first sejak tugas 55).
 * Semua data dibaca dari database lokal, dan simpan selalu ke database lokal dulu.
 */
export function TransactionForm({ initial }: { initial?: FormState }) {
    const [state, setState] = useState<FormState>(() => initial ?? emptyForm());
    const [errors, setErrors] = useState<FormErrors>({});
    const [alert, setAlert] = useState<{ variant: 'success' | 'destructive'; text: string } | null>(null);
    // Hasil cari per baris, beserta kata kunci yang dicari. Hasil dan tombol "+ Tambah" baru tampil
    // setelah pencarian untuk kata kunci terakhir selesai (sama seperti form Livewire dulu).
    const [results, setResults] = useState<Record<string, { term: string; items: ProductOption[] }>>({});
    const syncing = useSyncStatus().state === 'syncing';
    const [customerSearch, setCustomerSearch] = useState('');
    const [customerResults, setCustomerResults] = useState<LocalCustomer[]>([]);
    // Daftar satuan dari server jika online, atau dari salinan lokal (sinkron terakhir) jika halaman offline.
    const shop = usePage<SharedProps>().props.shop;
    const [config, setConfig] = useState<Settings>(shop ?? { units: [], decimal_units: [] });
    const [saving, setSaving] = useState(false);
    const [lastSaved, setLastSaved] = useState<{ uuid: string; id: number | null; number: string | null } | null>(null);

    const update = (patch: Partial<FormState>) => setState((current) => ({ ...current, ...patch }));
    const updateRow = (key: string, patch: Partial<FormRow>) =>
        setState((current) => ({ ...current, items: current.items.map((row) => (row.key === key ? { ...row, ...patch } : row)) }));

    useEffect(() => {
        if (!shop) {
            void settings(db).then(setConfig);
        }
    }, [shop]);

    // Tanggal berjalan sendiri selama otomatis (tugas 25). Tidak diubah saat kolomnya sedang difokus.
    useEffect(() => {
        if (!state.autoTime) {
            return;
        }

        const timer = setInterval(() => {
            if (document.activeElement?.id !== 'transactedAt') {
                setState((current) => (current.autoTime ? { ...current, transactedAt: localDateTime() } : current));
            }
        }, 1000);

        return () => clearInterval(timer);
    }, [state.autoTime]);

    // Cari barang per baris, 300 ms setelah berhenti mengetik, sejak huruf pertama (tugas 27).
    // liveQuery: hasil ikut diperbarui jika data lokal berubah (misalnya sinkron selesai setelah mengetik).
    const searchKey = state.items.map((row) => `${row.key}:${row.mode}:${row.search}`).join('|');
    useEffect(() => {
        const subscriptions: { unsubscribe(): void }[] = [];
        const timer = setTimeout(() => {
            state.items.forEach((row) => {
                if (row.mode === 'search') {
                    subscriptions.push(
                        liveQuery(() => searchProducts(db, row.search)).subscribe({
                            next: (found) => setResults((current) => ({ ...current, [row.key]: { term: row.search, items: found } })),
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

    useEffect(() => {
        let subscription: { unsubscribe(): void } | null = null;
        const timer = setTimeout(() => {
            subscription = liveQuery(() => searchCustomers(db, customerSearch)).subscribe({ next: setCustomerResults });
        }, 300);

        return () => {
            clearTimeout(timer);
            subscription?.unsubscribe();
        };
    }, [customerSearch]);

    function typeSearch(row: FormRow, value: string) {
        setState((current) => {
            const items = current.items.map((r) => (r.key === row.key ? { ...r, search: value } : r));

            // Mengetik di baris mana pun memunculkan baris kosong baru di bawah (tugas 38).
            return { ...current, items: value.trim() === '' ? items : ensureTrailingRow(items) };
        });
    }

    async function pickProduct(row: FormRow, product: ProductOption) {
        const listPrice = (await currentPrice(db, product.uuid))?.sell_price ?? null;
        const customerPrice = state.customerMode === 'existing' && state.customerUuid ? await currentCustomerPrice(db, state.customerUuid, product.uuid) : null;

        setState((current) => ({
            ...current,
            items: ensureTrailingRow(
                current.items.map((r) =>
                    r.key === row.key
                        ? {
                              ...r,
                              mode: 'existing',
                              product_uuid: product.uuid,
                              name: product.name,
                              unit: product.unit,
                              list_price: listPrice,
                              customer_price: customerPrice,
                              unit_price: thousands(customerPrice ?? listPrice),
                              price_mode: 'this_only',
                              search: '',
                          }
                        : r,
                ),
            ),
        }));
    }

    function startNewProduct(row: FormRow) {
        setState((current) => ({
            ...current,
            items: ensureTrailingRow(
                current.items.map((r) =>
                    r.key === row.key
                        ? { ...r, mode: 'new', name: r.search.trim(), unit: config.units[0] ?? '', product_uuid: crypto.randomUUID(), list_price: null, unit_price: '', cost_price: '' }
                        : r,
                ),
            ),
        }));
    }

    function resetRow(row: FormRow) {
        setState((current) => ({ ...current, items: current.items.map((r) => (r.key === row.key ? emptyRow() : r)) }));
    }

    function removeRow(row: FormRow) {
        setState((current) => ({ ...current, items: ensureTrailingRow(current.items.filter((r) => r.key !== row.key)) }));
    }

    async function changeCustomer(next: FormState) {
        const prices: Record<string, number | null> = {};

        for (const row of next.items) {
            if (row.mode === 'existing' && row.product_uuid) {
                prices[row.product_uuid] =
                    next.customerMode === 'existing' && next.customerUuid ? await currentCustomerPrice(db, next.customerUuid, row.product_uuid) : null;
            }
        }

        setState({ ...next, items: applyCustomerPrices(next, prices) });
    }

    function selectCustomer(customer: LocalCustomer) {
        const label = customer.phone ? `${customerDisplayName(customer)} (${customer.phone})` : customerDisplayName(customer);
        setCustomerSearch('');
        setCustomerResults([]);
        void changeCustomer({ ...state, customerMode: 'existing', customerUuid: customer.uuid, customerLabel: label, saleType: customer.sale_type });
    }

    function startNewCustomer() {
        const fields = newCustomerFromSearch(customerSearch);
        setCustomerSearch('');
        setCustomerResults([]);
        void changeCustomer({ ...state, customerMode: 'new', customerUuid: crypto.randomUUID(), ...fields, customerAddress: '' });
    }

    function clearCustomer() {
        void changeCustomer({
            ...state,
            customerMode: 'none',
            customerUuid: null,
            customerLabel: '',
            customerName: '',
            customerPhone: '',
            customerAddress: '',
            saleType: 'retail',
        });
    }

    async function save(status: SaveStatus, startNew = false) {
        setAlert(null);
        const found = validateForm(state, config.decimal_units);

        if (Object.keys(found).length > 0) {
            setErrors(found);

            return;
        }

        setErrors({});
        setSaving(true);
        const result = await submitTransaction(db, syncEngine, state, status);
        setSaving(false);

        if (result.kind === 'rejected') {
            setErrors(result.errors);
            setAlert({ variant: 'destructive', text: result.message });

            return;
        }

        if (result.kind === 'conflict') {
            setAlert({ variant: 'destructive', text: result.message });

            return;
        }

        if (result.kind === 'saved' && !startNew) {
            setLocalFlash(successMessage(result.record, status, state.originalStatus));
            router.visit(`/transactions/${result.record.id}`);

            return;
        }

        // "Simpan & transaksi baru" dari halaman ubah draf: buka form transaksi baru (tugas 20).
        if (startNew && state.editing) {
            setLocalFlash(
                result.kind === 'saved'
                    ? successMessage(result.record, status, state.originalStatus)
                    : 'Tersimpan di HP. Nomor transaksi dibuat saat terhubung ke internet.',
            );
            router.visit('/transactions/create');

            return;
        }

        if (result.kind === 'saved') {
            setAlert({ variant: 'success', text: successMessage(result.record, status, state.originalStatus) });
            setLastSaved({ uuid: result.record.uuid, id: result.record.id, number: result.record.number });
        } else {
            setAlert({ variant: 'success', text: 'Tersimpan di HP. Nomor transaksi dibuat saat terhubung ke internet.' });
            setLastSaved({ uuid: state.uuid, id: null, number: null });
        }

        if (startNew || !state.editing) {
            // Form kosong lagi dengan tanggal sekarang (tugas 20).
            setState(emptyForm());
            setResults({});
            window.scrollTo({ top: 0 });
        }
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        void save('confirmed');
    }

    const editingConfirmed = state.originalStatus === 'confirmed';
    let filledIndex = -1;

    return (
        <form onSubmit={submit}>
            {alert && (
                <Alert variant={alert.variant} className="mb-3">
                    {alert.text}
                </Alert>
            )}
            {lastSaved?.id && (
                <p className="mb-3">
                    <a href={`/transactions/${lastSaved.id}`} className="underline">
                        Lihat {lastSaved.number}
                    </a>
                </p>
            )}
            {errors.status && (
                <Alert variant="destructive" className="mb-3">
                    {errors.status}
                </Alert>
            )}

            <Card className="mb-3">
                <CardContent className="grid gap-3">
                    <h2 className="font-semibold">Data transaksi</h2>
                    <Field
                        id="transactedAt"
                        label="Tanggal"
                        error={errors.transacted_at}
                        hint={state.autoTime ? 'Mengikuti waktu sekarang. Ubah jika transaksi terjadi di waktu lain.' : undefined}
                    >
                        <Input
                            id="transactedAt"
                            type="datetime-local"
                            value={state.transactedAt}
                            onChange={(e) => update({ transactedAt: e.target.value, autoTime: false })}
                        />
                    </Field>
                    {!state.autoTime && (
                        <Button type="button" variant="link" size="sm" className="w-fit px-0" onClick={() => update({ autoTime: true, transactedAt: localDateTime() })}>
                            Pakai waktu sekarang
                        </Button>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                        <Field id="saleType" label="Jenis penjualan" error={errors.sale_type}>
                            <NativeSelect id="saleType" value={state.saleType} onChange={(e) => update({ saleType: e.target.value as FormState['saleType'] })}>
                                {SALE_TYPES.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </NativeSelect>
                        </Field>
                        <Field id="paymentStatus" label="Status bayar">
                            <NativeSelect
                                id="paymentStatus"
                                value={state.paymentStatus}
                                onChange={(e) => update({ paymentStatus: e.target.value as FormState['paymentStatus'] })}
                            >
                                {PAYMENT_STATUSES.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </NativeSelect>
                        </Field>
                    </div>
                    {state.paymentStatus === 'partial' && (
                        <Field
                            id="paidAmount"
                            label="Nominal dibayar"
                            error={errors.paid_amount}
                            hint={
                                <>
                                    Kurang: <strong>{rupiah(remaining(state))}</strong>
                                </>
                            }
                        >
                            <RupiahInput id="paidAmount" value={state.paidAmount} onValueChange={(value) => update({ paidAmount: value })} />
                        </Field>
                    )}
                </CardContent>
            </Card>

            <Card className="mb-3">
                <CardContent className="grid gap-2">
                    <h2 className="font-semibold">Pelanggan</h2>
                    {state.customerMode === 'none' && (
                        <>
                            <Input
                                aria-label="Cari pelanggan"
                                placeholder="Cari nama atau nomor HP (kosongkan untuk pembeli umum)"
                                value={customerSearch}
                                onChange={(e) => setCustomerSearch(e.target.value)}
                            />
                            {customerResults.length > 0 && (
                                <div className="divide-y rounded-md border">
                                    {customerResults.map((customer) => (
                                        <button
                                            key={customer.uuid}
                                            type="button"
                                            className="block w-full px-3 py-2 text-left hover:bg-accent"
                                            onClick={() => selectCustomer(customer)}
                                        >
                                            {customerDisplayName(customer)}
                                            {customer.phone && <small className="text-muted-foreground"> ({customer.phone})</small>}
                                        </button>
                                    ))}
                                </div>
                            )}
                            {customerSearch.trim() !== '' && (
                                <Button type="button" variant="outline" size="sm" className="w-fit" onClick={startNewCustomer}>
                                    + Pelanggan baru
                                </Button>
                            )}
                        </>
                    )}
                    {state.customerMode === 'existing' && (
                        <div className="flex items-center justify-between gap-2">
                            <span>{state.customerLabel}</span>
                            <Button type="button" variant="outline" size="sm" onClick={clearCustomer}>
                                Ganti
                            </Button>
                        </div>
                    )}
                    {state.customerMode === 'new' && (
                        <>
                            <Field id="customerName" label="Nama" error={errors['customer.name']}>
                                <Input
                                    id="customerName"
                                    className="uppercase"
                                    autoCapitalize="characters"
                                    value={state.customerName}
                                    onChange={(e) => update({ customerName: e.target.value })}
                                />
                            </Field>
                            <Field id="customerPhone" label="Nomor HP">
                                <Input id="customerPhone" type="tel" value={state.customerPhone} onChange={(e) => update({ customerPhone: e.target.value })} />
                            </Field>
                            <Field
                                id="customerAddress"
                                label={
                                    <>
                                        Alamat <span className="font-normal text-muted-foreground">(opsional)</span>
                                    </>
                                }
                                error={errors['customer.address']}
                            >
                                <Input
                                    id="customerAddress"
                                    className="uppercase"
                                    autoCapitalize="characters"
                                    value={state.customerAddress}
                                    onChange={(e) => update({ customerAddress: e.target.value })}
                                />
                            </Field>
                            <Button type="button" variant="outline" size="sm" className="w-fit" onClick={clearCustomer}>
                                Batal
                            </Button>
                        </>
                    )}
                </CardContent>
            </Card>

            <h2 className="mb-2 font-semibold">Barang</h2>
            {state.items.map((row) => {
                if (!isBlankRow(row)) {
                    filledIndex++;
                }
                const i = filledIndex;
                const error = (field: string) => (isBlankRow(row) ? undefined : errors[`items.${i}.${field}`]);
                const searched = results[row.key];
                const rowResults = searched?.items ?? [];
                // Data lokal sedang diperbarui atau pencarian belum selesai: tunggu sebelum menawarkan barang baru.
                const searchReady = searched?.term === row.search && !syncing;

                return (
                    <Card key={row.key} className="mb-3" data-item-row>
                        <CardContent className="grid gap-2">
                            {row.mode === 'search' ? (
                                <>
                                    <Input
                                        aria-label="Cari barang"
                                        placeholder="Ketik nama barang"
                                        value={row.search}
                                        onChange={(e) => typeSearch(row, e.target.value)}
                                        aria-invalid={!!error('search')}
                                    />
                                    {error('search') && <p className="text-sm text-destructive">{error('search')}</p>}
                                    {row.search.trim() !== '' && !searchReady && <p className="text-sm text-muted-foreground">Mencari...</p>}
                                    {row.search.trim() !== '' && searchReady && rowResults.length > 0 && (
                                        <ProductResults results={rowResults} onPick={(product) => void pickProduct(row, product)} />
                                    )}
                                    {row.search.trim() !== '' && searchReady && (
                                        <Button type="button" variant="outline" size="sm" className="w-fit whitespace-normal text-left" onClick={() => startNewProduct(row)}>
                                            + Tambah "{row.search}" sebagai barang baru
                                        </Button>
                                    )}
                                </>
                            ) : (
                                <>
                                    {row.mode === 'existing' ? (
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <div className="font-semibold">
                                                    {row.name} <small className="font-normal text-muted-foreground">({row.unit})</small>
                                                </div>
                                                <small className="text-muted-foreground">Harga daftar: {row.list_price === null ? '-' : rupiah(row.list_price)}</small>
                                                {row.customer_price !== null && (
                                                    <small className="block text-muted-foreground">Harga pelanggan: {rupiah(row.customer_price)}</small>
                                                )}
                                            </div>
                                            <Button type="button" variant="outline" size="sm" onClick={() => resetRow(row)}>
                                                Ganti barang
                                            </Button>
                                        </div>
                                    ) : (
                                        <>
                                            <div className="flex items-center justify-between">
                                                <Badge variant="warning">Barang baru</Badge>
                                                <Button type="button" variant="outline" size="sm" onClick={() => resetRow(row)}>
                                                    Batal
                                                </Button>
                                            </div>
                                            <Field id={`name-${row.key}`} label="Nama" error={error('new_product.name')}>
                                                <Input
                                                    id={`name-${row.key}`}
                                                    className="uppercase"
                                                    autoCapitalize="characters"
                                                    value={row.name}
                                                    onChange={(e) => updateRow(row.key, { name: e.target.value })}
                                                />
                                            </Field>
                                            <div className="grid grid-cols-2 gap-2">
                                                <Field id={`unit-${row.key}`} label="Satuan" error={error('new_product.unit')}>
                                                    <NativeSelect id={`unit-${row.key}`} value={row.unit} onChange={(e) => updateRow(row.key, { unit: e.target.value })}>
                                                        {config.units.map((unit) => (
                                                            <option key={unit} value={unit}>
                                                                {unit}
                                                            </option>
                                                        ))}
                                                    </NativeSelect>
                                                </Field>
                                                <Field id={`cost-${row.key}`} label="Harga modal" error={error('new_product.cost_price')}>
                                                    <RupiahInput id={`cost-${row.key}`} value={row.cost_price} onValueChange={(value) => updateRow(row.key, { cost_price: value })} />
                                                </Field>
                                            </div>
                                            {rowResults.length > 0 && (
                                                <Alert variant="warning">
                                                    <strong>Barang yang mirip:</strong>
                                                    <ProductResults results={rowResults} onPick={(product) => void pickProduct(row, product)} />
                                                </Alert>
                                            )}
                                        </>
                                    )}
                                    {error('product_id') && <p className="text-sm text-destructive">{error('product_id')}</p>}

                                    <div className="grid grid-cols-3 gap-2">
                                        <Field id={`qty-${row.key}`} label="Jumlah" error={error('quantity')} hint={row.unit}>
                                            <ClearDefaultInput
                                                id={`qty-${row.key}`}
                                                defaultValue="1"
                                                value={row.quantity}
                                                onValueChange={(value) => updateRow(row.key, { quantity: value })}
                                                inputMode={config.decimal_units.includes(row.unit) ? 'decimal' : 'numeric'}
                                                autoComplete="off"
                                            />
                                        </Field>
                                        <Field id={`price-${row.key}`} label={row.mode === 'new' ? 'Harga jual' : 'Harga satuan'} error={error('unit_price')}>
                                            <RupiahInput id={`price-${row.key}`} value={row.unit_price} onValueChange={(value) => updateRow(row.key, { unit_price: value })} />
                                        </Field>
                                        <Field id={`disc-${row.key}`} label="Diskon" error={error('discount')}>
                                            <ClearDefaultInput
                                                id={`disc-${row.key}`}
                                                defaultValue="0"
                                                rupiahFormat
                                                value={row.discount}
                                                onValueChange={(value) => updateRow(row.key, { discount: value })}
                                            />
                                        </Field>
                                    </div>

                                    {needsPriceChoice(row) && (
                                        <div className="grid gap-1">
                                            {(
                                                [
                                                    ['this_only', 'Hanya nota ini'],
                                                    ['new_price', 'Jadikan harga baru'],
                                                    ...(state.customerMode !== 'none' ? [['customer_price', 'Jadikan harga pelanggan']] : []),
                                                ] as [PriceMode, string][]
                                            ).map(([value, label]) => (
                                                <div key={value} className="flex items-center gap-2">
                                                    <input
                                                        type="radio"
                                                        id={`pm-${value}-${row.key}`}
                                                        name={`pm-${row.key}`}
                                                        className="accent-primary"
                                                        checked={row.price_mode === value}
                                                        onChange={() => updateRow(row.key, { price_mode: value })}
                                                    />
                                                    <Label htmlFor={`pm-${value}-${row.key}`} className="font-normal">
                                                        {label}
                                                    </Label>
                                                </div>
                                            ))}
                                            {error('price_mode') && <p className="text-sm text-destructive">{error('price_mode')}</p>}
                                        </div>
                                    )}

                                    <div className="flex items-center justify-between">
                                        <span>
                                            Subtotal: <strong>{rupiah(rowSubtotal(row))}</strong>
                                        </span>
                                        <Button type="button" variant="outline" size="sm" className="text-destructive" onClick={() => removeRow(row)}>
                                            Hapus baris
                                        </Button>
                                    </div>
                                </>
                            )}
                        </CardContent>
                    </Card>
                );
            })}

            <p className="mb-2 text-sm text-muted-foreground">Baris barang baru muncul sendiri di bawah setelah Anda mengetik.</p>
            {errors.items && <p className="mb-2 text-sm text-destructive">{errors.items}</p>}

            <Card className="mb-3">
                <CardContent className="grid gap-2">
                    <h2 className="font-semibold">Catatan</h2>
                    <Textarea rows={2} aria-label="Catatan" value={state.note} onChange={(e) => update({ note: e.target.value })} />
                </CardContent>
            </Card>

            <div className="sticky bottom-0 z-10 -mx-3 border-t bg-background p-3">
                <div className="mb-2 flex items-center justify-between">
                    <span>Total</span>
                    <strong data-form-total>{rupiah(total(state))}</strong>
                </div>
                <div className="flex gap-2">
                    {editingConfirmed ? (
                        <Button type="submit" className="flex-1" disabled={saving}>
                            Simpan perubahan
                        </Button>
                    ) : (
                        <>
                            <Button type="button" variant="outline" className="flex-1" disabled={saving} onClick={() => void save('draft')}>
                                Simpan draf
                            </Button>
                            <Button type="submit" className="flex-1" disabled={saving}>
                                Simpan transaksi
                            </Button>
                        </>
                    )}
                </div>
                {!editingConfirmed && (
                    <Button type="button" variant="outline" className="mt-2 w-full" disabled={saving} onClick={() => void save('confirmed', true)}>
                        Simpan &amp; transaksi baru
                    </Button>
                )}
            </div>
        </form>
    );
}
```

Buat `resources/js/pages/transactions/create.tsx`:

```tsx
import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { TransactionForm } from '@/components/transaction-form';

// Transaksi baru (tugas 07, React dan offline-first sejak tugas 55).
export default function TransactionCreate() {
    return (
        <AppLayout>
            <Head title="Transaksi baru" />
            <h1 className="mb-3 text-2xl font-semibold">Transaksi baru</h1>
            <TransactionForm />
        </AppLayout>
    );
}
```

Buat `resources/js/pages/transactions/edit.tsx`:

```tsx
import { Head } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { TransactionForm } from '@/components/transaction-form';
import { db } from '@/lib/db';
import { syncEngine } from '@/lib/sync-engine';
import type { FormState } from '@/lib/transaction-form';
import { ensureLocalTransaction, formFromTransaction } from '@/lib/transaction-load';
import type { LocalTransaction } from '@/types/local';

// Ubah transaksi atau draf (tugas 15 dan 16, React dan offline-first sejak tugas 55).
// Server mengirim transaksi dalam bentuk yang sama dengan /sync/pull. Form dibaca dari database lokal.
export default function TransactionEdit({ transaction }: { transaction: LocalTransaction }) {
    const [form, setForm] = useState<FormState | null>(null);
    const title = `Ubah ${transaction.status === 'draft' ? 'draf' : 'transaksi'} ${transaction.number}`;

    useEffect(() => {
        void ensureLocalTransaction(db, transaction, () => syncEngine.syncNow()).then(async (local) => {
            setForm(await formFromTransaction(db, local ?? transaction));
        });
    }, [transaction]);

    return (
        <AppLayout>
            <Head title={`Ubah ${transaction.number}`} />
            <h1 className="mb-3 text-2xl font-semibold">{title}</h1>
            {form ? <TransactionForm key={form.uuid} initial={form} /> : <p className="text-muted-foreground">Memuat...</p>}
        </AppLayout>
    );
}
```

### 6. Hapus Livewire TransactionForm

Hapus empat file di bagian "Yang dihapus".

### 7. README proyek

Perbarui `README.md` di akar proyek: pada baris `Status`, ganti `Tugas 01 sampai 54` menjadi `Tugas 01 sampai 55`.

## Tes yang wajib ada

### Tes lama yang dihapus

Hapus tiga file dan semua method yang disebut di tabel "Tes lama yang diubah atau dihapus" di atas.

### Tes lama yang diubah

Di `tests/Feature/AutoRowTest.php`, ganti:

```php
use App\Livewire\TransactionForm;
```

dengan:

```php

```

Di `tests/Feature/CustomerNameTest.php`, ganti:

```php
use App\Livewire\TransactionForm;
```

dengan:

```php

```

Di `tests/Feature/CustomerPriceTransactionTest.php`, ganti:

```php
use App\Livewire\TransactionForm;
```

dengan:

```php

```

Di `tests/Feature/PartialPaymentTest.php`, ganti:

```php
use App\Livewire\TransactionForm;
```

dengan:

```php

```

Di `tests/Feature/ProductSearchTest.php`, ganti:

```php
use App\Livewire\TransactionForm;
```

dengan:

```php

```

Di `tests/Feature/SaleTypeTest.php`, ganti:

```php
use App\Livewire\TransactionForm;
```

dengan:

```php

```

Di `tests/Feature/SingleChannelTest.php`, ganti:

```php
use App\Livewire\TransactionForm;
```

dengan:

```php

```

Masih di file itu, ganti:

```php
        Livewire::test(TransactionForm::class)->assertDontSee('Saluran');
        Livewire::test(BulkTransactionForm::class)->assertDontSee('Saluran');
```

dengan:

```php
        // Form transaksi React (sejak tugas 55) tidak punya pilihan saluran (diperiksa di tes e2e satu-saluran.spec.js).
        Livewire::test(BulkTransactionForm::class)->assertDontSee('Saluran');
```

Di `tests/Feature/TransactionPageTest.php`, ganti:

```php
        $this->get('/transactions/create')->assertOk()->assertSeeLivewire(\App\Livewire\TransactionForm::class);
```

dengan:

```php
        // Form transaksi React (sejak tugas 55).
        $this->get('/transactions/create')->assertOk()->assertInertia(fn ($page) => $page->component('transactions/create'));
```

Di `tests/Feature/TransactionDraftAndEditTest.php`, ganti:

```php
        $this->get("/transactions/{$transaction->id}/edit")
            ->assertOk()
            ->assertSee('Ubah transaksi '.$transaction->number)
            ->assertSeeLivewire('transaction-form');
```

dengan:

```php
        // Form React (sejak tugas 55) menerima transaksi dalam bentuk yang sama dengan /sync/pull.
        $this->get("/transactions/{$transaction->id}/edit")
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('transactions/edit')
                ->where('transaction.uuid', $transaction->uuid)
                ->where('transaction.number', $transaction->number)
                ->where('transaction.version', $transaction->fresh()->version));
```

Di `tests/Feature/FullFlowTest.php`, ganti:

```php
use App\Livewire\TransactionForm;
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
use Illuminate\Support\Str;
```

Masih di file itu, ganti:

```php
        // 3. Form transaksi
        $component = Livewire::test(TransactionForm::class)
            ->call('selectProduct', 0, $mi->id)
            ->set('items.0.quantity', '2')
            ->set('items.0.unit_price', '115000')
            ->set('items.0.price_mode', 'this_only')
            ->call('addRow')
            ->set('items.1.search', 'Gula')
            ->call('startNewProduct', 1)
            ->set('items.1.unit', 'kg')
            ->set('items.1.quantity', '1')
            ->set('items.1.unit_price', '18000')
            ->set('customerSearch', 'Bu Sari')
            ->call('startNewCustomer')
            ->set('customerPhone', '0812-0000-1234')
            ->call('save');

        // 4. Database
        $transaction = Transaction::firstOrFail();
        $component->assertRedirect(route('transactions.show', $transaction));
```

dengan:

```php
        // 3. Form transaksi (sejak tugas 55: form menyimpan lokal lalu mengirim lewat /sync/push)
        $result = $this->postJson('/sync/push', ['operations' => [[
            'id' => (string) Str::uuid(),
            'type' => 'transaction.create',
            'payload' => [
                'uuid' => (string) Str::uuid(),
                'status' => 'confirmed',
                'input_source' => 'form',
                'data' => [
                    'transacted_at' => now()->toIso8601String(),
                    'sale_type' => 'retail',
                    'payment_status' => 'paid',
                    'paid_amount' => null,
                    'note' => null,
                    'customer' => ['uuid' => (string) Str::uuid(), 'name' => 'Bu Sari', 'phone' => '0812-0000-1234', 'address' => ''],
                    'items' => [
                        ['product_uuid' => $mi->uuid, 'quantity' => '2', 'unit_price' => 115000, 'discount' => 0, 'price_mode' => 'this_only'],
                        ['new_product' => ['uuid' => (string) Str::uuid(), 'name' => 'Gula', 'unit' => 'kg', 'cost_price' => null], 'quantity' => '1', 'unit_price' => 18000, 'discount' => 0],
                    ],
                ],
            ],
        ]]])->assertOk()->json('results.0');

        // 4. Database
        $transaction = Transaction::firstOrFail();
        $this->assertSame('applied', $result['status']);
        $this->assertSame($transaction->number, $result['record']['number']);
```

Di `tests/Feature/CustomerNameTest.php`, ganti:

```php
use Livewire\Livewire;
```

dengan:

```php

```

Di `tests/Feature/CustomerPriceTransactionTest.php`, ganti:

```php
use Livewire\Livewire;
```

dengan:

```php

```

Di `tests/Feature/PartialPaymentTest.php`, ganti:

```php
use Livewire\Livewire;
```

dengan:

```php

```

Di `tests/Feature/ProductSearchTest.php`, ganti:

```php
use Livewire\Livewire;
```

dengan:

```php

```

Di `tests/Feature/ReactPagesCheckTest.php`, ganti:

```php
// Tugas 50: pemeriksaan akhir tahap migrasi halaman. Semua halaman GET sudah React,
// kecuali tiga halaman Livewire yang dipindah di tugas 55 dan 56.
```

dengan:

```php
// Tugas 50: pemeriksaan akhir tahap migrasi halaman. Semua halaman GET sudah React,
// kecuali input transaksi terlewat (Livewire) yang dipindah di tugas 56. Form transaksi React sejak tugas 55.
```

Masih di file itu, ganti:

```php
            '/transactions', "/transactions/{$transaction->id}",
        ];
```

dengan:

```php
            '/transactions', "/transactions/{$transaction->id}",
            '/transactions/create', "/transactions/{$transaction->id}/edit",
        ];
```

Masih di file itu, ganti:

```php
        foreach (['/transactions/create', '/transactions/bulk', "/transactions/{$transaction->id}/edit"] as $url) {
```

dengan:

```php
        foreach (['/transactions/bulk'] as $url) {
```

Di `tests/e2e/cari-barang-per-satuan.spec.js`, ganti:

```js
    const list = page.locator('.list-group').first();
    await expect(list.getByRole('button', { name: new RegExp(`GRUP SACHET ${suffix}`) })).toBeVisible();
    const lines = (await list.locator('.list-group-item').allInnerTexts()).map((t) => t.split('\n')[0].trim());
```

dengan:

```js
    // Form React (sejak tugas 55): hasil cari ditandai data-product-results, tiap baris data-result-line.
    const list = page.locator('[data-product-results]').first();
    await expect(list.getByRole('button', { name: new RegExp(`GRUP SACHET ${suffix}`) })).toBeVisible();
    const lines = (await list.locator('[data-result-line]').allInnerTexts()).map((t) => t.split('\n')[0].trim());
```

Di `tests/e2e/cari-tanpa-minimal-huruf.spec.js`, ganti:

```js
    await expect(page.locator('.list-group').first().getByRole('button').first()).toBeVisible();
```

dengan:

```js
    // Form React (sejak tugas 55): hasil cari ditandai data-product-results.
    await expect(page.locator('[data-product-results]').first().getByRole('button').first()).toBeVisible();
```

Tambahkan juga tes ini di akhir `describe('SyncEngine', ...)` pada `tests/js/sync.test.ts`, sebagai blok `describe` baru di akhir file:

```ts
describe('SyncEngine putaran tambahan', () => {
    it('operasi yang dicatat saat sinkron berjalan ikut terkirim', async () => {
        const db2 = new LocalDatabase(`tes-putaran-${Date.now()}`);
        const pushed: number[] = [];
        let release: () => void = () => undefined;
        const firstPull = new Promise<void>((resolve) => (release = resolve));
        let pulls = 0;
        const http: Http = {
            async get<T>() {
                pulls++;
                if (pulls === 1) await firstPull;
                return pull({ cursor: `c${pulls}` }) as T;
            },
            async post<T>(_url: string, body: unknown) {
                const ops = (body as { operations: { id: string }[] }).operations;
                pushed.push(ops.length);
                return { results: ops.map((op) => ({ id: op.id, status: 'applied', record: null })) } as T;
            },
        };
        const engine = new SyncEngine(db2, http);

        const first = engine.syncNow(); // berjalan, tertahan di pull
        await new Promise((resolve) => setTimeout(resolve, 10));
        await enqueue(db2, 'customer.create', 'c1', { uuid: 'c1' });
        const second = engine.syncNow(); // harus menunggu putaran berikutnya
        release();
        await Promise.all([first, second]);

        expect(pushed).toEqual([1]);
        expect(await db2.outbox.count()).toBe(0);
    });
});
```

### Tes baru

Buat `tests/js/transaction-form.test.ts` dengan isi persis ini:

```ts
import { beforeEach, describe, expect, it } from 'vitest';
import { LocalDatabase } from '@/lib/db';
import { enqueue } from '@/lib/sync';
import {
    applyCustomerPrices,
    emptyForm,
    emptyRow,
    ensureTrailingRow,
    filledRows,
    needsPriceChoice,
    newCustomerFromSearch,
    operationData,
    remaining,
    rowSubtotal,
    total,
    validateForm,
    type FormRow,
    type FormState,
} from '@/lib/transaction-form';
import { formFromTransaction } from '@/lib/transaction-load';
import { saveLocal, submitTransaction, successMessage } from '@/lib/transaction-save';
import type { LocalTransaction } from '@/types/local';

// Tugas 55: logika form transaksi React. Menggantikan tes Livewire TransactionForm
// (TransactionFormTest, TransactionTimeTest, TransactionSaveAndNewTest, dan sebagian AutoRowTest,
// CustomerPriceTransactionTest, PartialPaymentTest, SaleTypeTest).

const row = (patch: Partial<FormRow>): FormRow => ({ ...emptyRow(), mode: 'existing', product_uuid: 'gula', name: 'GULA', unit: 'kg', list_price: 18000, unit_price: '18.000', ...patch });
const form = (patch: Partial<FormState> = {}): FormState => ({ ...emptyForm(new Date('2026-12-17T10:00:00')), ...patch });

describe('baris barang (tugas 38)', () => {
    it('form baru punya satu baris kosong; baris kosong baru muncul setelah mengetik', () => {
        const state = emptyForm();
        expect(state.items).toHaveLength(1);
        expect(ensureTrailingRow(state.items)).toHaveLength(1);

        const typed = [{ ...state.items[0], search: 'gu' }];
        expect(ensureTrailingRow(typed)).toHaveLength(2);
        expect(ensureTrailingRow(ensureTrailingRow(typed))).toHaveLength(2);
    });

    it('baris kosong tidak ikut disimpan', () => {
        expect(filledRows([row({}), emptyRow()])).toHaveLength(1);
    });
});

describe('hitungan', () => {
    it('subtotal memahami koma desimal, titik ribuan, dan diskon', () => {
        expect(rowSubtotal(row({ quantity: '1,5', unit_price: '18.000' }))).toBe(27000);
        expect(rowSubtotal(row({ quantity: '2', unit_price: '115.000', discount: '5.000' }))).toBe(225000);
        expect(rowSubtotal(row({ quantity: '', unit_price: '1000' }))).toBe(0);
    });

    it('total dan sisa bayar sebagian', () => {
        const state = form({ items: [row({ quantity: '2' }), row({ unit_price: '5.000' }), emptyRow()], paymentStatus: 'partial', paidAmount: '10.000' });
        expect(total(state)).toBe(41000);
        expect(remaining(state)).toBe(31000);
    });
});

describe('validasi (sama dengan TransactionService)', () => {
    it('baris yang belum memilih barang dan form tanpa barang', () => {
        expect(validateForm(form({ items: [{ ...emptyRow(), search: 'gula' }, emptyRow()] }), [])).toEqual({
            'items.0.search': 'Pilih barang dari daftar atau buat sebagai barang baru.',
        });
        expect(validateForm(form({ items: [emptyRow()] }), [])).toEqual({ items: 'Pilih atau buat barang terlebih dahulu.' });
    });

    it('jumlah, harga, diskon, dan satuan bilangan bulat', () => {
        const errors = validateForm(
            form({
                items: [
                    row({ quantity: '' }),
                    row({ quantity: '1,5', unit: 'pcs' }),
                    row({ quantity: '0,1234' }),
                    row({ unit_price: '' }),
                    row({ unit_price: '1.000', discount: '2.000' }),
                ],
            }),
            ['kg'],
        );

        expect(errors).toEqual({
            'items.0.quantity': 'Kolom jumlah wajib diisi.',
            'items.1.quantity': 'Jumlah untuk satuan pcs harus bilangan bulat.',
            'items.2.quantity': 'Jumlah paling banyak 3 angka di belakang koma.',
            'items.3.unit_price': 'Kolom harga satuan wajib diisi.',
            'items.4.discount': 'Diskon melebihi nilai baris.',
        });
        expect(validateForm(form({ items: [row({ quantity: '0,5' })] }), ['kg'])).toEqual({});
    });

    it('tanggal manual di masa depan, pelanggan baru tanpa nama, harga pelanggan tanpa pelanggan', () => {
        const now = new Date('2026-12-17T10:00:00');
        const errors = validateForm(
            form({
                autoTime: false,
                transactedAt: '2026-12-18T10:00',
                customerMode: 'new',
                customerName: ' ',
                items: [row({ mode: 'new', name: '', price_mode: 'this_only' })],
            }),
            ['kg'],
            now,
        );
        expect(errors).toEqual({
            transacted_at: 'Tanggal transaksi tidak boleh di masa depan.',
            'customer.name': 'Kolom nama pelanggan wajib diisi.',
            'items.0.new_product.name': 'Kolom nama barang wajib diisi.',
        });

        expect(validateForm(form({ items: [row({ price_mode: 'customer_price' })] }), ['kg'])).toEqual({
            'items.0.price_mode': 'Pilih pelanggan dulu untuk menyimpan harga pelanggan.',
        });
    });

    it('bayar sebagian wajib lebih dari 0 dan kurang dari total', () => {
        const base = { items: [row({})], paymentStatus: 'partial' as const };
        expect(validateForm(form({ ...base, paidAmount: '' }), ['kg']).paid_amount).toBe('Isi nominal yang sudah dibayar.');
        expect(validateForm(form({ ...base, paidAmount: '18.000' }), ['kg']).paid_amount).toBe(
            'Nominal dibayar harus kurang dari total. Pilih "Lunas" jika sudah dibayar penuh.',
        );
        expect(validateForm(form({ ...base, paidAmount: '5.000' }), ['kg'])).toEqual({});
    });
});

describe('harga pelanggan (tugas 18)', () => {
    it('pilihan harga hanya tampil jika harga diketik beda dari acuan', () => {
        expect(needsPriceChoice(row({ unit_price: '18.000' }))).toBe(false);
        expect(needsPriceChoice(row({ unit_price: '17.000' }))).toBe(true);
        expect(needsPriceChoice(row({ unit_price: '17.000', customer_price: 17000 }))).toBe(false);
        expect(needsPriceChoice(row({ mode: 'new', unit_price: '1' }))).toBe(false);
    });

    it('ganti pelanggan: harga yang belum diubah mengikuti acuan baru, harga ketikan tetap', () => {
        const untouched = row({ key: 'a', product_uuid: 'gula' });
        const typed = row({ key: 'b', product_uuid: 'teh', list_price: 5000, unit_price: '4.500' });
        const withCustomer = applyCustomerPrices(form({ customerMode: 'existing', items: [untouched, typed] }), { gula: 17000, teh: 4000 });

        expect(withCustomer[0]).toMatchObject({ unit_price: '17.000', customer_price: 17000 });
        expect(withCustomer[1]).toMatchObject({ unit_price: '4.500', customer_price: 4000 });

        const cleared = applyCustomerPrices(form({ customerMode: 'none', items: [{ ...withCustomer[0], price_mode: 'customer_price' }] }), {});
        expect(cleared[0]).toMatchObject({ unit_price: '18.000', customer_price: null, price_mode: 'this_only' });
    });

    it('"+ Pelanggan baru": angka menjadi nomor HP, teks menjadi nama', () => {
        expect(newCustomerFromSearch('0812 3456')).toEqual({ customerName: '', customerPhone: '0812 3456' });
        expect(newCustomerFromSearch('Bu Sari')).toEqual({ customerName: 'Bu Sari', customerPhone: '' });
    });
});

describe('isian operasi untuk /sync/push', () => {
    it('waktu otomatis memakai waktu saat simpan, waktu manual memakai isian', () => {
        const saved = new Date('2026-12-17T10:30:00');
        expect(operationData(form({ autoTime: true, items: [row({})] }), saved).transacted_at).toBe(saved.toISOString());
        expect(operationData(form({ autoTime: false, transactedAt: '2026-12-15T08:00', items: [row({})] }), saved).transacted_at).toBe(
            new Date('2026-12-15T08:00').toISOString(),
        );
    });

    it('barang lama, barang baru, pelanggan baru, dan nominal bayar', () => {
        const data = operationData(
            form({
                paymentStatus: 'partial',
                paidAmount: '10.000',
                customerMode: 'new',
                customerUuid: 'c-baru',
                customerName: 'Bu Sari',
                customerPhone: '0812',
                customerAddress: 'Jl. A',
                items: [row({ quantity: '1,5', price_mode: 'new_price' }), row({ mode: 'new', product_uuid: 'p-baru', name: 'Kopi', unit: 'pak', cost_price: '1.500', unit_price: '2.000' }), emptyRow()],
            }),
        );

        expect(data.paid_amount).toBe(10000);
        expect(data.customer).toEqual({ uuid: 'c-baru', name: 'Bu Sari', phone: '0812', address: 'Jl. A' });
        expect(data.items).toEqual([
            { quantity: '1.5', unit_price: 18000, discount: 0, product_uuid: 'gula', price_mode: 'new_price' },
            { quantity: '1', unit_price: 2000, discount: 0, new_product: { uuid: 'p-baru', name: 'Kopi', unit: 'pak', cost_price: 1500 } },
        ]);
    });
});

describe('simpan lokal dan kirim', () => {
    let db: LocalDatabase;
    let counter = 0;

    beforeEach(async () => {
        db = new LocalDatabase(`tes-form-${++counter}`);
        await db.open();
    });

    it('menulis transaksi, barang baru, dan pelanggan baru ke database lokal, lalu mencatat operasi', async () => {
        const state = form({
            customerMode: 'new',
            customerUuid: 'c-baru',
            customerName: 'bu sari',
            customerPhone: '0812-1',
            items: [row({ mode: 'new', product_uuid: 'p-baru', name: 'kopi  bubuk', unit: 'pak', unit_price: '2.000' }), emptyRow()],
        });

        await saveLocal(db, state, 'draft');

        const local = await db.transactions.get(state.uuid);
        expect(local).toMatchObject({ id: null, number: null, status: 'draft', total: 2000, customer_uuid: 'c-baru' });
        expect(await db.products.get('p-baru')).toMatchObject({ name: 'KOPI BUBUK', status: 'needs_review', id: null });
        expect(await db.customers.get('c-baru')).toMatchObject({ name: 'BU SARI', phone: '628121' });
        const [op] = await db.outbox.toArray();
        expect(op).toMatchObject({ type: 'transaction.create', entity_uuid: state.uuid });
        expect(op.payload).toMatchObject({ uuid: state.uuid, status: 'draft', input_source: 'form' });
    });

    it('offline: tersimpan dan menunggu dikirim', async () => {
        const engine = { syncNow: async () => undefined };
        const result = await submitTransaction(db, engine, form({ items: [row({})] }), 'confirmed', false);

        expect(result).toEqual({ kind: 'queued' });
        expect(await db.outbox.count()).toBe(1);
    });

    it('online diterima: nomor dari server dipakai untuk pesan sukses', async () => {
        const state = form({ items: [row({})] });
        const engine = {
            syncNow: async () => {
                await db.outbox.clear();
                await db.transactions.update(state.uuid, { id: 7, number: 'TRX-20261217-007' });
            },
        };

        const result = await submitTransaction(db, engine, state, 'confirmed', true);

        expect(result.kind).toBe('saved');
        if (result.kind === 'saved') {
            expect(successMessage(result.record, 'confirmed', null)).toBe('Transaksi TRX-20261217-007 berhasil disimpan.');
            expect(successMessage(result.record, 'draft', null)).toBe('Draf TRX-20261217-007 berhasil disimpan.');
            expect(successMessage(result.record, 'confirmed', 'confirmed')).toBe('Transaksi TRX-20261217-007 berhasil diperbarui.');
        }
    });

    it('online ditolak: perubahan lokal dibatalkan dan galat dikembalikan per kolom', async () => {
        const state = form({ items: [row({ mode: 'new', product_uuid: 'p-baru', name: 'X', unit: 'pak' })] });
        const engine = {
            syncNow: async () => {
                const [op] = await db.outbox.toArray();
                await db.outbox.clear();
                await db.problems.add({
                    op_id: op.id, type: op.type, status: 'rejected', message: 'Diskon melebihi nilai baris.',
                    errors: { 'items.0.discount': ['Diskon melebihi nilai baris.'] }, payload: op.payload, created_at: new Date().toISOString(),
                });
            },
        };

        const result = await submitTransaction(db, engine, state, 'confirmed', true);

        expect(result).toEqual({ kind: 'rejected', errors: { 'items.0.discount': 'Diskon melebihi nilai baris.' }, message: 'Diskon melebihi nilai baris.' });
        expect(await db.transactions.count()).toBe(0);
        expect(await db.products.count()).toBe(0);
        expect(await db.problems.count()).toBe(0);
    });

    it('ubah draf yang belum terkirim digabung ke operasi pembuatannya', async () => {
        const state = form({ items: [row({})] });
        await saveLocal(db, state, 'draft');
        await saveLocal(db, { ...state, editing: true, originalStatus: 'draft', baseVersion: 1, note: 'ubah' }, 'confirmed');

        const ops = await db.outbox.toArray();
        expect(ops).toHaveLength(1);
        expect(ops[0].type).toBe('transaction.create');
        expect(ops[0].payload).toMatchObject({ status: 'confirmed', data: { note: 'ubah' } });
        await enqueue(db, 'transaction.delete_draft', state.uuid, { uuid: state.uuid });
        expect(await db.outbox.count()).toBe(0);
    });

    it('form ubah diisi dari transaksi lokal: waktu asli, jenis penjualan nota, nominal sebagian, baris kosong', async () => {
        const base = { id: 1, code: null, tags: [], version: 1, created_at: null };
        await db.products.put({ ...base, uuid: 'gula', name: 'GULA', unit: 'kg', status: 'active' });
        await db.productPrices.put({ key: 's:1', id: 1, product_uuid: 'gula', sell_price: 19000, cost_price: null, effective_from: '2026-01-01T00:00:00Z', note: null });
        await db.customers.put({ uuid: 'c1', id: 1, name: 'BU SARI', phone: null, address: 'JL. A', note: null, sale_type: 'retail', version: 1 });
        const transaction: LocalTransaction = {
            uuid: 't1', id: 5, number: 'TRX-1', transacted_at: '2026-12-15T08:00:00+07:00', customer_uuid: 'c1', sale_type: 'wholesale',
            status: 'confirmed', payment_status: 'partial', total: 27000, paid_amount: 10000, note: 'catatan', input_source: 'form', archived: false,
            version: 4, items: [{ product_uuid: 'gula', quantity: 1.5, unit: 'kg', unit_price: 18000, list_price: 18000, customer_price: null, discount: 0, subtotal: 27000 }],
        };

        const state = await formFromTransaction(db, transaction);

        expect(state).toMatchObject({
            uuid: 't1', editing: true, originalStatus: 'confirmed', baseVersion: 4, autoTime: false,
            saleType: 'wholesale', paymentStatus: 'partial', paidAmount: '10.000', note: 'catatan',
            customerMode: 'existing', customerUuid: 'c1', customerLabel: 'BU SARI - JL. A',
        });
        expect(state.items).toHaveLength(2);
        expect(state.items[0]).toMatchObject({ quantity: '1,5', unit_price: '18.000', list_price: 19000, name: 'GULA' });
    });
});
```

Buat `tests/Feature/TransactionFormPageTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\Transaction;
use App\Models\User;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 55: halaman form transaksi React dan simpan lewat /sync/push.
class TransactionFormPageTest extends TestCase
{
    use RefreshDatabase;

    private Product $gula;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(today()->setTime(14, 0));
        $this->actingAs(User::factory()->create());
        $this->gula = Product::factory()->create(['name' => 'GULA', 'unit' => 'kg']);
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 18000, 'effective_from' => now()->subDay()]);
    }

    private function push(array $payload, string $type = 'transaction.create'): array
    {
        return $this->postJson('/sync/push', ['operations' => [['id' => (string) Str::uuid(), 'type' => $type, 'payload' => $payload]]])
            ->assertOk()
            ->json('results.0');
    }

    private function data(string $time, array $extra = []): array
    {
        return array_merge([
            'transacted_at' => $time,
            'sale_type' => 'retail',
            'payment_status' => 'paid',
            'customer' => null,
            'items' => [['product_uuid' => $this->gula->uuid, 'quantity' => '1', 'unit_price' => 18000, 'discount' => 0, 'price_mode' => 'this_only']],
        ], $extra);
    }

    public function test_create_and_edit_pages_are_react(): void
    {
        $this->get('/transactions/create')->assertOk()->assertInertia(fn (Assert $page) => $page->component('transactions/create'));

        $transaction = app(TransactionService::class)->create([
            'transacted_at' => now()->subHour()->format('Y-m-d H:i'),
            'payment_status' => 'unpaid',
            'customer' => null,
            'items' => [['product_id' => $this->gula->id, 'quantity' => '1,5', 'unit_price' => 18000]],
        ]);

        $this->get("/transactions/{$transaction->id}/edit")->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('transactions/edit')
            ->where('transaction.status', 'confirmed')
            ->where('transaction.payment_status', 'unpaid')
            ->where('transaction.items.0.product_uuid', $this->gula->uuid)
            ->where('transaction.items.0.quantity', 1.5));
    }

    public function test_paid_transaction_edit_page_redirects_with_message(): void
    {
        $transaction = app(TransactionService::class)->create([
            'transacted_at' => now()->subHour()->format('Y-m-d H:i'),
            'payment_status' => 'paid',
            'customer' => null,
            'items' => [['product_id' => $this->gula->id, 'quantity' => 1, 'unit_price' => 18000]],
        ]);

        $this->get("/transactions/{$transaction->id}/edit")
            ->assertRedirect("/transactions/{$transaction->id}")
            ->assertSessionHas('error', 'Transaksi ini tidak bisa diubah karena sudah dibayar atau dibatalkan.');
    }

    public function test_device_time_a_little_ahead_is_saved_with_server_time(): void
    {
        $result = $this->push(['uuid' => (string) Str::uuid(), 'data' => $this->data(now()->addMinutes(3)->toIso8601String())]);

        $this->assertSame('applied', $result['status']);
        $this->assertSame(now()->format('Y-m-d H:i'), Transaction::first()->transacted_at->format('Y-m-d H:i'));
    }

    public function test_device_time_far_in_the_future_is_rejected(): void
    {
        $result = $this->push(['uuid' => (string) Str::uuid(), 'data' => $this->data(now()->addHour()->toIso8601String())]);

        $this->assertSame('rejected', $result['status']);
        $this->assertSame('Tanggal transaksi tidak boleh di masa depan.', $result['message']);
        $this->assertSame(['transacted_at' => ['Tanggal transaksi tidak boleh di masa depan.']], $result['errors']);
    }

    public function test_device_time_in_the_past_is_kept(): void
    {
        $at = now()->subDays(2)->setTime(9, 30);

        $this->push(['uuid' => (string) Str::uuid(), 'data' => $this->data($at->toIso8601String())]);

        $this->assertSame($at->format('Y-m-d H:i'), Transaction::first()->transacted_at->format('Y-m-d H:i'));
    }

    public function test_rejected_errors_use_form_row_keys(): void
    {
        $result = $this->push(['uuid' => (string) Str::uuid(), 'data' => $this->data(now()->toIso8601String(), [
            'items' => [
                ['product_uuid' => $this->gula->uuid, 'quantity' => '1', 'unit_price' => 18000],
                ['product_uuid' => $this->gula->uuid, 'quantity' => '1', 'unit_price' => 1000, 'discount' => 5000],
            ],
        ])]);

        $this->assertSame('rejected', $result['status']);
        $this->assertSame(['items.1.discount' => ['Diskon melebihi nilai baris.']], $result['errors']);
    }

    public function test_livewire_transaction_form_is_removed(): void
    {
        $this->assertFileDoesNotExist(app_path('Livewire/TransactionForm.php'));
        $this->assertFileDoesNotExist(resource_path('views/livewire/transaction-form.blade.php'));
        $this->assertFileDoesNotExist(resource_path('views/transactions/create.blade.php'));
        $this->assertFileDoesNotExist(resource_path('views/transactions/edit.blade.php'));
    }
}
```

Buat `tests/e2e/transaksi-offline.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

// Tugas 55: form transaksi menyimpan ke database lokal dulu. Saat offline, transaksi menunggu
// di perangkat dan terkirim setelah koneksi kembali.
test('transaksi dicatat saat offline lalu terkirim saat online', async ({ page, context }) => {
    const suffix = Date.now();
    const name = `Offline ${suffix}`;

    // Barang dibuat online, lalu form dibuka dan menunggu data lokal tersinkron.
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await page.getByLabel('Satuan').selectOption('pcs');
    await page.getByLabel('Harga jual').fill('3000');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
    await page.goto('/transactions/create');
    await expect(page.locator('[data-sync-status="idle"]')).toBeVisible();

    await context.setOffline(true);

    // Cari barang bekerja dari database lokal.
    await page.getByPlaceholder('Ketik nama barang').fill(String(suffix));
    await page.getByRole('button', { name: new RegExp(name, 'i') }).first().click();
    await expect(page.getByLabel('Harga satuan')).toHaveValue('3.000');
    await page.getByLabel('Jumlah').fill('4');
    await page.getByLabel('Status bayar').selectOption('unpaid');
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();

    await expect(page.getByText('Tersimpan di HP. Nomor transaksi dibuat saat terhubung ke internet.')).toBeVisible();
    await expect(page.getByPlaceholder('Ketik nama barang')).toHaveValue('');
    await expect(page.locator('[data-sync-status]')).toContainText('1 menunggu dikirim');

    await context.setOffline(false);
    await page.locator('[data-sync-status]').click();
    await expect(page.locator('[data-sync-status="idle"]')).toContainText('Tersinkron');

    await page.goto('/transactions?payment_status=unpaid');
    await page.locator('[data-transaction-row]').filter({ hasText: 'Rp12.000' }).first().click();
    await expect(page.getByRole('heading', { name: /TRX-\d{8}-\d{3}/, level: 1 })).toBeVisible();
    await expect(page.getByRole('link', { name: name.toUpperCase() })).toBeVisible();
});

test('galat dari server ditampilkan di form tanpa menyimpan', async ({ page }) => {
    await page.goto('/transactions/create');
    const name = `Diskon ${Date.now()}`;
    await page.getByPlaceholder('Ketik nama barang').fill(name);
    await page.getByRole('button', { name: `+ Tambah "${name}" sebagai barang baru` }).click();
    await page.getByLabel('Harga jual').fill('1000');
    await page.getByLabel('Diskon').fill('5000');
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();

    // Diperiksa di perangkat sebelum dikirim, dengan pesan yang sama seperti server.
    await expect(page.getByText('Diskon melebihi nilai baris.')).toBeVisible();
    await expect(page).toHaveURL(/\/transactions\/create$/);
});
```

## Kriteria selesai

- [ ] `npm run typecheck` berhasil.
- [ ] `npm run test:unit` lulus: 44 tes.
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua: 381 tes (berkurang karena tes Livewire dihapus; lihat catatan jam di README instruksi).
- [ ] `npm run test:e2e` lulus semua: 66 tes (bertambah 2). Semua tes e2e lama form transaksi lulus tanpa diubah, kecuali dua penanda `.list-group` di atas.
- [ ] Di browser: buat transaksi online (membuka detail), simpan draf, ubah draf lalu "Simpan & transaksi baru", dan buat transaksi saat mode pesawat aktif (status navbar "1 menunggu dikirim", lalu terkirim setelah online).
- [ ] `app/Livewire/TransactionForm.php` sudah tidak ada.
- [ ] `README.md` proyek sudah diperbarui.

## Jangan lakukan

- Jangan memanggil server langsung dari form (selain lewat `syncEngine`). Semua simpan lewat database lokal dan outbox.
- Jangan menghitung nomor transaksi di perangkat. Nomor tetap dari server.
- Jangan mengubah `TransactionService`. Aturan simpan tetap di server.
- Jangan menghapus `BulkTransactionForm` atau `_product-results.blade.php` di tugas ini.
- Jangan menghapus atau melemahkan tes selain yang disebut di atas.
