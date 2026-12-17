# Tugas 57: Mode Offline — Transaksi, Barang, dan Pelanggan di Perangkat

Baca dulu: `00-aturan-umum.md`, lalu `00b-aturan-react-offline.md`
Prasyarat: tugas 01 sampai 56 selesai.

## Tujuan

Halaman `/offline` (tugas 52) menjadi **mode offline**: pusat kerja yang memakai database lokal saja. Halaman ini tampil dari cache service worker saat halaman lain butuh internet, dan bisa dibuka lewat tautan "Buka mode offline" di pita offline.

| Menu | Isi (semua dari database lokal) |
|---|---|
| Transaksi baru | Form transaksi dari tugas 55 |
| Input transaksi terlewat | Tabel dari tugas 56 (dipindah ke komponen `BulkTransactionsForm`) |
| Transaksi di HP | Daftar transaksi di perangkat (terbaru di atas, maks 100), detail, "Ubah transaksi" (draf atau belum dibayar), "Hapus draf". Transaksi yang belum tersinkron menampilkan "Nomor menyusul" dan lencana "Menunggu dikirim" |
| Barang | Daftar dan cari (tahan salah ketik, nama dan kode), "Tambah barang", detail dengan riwayat harga, "Tambah harga baru", "Ubah" |
| Pelanggan | Daftar dan cari (nama atau nomor HP), "Tambah pelanggan", detail dengan harga khusus (tambah dan hentikan), "Ubah" |

Navigasi di dalam mode offline memakai tombol "Kembali" dan "Menu offline", tanpa mengubah alamat browser (halaman `/offline` adalah satu halaman di cache).

Perubahan dicatat sebagai operasi di outbox (tugas 53) dan terkirim saat sinkron. Validasi di perangkat memakai pesan yang sama dengan server (`ProductController`, `CustomerController`, `CustomerPriceController`). Server tetap memvalidasi ulang; jika ditolak, perubahan masuk daftar "Perlu ditinjau" di tugas 58.

| Operasi | Kunci harga lokal |
|---|---|
| `product.create` | Harga awal `l:p:<uuid barang>`, dibuang setelah server menerima barangnya |
| `product.add_price`, `customer_price.set`, `customer_price.stop` | `l:<id operasi>`, diganti baris server `s:<id>` setelah diterima |

Yang **tidak** ada di mode offline (butuh internet, sama seperti `00b` bagian 2): ubah status bayar, batalkan, arsip, ubah harga massal, aksi massal barang, laporan, hapus pelanggan.

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 52, halaman offline | Hanya pesan "Sedang offline" dan tombol "Buka beranda" | Pesan yang sama, ditambah menu mode offline |
| 52, pita offline | "Sedang offline. Halaman yang butuh internet akan diganti halaman offline." | "Sedang offline. Buka mode offline untuk mencatat tanpa internet." dengan tautan ke `/offline` |
| 53, `enqueue()` | id operasi selalu dibuat sendiri | Parameter opsional `id`, agar harga lokal bisa memakai kunci `l:<id operasi>` |
| 56, `pages/transactions/bulk.tsx` | Halaman berisi seluruh tabel | Tabel dipindah ke `components/bulk-transactions-form.tsx`, dipakai halaman dan mode offline |

Tidak ada tes lama yang diubah.

## Yang dibuat

- `resources/js/lib/catalog-save.ts`
- `resources/js/components/bulk-transactions-form.tsx` (dipindah dari `pages/transactions/bulk.tsx`)
- `resources/js/components/offline/offline-nav.ts`
- `resources/js/components/offline/local-transactions.tsx`
- `resources/js/components/offline/local-catalog.tsx`
- `tests/js/catalog.test.ts`
- `tests/e2e/mode-offline.spec.js`

## Yang diubah

- `resources/js/lib/sync.ts`
- `resources/js/pages/transactions/bulk.tsx`
- `resources/js/pages/offline.tsx`
- `resources/js/components/offline-banner.tsx`
- `README.md` di akar proyek

## Langkah

### 1. Mesin sinkron

Di `resources/js/lib/sync.ts`:

1. Pada fungsi `enqueue`, tambahkan parameter terakhir sehingga tanda tangannya menjadi:

   ```ts
   export async function enqueue(
       db: LocalDatabase,
       type: OperationType,
       entityUuid: string,
       payload: Record<string, unknown>,
       id: string = newId(), // id operasi; harga lokal memakai kunci "l:<id operasi>" (tugas 57)
   ): Promise<void> {
   ```

   lalu di baris terakhir fungsi itu ganti `id: newId(),` menjadi `id,`.

2. Di awal perulangan `for` dalam `applyAliases`, sebelum `await db.products.delete(from);`, tambahkan:

   ```ts
           // Harga awal barang baru dari perangkat (tugas 57) tidak dipakai: barang lama punya harganya sendiri.
           await db.productPrices.where('key').startsWith(`l:p:${from}`).delete();
   ```

3. Di `applyRecord`, ganti:

   ```ts
           case 'products':
               await db.products.put(record as LocalProduct);
               break;
   ```

   dengan:

   ```ts
           case 'products':
               await db.products.put(record as LocalProduct);
               // Harga awal barang baru yang dicatat lokal (tugas 57) sudah ada di server.
               await db.productPrices.where('key').startsWith(`l:p:${op.entity_uuid}`).delete();
               break;
   ```

### 2. Simpan barang, pelanggan, dan harga di perangkat

Buat `resources/js/lib/catalog-save.ts`:

