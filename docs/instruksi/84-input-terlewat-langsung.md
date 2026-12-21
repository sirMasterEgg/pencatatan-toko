# Tugas 84: Input Transaksi Terlewat dan Drafnya Langsung ke Server

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, lalu `00f-aturan-tanpa-offline.md`
Prasyarat: tugas 01 sampai 83 selesai.

## Tujuan

Tabel input transaksi terlewat dikirim ke `POST /transactions/bulk`, dan drafnya disimpan di server. Setelah tugas ini tidak ada lagi form yang memakai database lokal.

| Tombol | Yang terjadi |
|---|---|
| "Simpan semua", semua nota benar | Semua tersimpan, draf dihapus, pindah ke daftar transaksi dengan pesan "N transaksi terlewat berhasil disimpan." |
| "Simpan semua", ada nota salah | Nota yang benar tersimpan. Nota yang salah (menurut browser atau server) tetap di layar dengan galatnya. Jika ada draf, isinya diganti dengan sisa nota |
| "Simpan draf" | Draf disimpan di server dan bisa dilanjutkan dari HP atau laptop mana pun. Tetap hanya ada satu draf |
| "Buang draf" | Draf di server dihapus dan tabel dikosongkan |

Aturan lain:

- `uuid` setiap nota adalah `key` baris kepalanya. Menekan "Simpan semua" lagi setelah internet putus, atau dari perangkat lain yang membuka draf yang sama, tidak membuat transaksi ganda.
- Harga acuan mengikuti tanggal nota, jadi `catalog` halaman ini berisi riwayat harga (`build(withHistory: true)`).
- Saat draf dibuka, barang yang sudah nonaktif dan pelanggan yang sudah dihapus dikosongkan oleh server.

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 39 dan 56, draf | Per perangkat di Dexie. Tabel server hanya dibaca untuk draf lama | Di server saja, satu draf untuk semua perangkat |
| 56, simpan | `submitBulk()` menulis ke Dexie lalu sinkron | `checkNotas()`, `router.post`, lalu `applyResult()` |
| 56, halaman | `TransactionController::bulk()`, prop `legacyDraft` | `BulkTransactionController::create()`, prop `catalog`, `draft`, `result` |
| 55, `lib/local-flash.ts` | Pesan sukses dari browser | Dihapus. Semua pesan dari session server |

### Tes lama yang diubah atau dihapus

- Dihapus: `tests/e2e/input-terlewat-offline.spec.js`.
- Diubah: `tests/js/bulk-form.test.ts`, `tests/js/limits.test.ts`, `tests/Feature/BulkPageTest.php`.
- Tes e2e lama `input-transaksi-terlewat.spec.js`, `draf-input-terlewat.spec.js`, dan `baris-otomatis.spec.js` tidak diubah dan harus tetap lulus.

## Yang dibuat

- `tests/e2e/input-terlewat-online.spec.js`

## Yang diubah

- `app/Http/Controllers/BulkTransactionController.php`
- `app/Http/Controllers/TransactionController.php`
- `resources/js/components/bulk-transactions-form.tsx`
- `resources/js/components/flash-messages.tsx`
- `resources/js/components/transaction-form.tsx`
- `resources/js/lib/bulk-form.ts`
- `resources/js/lib/bulk-save.ts`
- `resources/js/pages/transactions/bulk.tsx`
- `routes/web.php`
- `tests/Feature/BulkPageTest.php`
- `tests/js/bulk-form.test.ts`
- `tests/js/limits.test.ts`
- `phpstan-baseline.neon` (lewat perintah)

## Yang dihapus

- `resources/js/lib/local-flash.ts`
- `tests/e2e/input-terlewat-offline.spec.js`

## Langkah

Kerjakan berurutan. Setiap potongan "Ganti ... menjadi ..." harus cocok persis dan hanya ada di satu tempat. Jika tidak cocok, berhenti dan laporkan.

### 1. Logika tabel

Semua `product_uuid` dan `customer_uuid` menjadi `product_id` dan `customer_id`.

`resources/js/lib/bulk-form.ts`:

Ganti (1 dari 13):

```ts
// Logika tabel input transaksi terlewat (tugas 30, 38, 39; React dan offline-first sejak tugas 56).
// Padanan App\Livewire\BulkTransactionForm yang dihapus di tugas 56. Tidak menyentuh database.
```

menjadi:

```ts
// Logika tabel input transaksi terlewat (tugas 30, 38, 39; React sejak tugas 56, disimpan langsung ke server sejak tugas 84).
```

Ganti (2 dari 13):

```ts
import { calculateSubtotal, localDateTime } from '@/lib/transaction-form';
```

menjadi:

```ts
import { calculateSubtotal } from '@/lib/transaction-form';
```

Ganti (3 dari 13):

```ts
    date: string; // "YYYY-MM-DD"
    customer_uuid: string | null;
```

menjadi:

```ts
    date: string; // "YYYY-MM-DD"
    customer_id: number | null;
```

Ganti (4 dari 13):

```ts
    product_search: string;
    product_uuid: string | null;
```

menjadi:

```ts
    product_search: string;
    product_id: number | null;
```

Ganti (5 dari 13):

```ts
        date: '',
        customer_uuid: null,
```

menjadi:

```ts
        date: '',
        customer_id: null,
```

Ganti (6 dari 13):

```ts
        product_search: '',
        product_uuid: null,
```

menjadi:

```ts
        product_search: '',
        product_id: null,
```

Ganti (7 dari 13):

```ts
    return row.product_uuid === null && row.product_search.trim() === '';
```

menjadi:

```ts
    return row.product_id === null && row.product_search.trim() === '';
```

Ganti (8 dari 13):

```ts
): Pick<BulkRow, 'date' | 'customer_uuid' | 'customer_label' | 'sale_type' | 'payment_status'> {
    return {
        date: row.date,
        customer_uuid: row.customer_uuid,
```

menjadi:

```ts
): Pick<BulkRow, 'date' | 'customer_id' | 'customer_label' | 'sale_type' | 'payment_status'> {
    return {
        date: row.date,
        customer_id: row.customer_id,
```

Ganti (9 dari 13):

```ts
/** Validasi satu nota di perangkat. Pesan sama dengan BulkTransactionForm dan TransactionService. */
```

menjadi:

```ts
/** Validasi satu nota di browser. Pesan sama dengan TransactionService. Server tetap memvalidasi ulang. */
```

Ganti (10 dari 13):

```ts
        if (row.product_uuid === null) {
```

menjadi:

```ts
        if (row.product_id === null) {
```

Ganti (11 dari 13):

```ts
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
```

menjadi:

```ts
/**
 * Satu nota untuk POST /transactions/bulk. uuid memakai key baris kepala, jadi kiriman ulang nota yang sama
 * tidak membuat transaksi ganda. transacted_at null: nota hari ini, server memakai waktunya sendiri.
 */
export function notaPayload(rows: BulkRow[], now: Date = new Date()) {
    const header = rows[0];

    return {
        uuid: header.key,
        transacted_at: header.date === dateOnly(now) ? null : `${header.date}T12:00`,
        sale_type: header.sale_type,
        payment_status: header.payment_status,
        customer: header.customer_id === null ? null : { id: header.customer_id },
        items: rows.map((row) => ({
            product_id: row.product_id,
```