```ts
// Tambah dan ubah barang, pelanggan, dan harga di perangkat (tugas 57).
// Data ditulis ke database lokal lalu dicatat di outbox. Validasi sama dengan server
// (ProductController, CustomerController, CustomerPriceController); server tetap memvalidasi ulang.
import type { LocalDatabase } from '@/lib/db';
import { parseRupiah } from '@/lib/format';
import { normalizePhone } from '@/lib/phone';
import { enqueue, newId } from '@/lib/sync';
import type { LocalCustomer, LocalProduct } from '@/types/local';

export type FieldErrors = Record<string, string>;

const normalizeText = (value: string) => value.trim().replace(/\s+/g, ' ').toUpperCase();

/** Padanan ProductService::normalizeTags: rapikan, buang kosong dan ganda (tanpa beda huruf besar/kecil). */
export function normalizeTags(tags: string[]): string[] {
    const result: string[] = [];

    for (const tag of tags) {
        const name = tag.replace(/\s+/g, ' ').trim();

        if (name !== '' && !result.some((existing) => existing.toLowerCase() === name.toLowerCase())) {
            result.push(name);
        }
    }

    return result;
}

export type ProductInput = {
    name: string;
    unit: string;
    tags: string[];
    code: string;
    sell_price: string;
    cost_price: string;
    status: string;
};

async function validateProduct(db: LocalDatabase, input: ProductInput, units: string[], current: LocalProduct | null): Promise<FieldErrors> {
    const errors: FieldErrors = {};
    const tags = normalizeTags(input.tags);

    if (input.name.trim() === '') {
        errors.name = 'Kolom nama wajib diisi.';
    }

    if (!units.includes(input.unit)) {
        errors.unit = 'Kolom satuan wajib diisi.';
    }

    if (tags.length > 10) {
        errors.tags = 'Tag paling banyak 10.';
    } else if (tags.some((tag) => tag.length > 50)) {
        errors.tags = 'Nama tag paling banyak 50 huruf.';
    }

    if (current === null) {
        const sell = parseRupiah(input.sell_price);
        if (sell === null) {
            errors.sell_price = 'Kolom harga jual wajib diisi.';
        } else if (Number.isNaN(sell)) {
            errors.sell_price = 'Kolom harga jual harus berupa bilangan bulat.';
        }

        const cost = parseRupiah(input.cost_price);
        if (cost !== null && Number.isNaN(cost)) {
            errors.cost_price = 'Kolom harga modal harus berupa bilangan bulat.';
        }
    }

    if (!errors.name && !errors.unit) {
        const name = input.name.trim().toLowerCase();
        const same = await db.products
            .filter((p) => p.uuid !== current?.uuid && p.unit === input.unit && p.name.toLowerCase() === name && (p.status === 'active' || p.status === 'needs_review'))
            .first();

        if (same) {
            errors.name = 'Barang dengan nama dan satuan ini sudah ada.';
        }
    }

    // Satuan barang yang sudah dipakai di transaksi (yang ada di HP) tidak bisa diubah. Server memeriksa ulang semua transaksi.
    if (current && input.unit !== current.unit && (await db.transactions.filter((t) => t.items.some((item) => item.product_uuid === current.uuid)).count()) > 0) {
        errors.unit = 'Satuan tidak bisa diubah karena barang sudah dipakai di transaksi.';
    }

    const code = input.code.trim();
    if (code !== '' && (await db.products.filter((p) => p.uuid !== current?.uuid && p.code === code).count()) > 0) {
        errors.code = 'Kode sudah dipakai.';
    }

    return errors;
}

/** Tambah barang (create) atau ubah barang (current berisi barang lama). Mengembalikan galat, atau {} jika tersimpan. */
export async function saveProduct(db: LocalDatabase, input: ProductInput, units: string[], current: LocalProduct | null, now: Date = new Date()): Promise<{ errors: FieldErrors; uuid: string }> {
    const errors = await validateProduct(db, input, units, current);
    const uuid = current?.uuid ?? crypto.randomUUID();

    if (Object.keys(errors).length > 0) {
        return { errors, uuid };
    }

    const tags = normalizeTags(input.tags);
    const code = input.code.trim() === '' ? null : input.code.trim();

    await db.transaction('rw', [db.products, db.productPrices, db.outbox], async () => {
        if (current === null) {
            await db.products.put({ uuid, id: null, name: normalizeText(input.name), unit: input.unit, code, status: 'active', tags, version: 1, created_at: now.toISOString() });
            await db.productPrices.put({
                key: `l:p:${uuid}`,
                id: null,
                product_uuid: uuid,
                sell_price: parseRupiah(input.sell_price) ?? 0,
                cost_price: parseRupiah(input.cost_price),
                effective_from: now.toISOString(),
                note: null,
            });
            await enqueue(db, 'product.create', uuid, {
                uuid, name: input.name, unit: input.unit, tags, code, sell_price: input.sell_price, cost_price: input.cost_price, effective_from: now.toISOString(),
            });
        } else {
            const status = current.status === 'needs_review' ? current.status : (input.status as LocalProduct['status']);
            await db.products.put({ ...current, name: normalizeText(input.name), unit: input.unit, code, tags, status });
            await enqueue(db, 'product.update', uuid, {
                uuid, base_version: current.version, name: input.name, unit: input.unit, tags, code, ...(current.status === 'needs_review' ? {} : { status: input.status }),
            });
        }
    });

    return { errors: {}, uuid };
}

/** "Tambah harga baru" (padanan ProductPriceController). Berlaku sejak waktu dicatat di perangkat. */
export async function addProductPrice(db: LocalDatabase, productUuid: string, input: { sell_price: string; cost_price: string; note: string }, now: Date = new Date()): Promise<FieldErrors> {
    const sell = parseRupiah(input.sell_price);
    const cost = parseRupiah(input.cost_price);

    if (sell === null) return { sell_price: 'Kolom harga jual wajib diisi.' };
    if (Number.isNaN(sell)) return { sell_price: 'Kolom harga jual harus berupa bilangan bulat.' };
    if (cost !== null && Number.isNaN(cost)) return { cost_price: 'Kolom harga modal harus berupa bilangan bulat.' };

    const id = newId();
    const note = input.note.trim() === '' ? null : input.note.trim();

    await db.transaction('rw', [db.productPrices, db.outbox], async () => {
        await db.productPrices.put({ key: `l:${id}`, id: null, product_uuid: productUuid, sell_price: sell, cost_price: cost, effective_from: now.toISOString(), note });
        await enqueue(db, 'product.add_price', productUuid, { product_uuid: productUuid, sell_price: sell, cost_price: cost, note, effective_from: now.toISOString() }, id);
    });

    return {};
}

export type CustomerInput = { name: string; phone: string; address: string; sale_type: string; note: string };

/** Tambah atau ubah pelanggan (padanan CustomerController::validated). */
export async function saveCustomer(db: LocalDatabase, input: CustomerInput, current: LocalCustomer | null): Promise<{ errors: FieldErrors; uuid: string }> {
    const uuid = current?.uuid ?? crypto.randomUUID();
    const phone = normalizePhone(input.phone);
    const errors: FieldErrors = {};

    if (input.name.trim() === '') {
        errors.name = 'Kolom nama wajib diisi.';
    }

    if (phone !== null && (await db.customers.filter((c) => c.uuid !== uuid && c.phone === phone).count()) > 0) {
        errors.phone = 'Nomor HP ini sudah dipakai pelanggan lain.';
    }

    if (Object.keys(errors).length > 0) {
        return { errors, uuid };
    }

    const record: LocalCustomer = {
        uuid,
        id: current?.id ?? null,
        name: normalizeText(input.name),
        phone,
        address: input.address.trim() === '' ? null : normalizeText(input.address),
        note: input.note.trim() === '' ? null : input.note.trim(),
        sale_type: input.sale_type === 'wholesale' ? 'wholesale' : 'retail',
        version: current?.version ?? 1,
    };
    const payload = { uuid, name: input.name, phone: input.phone, address: input.address, note: input.note, sale_type: record.sale_type };

    await db.transaction('rw', [db.customers, db.outbox], async () => {
        await db.customers.put(record);
        await enqueue(db, current ? 'customer.update' : 'customer.create', uuid, current ? { ...payload, base_version: current.version } : payload);
    });

    return { errors: {}, uuid };
}

/** Harga khusus pelanggan (padanan CustomerPriceController::store), atau hentikan (sell_price null). */
export async function setCustomerPrice(
    db: LocalDatabase,
    customerUuid: string,
    productUuid: string,
    input: { sell_price: string | null; note: string },
    now: Date = new Date(),
): Promise<FieldErrors> {
    const stop = input.sell_price === null;
    const sell = stop ? null : parseRupiah(input.sell_price);

    if (!stop && sell === null) return { sell_price: 'Kolom harga pelanggan wajib diisi.' };
    if (!stop && Number.isNaN(sell)) return { sell_price: 'Kolom harga pelanggan harus berupa bilangan bulat.' };

    const id = newId();
    const note = stop ? 'Harga khusus dihentikan' : input.note.trim() === '' ? null : input.note.trim();

    await db.transaction('rw', [db.customerPrices, db.outbox], async () => {
        await db.customerPrices.put({ key: `l:${id}`, id: null, customer_uuid: customerUuid, product_uuid: productUuid, sell_price: sell, effective_from: now.toISOString(), note });
        await enqueue(
            db,
            stop ? 'customer_price.stop' : 'customer_price.set',
            customerUuid,
            { customer_uuid: customerUuid, product_uuid: productUuid, ...(stop ? {} : { sell_price: sell, note }), effective_from: now.toISOString() },
            id,
        );
    });

    return {};
}
```

### 3. Tabel input transaksi terlewat menjadi komponen

Pindahkan isi tabel dari halaman ke komponen. Buat `resources/js/components/bulk-transactions-form.tsx` dengan isi berikut (isinya sama dengan halaman tugas 56, tanpa `AppLayout`, `Head`, dan judul; nama fungsinya `BulkTransactionsForm`):

```tsx
import { router, usePage } from '@inertiajs/react';
import { liveQuery } from 'dexie';
import { useEffect, useRef, useState, type FormEvent } from 'react';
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
    );
}
```

Ganti seluruh isi `resources/js/pages/transactions/bulk.tsx` dengan:

```tsx
import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { BulkTransactionsForm } from '@/components/bulk-transactions-form';
import type { StoredDraft } from '@/lib/bulk-save';

// Input transaksi terlewat (tugas 30, React dan offline-first sejak tugas 56). Isi tabelnya di BulkTransactionsForm (tugas 57).
export default function BulkTransactions({ legacyDraft }: { legacyDraft: StoredDraft | null }) {
    return (
        <AppLayout>
            <Head title="Input transaksi terlewat" />
            <h1 className="mb-3 text-2xl font-semibold">Input transaksi terlewat</h1>
            <BulkTransactionsForm legacyDraft={legacyDraft} />
        </AppLayout>
    );
}
```

### 4. Komponen mode offline

Buat `resources/js/components/offline/offline-nav.ts`:

```ts
// Navigasi di dalam mode offline (tugas 57). Tidak mengubah alamat browser: halaman /offline
// adalah satu halaman yang tampil dari cache service worker saat tidak ada internet.
export type OfflineView =
    | { name: 'home' }
    | { name: 'transaction-new' }
    | { name: 'bulk' }
    | { name: 'transactions' }
    | { name: 'transaction'; uuid: string }
    | { name: 'transaction-edit'; uuid: string }
    | { name: 'products' }
    | { name: 'product'; uuid: string }
    | { name: 'product-form'; uuid: string | null }
    | { name: 'customers' }
    | { name: 'customer'; uuid: string }
    | { name: 'customer-form'; uuid: string | null };

export type OfflineNav = {
    go(view: OfflineView): void;
    back(): void;
};
```

Buat `resources/js/components/offline/local-transactions.tsx`:

```tsx
import { useEffect, useState } from 'react';
import { PaymentBadge } from '@/components/payment-badge';
import { TransactionForm } from '@/components/transaction-form';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useLiveQuery } from '@/hooks/use-live-query';
import { db } from '@/lib/db';
import { quantity, rupiah } from '@/lib/format';
import { customerDisplayName } from '@/lib/local-queries';
import { enqueue } from '@/lib/sync';
import type { FormState } from '@/lib/transaction-form';
import { formFromTransaction } from '@/lib/transaction-load';
import type { LocalTransaction } from '@/types/local';
import type { OfflineNav } from './offline-nav';

const PAYMENT_LABELS = { paid: 'Lunas', partial: 'Sebagian', unpaid: 'Belum bayar' } as const;
const STATUS_LABELS = { draft: 'Draf', confirmed: 'Dikonfirmasi', cancelled: 'Dibatalkan' } as const;

/** Tanggal ISO menjadi "dd/mm/yyyy hh:mm" (zona perangkat). */
export function localDateLabel(iso: string): string {
    return new Date(iso).toLocaleString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(/\./g, ':').replace(',', '');
}

/** Transaksi masih dianggap bisa diubah: draf, atau dikonfirmasi dan belum dibayar (Transaction::isEditable). */
export function isEditable(transaction: LocalTransaction): boolean {
    return transaction.status === 'draft' || (transaction.status === 'confirmed' && transaction.payment_status === 'unpaid');
}

function usePendingUuids(): Set<string> {
    return useLiveQuery(async () => new Set((await db.outbox.toArray()).map((op) => op.entity_uuid)), [], new Set<string>());
}

/** Daftar transaksi yang tersimpan di perangkat (tugas 57), terbaru di atas. */
export function LocalTransactionList({ nav }: { nav: OfflineNav }) {
    const transactions = useLiveQuery(() => db.transactions.orderBy('transacted_at').reverse().limit(100).toArray(), [], [] as LocalTransaction[]);
    const customers = useLiveQuery(async () => new Map((await db.customers.toArray()).map((c) => [c.uuid, customerDisplayName(c)])), [], new Map<string, string>());
    const pending = usePendingUuids();

    return (
        <>
            <h2 className="mb-2 text-xl font-semibold">Transaksi di HP</h2>
            <p className="mb-3 text-sm text-muted-foreground">90 hari terakhir, ditambah semua yang belum lunas dan draf.</p>
            {transactions.length === 0 ? (
                <p className="text-muted-foreground">Belum ada transaksi di HP ini.</p>
            ) : (
                <div className="divide-y rounded-xl border bg-card">
                    {transactions.map((transaction) => (
                        <button
                            key={transaction.uuid}
                            type="button"
                            className="block w-full p-3 text-left hover:bg-accent"
                            onClick={() => nav.go({ name: 'transaction', uuid: transaction.uuid })}
                            data-local-transaction
                        >
                            <div className="flex justify-between gap-2">
                                <span className="font-semibold">{transaction.number ?? 'Nomor menyusul'}</span>
                                <span>{rupiah(transaction.total)}</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                                <span>{localDateLabel(transaction.transacted_at)}</span>
                                <span>{transaction.customer_uuid ? (customers.get(transaction.customer_uuid) ?? '-') : 'Pembeli umum'}</span>
                                {transaction.status === 'draft' && <Badge variant="secondary">Draf</Badge>}
                                <PaymentBadge status={transaction.payment_status} label={PAYMENT_LABELS[transaction.payment_status]} />
                                {pending.has(transaction.uuid) && <Badge variant="outline">Menunggu dikirim</Badge>}
                            </div>
                        </button>
                    ))}
                </div>
            )}
        </>
    );
}

/** Detail satu transaksi dari perangkat. Ubah dan hapus draf bekerja offline. */
export function LocalTransactionDetail({ uuid, nav }: { uuid: string; nav: OfflineNav }) {
    const transaction = useLiveQuery(() => db.transactions.get(uuid), [uuid], undefined as LocalTransaction | undefined);
    const products = useLiveQuery(async () => new Map((await db.products.toArray()).map((p) => [p.uuid, p.name])), [], new Map<string, string>());
    const customer = useLiveQuery(async () => (transaction?.customer_uuid ? db.customers.get(transaction.customer_uuid) : undefined), [transaction?.customer_uuid], undefined);
    const pending = usePendingUuids();

    if (!transaction) {
        return <p className="text-muted-foreground">Transaksi tidak ada di HP ini.</p>;
    }

    async function deleteDraft() {
        if (!transaction || !window.confirm('Hapus draf ini? Tindakan ini tidak bisa dibatalkan.')) {
            return;
        }

        await db.transaction('rw', [db.transactions, db.outbox], async () => {
            await enqueue(db, 'transaction.delete_draft', transaction.uuid, { uuid: transaction.uuid, base_version: transaction.version });
            await db.transactions.delete(transaction.uuid);
        });
        nav.go({ name: 'transactions' });
    }

    return (
        <>
            <h2 className="mb-1 text-xl font-semibold">{transaction.number ?? 'Nomor menyusul'}</h2>
            {pending.has(transaction.uuid) && <p className="mb-2 text-sm text-muted-foreground">Menunggu dikirim ke server.</p>}
            <Card className="mb-3">
                <CardContent>
                    <dl className="grid grid-cols-[2fr_3fr] gap-y-2">
                        <dt className="font-medium">Tanggal</dt>
                        <dd>{localDateLabel(transaction.transacted_at)}</dd>
                        <dt className="font-medium">Status</dt>
                        <dd>{STATUS_LABELS[transaction.status]}</dd>
                        <dt className="font-medium">Status bayar</dt>
                        <dd>
                            <PaymentBadge status={transaction.payment_status} label={PAYMENT_LABELS[transaction.payment_status]} />
                        </dd>
                        <dt className="font-medium">Pelanggan</dt>
                        <dd>{customer ? customerDisplayName(customer) : 'Pembeli umum'}</dd>
                    </dl>
                </CardContent>
            </Card>
            <ul className="mb-3 divide-y rounded-xl border bg-card">
                {transaction.items.map((item, index) => (
                    <li key={index} className="flex justify-between gap-2 p-3">
                        <div>
                            <div className="font-semibold">{products.get(item.product_uuid) ?? '-'}</div>
                            <div>
                                {quantity(item.quantity)} {item.unit} × {rupiah(item.unit_price)}
                            </div>
                        </div>
                        <div className="font-semibold">{rupiah(item.subtotal)}</div>
                    </li>
                ))}
                <li className="flex justify-between p-3">
                    <strong>Total</strong>
                    <strong>{rupiah(transaction.total)}</strong>
                </li>
            </ul>
            {isEditable(transaction) && (
                <Button type="button" className="mb-2 w-full" onClick={() => nav.go({ name: 'transaction-edit', uuid })}>
                    Ubah transaksi
                </Button>
            )}
            {transaction.status === 'draft' && (
                <Button type="button" variant="outline" className="w-full text-destructive" onClick={() => void deleteDraft()}>
                    Hapus draf
                </Button>
            )}
        </>
    );
}

/** Form ubah transaksi atau draf dari perangkat. */
export function LocalTransactionEdit({ uuid }: { uuid: string }) {
    const [form, setForm] = useState<FormState | null>(null);

    useEffect(() => {
        void db.transactions.get(uuid).then(async (transaction) => setForm(transaction ? await formFromTransaction(db, transaction) : null));
    }, [uuid]);

    return form ? <TransactionForm key={form.uuid} initial={form} /> : <p className="text-muted-foreground">Memuat...</p>;
}
```