Ganti (12 dari 13):

```ts
/**
 * Galat dari server ("items.0.quantity", "transacted_at", ...) menjadi [key baris, kolom].
 * Padanan BulkTransactionForm::errorTarget.
```

menjadi:

```ts
export type NotaPayload = ReturnType<typeof notaPayload>;

/**
 * Galat dari server ("items.0.quantity", "transacted_at", ...) menjadi [key baris, kolom].
```

Ganti (13 dari 13):

```ts
}

/** Waktu draf disimpan, untuk teks "Draf tersimpan dd/mm/yyyy hh:mm". */
export function draftTimeLabel(iso: string): string {
    const value = localDateTime(new Date(iso));

    return `${value.slice(8, 10)}/${value.slice(5, 7)}/${value.slice(0, 4)} ${value.slice(11, 16)}`;
}
```

menjadi:

```ts
}
```

### 2. Harga acuan dan hasil simpan

Ganti seluruh isi `resources/js/lib/bulk-save.ts` dengan:

```ts
// Harga acuan dan kiriman input transaksi terlewat (tugas 56, disimpan langsung ke server sejak tugas 84).
import {
    dateOnly,
    errorTarget,
    headerIndexFor,
    notaGroups,
    notaPayload,
    transactedAtFor,
    validateNota,
    type BulkErrors,
    type BulkRow,
    type NotaPayload,
} from '@/lib/bulk-form';
import { customerPrice, productPrice } from '@/lib/catalog';
import { parseRupiah, thousands } from '@/lib/format';
import type { FormCatalog } from '@/types';

/**
 * Harga acuan satu barang pada tanggal nota: harga pelanggan pada tanggal itu, atau harga umum pada tanggal itu
 * (harga pertama jika tanggalnya sebelum harga pertama). Nota hari ini memakai harga terbaru.
 */
export function referencePrice(
    catalog: FormCatalog,
    productId: number,
    header: BulkRow,
    now: Date = new Date(),
): number | null {
    const at = header.date === dateOnly(now) ? null : transactedAtFor(header.date, now);

    return customerPrice(catalog, header.customer_id, productId, at) ?? productPrice(catalog, productId, at);
}

/** Baris yang harganya kosong atau belum diubah mengikuti harga acuan terbaru (setelah barang, tanggal, pelanggan, atau nota berubah). */
export function refreshPrices(catalog: FormCatalog, rows: BulkRow[], now: Date = new Date()): BulkRow[] {
    return rows.map((row, i) => {
        if (row.product_id === null) {
            return row;
        }

        const reference = referencePrice(catalog, row.product_id, rows[headerIndexFor(rows, i)], now);
        const untouched = row.unit_price.trim() === '' || parseRupiah(row.unit_price) === row.reference_price;

        return {
            ...row,
            unit_price: untouched ? thousands(reference) : row.unit_price,
            reference_price: reference,
        };
    });
}

/** Hasil simpan dari server (BulkTransactionController::store), per uuid nota. */
export type BulkResult = {
    saved: { uuid: string; id: number; number: string }[];
    failed: Record<string, Record<string, string>>;
};

/** Nota yang lolos pemeriksaan di browser, dan galat nota yang tidak lolos. */
export function checkNotas(
    rows: BulkRow[],
    decimalUnits: string[],
    now: Date = new Date(),
): { notas: NotaPayload[]; errors: BulkErrors } {
    const notas: NotaPayload[] = [];
    const errors: BulkErrors = {};

    for (const group of notaGroups(rows)) {
        const found = validateNota(group, decimalUnits, now);

        if (Object.keys(found).length > 0) {
            Object.assign(errors, found);
        } else {
            notas.push(notaPayload(group, now));
        }
    }

    return { notas, errors };
}

/** Baris yang belum tersimpan beserta galatnya, setelah server menjawab. Galat dari browser ikut dipertahankan. */
export function applyResult(
    rows: BulkRow[],
    result: BulkResult,
    localErrors: BulkErrors,
): { rows: BulkRow[]; errors: BulkErrors } {
    const saved = new Set(result.saved.map((nota) => nota.uuid));
    const errors: BulkErrors = { ...localErrors };
    const left: BulkRow[] = [];

    for (const group of notaGroups(rows)) {
        // uuid nota adalah key baris kepalanya (lihat notaPayload).
        const uuid = group[0].key;

        if (saved.has(uuid)) {
            continue;
        }

        left.push(...group);

        for (const [field, message] of Object.entries(result.failed[uuid] ?? {})) {
            const [key, column] = errorTarget(field, group);
            errors[key] = { ...(errors[key] ?? {}), [column]: errors[key]?.[column] ?? message };
        }
    }

    return { rows: left, errors };
}
```

### 3. Komponen

Jangan menulis ulang seluruh file: terapkan potongan di bawah satu per satu, dari atas ke bawah.

`resources/js/components/bulk-transactions-form.tsx`:

Ganti (1 dari 23):

```tsx
import { liveQuery } from 'dexie';
import { useEffect, useRef, useState, type FormEvent } from 'react';
```

menjadi:

```tsx
import { useEffect, useState, type FormEvent } from 'react';
```

Ganti (2 dari 23):

```tsx
import { NativeSelect } from '@/components/ui/native-select';
import { useSyncStatus } from '@/hooks/use-sync-status';
```

menjadi:

```tsx
import { NativeSelect } from '@/components/ui/native-select';
```

Ganti (3 dari 23):

```tsx
    draftRows,
    draftTimeLabel,
```

menjadi:

```tsx
    draftRows,
```

Ganti (4 dari 23):

```tsx
import {
    discardDraft,
    loadDraft,
    mergePrices,
    referencePrice,
    refreshPrices,
    saveDraft,
    submitBulk,
    type StoredDraft,
} from '@/lib/bulk-save';
import { db } from '@/lib/db';
import { rupiah, thousands } from '@/lib/format';
import { setLocalFlash } from '@/lib/local-flash';
import {
    customerDisplayName,
    searchCustomers,
    searchProducts,
    settings,
    type ProductOption,
    type Settings,
} from '@/lib/local-queries';
import { syncEngine } from '@/lib/sync-engine';
import { cn } from '@/lib/utils';
import type { SharedProps } from '@/types';
import type { LocalCustomer } from '@/types/local';
```

menjadi:

```tsx
import { applyResult, checkNotas, referencePrice, refreshPrices, type BulkResult } from '@/lib/bulk-save';
import { customerDisplayName, searchCustomers, searchProducts, type ProductOption } from '@/lib/catalog';
import { rupiah, thousands } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { CatalogCustomer, FormCatalog, SharedProps } from '@/types';

/** Draf dari server (tugas 39 dan 84). saved_at sudah berupa teks "dd/mm/yyyy hh:mm". */
export type BulkDraft = { saved_at: string; state: BulkState };
```