Buat `resources/js/components/offline/local-catalog.tsx`:

```tsx
import { useEffect, useState, type FormEvent } from 'react';
import { withDraft } from '@/components/chip-input';
import { CustomerFormFields, type CustomerFormData } from '@/components/customer-form-fields';
import { Field } from '@/components/field';
import { ProductFormFields, type ProductFormData } from '@/components/product-form-fields';
import { ProductStatusBadge } from '@/components/product-status-badge';
import { RupiahInput } from '@/components/rupiah-input';
import { TagList } from '@/components/tag-list';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { useLiveQuery } from '@/hooks/use-live-query';
import { addProductPrice, saveCustomer, saveProduct, setCustomerPrice, type FieldErrors } from '@/lib/catalog-save';
import { db } from '@/lib/db';
import { rupiah, thousands } from '@/lib/format';
import { customerDisplayName, customerPriceAt, priceAt, type Settings } from '@/lib/local-queries';
import { normalizePhone } from '@/lib/phone';
import { matchProducts } from '@/lib/search';
import type { LocalCustomer, LocalProduct, LocalProductPrice } from '@/types/local';
import { localDateLabel } from './local-transactions';
import type { OfflineNav } from './offline-nav';

const STATUS_LABELS = { active: 'Aktif', needs_review: 'Perlu dirapikan', merged: 'Digabung', inactive: 'Nonaktif' } as const;
const SALE_TYPES = [
    { value: 'retail', label: 'Eceran' },
    { value: 'wholesale', label: 'Grosir' },
];

function usePending(): Set<string> {
    return useLiveQuery(async () => new Set((await db.outbox.toArray()).map((op) => op.entity_uuid)), [], new Set<string>());
}

// ------------------------------------------------------------------ barang

/** Daftar barang di perangkat, dengan cari tahan salah ketik (nama dan kode). */
export function LocalProductList({ nav }: { nav: OfflineNav }) {
    const [search, setSearch] = useState('');
    const products = useLiveQuery(() => db.products.where('status').notEqual('merged').toArray(), [], [] as LocalProduct[]);
    const prices = useLiveQuery(() => db.productPrices.toArray(), [], [] as LocalProductPrice[]);
    const pending = usePending();
    const shown = search.trim() === '' ? [...products].sort((a, b) => (a.name < b.name ? -1 : 1)) : matchProducts(products, search, true);

    return (
        <>
            <div className="mb-3 flex items-center justify-between">
                <h2 className="text-xl font-semibold">Barang</h2>
                <Button type="button" size="sm" onClick={() => nav.go({ name: 'product-form', uuid: null })}>
                    Tambah barang
                </Button>
            </div>
            <Input className="mb-3" placeholder="Cari nama atau kode" aria-label="Cari" value={search} onChange={(e) => setSearch(e.target.value)} />
            <div className="divide-y rounded-xl border bg-card">
                {shown.slice(0, 100).map((product) => {
                    const price = priceAt(prices.filter((row) => row.product_uuid === product.uuid));

                    return (
                        <button
                            key={product.uuid}
                            type="button"
                            className="flex w-full items-start justify-between gap-2 p-3 text-left hover:bg-accent"
                            onClick={() => nav.go({ name: 'product', uuid: product.uuid })}
                            data-local-product
                        >
                            <div>
                                <div className="font-semibold">{product.name}</div>
                                <small className="text-muted-foreground">{product.unit}</small>
                                {pending.has(product.uuid) && <Badge variant="outline" className="ml-2">Menunggu dikirim</Badge>}
                            </div>
                            <div className="text-right">
                                <div>{price ? rupiah(price.sell_price) : '-'}</div>
                                <ProductStatusBadge status={product.status} label={STATUS_LABELS[product.status]} />
                            </div>
                        </button>
                    );
                })}
            </div>
        </>
    );
}

/** Detail barang: riwayat harga dan "Tambah harga baru". */
export function LocalProductDetail({ uuid, nav }: { uuid: string; nav: OfflineNav }) {
    const product = useLiveQuery(() => db.products.get(uuid), [uuid], undefined as LocalProduct | undefined);
    const prices = useLiveQuery(() => db.productPrices.where('product_uuid').equals(uuid).toArray(), [uuid], [] as LocalProductPrice[]);
    const current = priceAt(prices);
    const [form, setForm] = useState({ sell_price: '', cost_price: '', note: '' });
    const [errors, setErrors] = useState<FieldErrors>({});
    const [saved, setSaved] = useState(false);

    useEffect(() => setForm((f) => ({ ...f, cost_price: thousands(current?.cost_price) })), [current?.cost_price]);

    if (!product) {
        return <p className="text-muted-foreground">Barang tidak ada di HP ini.</p>;
    }

    async function submit(event: FormEvent) {
        event.preventDefault();
        const found = await addProductPrice(db, uuid, form);
        setErrors(found);

        if (Object.keys(found).length === 0) {
            setForm({ sell_price: '', cost_price: form.cost_price, note: '' });
            setSaved(true);
        }
    }

    const sorted = [...prices].sort((a, b) => Date.parse(b.effective_from) - Date.parse(a.effective_from));

    return (
        <>
            <div className="mb-3 flex items-start justify-between gap-2">
                <div>
                    <h2 className="text-xl font-semibold">{product.name}</h2>
                    <ProductStatusBadge status={product.status} label={STATUS_LABELS[product.status]} />
                </div>
                <Button type="button" variant="outline" size="sm" onClick={() => nav.go({ name: 'product-form', uuid })}>
                    Ubah
                </Button>
            </div>
            <Card className="mb-3">
                <CardContent>
                    <dl className="grid grid-cols-[2fr_3fr] gap-y-2">
                        <dt className="font-medium">Satuan</dt>
                        <dd>{product.unit}</dd>
                        <dt className="font-medium">Tag</dt>
                        <dd>{product.tags.length === 0 ? '-' : <TagList tags={product.tags} />}</dd>
                        <dt className="font-medium">Kode</dt>
                        <dd>{product.code || '-'}</dd>
                        <dt className="font-medium">Harga jual saat ini</dt>
                        <dd>{current ? rupiah(current.sell_price) : '-'}</dd>
                    </dl>
                </CardContent>
            </Card>
            <Card className="mb-3">
                <CardContent>
                    <h3 className="mb-2 font-semibold">Tambah harga baru</h3>
                    {saved && <p className="mb-2 text-sm">Harga baru tersimpan di HP.</p>}
                    <form onSubmit={submit} className="grid gap-3">
                        <Field id="sell_price" label="Harga jual" error={errors.sell_price}>
                            <RupiahInput id="sell_price" value={form.sell_price} onValueChange={(v) => setForm({ ...form, sell_price: v })} required />
                        </Field>
                        <Field id="cost_price" label="Harga modal" error={errors.cost_price}>
                            <RupiahInput id="cost_price" value={form.cost_price} onValueChange={(v) => setForm({ ...form, cost_price: v })} />
                        </Field>
                        <Field id="note" label="Catatan">
                            <Input id="note" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
                        </Field>
                        <Button type="submit">Simpan harga</Button>
                    </form>
                </CardContent>
            </Card>
            <h3 className="mb-2 font-semibold">Riwayat harga</h3>
            <div className="overflow-x-auto rounded-xl border bg-card">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b text-left">
                            <th className="p-2">Berlaku sejak</th>
                            <th className="p-2">Harga jual</th>
                            <th className="p-2">Catatan</th>
                        </tr>
                    </thead>
                    <tbody>
                        {sorted.map((price) => (
                            <tr key={price.key} className="border-b last:border-0">
                                <td className="p-2">{localDateLabel(price.effective_from)}</td>
                                <td className="p-2">{rupiah(price.sell_price)}</td>
                                <td className="p-2">{price.note || '-'}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </>
    );
}

/** Tambah barang (uuid null) atau ubah barang. */
export function LocalProductForm({ uuid, settings, nav }: { uuid: string | null; settings: Settings; nav: OfflineNav }) {
    const [current, setCurrent] = useState<LocalProduct | null | undefined>(uuid ? undefined : null);
    const tagOptions = useLiveQuery(async () => [...new Set((await db.products.toArray()).flatMap((p) => p.tags))].sort(), [], [] as string[]);
    const [data, setData] = useState<ProductFormData>({ name: '', unit: '', tags: [], code: '', sell_price: '', cost_price: '', status: 'active' });
    const [tagDraft, setTagDraft] = useState('');
    const [errors, setErrors] = useState<FieldErrors>({});

    useEffect(() => {
        if (uuid) {
            void db.products.get(uuid).then((product) => {
                setCurrent(product ?? null);
                if (product) {
                    setData({ name: product.name, unit: product.unit, tags: product.tags, code: product.code ?? '', sell_price: '', cost_price: '', status: product.status === 'inactive' ? 'inactive' : 'active' });
                }
            });
        }
    }, [uuid]);

    if (current === undefined) {
        return <p className="text-muted-foreground">Memuat...</p>;
    }

    async function submit(event: FormEvent) {
        event.preventDefault();
        const result = await saveProduct(db, { ...data, tags: withDraft(data.tags, tagDraft) }, settings.units, current ?? null);
        setErrors(result.errors);

        if (Object.keys(result.errors).length === 0) {
            nav.go({ name: 'product', uuid: result.uuid });
        }
    }

    return (
        <>
            <h2 className="mb-3 text-xl font-semibold">{current ? 'Ubah barang' : 'Tambah barang'}</h2>
            <Card>
                <CardContent>
                    <form onSubmit={submit} className="grid gap-4">
                        <ProductFormFields
                            data={data}
                            setData={(key, value) => setData((d) => ({ ...d, [key]: value }))}
                            errors={errors}
                            units={settings.units}
                            tagOptions={tagOptions}
                            tagDraft={tagDraft}
                            setTagDraft={setTagDraft}
                            mode={current ? 'edit' : 'create'}
                            showStatus={!!current && current.status !== 'needs_review'}
                        />
                        <Button type="submit">Simpan</Button>
                    </form>
                </CardContent>
            </Card>
        </>
    );
}

// --------------------------------------------------------------- pelanggan

/** Daftar pelanggan di perangkat: cari nama atau nomor HP. */
export function LocalCustomerList({ nav }: { nav: OfflineNav }) {
    const [search, setSearch] = useState('');
    const customers = useLiveQuery(() => db.customers.orderBy('name').toArray(), [], [] as LocalCustomer[]);
    const pending = usePending();
    const text = search.trim().toLowerCase();
    const phone = normalizePhone(search);
    const shown = text === '' ? customers : customers.filter((c) => c.name.toLowerCase().includes(text) || (phone !== null && (c.phone ?? '').includes(phone)));

    return (
        <>
            <div className="mb-3 flex items-center justify-between">
                <h2 className="text-xl font-semibold">Pelanggan</h2>
                <Button type="button" size="sm" onClick={() => nav.go({ name: 'customer-form', uuid: null })}>
                    Tambah pelanggan
                </Button>
            </div>
            <Input className="mb-3" placeholder="Cari nama atau nomor HP" aria-label="Cari" value={search} onChange={(e) => setSearch(e.target.value)} />
            <div className="divide-y rounded-xl border bg-card">
                {shown.slice(0, 100).map((customer) => (
                    <button
                        key={customer.uuid}
                        type="button"
                        className="block w-full p-3 text-left hover:bg-accent"
                        onClick={() => nav.go({ name: 'customer', uuid: customer.uuid })}
                        data-local-customer
                    >
                        <div className="font-semibold">{customerDisplayName(customer)}</div>
                        <small className="text-muted-foreground">{customer.phone || 'Tanpa nomor HP'}</small>
                        {pending.has(customer.uuid) && <Badge variant="outline" className="ml-2">Menunggu dikirim</Badge>}
                    </button>
                ))}
            </div>
        </>
    );
}

/** Detail pelanggan: harga khusus (tambah dan hentikan). */
export function LocalCustomerDetail({ uuid, nav }: { uuid: string; nav: OfflineNav }) {
    const customer = useLiveQuery(() => db.customers.get(uuid), [uuid], undefined as LocalCustomer | undefined);
    const prices = useLiveQuery(() => db.customerPrices.where('customer_uuid').equals(uuid).toArray(), [uuid], []);
    const products = useLiveQuery(() => db.products.where('status').anyOf('active', 'needs_review').sortBy('name'), [], [] as LocalProduct[]);
    const [form, setForm] = useState({ product_uuid: '', sell_price: '', note: '' });
    const [errors, setErrors] = useState<FieldErrors>({});

    if (!customer) {
        return <p className="text-muted-foreground">Pelanggan tidak ada di HP ini.</p>;
    }

    const special = products
        .map((product) => ({ product, price: customerPriceAt(prices.filter((row) => row.product_uuid === product.uuid)) }))
        .filter((row) => row.price !== null);

    async function submit(event: FormEvent) {
        event.preventDefault();

        if (form.product_uuid === '') {
            setErrors({ product_uuid: 'Kolom barang wajib diisi.' });

            return;
        }

        const found = await setCustomerPrice(db, uuid, form.product_uuid, { sell_price: form.sell_price, note: form.note });
        setErrors(found);

        if (Object.keys(found).length === 0) {
            setForm({ product_uuid: '', sell_price: '', note: '' });
        }
    }

    async function stop(productUuid: string) {
        if (window.confirm('Hentikan harga khusus barang ini?')) {
            await setCustomerPrice(db, uuid, productUuid, { sell_price: null, note: '' });
        }
    }

    return (
        <>
            <div className="mb-3 flex items-start justify-between gap-2">
                <h2 className="text-xl font-semibold">{customerDisplayName(customer)}</h2>
                <Button type="button" variant="outline" size="sm" onClick={() => nav.go({ name: 'customer-form', uuid })}>
                    Ubah
                </Button>
            </div>
            <Card className="mb-3">
                <CardContent>
                    <dl className="grid grid-cols-[2fr_3fr] gap-y-2">
                        <dt className="font-medium">Nomor HP</dt>
                        <dd>{customer.phone || '-'}</dd>
                        <dt className="font-medium">Jenis penjualan bawaan</dt>
                        <dd>{customer.sale_type === 'wholesale' ? 'Grosir' : 'Eceran'}</dd>
                        <dt className="font-medium">Catatan</dt>
                        <dd>{customer.note || '-'}</dd>
                    </dl>
                </CardContent>
            </Card>
            <Card>
                <CardContent className="grid gap-3">
                    <h3 className="font-semibold">Harga khusus</h3>
                    {special.length === 0 ? (
                        <p className="text-muted-foreground">Belum ada harga khusus.</p>
                    ) : (
                        <ul className="divide-y rounded-md border">
                            {special.map(({ product, price }) => (
                                <li key={product.uuid} className="flex items-center justify-between gap-2 p-2" data-special-price>
                                    <span>
                                        {product.name} <small className="text-muted-foreground">({product.unit})</small>
                                    </span>
                                    <span className="text-right">
                                        <span className="block font-semibold">{rupiah(price)}</span>
                                        <Button type="button" variant="link" size="sm" className="h-auto p-0 text-destructive" onClick={() => void stop(product.uuid)}>
                                            Hentikan
                                        </Button>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                    <form onSubmit={submit} className="grid gap-3">
                        <Field id="product_uuid" label="Barang" error={errors.product_uuid}>
                            <NativeSelect id="product_uuid" value={form.product_uuid} onChange={(e) => setForm({ ...form, product_uuid: e.target.value })}>
                                <option value="">Pilih barang</option>
                                {products.map((product) => (
                                    <option key={product.uuid} value={product.uuid}>
                                        {product.name} ({product.unit})
                                    </option>
                                ))}
                            </NativeSelect>
                        </Field>
                        <Field id="special_sell_price" label="Harga pelanggan" error={errors.sell_price}>
                            <RupiahInput id="special_sell_price" value={form.sell_price} onValueChange={(v) => setForm({ ...form, sell_price: v })} />
                        </Field>
                        <Field id="special_note" label="Catatan">
                            <Input id="special_note" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
                        </Field>
                        <Button type="submit">Simpan harga khusus</Button>
                    </form>
                </CardContent>
            </Card>
        </>
    );
}

/** Tambah pelanggan (uuid null) atau ubah pelanggan. */
export function LocalCustomerForm({ uuid, nav }: { uuid: string | null; nav: OfflineNav }) {
    const [current, setCurrent] = useState<LocalCustomer | null | undefined>(uuid ? undefined : null);
    const [data, setData] = useState<CustomerFormData>({ name: '', phone: '', address: '', sale_type: 'retail', note: '' });
    const [errors, setErrors] = useState<FieldErrors>({});

    useEffect(() => {
        if (uuid) {
            void db.customers.get(uuid).then((customer) => {
                setCurrent(customer ?? null);
                if (customer) {
                    setData({ name: customer.name, phone: customer.phone ?? '', address: customer.address ?? '', sale_type: customer.sale_type, note: customer.note ?? '' });
                }
            });
        }
    }, [uuid]);

    if (current === undefined) {
        return <p className="text-muted-foreground">Memuat...</p>;
    }

    async function submit(event: FormEvent) {
        event.preventDefault();
        const result = await saveCustomer(db, data, current ?? null);
        setErrors(result.errors);

        if (Object.keys(result.errors).length === 0) {
            nav.go({ name: 'customer', uuid: result.uuid });
        }
    }

    return (
        <>
            <h2 className="mb-3 text-xl font-semibold">{current ? 'Ubah pelanggan' : 'Tambah pelanggan'}</h2>
            <Card>
                <CardContent>
                    <form onSubmit={submit} className="grid gap-4">
                        <CustomerFormFields data={data} setData={(key, value) => setData((d) => ({ ...d, [key]: value }))} errors={errors} saleTypes={SALE_TYPES} />
                        <Button type="submit">Simpan</Button>
                    </form>
                </CardContent>
            </Card>
        </>
    );
}
```