Ganti (5 dari 23):

```tsx
 * Tabel input transaksi terlewat (tugas 30, 38, 39; React dan offline-first sejak tugas 56).
 * Dipakai halaman /transactions/bulk dan mode offline (tugas 57).
 * legacyDraft: draf lama dari server (tabel bulk_transaction_drafts, tugas 39), dipakai sekali jika perangkat belum punya draf.
 */
export function BulkTransactionsForm({ legacyDraft }: { legacyDraft: StoredDraft | null }) {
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
                        ? {
                              ...row,
                              product_search: row.name,
                              product_uuid: null,
                              name: '',
                              unit: '',
                              unit_price: '',
                              reference_price: null,
                          }
                        : row;
                }),
            );
            const loaded = { ...draft.state, rows: rows.length === 0 ? freshState().rows : rows };
            setState({ ...loaded, rows: ensureTrailingRow(loaded) });
            setDraftSavedAt(draft.saved_at);
        })();
    }, [legacyDraft]);

    // Cari barang dan pelanggan per baris (300 ms, sejak huruf pertama), dari database lokal.
    const searchKey = state.rows
        .map(
            (row) =>
                `${row.key}:${row.product_uuid ?? ''}:${row.product_search}:${row.customer_uuid ?? ''}:${row.customer_search}`,
        )
        .join('|');
    useEffect(() => {
        const subscriptions: { unsubscribe(): void }[] = [];
        const timer = setTimeout(() => {
            state.rows.forEach((row) => {
                if (row.product_uuid === null && row.product_search.trim() !== '') {
                    subscriptions.push(
                        liveQuery(() => searchProducts(db, row.product_search)).subscribe({
                            next: (items) =>
                                setProductResults((current) => ({
                                    ...current,
                                    [row.key]: { term: row.product_search, items },
                                })),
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
                    ? {
                          ...row,
                          product_uuid: product.uuid,
```

menjadi:

```tsx
 * Tabel input transaksi terlewat (tugas 30, 38, 39; React sejak tugas 56, disimpan langsung ke server sejak tugas 84).
 * Barang, harga, dan pelanggan dicari di browser dari catalog yang dimuat bersama halaman.
 */
export function BulkTransactionsForm({ catalog, draft }: { catalog: FormCatalog; draft: BulkDraft | null }) {
    const config = usePage<SharedProps>().props.shop;
    // Draf dimuat otomatis saat halaman dibuka (tugas 39).
    const [state, setState] = useState<BulkState>(() => {
        const initial = draft?.state ?? freshState();

        return { ...initial, rows: ensureTrailingRow(initial) };
    });
    const [errors, setErrors] = useState<BulkErrors>({});
    const [tableError, setTableError] = useState<string | null>(null);
    const [saved, setSaved] = useState<BulkResult['saved']>([]);
    const [productResults, setProductResults] = useState<Record<string, { term: string; items: ProductOption[] }>>({});
    const [customerResults, setCustomerResults] = useState<Record<string, CatalogCustomer[]>>({});
    const [saving, setSaving] = useState(false);

    // Cari barang dan pelanggan per baris (300 ms, sejak huruf pertama).
    const searchKey = state.rows
        .map(
            (row) =>
                `${row.key}:${row.product_id ?? ''}:${row.product_search}:${row.customer_id ?? ''}:${row.customer_search}`,
        )
        .join('|');
    useEffect(() => {
        const timer = setTimeout(() => {
            const products: typeof productResults = {};
            const customers: typeof customerResults = {};

            state.rows.forEach((row) => {
                if (row.product_id === null && row.product_search.trim() !== '') {
                    products[row.key] = {
                        term: row.product_search,
                        items: searchProducts(catalog, row.product_search, config.units),
                    };
                }
                if (row.customer_id === null) {
                    customers[row.key] = searchCustomers(catalog, row.customer_search);
                }
            });
            setProductResults(products);
            setCustomerResults(customers);
        }, 300);

        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchKey, catalog]);

    /**
     * Ubah baris, lalu (jika diminta) perbarui harga acuan: setelah barang, tanggal, pelanggan, atau nota berubah.
     */
    function updateRows(change: (state: BulkState) => BulkRow[], withPrices = false) {
        setState((current) => {
            const rows = change(current);

            return { ...current, rows: withPrices ? refreshPrices(catalog, rows) : rows };
        });
    }

    const setRow = (index: number, patch: Partial<BulkRow>, withPrices = false) =>
        updateRows(({ rows }) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)), withPrices);

    function typeProduct(index: number, value: string) {
        updateRows((current) => {
            const rows = current.rows.map((row, i) => (i === index ? { ...row, product_search: value } : row));

            // Mengetik barang memunculkan baris kosong baru di bawah (tugas 38).
            return value.trim() === '' ? rows : ensureTrailingRow({ ...current, rows });
        });
    }

    function pickProduct(index: number, product: ProductOption) {
        updateRows((current) => {
            const reference = referencePrice(catalog, product.id, current.rows[headerIndexFor(current.rows, index)]);
            const rows = current.rows.map((row, i) =>
                i === index
                    ? {
                          ...row,
                          product_id: product.id,
```

Ganti (6 dari 23):

```tsx
            return ensureTrailingRow({ ...stateRef.current, rows: next });
        });
    }

    function pickCustomer(index: number, customer: LocalCustomer) {
        setRow(
            index,
            {
                customer_uuid: customer.uuid,
```

menjadi:

```tsx
            return ensureTrailingRow({ ...current, rows });
        });
    }

    function pickCustomer(index: number, customer: CatalogCustomer) {
        setRow(
            index,
            {
                customer_id: customer.id,
```

Ganti (7 dari 23):

```tsx
    async function storeDraft() {
        setMessage(null);
```

menjadi:

```tsx
    function sendDraft(rows: BulkRow[]) {
        router.put(
            '/transactions/bulk/draft',
            { default_payment_status: state.defaultPaymentStatus, rows: draftRows(rows) },
            {
                preserveScroll: true,
                onError: (received) => setTableError(Object.values(received)[0]),
                onFinish: () => setSaving(false),
            },
        );
        setSaving(true);
    }

    function storeDraft() {
```

Ganti (8 dari 23):

```tsx
        const draft = await saveDraft(db, { ...state, rows: draftRows(state.rows) });
        setDraftSavedAt(draft.saved_at);
    }

    async function throwDraft() {
```

menjadi:

```tsx
        sendDraft(state.rows);
    }

    function throwDraft() {
```

Ganti (9 dari 23):

```tsx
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
```

menjadi:

```tsx
        router.delete('/transactions/bulk/draft', {
            onSuccess: () => {
                setErrors({});
                setSaved([]);
                setTableError(null);
                setState(freshState());
            },
        });
    }

    // Nota yang belum tersimpan tetap di layar, nota lain sudah tersimpan.
    function showResult(result: BulkResult, localErrors: BulkErrors) {
        const left = applyResult(state.rows, result, localErrors);
        const rows = ensureTrailingRow({ ...state, rows: left.rows });
        setState({ ...state, rows });
        setErrors(left.errors);
        setSaved(result.saved);
        setTableError('Nota yang ditandai merah belum tersimpan. Perbaiki lalu tekan "Simpan semua" lagi.');

        if (draft !== null && result.saved.length > 0) {
            sendDraft(rows);
        }
    }

    function submit(event: FormEvent) {
        event.preventDefault();
```

Ganti (10 dari 23):

```tsx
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
            setMessage({
                variant: 'success',
                text: `${result.saved.length + result.queued} nota tersimpan di HP. Nomor transaksi dibuat saat terhubung ke internet.`,
            });
```

menjadi:

```tsx
        const { notas, errors: localErrors } = checkNotas(state.rows, config.decimal_units);

        if (notas.length === 0) {
            showResult({ saved: [], failed: {} }, localErrors);
```

Ganti (11 dari 23):

```tsx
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
```

menjadi:

```tsx
        // Jika semua nota tersimpan, server membuka daftar transaksi. Jika tidak, hasilnya ada di prop result.
        router.post(
            '/transactions/bulk',
            { complete: Object.keys(localErrors).length === 0, notas },
            {
                onSuccess: (page) => {
                    const { result } = page.props as { result?: BulkResult | null };

                    if (result) {
                        showResult(result, localErrors);
                    }
                },
                onError: (received) => setTableError(Object.values(received)[0]),
                onFinish: () => setSaving(false),
            },
        );
        setSaving(true);
```

Ganti (12 dari 23):

```tsx
            {draftSavedAt !== null && (
                <Alert className="mb-3 flex flex-wrap items-center justify-between gap-2" data-draft-info>
                    <span>
                        Draf tersimpan {draftTimeLabel(draftSavedAt)}. Buka halaman ini lagi kapan saja untuk
                        melanjutkan.
                    </span>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="text-destructive"
                        onClick={() => void throwDraft()}
                    >
                        Buang draf
                    </Button>
                </Alert>
            )}
            {message && (
                <Alert variant={message.variant} className="mb-3">
                    {message.text}
```

menjadi:

```tsx
            {draft !== null && (
                <Alert className="mb-3 flex flex-wrap items-center justify-between gap-2" data-draft-info>
                    <span>Draf tersimpan {draft.saved_at}. Buka halaman ini lagi kapan saja untuk melanjutkan.</span>
                    <Button type="button" variant="outline" size="sm" className="text-destructive" onClick={throwDraft}>
                        Buang draf
                    </Button>
```

Ganti (13 dari 23):

```tsx
                const searchReady = searched?.term === row.product_search && !syncing;
```

menjadi:

```tsx
                const searchReady = searched?.term === row.product_search;
```

Ganti (14 dari 23):

```tsx
                                onChange={(e) => updateRows((rows) => changeNota(rows, i, e.target.value))}
                                onBlur={() => updateRows((rows) => rows, true)}
```

menjadi:

```tsx
                                onChange={(e) => updateRows(({ rows }) => changeNota(rows, i, e.target.value))}
                                onBlur={() => updateRows(({ rows }) => rows, true)}
```

Ganti (15 dari 23):

```tsx
                                onClick={() => updateRows((rows) => removeRow({ ...stateRef.current, rows }, i), true)}
```

menjadi:

```tsx
                                onClick={() => updateRows((current) => removeRow(current, i), true)}
```

Ganti (16 dari 23):

```tsx
                                    {row.customer_uuid !== null ? (
```

menjadi:

```tsx
                                    {row.customer_id !== null ? (
```

Ganti (17 dari 23):

```tsx
                                                        {
                                                            customer_uuid: null,
```

menjadi:

```tsx
                                                        {
                                                            customer_id: null,
```

Ganti (18 dari 23):

```tsx
                                                            <button
                                                                key={customer.uuid}
```

menjadi:

```tsx
                                                            <button
                                                                key={customer.id}
```

Ganti (19 dari 23):

```tsx
                            <span className="text-xs text-muted-foreground lg:hidden">Barang</span>
                            {row.product_uuid !== null ? (
```

menjadi:

```tsx
                            <span className="text-xs text-muted-foreground lg:hidden">Barang</span>
                            {row.product_id !== null ? (
```

Ganti (20 dari 23):

```tsx
                                            setRow(i, {
                                                product_uuid: null,
```

menjadi:

```tsx
                                            setRow(i, {
                                                product_id: null,
```

Ganti (21 dari 23):

```tsx
                                    {fieldError(row, 'product_search') && (
                                        <p className="text-xs text-destructive">{fieldError(row, 'product_search')}</p>
                                    )}
                                    {row.product_search.trim() !== '' && searchReady && searched.items.length > 0 && (
                                        <ProductResults
                                            results={searched.items}
                                            onPick={(product) => void pickProduct(i, product)}
                                        />
                                    )}
                                </>
```

menjadi:

```tsx
                                    {row.product_search.trim() !== '' && searchReady && searched.items.length > 0 && (
                                        <ProductResults
                                            results={searched.items}
                                            onPick={(product) => pickProduct(i, product)}
                                        />
                                    )}
                                </>
                            )}
                            {/* Juga untuk barang yang sudah dipilih: server bisa menolaknya, misalnya karena baru dinonaktifkan. */}
                            {fieldError(row, 'product_search') && (
                                <p className="text-xs text-destructive">{fieldError(row, 'product_search')}</p>
```

Ganti (22 dari 23):

```tsx
                    onClick={() => updateRows((rows) => addNota({ ...stateRef.current, rows }))}
```

menjadi:

```tsx
                    onClick={() => updateRows(addNota)}
```

Ganti (23 dari 23):

```tsx
                        onClick={() => void storeDraft()}
```

menjadi:

```tsx
                        onClick={storeDraft}
```

`resources/js/components/transaction-form.tsx`:

Ganti (1 dari 2):

```tsx
export function ProductResults<T extends { id: number | null; name: string; unit: string; price: number | null }>({
    results,
    onPick,
}: {
    results: T[];
    onPick: (product: T) => void;
```

menjadi:

```tsx
export function ProductResults({
    results,
    onPick,
}: {
    results: ProductOption[];
    onPick: (product: ProductOption) => void;
```

Ganti (2 dari 2):

```tsx
                        key={product.id ?? product.name}
```

menjadi:

```tsx
                        key={product.id}
```

### 4. Halaman dan pesan

Ganti seluruh isi `resources/js/pages/transactions/bulk.tsx` dengan:

```tsx
import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { BulkTransactionsForm, type BulkDraft } from '@/components/bulk-transactions-form';
import type { FormCatalog } from '@/types';

// Input transaksi terlewat (tugas 30, React sejak tugas 56, disimpan langsung ke server sejak tugas 84).
// Prop result (hasil simpan jika ada nota yang tertahan) dibaca BulkTransactionsForm setelah kirim.
export default function BulkTransactions({ catalog, draft }: { catalog: FormCatalog; draft: BulkDraft | null }) {
    return (
        <AppLayout>
            <Head title="Input transaksi terlewat" />
            <h1 className="mb-3 text-2xl font-semibold">Input transaksi terlewat</h1>
            <BulkTransactionsForm catalog={catalog} draft={draft} />
        </AppLayout>
    );
}
```

Ganti seluruh isi `resources/js/components/flash-messages.tsx` dengan:

```tsx
import { usePage } from '@inertiajs/react';
import { Alert } from '@/components/ui/alert';
import type { SharedProps } from '@/types';

// Pesan sukses dan galat dari session('success') dan session('error') (tugas 43).
export function FlashMessages() {
    const { flash } = usePage<SharedProps>().props;

    return (
        <>
            {flash.success && (
                <Alert variant="success" className="mb-3">
                    {flash.success}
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

```bash
git rm resources/js/lib/local-flash.ts
```

### 5. Server

`app/Http/Controllers/BulkTransactionController.php`:

Ganti (1 dari 4):

```php
use App\Models\BulkTransactionDraft;
use App\Models\Transaction;
```

menjadi:

```php
use App\Models\BulkTransactionDraft;
use App\Models\Customer;
use App\Models\Product;
use App\Models\Transaction;
use App\Services\FormCatalogService;
```

Ganti (2 dari 4):

```php
use Illuminate\Validation\ValidationException;

/**
 * Simpan input transaksi terlewat langsung ke server (tugas 81).
```

menjadi:

```php
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Input transaksi terlewat dan drafnya, disimpan langsung ke server (tugas 81 dan 84).
```

Ganti (3 dari 4):

```php
    public const MAX_ROWS = 100;

    /**
```

menjadi:

```php
    public const MAX_ROWS = 100;

    /**
     * Halaman input transaksi terlewat. result: hasil store() jika ada nota yang belum tersimpan.
     */
    public function create(FormCatalogService $catalog): Response
    {
        return Inertia::render('transactions/bulk', [
            // Dengan riwayat harga: harga acuan mengikuti tanggal nota.
            'catalog' => $catalog->build(withHistory: true),
            'draft' => self::draft(),
            'result' => session('bulk_result'),
        ]);
    }

    /**
```

Ganti (4 dari 4):

```php
    /**
     * "Buang draf".
```

menjadi:

```php
    /**
     * Draf untuk form. Barang yang sudah tidak bisa dipilih dan pelanggan yang sudah dihapus dikosongkan.
     *
     * @return array{saved_at: string, state: array{defaultPaymentStatus: string, rows: list<array<string, mixed>>}}|null
     */
    private static function draft(): ?array
    {
        $draft = BulkTransactionDraft::current();
        $saved = $draft?->getAttribute('rows');

        if ($draft === null || ! is_array($saved) || $saved === []) {
            return null;
        }

        $rows = array_map(BulkTransactionDraft::cleanRow(...), $saved);
        $products = Product::selectable()->whereIn('id', array_filter(array_column($rows, 'product_id')))->pluck('id')->all();
        $customers = Customer::query()->whereIn('id', array_filter(array_column($rows, 'customer_id')))->pluck('id')->all();

        foreach ($rows as $i => $row) {
            if ($row['product_id'] !== null && ! in_array($row['product_id'], $products, true)) {
                $rows[$i] = [...$row, 'product_search' => $row['name'], 'product_id' => null, 'name' => '', 'unit' => '', 'unit_price' => '', 'reference_price' => null];
            }

            if ($row['customer_id'] !== null && ! in_array($row['customer_id'], $customers, true)) {
                $rows[$i] = [...$rows[$i], 'customer_id' => null, 'customer_label' => ''];
            }
        }

        return [
            'saved_at' => $draft->getAttribute('updated_at')->format('d/m/Y H:i'),
            'state' => ['defaultPaymentStatus' => $draft->default_payment_status, 'rows' => array_values($rows)],
        ];
    }

    /**
     * "Buang draf".
```

`app/Http/Controllers/TransactionController.php`:

Ganti (1 dari 3):

```php
use App\Enums\TransactionStatus;
use App\Models\BulkTransactionDraft;
use App\Models\Customer;
use App\Models\Product;
```

menjadi:

```php
use App\Enums\TransactionStatus;
```

Ganti (2 dari 3):

```php
use Illuminate\Http\Request;
use Illuminate\Support\Str;
```

menjadi:

```php
use Illuminate\Http\Request;
```

Ganti (3 dari 3):

```php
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
```

menjadi:

```php
    public function show(Transaction $transaction): Response
```

`routes/web.php`:

Ganti:

```php
    Route::get('/transactions/bulk', [TransactionController::class, 'bulk'])->name('transactions.bulk');
```

menjadi:

```php
    Route::get('/transactions/bulk', [BulkTransactionController::class, 'create'])->name('transactions.bulk');
```

### 6. Tes

```bash
git rm tests/e2e/input-terlewat-offline.spec.js
```

`tests/js/bulk-form.test.ts`:

Ganti (1 dari 11):

```ts
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { LocalDatabase } from '@/lib/db';
```

menjadi:

```ts
import { describe, expect, it } from 'vite-plus/test';
```

Ganti (2 dari 11):

```ts
    notaGroups,
    notaOperationData,
```

menjadi:

```ts
    notaGroups,
    notaPayload,
```

Ganti (3 dari 11):

```ts
import {
    discardDraft,
    loadDraft,
    mergePrices,
    referencePrice,
    refreshPrices,
    saveDraft,
    submitBulk,
} from '@/lib/bulk-save';

// Tugas 56: input transaksi terlewat. Menggantikan tes Livewire BulkTransactionForm
// (BulkTransactionTest, BulkTransactionDraftTest, dan bagian bulk AutoRowTest).

const NOW = new Date('2026-12-05T09:30:00');
const filled = (values: Partial<BulkRow>): BulkRow =>
    newRow({ product_uuid: 'gula', name: 'GULA PASIR', unit: 'kg', unit_price: '18.000', ...values });
```

menjadi:

```ts
import { applyResult, checkNotas, referencePrice, refreshPrices } from '@/lib/bulk-save';
import type { FormCatalog } from '@/types';

// Tugas 56: input transaksi terlewat. Sejak tugas 84 disimpan langsung ke server (lihat BulkTransactionStoreTest).

const NOW = new Date('2026-12-05T09:30:00');
const filled = (values: Partial<BulkRow>): BulkRow =>
    newRow({ product_id: 1, name: 'GULA PASIR', unit: 'kg', unit_price: '18.000', ...values });
```

Ganti (4 dari 11):

```ts
            date: '2026-12-01',
            customer_uuid: 'c1',
            customer_label: 'BU SARI',
```

menjadi:

```ts
            date: '2026-12-01',
            customer_id: 7,
            customer_label: 'BU SARI',
```

Ganti (5 dari 11):

```ts
            customer_uuid: 'c1',
            sale_type: 'wholesale',
            payment_status: 'unpaid',
            product_uuid: null,
```

menjadi:

```ts
            customer_id: 7,
            sale_type: 'wholesale',
            payment_status: 'unpaid',
            product_id: null,
```

Ganti (6 dari 11):

```ts
        expect(next[1]).toMatchObject({ nota: '2', date: '2026-12-01', customer_uuid: null });
```

menjadi:

```ts
        expect(next[1]).toMatchObject({ nota: '2', date: '2026-12-01', customer_id: null });
```

Ganti (7 dari 11):

```ts
            filled({ key: 'a', nota: '1', date: '2026-12-01', customer_uuid: 'c1' }),
            filled({ key: 'b', nota: '1', date: '' }),
        ];
        const left = removeRow(state(rows), 0, NOW);
        expect(left[0]).toMatchObject({ key: 'b', date: '2026-12-01', customer_uuid: 'c1' });
```

menjadi:

```ts
            filled({ key: 'a', nota: '1', date: '2026-12-01', customer_id: 7 }),
            filled({ key: 'b', nota: '1', date: '' }),
        ];
        const left = removeRow(state(rows), 0, NOW);
        expect(left[0]).toMatchObject({ key: 'b', date: '2026-12-01', customer_id: 7 });
```

Ganti (8 dari 11):

```ts
describe('validasi dan isian operasi', () => {
```

menjadi:

```ts
describe('validasi dan kiriman', () => {
```

Ganti (9 dari 11):

```ts
    it('isian operasi memakai data kepala nota', () => {
        const rows = [
            filled({
                date: '2026-12-03',
                customer_uuid: 'c1',
```

menjadi:

```ts
    it('kiriman memakai data kepala nota; uuid-nya key baris kepala', () => {
        const rows = [
            filled({
                key: 'kepala',
                date: '2026-12-03',
                customer_id: 7,
```

Ganti (10 dari 11):

```ts
        ];
        expect(notaOperationData(rows, NOW)).toEqual({
            transacted_at: new Date('2026-12-03T12:00:00').toISOString(),
            sale_type: 'wholesale',
            payment_status: 'unpaid',
            paid_amount: null,
            note: null,
            customer: { uuid: 'c1' },
            items: [{ product_uuid: 'gula', quantity: '1.5', unit_price: 18000, discount: 0 }],
```

menjadi:

```ts
            filled({ key: 'kedua' }),
        ];
        expect(notaPayload(rows, NOW)).toEqual({
            uuid: 'kepala',
            transacted_at: '2026-12-03T12:00',
            sale_type: 'wholesale',
            payment_status: 'unpaid',
            customer: { id: 7 },
            items: [
                { product_id: 1, quantity: '1.5', unit_price: 18000, discount: 0 },
                { product_id: 1, quantity: '1', unit_price: 18000, discount: 0 },
            ],
        });
        // Nota hari ini: waktunya dari server. Pembeli umum: tanpa pelanggan.
        expect(notaPayload([filled({ date: '2026-12-05' })], NOW)).toMatchObject({
            transacted_at: null,
            customer: null,
```

Ganti (11 dari 11):

```ts
describe('database lokal', () => {
    let db: LocalDatabase;
    let counter = 0;

    beforeEach(async () => {
        db = new LocalDatabase(`tes-bulk-${++counter}`);
        await db.open();
        // Harga gula: 15.000 sejak 30 hari lalu, 18.000 sejak 2 hari lalu (sama dengan BulkTransactionTest).
        await db.productPrices.bulkPut([
            {
                key: 's:1',
                id: 1,
                product_uuid: 'gula',
                sell_price: 15000,
                cost_price: null,
                effective_from: '2026-11-05T09:30:00',
                note: null,
            },
            {
                key: 's:2',
                id: 2,
                product_uuid: 'gula',
                sell_price: 18000,
                cost_price: null,
                effective_from: '2026-12-03T09:30:00',
                note: null,
            },
        ]);
    });

    it('harga acuan pada tanggal nota, harga pelanggan lebih dulu', async () => {
        expect(await referencePrice(db, 'gula', newRow({ date: '2026-12-01' }), NOW)).toBe(15000);
        expect(await referencePrice(db, 'gula', newRow({ date: '2026-12-04' }), NOW)).toBe(18000);
        expect(await referencePrice(db, 'gula', newRow({ date: '2026-10-01' }), NOW)).toBe(15000);

        await db.customerPrices.put({
            key: 's:9',
            id: 9,
            customer_uuid: 'c1',
            product_uuid: 'gula',
            sell_price: 14000,
            effective_from: '2026-11-20T00:00:00',
            note: null,
        });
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

        const offline = await submitBulk(
            db,
            { syncNow: async () => undefined },
            state([good, bad, newRow()]),
            ['kg'],
            false,
            NOW,
        );
        expect(offline).toMatchObject({
            saved: [],
            queued: 1,
            failedKeys: ['b'],
            errors: { b: { product_search: 'Pilih barang dari daftar.' } },
        });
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
                    op_id: ops[1].id,
                    type: 'transaction.create',
                    status: 'rejected',
                    message: 'Jumlah salah.',
                    errors: { 'items.0.quantity': ['Jumlah salah.'] },
                    payload: ops[1].payload,
                    created_at: new Date().toISOString(),
                });
            },
        };

        const result = await submitBulk(db, engine, state([first, second]), ['kg'], true, new Date());

        expect(result.saved).toEqual([{ id: 11, number: 'TRX-20261204-001' }]);
        expect(result.failedKeys).toEqual(['b']);
        expect(result.errors).toEqual({ b: { quantity: 'Jumlah salah.' } });
        expect(await db.transactions.count()).toBe(1);
        expect(await db.problems.count()).toBe(0);
```

menjadi:

```ts
describe('harga acuan', () => {
    // Harga gula: 15.000 sejak 30 hari lalu, 18.000 sejak 2 hari lalu (sama dengan BulkTransactionTest).
    const catalog: FormCatalog = {
        products: [
            {
                id: 1,
                name: 'GULA PASIR',
                unit: 'kg',
                prices: [
                    { sell_price: 18000, effective_from: '2026-12-03T09:30:00' },
                    { sell_price: 15000, effective_from: '2026-11-05T09:30:00' },
                ],
            },
        ],
        customers: [],
        customer_prices: [{ customer_id: 7, product_id: 1, sell_price: 14000, effective_from: '2026-11-20T00:00:00' }],
    };

    it('harga pada tanggal nota, harga pelanggan lebih dulu', () => {
        expect(referencePrice(catalog, 1, newRow({ date: '2026-12-01' }), NOW)).toBe(15000);
        expect(referencePrice(catalog, 1, newRow({ date: '2026-12-04' }), NOW)).toBe(18000);
        expect(referencePrice(catalog, 1, newRow({ date: '2026-10-01' }), NOW)).toBe(15000);
        expect(referencePrice(catalog, 1, newRow({ date: '' }), NOW)).toBe(18000);

        expect(referencePrice(catalog, 1, newRow({ date: '2026-12-01', customer_id: 7 }), NOW)).toBe(14000);
        expect(referencePrice(catalog, 1, newRow({ date: '2026-11-10', customer_id: 7 }), NOW)).toBe(15000);
    });

    it('nota hari ini memakai harga terbaru walaupun jam HP lebih lambat dari server', () => {
        const slow = new Date('2026-12-03T09:00:00');
        expect(referencePrice(catalog, 1, newRow({ date: '2026-12-03' }), slow)).toBe(18000);
    });

    it('harga ketikan tidak berubah saat tanggal berubah; harga bawaan mengikuti', () => {
        const auto = filled({ key: 'a', date: '2026-12-01', unit_price: '', reference_price: null });
        const [filledAuto] = refreshPrices(catalog, [auto], NOW);
        expect(filledAuto).toMatchObject({ unit_price: '15.000', reference_price: 15000 });

        const [moved] = refreshPrices(catalog, [{ ...filledAuto, date: '2026-12-04' }], NOW);
        expect(moved.unit_price).toBe('18.000');

        const [typed] = refreshPrices(catalog, [{ ...filledAuto, unit_price: '16.000', date: '2026-12-04' }], NOW);
        expect(typed).toMatchObject({ unit_price: '16.000', reference_price: 18000 });
    });
});

describe('simpan semua', () => {
    const good = filled({ key: 'g', nota: '1', date: '2026-12-04' });
    const bad = newRow({ key: 'b', nota: '2', date: '2026-12-04', product_search: 'tidak dipilih' });

    it('nota yang salah tidak dikirim', () => {
        const { notas, errors } = checkNotas([good, bad, newRow()], ['kg'], NOW);
        expect(notas.map((nota) => nota.uuid)).toEqual(['g']);
        expect(errors).toEqual({ b: { product_search: 'Pilih barang dari daftar.' } });
    });

    it('setelah server menjawab: nota tersimpan hilang, nota salah dan galatnya tetap', () => {
        const refused = filled({ key: 's', nota: '3', date: '2026-12-04' });
        const follower = filled({ key: 's2', nota: '3' });
        const left = applyResult(
            [good, bad, refused, follower, newRow()],
            {
                saved: [{ uuid: 'g', id: 11, number: 'TRX-20261204-001' }],
                failed: { s: { 'items.1.product_id': 'Barang ini sudah tidak aktif.' } },
            },
            { b: { product_search: 'Pilih barang dari daftar.' } },
        );

        expect(left.rows.map((row) => row.key)).toEqual(['b', 's', 's2']);
        expect(left.errors).toEqual({
            b: { product_search: 'Pilih barang dari daftar.' },
            s2: { product_search: 'Barang ini sudah tidak aktif.' },
        });
```

`tests/js/limits.test.ts`:

Ganti:

```ts
            date: '2026-12-01',
            product_uuid: 'p',
```

menjadi:

```ts
            date: '2026-12-01',
            product_id: 1,
```

Ganti seluruh isi `tests/Feature/BulkPageTest.php` dengan:

```php
<?php

namespace Tests\Feature;

use App\Enums\ProductStatus;
use App\Models\BulkTransactionDraft;
use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 56 dan 84: halaman input transaksi terlewat beserta data dan drafnya. Simpan diuji di BulkTransactionStoreTest.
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

    public function test_page_brings_price_history_without_draft(): void
    {
        $this->get('/transactions/bulk')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('transactions/bulk')
            ->where('draft', null)
            ->where('result', null)
            ->where('catalog.products.0.id', $this->gula->id)
            ->where('catalog.products.0.prices.0.sell_price', 18000)
            ->where('catalog.products.0.prices.1.sell_price', 15000));
    }

    public function test_draft_is_sent_to_the_form(): void
    {
        $customer = Customer::factory()->create();
        $key = (string) Str::uuid();
        $row = ['key' => $key, 'nota' => '1', 'date' => '2026-12-01', 'customer_id' => $customer->id, 'customer_label' => 'BU SARI', 'customer_search' => '',
            'sale_type' => 'wholesale', 'payment_status' => 'unpaid', 'product_search' => '', 'product_id' => $this->gula->id,
            'name' => 'GULA PASIR', 'unit' => 'kg', 'quantity' => '3', 'unit_price' => '15.000', 'reference_price' => 15000];
        BulkTransactionDraft::replaceWith([$row], 'unpaid');

        $this->get('/transactions/bulk')->assertInertia(fn (Assert $page) => $page
            ->where('draft.saved_at', '05/12/2026 09:30')
            ->where('draft.state.defaultPaymentStatus', 'unpaid')
            ->where('draft.state.rows', [$row]));
    }

    public function test_missing_product_and_customer_in_draft_are_emptied(): void
    {
        $this->gula->update(['status' => ProductStatus::Inactive]);
        // Baris tanpa key: draf yang disimpan sebelum tugas 84.
        BulkTransactionDraft::replaceWith([
            ['nota' => '1', 'date' => '2026-12-01', 'customer_id' => 999, 'customer_label' => 'HILANG', 'product_id' => $this->gula->id,
                'name' => 'GULA PASIR', 'unit' => 'kg', 'quantity' => '3', 'unit_price' => '15.000', 'reference_price' => 15000],
        ], 'paid');

        $this->get('/transactions/bulk')->assertInertia(fn (Assert $page) => $page
            ->where('draft.state.rows.0.key', fn (string $key) => Str::isUuid($key))
            ->where('draft.state.rows.0.product_id', null)
            ->where('draft.state.rows.0.product_search', 'GULA PASIR')
            ->where('draft.state.rows.0.unit_price', '')
            ->where('draft.state.rows.0.quantity', '3')
            ->where('draft.state.rows.0.customer_id', null)
            ->where('draft.state.rows.0.customer_label', ''));
    }

    public function test_result_is_shown_once(): void
    {
        $this->withSession(['bulk_result' => ['saved' => [], 'failed' => []], '_flash' => ['new' => [], 'old' => ['bulk_result']]])
            ->get('/transactions/bulk')->assertInertia(fn (Assert $page) => $page->has('result.saved'));
        $this->get('/transactions/bulk')->assertInertia(fn (Assert $page) => $page->where('result', null));
    }

    public function test_livewire_is_no_longer_used_by_any_page(): void
    {
        $this->assertDirectoryDoesNotExist(app_path('Livewire'));
        $this->assertDirectoryDoesNotExist(resource_path('views/livewire'));
        $this->assertDirectoryDoesNotExist(resource_path('views/transactions'));
    }
}
```

Buat `tests/e2e/input-terlewat-online.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

// Tugas 84: input transaksi terlewat dan drafnya disimpan langsung ke server.

async function createProduct(page, name, price) {
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await page.getByLabel('Satuan').selectOption('pcs');
    await page.getByLabel('Harga jual').fill(price);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
}

async function pickProduct(page, row, name) {
    await page.getByLabel(`Barang baris ${row}`).fill(name);
    await page.getByRole('button', { name: new RegExp(name, 'i') }).click();
    await expect(page.getByLabel(`Barang baris ${row}`)).toHaveCount(0);
}

test('draf yang disimpan di HP bisa dilanjutkan di laptop', async ({ page, browser }) => {
    const name = `Draf Dua ${Date.now()}`;
    await createProduct(page, name, '6000');
    await page.goto('/transactions/bulk');
    await pickProduct(page, 1, name);
    await page.getByLabel('Jumlah baris 1').fill('3');
    await page.getByRole('button', { name: 'Simpan draf' }).click();
    await expect(page.getByText(/Draf tersimpan \d{2}\/\d{2}\/\d{4} \d{2}:\d{2}\./)).toBeVisible();

    const laptop = await browser.newContext({ storageState: 'tests/e2e/.auth/owner.json' });
    const other = await laptop.newPage();
    await other.goto('/transactions/bulk');
    await expect(other.getByText(name.toUpperCase())).toBeVisible();
    await expect(other.getByLabel('Jumlah baris 1')).toHaveValue('3');
    await other.getByRole('button', { name: 'Simpan semua' }).click();
    await other.waitForURL(/\/transactions$/);
    await expect(other.getByText('1 transaksi terlewat berhasil disimpan.')).toBeVisible();
    await laptop.close();

    // HP masih membuka draf yang sama: menyimpannya lagi tidak membuat transaksi ganda.
    await page.getByRole('button', { name: 'Simpan semua' }).click();
    await page.waitForURL(/\/transactions$/);
    await page.goto(`/products?q=${encodeURIComponent(name)}`);
    await page.getByRole('link', { name: new RegExp(name, 'i') }).click();
    await page.waitForURL(/\/products\/\d+$/);
    await expect(page.getByRole('main').getByRole('link', { name: /TRX-\d{8}-\d{3}/ })).toHaveCount(1);
});

test('nota yang ditolak server tetap di layar, draf berisi sisanya', async ({ page, browser }) => {
    const suffix = Date.now();
    const good = `Nota Benar ${suffix}`;
    const gone = `Nota Nonaktif ${suffix}`;
    await createProduct(page, good, '5000');
    await createProduct(page, gone, '4000');

    await page.goto('/transactions/bulk');
    await pickProduct(page, 1, good);
    await page.getByRole('button', { name: '+ Nota baru' }).click();
    await expect(page.getByLabel('Nota baris 2')).toHaveValue('2');
    await pickProduct(page, 2, gone);
    await page.getByRole('button', { name: 'Simpan draf' }).click();
    await expect(page.getByText(/Draf tersimpan/)).toBeVisible();

    // Barang kedua dinonaktifkan dari perangkat lain setelah halaman ini dibuka.
    const laptop = await browser.newContext({ storageState: 'tests/e2e/.auth/owner.json' });
    const other = await laptop.newPage();
    await other.goto(`/products?q=${encodeURIComponent(gone)}`);
    await other.getByRole('link', { name: new RegExp(gone, 'i') }).click();
    await other.waitForURL(/\/products\/\d+$/);
    await other.goto(`${other.url()}/edit`);
    await other.getByLabel('Status').selectOption('inactive');
    await other.getByRole('button', { name: 'Simpan', exact: true }).click();
    await other.waitForURL(/\/products\/\d+$/);
    await laptop.close();

    await page.getByRole('button', { name: 'Simpan semua' }).click();
    await expect(page.getByText('1 transaksi tersimpan')).toBeVisible();
    await expect(page.getByText('Barang ini sudah tidak aktif.')).toBeVisible();
    await expect(page.getByText(good.toUpperCase())).toHaveCount(0);

    // Draf di server sekarang hanya berisi nota yang belum tersimpan, dengan barang nonaktif dikosongkan.
    await page.waitForLoadState('networkidle');
    await page.reload();
    await expect(page.getByLabel('Barang baris 1')).toHaveValue(gone.toUpperCase());
    await expect(page.getByText('1 nota, 1 baris')).toBeVisible();

    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Buang draf' }).click();
    await expect(page.getByLabel('Barang baris 1')).toHaveValue('');
});

test('internet putus: tabel tetap di layar dan bisa dikirim lagi', async ({ page, context }) => {
    const name = `Bulk Putus ${Date.now()}`;
    await createProduct(page, name, '4000');
    await page.goto('/transactions/bulk');
    await pickProduct(page, 1, name);

    await context.setOffline(true);
    await page.getByRole('button', { name: 'Simpan semua' }).click();
    await expect(page.locator('[data-connection-banner]')).toBeInViewport();
    await expect(page.getByText(name.toUpperCase())).toBeVisible();

    await context.setOffline(false);
    await page.getByRole('button', { name: 'Simpan semua' }).click();
    await page.waitForURL(/\/transactions$/);
    await expect(page.getByText('1 transaksi terlewat berhasil disimpan.')).toBeVisible();
});
```

### 7. Daftar galat lama PHPStan

Method `legacyBulkDraft()` sudah tidak ada, jadi 4 catatan lama di `phpstan-baseline.neon` tidak cocok lagi. Jalankan `composer types:check`. Jika galat yang tersisa **hanya** berbunyi "was not matched in reported errors", buat ulang daftarnya:

```bash
vendor/bin/phpstan analyse --memory-limit=1G --generate-baseline
git diff --stat phpstan-baseline.neon
```

Hasil `git diff --stat` harus hanya berisi penghapusan (24 baris) tanpa penambahan. Jika ada penambahan, berarti kode baru punya galat: batalkan dengan `git checkout phpstan-baseline.neon`, lalu perbaiki kodenya.

## Kriteria selesai

- [ ] `grep -rln "dexie\|lib/db\|sync-engine" resources/js/components resources/js/pages` hanya menemukan `sync-status.tsx`.
- [ ] Draf yang disimpan di satu perangkat tampil di perangkat lain.
- [ ] Perubahan di `phpstan-baseline.neon` hanya penghapusan.
- [ ] `composer lint:check` dan `composer types:check` lulus.
- [ ] `npm run check` tanpa galat (16 peringatan, semuanya peringatan lama).
- [ ] `npm run typecheck` lulus.
- [ ] `npm run test:unit` lulus (99 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus (425 tes).
- [ ] `npm run test:e2e` lulus (102 tes termasuk `setup`).

## Jangan lakukan

- Jangan mengubah tabel `bulk_transaction_drafts`.
- Jangan mengizinkan barang atau pelanggan baru di halaman ini (aturan bisnis 18).
- Jangan menghapus mesin sinkron. Itu tugas 85.
- Jangan mengganti `key` baris dengan nomor urut. `key` dipakai sebagai `uuid` nota.