### 5. Halaman offline dan pita offline

Ganti seluruh isi `resources/js/pages/offline.tsx` dengan:

```tsx
import { Head } from '@inertiajs/react';
import { ArrowLeft, WifiOff } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { BulkTransactionsForm } from '@/components/bulk-transactions-form';
import { LocalCustomerDetail, LocalCustomerForm, LocalCustomerList, LocalProductDetail, LocalProductForm, LocalProductList } from '@/components/offline/local-catalog';
import { LocalTransactionDetail, LocalTransactionEdit, LocalTransactionList } from '@/components/offline/local-transactions';
import type { OfflineNav, OfflineView } from '@/components/offline/offline-nav';
import { SyncStatus } from '@/components/sync-status';
import { TransactionForm } from '@/components/transaction-form';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useLiveQuery } from '@/hooks/use-live-query';
import { useOnline } from '@/hooks/use-online';
import { db } from '@/lib/db';
import { settings as loadSettings, type Settings } from '@/lib/local-queries';
import { syncEngine } from '@/lib/sync-engine';

function MenuButton({ onClick, children, note }: { onClick: () => void; children: ReactNode; note?: string }) {
    return (
        <Button type="button" variant="outline" className="h-auto w-full justify-between py-3" onClick={onClick}>
            <span>{children}</span>
            {note && <span className="text-sm text-muted-foreground">{note}</span>}
        </Button>
    );
}

/**
 * Mode offline (tugas 52, diperluas tugas 57). Tampil dari cache service worker saat halaman yang dibuka butuh internet,
 * atau dibuka langsung di /offline. Semua isinya dibaca dan ditulis ke database lokal, lalu terkirim saat sinkron.
 * Sengaja tidak memakai AppLayout: menu di navbar butuh server.
 */
export default function Offline({ appName }: { appName: string }) {
    const online = useOnline();
    const [stack, setStack] = useState<OfflineView[]>([{ name: 'home' }]);
    const [config, setConfig] = useState<Settings>({ units: [], decimal_units: [] });
    const counts = useLiveQuery(
        async () => ({ transactions: await db.transactions.count(), products: await db.products.count(), customers: await db.customers.count() }),
        [],
        { transactions: 0, products: 0, customers: 0 },
    );
    const view = stack[stack.length - 1];

    const nav: OfflineNav = {
        go: (next) => {
            setStack((current) => (next.name === 'home' ? [next] : [...current, next]));
            window.scrollTo({ top: 0 });
        },
        back: () => setStack((current) => (current.length > 1 ? current.slice(0, -1) : current)),
    };

    useEffect(() => {
        syncEngine.start();
        void loadSettings(db).then(setConfig);
    }, []);

    let content: ReactNode;
    switch (view.name) {
        case 'transaction-new':
            content = (
                <>
                    <h2 className="mb-3 text-xl font-semibold">Transaksi baru</h2>
                    <TransactionForm />
                </>
            );
            break;
        case 'bulk':
            content = (
                <>
                    <h2 className="mb-3 text-xl font-semibold">Input transaksi terlewat</h2>
                    <BulkTransactionsForm legacyDraft={null} />
                </>
            );
            break;
        case 'transactions':
            content = <LocalTransactionList nav={nav} />;
            break;
        case 'transaction':
            content = <LocalTransactionDetail uuid={view.uuid} nav={nav} />;
            break;
        case 'transaction-edit':
            content = <LocalTransactionEdit uuid={view.uuid} />;
            break;
        case 'products':
            content = <LocalProductList nav={nav} />;
            break;
        case 'product':
            content = <LocalProductDetail uuid={view.uuid} nav={nav} />;
            break;
        case 'product-form':
            content = <LocalProductForm uuid={view.uuid} settings={config} nav={nav} />;
            break;
        case 'customers':
            content = <LocalCustomerList nav={nav} />;
            break;
        case 'customer':
            content = <LocalCustomerDetail uuid={view.uuid} nav={nav} />;
            break;
        case 'customer-form':
            content = <LocalCustomerForm uuid={view.uuid} nav={nav} />;
            break;
        default:
            content = (
                <>
                    <Card className="mb-3">
                        <CardContent className="grid gap-3">
                            <div className="flex items-center gap-2">
                                <WifiOff className="size-5" />
                                <h1 className="text-xl font-semibold">{online ? 'Koneksi kembali' : 'Sedang offline'}</h1>
                            </div>
                            <p className="text-muted-foreground">
                                {online
                                    ? 'Internet sudah tersambung lagi. Buka beranda untuk melanjutkan.'
                                    : 'Halaman ini butuh internet. Data yang sudah dicatat tetap aman. Menu di bawah bisa dipakai tanpa internet dan dikirim saat online.'}
                            </p>
                            <Button type="button" onClick={() => window.location.assign('/')}>
                                Buka beranda
                            </Button>
                        </CardContent>
                    </Card>
                    <div className="grid gap-2">
                        <MenuButton onClick={() => nav.go({ name: 'transaction-new' })}>Transaksi baru</MenuButton>
                        <MenuButton onClick={() => nav.go({ name: 'bulk' })}>Input transaksi terlewat</MenuButton>
                        <MenuButton onClick={() => nav.go({ name: 'transactions' })} note={`${counts.transactions}`}>
                            Transaksi di HP
                        </MenuButton>
                        <MenuButton onClick={() => nav.go({ name: 'products' })} note={`${counts.products}`}>
                            Barang
                        </MenuButton>
                        <MenuButton onClick={() => nav.go({ name: 'customers' })} note={`${counts.customers}`}>
                            Pelanggan
                        </MenuButton>
                    </div>
                </>
            );
    }

    return (
        <>
            <Head title="Offline" />
            <nav className="bg-primary text-primary-foreground">
                <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-3 py-2">
                    <span className="text-lg font-semibold">{appName}</span>
                    <SyncStatus />
                </div>
            </nav>
            <main className="mx-auto w-full max-w-5xl px-3 py-3">
                {view.name !== 'home' && (
                    <div className="mb-3 flex gap-2">
                        <Button type="button" variant="ghost" size="sm" onClick={nav.back}>
                            <ArrowLeft /> Kembali
                        </Button>
                        <Button type="button" variant="ghost" size="sm" onClick={() => nav.go({ name: 'home' })}>
                            Menu offline
                        </Button>
                    </div>
                )}
                {content}
            </main>
        </>
    );
}
```

Ganti seluruh isi `resources/js/components/offline-banner.tsx` dengan:

```tsx
import { useOnline } from '@/hooks/use-online';

// Pita kecil di bawah navbar saat tidak ada internet (tugas 52), dengan tautan ke mode offline (tugas 57).
export function OfflineBanner() {
    const online = useOnline();

    if (online) {
        return null;
    }

    return (
        <div role="status" className="bg-warning px-3 py-1 text-center text-sm text-black" data-offline-banner>
            Sedang offline.{' '}
            <a href="/offline" className="font-semibold underline">
                Buka mode offline
            </a>{' '}
            untuk mencatat tanpa internet.
        </div>
    );
}
```

### 6. README proyek

Perbarui `README.md` di akar proyek: pada baris `Status`, ganti `Tugas 01 sampai 56` menjadi `Tugas 01 sampai 57`.

## Tes yang wajib ada

Buat `tests/js/catalog.test.ts` dengan isi persis ini:

```ts
import { beforeEach, describe, expect, it } from 'vitest';
import { addProductPrice, normalizeTags, saveCustomer, saveProduct, setCustomerPrice } from '@/lib/catalog-save';
import { LocalDatabase } from '@/lib/db';
import { applyPushResults } from '@/lib/sync';

// Tugas 57: barang, pelanggan, dan harga dicatat di perangkat.

let db: LocalDatabase;
let counter = 0;
const units = ['pcs', 'kg'];
const product = { name: 'teh  botol', unit: 'pcs', tags: ['Minuman', 'minuman', ' '], code: '', sell_price: '5.000', cost_price: '', status: 'active' };

beforeEach(async () => {
    db = new LocalDatabase(`tes-katalog-${++counter}`);
    await db.open();
});

describe('barang', () => {
    it('tag dirapikan seperti ProductService::normalizeTags', () => {
        expect(normalizeTags(['  Sembako ', 'sembako', '', 'Dapur'])).toEqual(['Sembako', 'Dapur']);
    });

    it('tambah barang: huruf besar, harga awal lokal, dan operasi product.create', async () => {
        const now = new Date('2026-12-17T08:00:00Z');
        const { errors, uuid } = await saveProduct(db, product, units, null, now);

        expect(errors).toEqual({});
        expect(await db.products.get(uuid)).toMatchObject({ name: 'TEH BOTOL', status: 'active', tags: ['Minuman'], id: null });
        expect(await db.productPrices.get(`l:p:${uuid}`)).toMatchObject({ sell_price: 5000, effective_from: now.toISOString() });
        const [op] = await db.outbox.toArray();
        expect(op).toMatchObject({ type: 'product.create', entity_uuid: uuid });
        expect(op.payload).toMatchObject({ uuid, name: 'teh  botol', unit: 'pcs', sell_price: '5.000', effective_from: now.toISOString() });
    });

    it('validasi: wajib diisi, nama dan satuan kembar, kode kembar, terlalu banyak tag', async () => {
        await saveProduct(db, { ...product, code: 'TB1' }, units, null);

        const { errors } = await saveProduct(db, { ...product, name: 'TEH BOTOL', code: 'TB1', tags: Array.from({ length: 11 }, (_, i) => `t${i}`) }, units, null);
        expect(errors).toEqual({ name: 'Barang dengan nama dan satuan ini sudah ada.', code: 'Kode sudah dipakai.', tags: 'Tag paling banyak 10.' });

        const empty = await saveProduct(db, { ...product, name: '', unit: '', sell_price: '' }, units, null);
        expect(empty.errors).toEqual({ name: 'Kolom nama wajib diisi.', unit: 'Kolom satuan wajib diisi.', sell_price: 'Kolom harga jual wajib diisi.' });
    });

    it('ubah barang: base_version dari data lokal, satuan terkunci jika dipakai transaksi', async () => {
        const { uuid } = await saveProduct(db, product, units, null);
        await db.outbox.clear();
        await db.products.update(uuid, { id: 3, version: 4 });
        const current = (await db.products.get(uuid))!;

        await saveProduct(db, { ...product, name: 'teh', status: 'inactive' }, units, current);
        const [op] = await db.outbox.toArray();
        expect(op.payload).toMatchObject({ uuid, base_version: 4, name: 'teh', status: 'inactive' });
        expect((await db.products.get(uuid))?.status).toBe('inactive');

        await db.transactions.put({
            uuid: 't', id: 1, number: 'X', transacted_at: '2026-12-01T00:00:00Z', customer_uuid: null, sale_type: 'retail', status: 'confirmed',
            payment_status: 'paid', total: 1, paid_amount: 1, note: null, input_source: 'form', archived: false, version: 1,
            items: [{ product_uuid: uuid, quantity: 1, unit: 'pcs', unit_price: 1, list_price: 1, customer_price: null, discount: 0, subtotal: 1 }],
        });
        const { errors } = await saveProduct(db, { ...product, unit: 'kg' }, units, (await db.products.get(uuid))!);
        expect(errors.unit).toBe('Satuan tidak bisa diubah karena barang sudah dipakai di transaksi.');
    });

    it('harga baru lokal diganti baris server setelah tersinkron; harga awal barang baru dibuang', async () => {
        const { uuid } = await saveProduct(db, product, units, null);
        await addProductPrice(db, uuid, { sell_price: '6.000', cost_price: '', note: 'naik' });
        const [create, price] = await db.outbox.orderBy('seq').toArray();
        expect(await db.productPrices.get(`l:${price.id}`)).toMatchObject({ sell_price: 6000, note: 'naik' });

        await applyPushResults(db, [create, price], [
            { id: create.id, status: 'applied', entity: 'products', record: { uuid, id: 9, name: 'TEH BOTOL', unit: 'pcs', code: null, status: 'active', tags: [], version: 2, created_at: null } },
            { id: price.id, status: 'applied', entity: 'product_prices', record: { id: 31, product_uuid: uuid, sell_price: 6000, cost_price: null, effective_from: 'x', note: 'naik' } },
        ]);

        expect(await db.productPrices.toCollection().primaryKeys()).toEqual(['s:31']);
    });
});

describe('pelanggan', () => {
    it('tambah dan ubah pelanggan; nomor HP unik setelah dinormalkan', async () => {
        const { errors, uuid } = await saveCustomer(db, { name: 'bu sari', phone: '0812-1', address: 'jl. a', sale_type: 'wholesale', note: '' }, null);
        expect(errors).toEqual({});
        expect(await db.customers.get(uuid)).toMatchObject({ name: 'BU SARI', phone: '628121', address: 'JL. A', sale_type: 'wholesale' });

        const dup = await saveCustomer(db, { name: 'lain', phone: '62 8121', address: '', sale_type: 'retail', note: '' }, null);
        expect(dup.errors).toEqual({ phone: 'Nomor HP ini sudah dipakai pelanggan lain.' });

        await db.outbox.clear();
        await db.customers.update(uuid, { version: 7 });
        await saveCustomer(db, { name: 'bu sari', phone: '0812-1', address: '', sale_type: 'retail', note: 'baru' }, (await db.customers.get(uuid))!);
        const [op] = await db.outbox.toArray();
        expect(op).toMatchObject({ type: 'customer.update' });
        expect(op.payload).toMatchObject({ base_version: 7, note: 'baru' });
    });

    it('harga khusus dan hentikan', async () => {
        await setCustomerPrice(db, 'c1', 'p1', { sell_price: '9.000', note: '' });
        await setCustomerPrice(db, 'c1', 'p1', { sell_price: null, note: '' });

        const ops = await db.outbox.orderBy('seq').toArray();
        expect(ops.map((op) => op.type)).toEqual(['customer_price.set', 'customer_price.stop']);
        expect(ops[0].payload).toMatchObject({ customer_uuid: 'c1', product_uuid: 'p1', sell_price: 9000 });
        const rows = await db.customerPrices.toArray();
        expect(rows.map((row) => row.sell_price).sort()).toEqual([9000, null].sort());
        expect(await setCustomerPrice(db, 'c1', 'p1', { sell_price: '', note: '' })).toEqual({ sell_price: 'Kolom harga pelanggan wajib diisi.' });
    });
});
```

Buat `tests/e2e/mode-offline.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

// Tugas 57: mode offline. Barang, pelanggan, dan transaksi dicatat tanpa internet, lalu terkirim saat online.
test('mode offline: tambah barang, pelanggan, dan transaksi tanpa internet', async ({ page, context }) => {
    const suffix = Date.now();
    const product = `Offline Barang ${suffix}`;
    const customer = `Offline Pelanggan ${suffix}`;

    await page.goto('/');
    await page.evaluate(async () => {
        await navigator.serviceWorker.ready;
        if (!navigator.serviceWorker.controller) {
            await new Promise((resolve) => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }));
        }
    });
    await expect(page.locator('[data-sync-status="idle"]')).toBeVisible();

    await context.setOffline(true);
    await page.getByRole('link', { name: 'Buka mode offline' }).click();
    await expect(page.getByRole('heading', { name: 'Sedang offline' })).toBeVisible();

    // Barang baru.
    await page.getByRole('button', { name: /^Barang/ }).click();
    await page.getByRole('button', { name: 'Tambah barang' }).click();
    await page.getByLabel('Nama').fill(product);
    await page.getByLabel('Satuan').selectOption('pcs');
    await page.getByLabel('Harga jual').fill('7000');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await expect(page.getByRole('heading', { name: product.toUpperCase() })).toBeVisible();
    await expect(page.getByText('Rp7.000').first()).toBeVisible();

    // Harga baru dari perangkat.
    await page.getByLabel('Harga jual').fill('7500');
    await page.getByRole('button', { name: 'Simpan harga' }).click();
    await expect(page.getByText('Harga baru tersimpan di HP.')).toBeVisible();

    // Pelanggan baru dengan harga khusus.
    await page.getByRole('button', { name: 'Menu offline' }).click();
    await page.getByRole('button', { name: /^Pelanggan/ }).click();
    await page.getByRole('button', { name: 'Tambah pelanggan' }).click();
    await page.getByLabel('Nama').fill(customer);
    await page.getByLabel('Nomor HP').fill('0899-' + String(suffix).slice(-7));
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await expect(page.getByRole('heading', { name: customer.toUpperCase() })).toBeVisible();
    await page.getByLabel('Barang', { exact: true }).selectOption({ label: `${product.toUpperCase()} (pcs)` });
    await page.getByLabel('Harga pelanggan').fill('6500');
    await page.getByRole('button', { name: 'Simpan harga khusus' }).click();
    await expect(page.locator('[data-special-price]')).toHaveCount(1);

    // Transaksi untuk pelanggan itu memakai harga khusus.
    await page.getByRole('button', { name: 'Menu offline' }).click();
    await page.getByRole('button', { name: 'Transaksi baru' }).click();
    await page.getByPlaceholder(/Cari nama atau nomor HP/).fill(String(suffix).slice(-7));
    await page.getByRole('button', { name: new RegExp(customer, 'i') }).click();
    await page.getByPlaceholder('Ketik nama barang').fill(product);
    await page.getByRole('button', { name: new RegExp(product, 'i') }).first().click();
    await expect(page.getByLabel('Harga satuan')).toHaveValue('6.500');
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await expect(page.getByText('Tersimpan di HP. Nomor transaksi dibuat saat terhubung ke internet.')).toBeVisible();

    await page.getByRole('button', { name: 'Menu offline' }).click();
    await page.getByRole('button', { name: /^Transaksi di HP/ }).click();
    await expect(page.locator('[data-local-transaction]').filter({ hasText: 'Nomor menyusul' }).first()).toBeVisible();
    await expect(page.locator('[data-sync-status]')).toContainText(/\d+ menunggu dikirim/);

    // Online: semua terkirim ke server.
    await context.setOffline(false);
    await page.locator('[data-sync-status]').click();
    await expect(page.locator('[data-sync-status="idle"]')).toContainText('Tersinkron');
    await expect(page.locator('[data-local-transaction]').filter({ hasText: 'Nomor menyusul' })).toHaveCount(0);

    await page.goto(`/customers?q=${suffix}`);
    await page.getByRole('link', { name: new RegExp(customer, 'i') }).click();
    await expect(page.locator('[data-special-price]')).toContainText('Rp6.500');
    // Riwayat harga khusus dan transaksi terakhir sama-sama Rp6.500.
    await expect(page.getByRole('cell', { name: 'Rp6.500' })).toHaveCount(2);

    await page.goto(`/products?q=${suffix}`);
    await expect(page.locator('[data-product-row]').filter({ hasText: product.toUpperCase() })).toContainText('Rp7.500');
});
```

## Kriteria selesai

- [ ] `npm run typecheck` berhasil.
- [ ] `npm run test:unit` lulus: 68 tes (bertambah 7).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua: 349 tes (tidak bertambah).
- [ ] `npm run test:e2e` lulus semua: 68 tes (bertambah 1).
- [ ] Di HP (mode pesawat): buka aplikasi yang sudah pernah dibuka, tambah barang, pelanggan, dan transaksi lewat mode offline. Setelah online, ketuk status sinkron: semuanya muncul di halaman server dan "Nomor menyusul" berganti nomor transaksi.
- [ ] `README.md` proyek sudah diperbarui.

## Jangan lakukan

- Jangan memakai `router.visit` atau `<Link>` Inertia di dalam mode offline (kecuali setelah simpan online di form transaksi, yang sudah ada). Navigasi mode offline hanya mengganti tampilan.
- Jangan menambahkan ubah status bayar, batal, arsip, atau hapus pelanggan ke mode offline.
- Jangan menulis langsung ke tabel lokal tanpa mencatat operasinya di outbox.
- Jangan menghapus atau melemahkan tes.
