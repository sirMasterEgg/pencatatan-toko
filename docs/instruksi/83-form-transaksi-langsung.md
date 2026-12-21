# Tugas 83: Form Transaksi Menyimpan Langsung ke Server

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, lalu `00f-aturan-tanpa-offline.md`
Prasyarat: tugas 01 sampai 82 selesai.

## Tujuan

Form transaksi baru, ubah transaksi, dan ubah draf dikirim ke rute dari tugas 81. Database lokal tidak dipakai lagi oleh form ini.

| Keadaan | Yang terjadi |
|---|---|
| Berhasil | Server membuka detail transaksi dengan pesan sukses. "Simpan & transaksi baru" membuka form kosong dengan tautan "Lihat TRX-..." |
| Isian salah | Diperiksa di browser dulu, lalu di server. Isian tetap di layar, galat tampil di kolomnya |
| Internet putus | Isian tetap di layar, pita dari tugas 82 tampil, tombol bisa ditekan lagi |
| Jawaban server hilang di jalan | Menekan simpan lagi membuka transaksi yang sudah tersimpan: "Transaksi TRX-... sudah tersimpan dari kiriman sebelumnya. Periksa isinya." |
| Transaksi sudah diubah di perangkat lain | Ditolak: "Transaksi ini sudah diubah di perangkat lain atau sudah tersimpan sebelumnya. Muat ulang halaman untuk melihat isi terbaru." Isian tetap di layar |

Pencarian barang dan pelanggan tetap di browser, 300 ms setelah berhenti mengetik dan tahan salah ketik. Datanya kini dari prop `catalog` yang dimuat bersama halaman, bukan dari database lokal.

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 54, `lib/local-queries.ts` | Cari dan harga dari Dexie | Form memakai `lib/catalog.ts` (fungsi biasa, tanpa database). `local-queries.ts` masih dipakai input transaksi terlewat sampai tugas 84 |
| 55, simpan | `submitTransaction()` menulis ke Dexie lalu sinkron | `router.post` dan `router.put` dari Inertia dengan `formPayload()` |
| 55, keadaan form | `product_uuid`, `customerUuid`, `editing`, `baseVersion` | `product_id`, `customerId`, `transactionId`, `version` |
| 55, halaman ubah | Prop `transaction` berbentuk `/sync/pull` | Bentuk `Props::transactionForm()` |
| 55, jam HP maju | Sampai 10 menit dimaklumi server | Tidak perlu lagi: tanggal berjalan memakai waktu server |

### Tes lama yang diubah atau dihapus

- Dihapus: `tests/e2e/transaksi-offline.spec.js`.
- Diubah: `tests/js/transaction-form.test.ts`, `tests/js/limits.test.ts`, `tests/Feature/TransactionFormPageTest.php`, `tests/Feature/FullFlowTest.php`, `tests/Feature/TransactionDraftAndEditTest.php` (hanya komentar).
- Tes e2e lama untuk form transaksi tidak diubah dan harus tetap lulus.

## Yang dibuat

- `resources/js/lib/catalog.ts`
- `tests/e2e/simpan-transaksi-online.spec.js`
- `tests/js/catalog.test.ts`

## Yang diubah

- `app/Http/Controllers/TransactionController.php`
- `app/Support/Props.php`
- `resources/js/components/transaction-form.tsx`
- `resources/js/lib/transaction-form.ts`
- `resources/js/pages/transactions/create.tsx`
- `resources/js/pages/transactions/edit.tsx`
- `resources/js/types/index.ts`
- `tests/Feature/FullFlowTest.php`
- `tests/Feature/TransactionDraftAndEditTest.php`
- `tests/Feature/TransactionFormPageTest.php`
- `tests/js/limits.test.ts`
- `tests/js/transaction-form.test.ts`

## Yang dihapus

- `resources/js/lib/transaction-load.ts`
- `resources/js/lib/transaction-save.ts`
- `tests/e2e/transaksi-offline.spec.js`

## Langkah

Kerjakan berurutan. Setiap potongan "Ganti ... menjadi ..." harus cocok persis dan hanya ada di satu tempat. Jika tidak cocok, berhenti dan laporkan.

### 1. Tipe data

`shop` sekarang selalu ada, karena tidak ada lagi halaman tanpa data dari server.

`resources/js/types/index.ts`:

Ganti (1 dari 2):

```ts
    shop?: { units: string[]; decimal_units: string[] }; // tidak ada di cangkang halaman offline
```

menjadi:

```ts
    shop: { units: string[]; decimal_units: string[] };
```

Ganti (2 dari 2):

```ts
    items: TransactionItemDetail[];
};
```

menjadi:

```ts
    items: TransactionItemDetail[];
};

/** Barang yang bisa dipilih di form transaksi (tugas 83). prices urut dari yang terbaru. */
export type CatalogProduct = {
    id: number;
    name: string;
    unit: string;
    prices: { sell_price: number; effective_from: string }[];
};

export type CatalogCustomer = {
    id: number;
    name: string;
    phone: string | null;
    address: string | null;
    sale_type: 'retail' | 'wholesale';
};

/** Barang, pelanggan, dan harga pelanggan dari App\Services\FormCatalogService (tugas 81 dan 83). */
export type FormCatalog = {
    products: CatalogProduct[];
    customers: CatalogCustomer[];
    customer_prices: {
        customer_id: number;
        product_id: number;
        sell_price: number | null; // null: harga khusus dihentikan
        effective_from: string;
    }[];
};

/** Transaksi untuk form ubah dari App\Support\Props::transactionForm() (tugas 83). */
export type TransactionFormData = {
    id: number;
    uuid: string;
    version: number;
    number: string;
    status: 'draft' | 'confirmed';
    transacted_at: string; // "YYYY-MM-DDTHH:mm"
    sale_type: 'retail' | 'wholesale';
    payment_status: 'paid' | 'partial' | 'unpaid';
    paid_amount: number;
    note: string | null;
    customer: { id: number; display_name: string; phone: string | null } | null;
    items: {
        product_id: number;
        product_name: string;
        unit: string;
        quantity: number;
        unit_price: number;
        discount: number;
        list_price: number | null; // harga umum saat ini
        customer_price: number | null; // harga pelanggan saat ini
    }[];
};
```

### 2. Pencarian dan harga

Buat `resources/js/lib/catalog.ts` dengan isi persis ini:

```ts
// Pencarian dan harga acuan di form transaksi dan input transaksi terlewat (tugas 83).
// Datanya dimuat bersama halaman (App\Services\FormCatalogService), jadi tidak ada permintaan ke server saat mengetik.
// Aturannya sama dengan server: ProductSearchService, ProductService::priceAt(), dan CustomerPriceService::priceAt().
import { normalizePhone } from '@/lib/phone';
import { productSearchResults } from '@/lib/search';
import type { CatalogCustomer, CatalogProduct, FormCatalog } from '@/types';

export type ProductOption = CatalogProduct & { price: number | null };

type DatedPrice = { sell_price: number | null; effective_from: string };

/**
 * Harga yang berlaku pada waktu tertentu dari daftar harga yang sudah urut terbaru dulu. at null berarti sekarang:
 * harga terbaru, tanpa membandingkan jam HP dengan jam server.
 */
export function priceAt<T extends DatedPrice>(prices: T[], at: Date | null = null): T | null {
    if (at === null) {
        return prices[0] ?? null;
    }

    return prices.find((price) => Date.parse(price.effective_from) <= at.getTime()) ?? null;
}

/**
 * Harga jual umum satu barang, atau null jika belum punya harga. Jika barang belum punya harga pada waktu itu,
 * dipakai harga pertamanya (sama dengan ProductService::priceAt()).
 */
export function productPrice(catalog: FormCatalog, productId: number, at: Date | null = null): number | null {
    const prices = catalog.products.find((product) => product.id === productId)?.prices ?? [];

    return (priceAt(prices, at) ?? prices.at(-1))?.sell_price ?? null;
}

/** Harga pelanggan untuk satu barang, atau null (tidak ada atau sudah dihentikan). */
export function customerPrice(
    catalog: FormCatalog,
    customerId: number | null,
    productId: number,
    at: Date | null = null,
): number | null {
    const prices = catalog.customer_prices.filter(
        (price) => price.customer_id === customerId && price.product_id === productId,
    );

    return priceAt(prices, at)?.sell_price ?? null;
}

/** Hasil cari barang beserta harga jual saat ini: paling banyak 20, dikelompokkan per satuan. */
export function searchProducts(catalog: FormCatalog, term: string, units: string[]): ProductOption[] {
    return productSearchResults(catalog.products, term, units).map((product) => ({
        ...product,
        price: priceAt(product.prices)?.sell_price ?? null,
    }));
}

/** Cari pelanggan: nama mengandung kata kunci, atau nomor HP mengandung nomor yang dinormalkan. Urut nama, paling banyak 8. */
export function searchCustomers(catalog: FormCatalog, term: string): CatalogCustomer[] {
    const text = term.trim().toLowerCase();

    if (text === '') {
        return [];
    }

    const phone = normalizePhone(term);

    return catalog.customers
        .filter(
            (customer) =>
                customer.name.toLowerCase().includes(text) ||
                (phone !== null && (customer.phone ?? '').includes(phone)),
        )
        .slice(0, 8);
}

/** "NAMA - ALAMAT", atau "NAMA" jika alamat kosong. Sama dengan Customer::displayName(). */
export function customerDisplayName(customer: Pick<CatalogCustomer, 'name' | 'address'>): string {
    return customer.address ? `${customer.name} - ${customer.address}` : customer.name;
}
```

### 3. Logika form

`validateForm()` dan hitungan tidak berubah. Kunci galat tetap sama dengan server.

`resources/js/lib/transaction-form.ts`:

Ganti (1 dari 13):

```ts
// Logika form transaksi (tugas 55). Padanan App\Livewire\TransactionForm yang dihapus di tugas ini.
// Modul ini tidak menyentuh database: hanya keadaan form, hitungan, validasi, dan isian untuk sinkron.
// Pesan galat sama dengan TransactionService::validate di server, agar hasilnya sama saat online atau offline.
import { parseQuantity, parseRupiah, thousands } from '@/lib/format';
import { MAX_PRICE, MAX_QUANTITY, priceTooHigh, QUANTITY_TOO_HIGH } from '@/lib/limits';
```

menjadi:

```ts
// Logika form transaksi (tugas 55, disimpan langsung ke server sejak tugas 83): keadaan form, hitungan, validasi, dan kiriman.
// Pesan galat sama dengan TransactionService::validate di server. Server tetap memvalidasi ulang.
import { parseQuantity, parseRupiah, quantityInput, thousands } from '@/lib/format';
import { MAX_PRICE, MAX_QUANTITY, priceTooHigh, QUANTITY_TOO_HIGH } from '@/lib/limits';
import type { TransactionFormData } from '@/types';

export type SaveStatus = 'confirmed' | 'draft';
```

Ganti (2 dari 13):

```ts
    product_uuid: string | null; // barang lama, atau uuid baru untuk barang baru
```

menjadi:

```ts
    product_id: number | null; // barang lama. null untuk barang baru
```

Ganti (3 dari 13):

```ts
    uuid: string; // uuid transaksi (baru dibuat saat form kosong dibuka)
    editing: boolean;
    originalStatus: 'draft' | 'confirmed' | null;
    baseVersion: number | null;
```

menjadi:

```ts
    uuid: string; // dibuat saat form kosong dibuka, agar kiriman ulang tidak membuat transaksi ganda
    transactionId: number | null; // null untuk transaksi baru
    originalStatus: 'draft' | 'confirmed' | null;
    version: number | null; // versi transaksi saat form ubah dibuka
```

Ganti (4 dari 13):

```ts
    customerMode: CustomerMode;
    customerUuid: string | null;
```

menjadi:

```ts
    customerMode: CustomerMode;
    customerId: number | null;
```

Ganti (5 dari 13):

```ts
        search: '',
        product_uuid: null,
```

menjadi:

```ts
        search: '',
        product_id: null,
```

Ganti (6 dari 13):

```ts
        editing: false,
        originalStatus: null,
        baseVersion: null,
```

menjadi:

```ts
        transactionId: null,
        originalStatus: null,
        version: null,
```

Ganti (7 dari 13):

```ts
        customerMode: 'none',
        customerUuid: null,
```

menjadi:

```ts
        customerMode: 'none',
        customerId: null,
```

Ganti (8 dari 13):

```ts
 * (harga pelanggan, atau harga umum). customerPrices: harga pelanggan baru per uuid barang.
 */
export function applyCustomerPrices(state: FormState, customerPrices: Record<string, number | null>): FormRow[] {
    return state.items.map((row) => {
        if (row.mode !== 'existing' || row.product_uuid === null) {
```

menjadi:

```ts
 * (harga pelanggan, atau harga umum). customerPriceOf: harga pelanggan baru untuk satu barang.
 */
export function applyCustomerPrices(
    state: FormState,
    customerPriceOf: (productId: number) => number | null,
): FormRow[] {
    return state.items.map((row) => {
        if (row.mode !== 'existing' || row.product_id === null) {
```

Ganti (9 dari 13):

```ts
        const customerPrice = customerPrices[row.product_uuid] ?? null;
```

menjadi:

```ts
        const customerPrice = customerPriceOf(row.product_id);
```

Ganti (10 dari 13):

```ts
/** Isian "data" untuk operasi transaction.create / transaction.update di /sync/push (tugas 51). */
export function operationData(state: FormState, savedAt: Date = new Date()): Record<string, unknown> {
    const transactedAt = state.autoTime ? savedAt : new Date(state.transactedAt);

    return {
        transacted_at: transactedAt.toISOString(),
```

menjadi:

```ts
/**
 * Kiriman ke POST /transactions (transaksi baru) atau PUT /transactions/{id} (ubah). Kunci galat dari server memakai
 * nomor baris yang sama dengan validateForm(). transacted_at null: tanggal berjalan, server memakai waktunya sendiri.
 */
export function formPayload(state: FormState, status: SaveStatus, startNew = false) {
    return {
        uuid: state.uuid,
        version: state.version,
        status,
        start_new: startNew,
        transacted_at: state.autoTime ? null : state.transactedAt,
```

Ganti (11 dari 13):

```ts
                ? { uuid: state.customerUuid }
                : state.customerMode === 'new'
                  ? {
                        uuid: state.customerUuid,
                        name: state.customerName,
                        phone: state.customerPhone,
                        address: state.customerAddress,
                    }
```

menjadi:

```ts
                ? { id: state.customerId }
                : state.customerMode === 'new'
                  ? { name: state.customerName, phone: state.customerPhone, address: state.customerAddress }
```

Ganti (12 dari 13):

```ts
                ? { ...base, product_uuid: row.product_uuid, price_mode: row.price_mode }
                : {
                      ...base,
                      new_product: {
                          uuid: row.product_uuid,
                          name: row.name,
                          unit: row.unit,
                          cost_price: parseRupiah(row.cost_price),
                      },
```

menjadi:

```ts
                ? { ...base, product_id: row.product_id, price_mode: row.price_mode }
                : {
                      ...base,
                      new_product: { name: row.name, unit: row.unit, cost_price: parseRupiah(row.cost_price) },
```

Ganti (13 dari 13):

```ts
        }),
    };
}
```

menjadi:

```ts
        }),
    };
}

/** Isi form ubah dari transaksi yang dikirim server (App\Support\Props::transactionForm()). */
export function formFromTransaction(transaction: TransactionFormData): FormState {
    const { customer } = transaction;

    return {
        ...emptyForm(),
        uuid: transaction.uuid,
        transactionId: transaction.id,
        originalStatus: transaction.status,
        version: transaction.version,
        transactedAt: transaction.transacted_at,
        autoTime: false,
        // Jenis penjualan asli nota, bukan jenis bawaan pelanggan.
        saleType: transaction.sale_type,
        paymentStatus: transaction.payment_status,
        paidAmount: transaction.payment_status === 'partial' ? thousands(transaction.paid_amount) : '',
        note: transaction.note ?? '',
        customerMode: customer ? 'existing' : 'none',
        customerId: customer?.id ?? null,
        customerLabel: customer
            ? customer.phone
                ? `${customer.display_name} (${customer.phone})`
                : customer.display_name
            : '',
        items: ensureTrailingRow(
            transaction.items.map((item) => ({
                ...emptyRow(),
                mode: 'existing',
                product_id: item.product_id,
                name: item.product_name,
                unit: item.unit,
                list_price: item.list_price,
                customer_price: item.customer_price,
                quantity: quantityInput(item.quantity),
                unit_price: thousands(item.unit_price),
                discount: thousands(item.discount),
            })),
        ),
    };
}
```

### 4. Komponen form

Bagian JSX hampir tidak berubah. Jangan menulis ulang seluruh file: terapkan potongan di bawah satu per satu, dari atas ke bawah.

`resources/js/components/transaction-form.tsx`:

Ganti (1 dari 25):

```tsx
import { router, usePage } from '@inertiajs/react';
import { liveQuery } from 'dexie';
```

menjadi:

```tsx
import { router, usePage } from '@inertiajs/react';
```

Ganti (2 dari 25):

```tsx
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
```

menjadi:

```tsx
import {
    customerDisplayName,
    customerPrice,
    productPrice,
    searchCustomers,
    searchProducts,
    type ProductOption,
} from '@/lib/catalog';
import { rupiah, thousands } from '@/lib/format';
```

Ganti (3 dari 25):

```tsx
    ensureTrailingRow,
    isBlankRow,
```

menjadi:

```tsx
    ensureTrailingRow,
    formPayload,
    isBlankRow,
```

Ganti (4 dari 25):

```tsx
} from '@/lib/transaction-form';
import { submitTransaction, successMessage, type SaveStatus } from '@/lib/transaction-save';
import type { SharedProps } from '@/types';
import type { LocalCustomer } from '@/types/local';
```

menjadi:

```tsx
    type SaveStatus,
} from '@/lib/transaction-form';
import type { CatalogCustomer, FormCatalog, SharedProps } from '@/types';
```

Ganti (5 dari 25):

```tsx
export function ProductResults({
    results,
    onPick,
}: {
    results: ProductOption[];
    onPick: (product: ProductOption) => void;
```

menjadi:

```tsx
export function ProductResults<T extends { id: number | null; name: string; unit: string; price: number | null }>({
    results,
    onPick,
}: {
    results: T[];
    onPick: (product: T) => void;
```

Ganti (6 dari 25):

```tsx
                    <button
                        key={product.uuid}
```

menjadi:

```tsx
                    <button
                        key={product.id ?? product.name}
```

Ganti (7 dari 25):

```tsx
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
```

menjadi:

```tsx
 * Form transaksi (tugas 07, 15-21, 23-29, 34, 38; React sejak tugas 55, disimpan langsung ke server sejak tugas 83).
 * Barang, harga, dan pelanggan dicari di browser dari catalog yang dimuat bersama halaman.
 */
export function TransactionForm({ catalog, initial }: { catalog: FormCatalog; initial?: FormState }) {
    const [state, setState] = useState<FormState>(() => initial ?? emptyForm());
    const [errors, setErrors] = useState<FormErrors>({});
    const [alert, setAlert] = useState<string | null>(null);
    // Hasil cari per baris, beserta kata kunci yang dicari. Hasil dan tombol "+ Tambah" baru tampil
    // setelah pencarian untuk kata kunci terakhir selesai.
    const [results, setResults] = useState<Record<string, { term: string; items: ProductOption[] }>>({});
    const [customerSearch, setCustomerSearch] = useState('');
    const [customerResults, setCustomerResults] = useState<CatalogCustomer[]>([]);
    const config = usePage<SharedProps>().props.shop;
    const [saving, setSaving] = useState(false);
```

Ganti (8 dari 25):

```tsx
        }));

    useEffect(() => {
        if (!shop) {
            void settings(db).then(setConfig);
        }
    }, [shop]);
```

menjadi:

```tsx
        }));
```

Ganti (9 dari 25):

```tsx
    // liveQuery: hasil ikut diperbarui jika data lokal berubah (misalnya sinkron selesai setelah mengetik).
    const searchKey = state.items.map((row) => `${row.key}:${row.mode}:${row.search}`).join('|');
    useEffect(() => {
        const subscriptions: { unsubscribe(): void }[] = [];
        const timer = setTimeout(() => {
            state.items.forEach((row) => {
                if (row.mode === 'search') {
                    subscriptions.push(
                        liveQuery(() => searchProducts(db, row.search)).subscribe({
                            next: (found) =>
                                setResults((current) => ({
                                    ...current,
                                    [row.key]: { term: row.search, items: found },
                                })),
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
```

menjadi:

```tsx
    const searchKey = state.items.map((row) => `${row.key}:${row.mode}:${row.search}`).join('|');
    useEffect(() => {
        const timer = setTimeout(() => {
            setResults(
                Object.fromEntries(
                    state.items.map((row) => [
                        row.key,
                        { term: row.search, items: searchProducts(catalog, row.search, config.units) },
                    ]),
                ),
            );
        }, 300);

        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchKey, catalog]);

    useEffect(() => {
        const timer = setTimeout(() => setCustomerResults(searchCustomers(catalog, customerSearch)), 300);

        return () => clearTimeout(timer);
    }, [catalog, customerSearch]);
```

Ganti (10 dari 25):

```tsx
    async function pickProduct(row: FormRow, product: ProductOption) {
        const listPrice = (await currentPrice(db, product.uuid))?.sell_price ?? null;
        const customerPrice =
            state.customerMode === 'existing' && state.customerUuid
                ? await currentCustomerPrice(db, state.customerUuid, product.uuid)
                : null;
```

menjadi:

```tsx
    function pickProduct(row: FormRow, product: ProductOption) {
        const listPrice = productPrice(catalog, product.id);
        const special = state.customerMode === 'existing' ? customerPrice(catalog, state.customerId, product.id) : null;
```

Ganti (11 dari 25):

```tsx
                              product_uuid: product.uuid,
                              name: product.name,
                              unit: product.unit,
                              list_price: listPrice,
                              customer_price: customerPrice,
                              unit_price: thousands(customerPrice ?? listPrice),
```

menjadi:

```tsx
                              product_id: product.id,
                              name: product.name,
                              unit: product.unit,
                              list_price: listPrice,
                              customer_price: special,
                              unit_price: thousands(special ?? listPrice),
```

Ganti (12 dari 25):

```tsx
                              product_uuid: crypto.randomUUID(),
```

menjadi:

```tsx
                              product_id: null,
```

Ganti (13 dari 25):

```tsx
    async function changeCustomer(next: FormState) {
        const prices: Record<string, number | null> = {};

        for (const row of next.items) {
            if (row.mode === 'existing' && row.product_uuid) {
                prices[row.product_uuid] =
                    next.customerMode === 'existing' && next.customerUuid
                        ? await currentCustomerPrice(db, next.customerUuid, row.product_uuid)
                        : null;
            }
        }

        setState({ ...next, items: applyCustomerPrices(next, prices) });
    }

    function selectCustomer(customer: LocalCustomer) {
```

menjadi:

```tsx
    // Harga baris yang belum diubah mengikuti harga pelanggan yang baru dipilih (tugas 18).
    function changeCustomer(next: FormState) {
        const customerId = next.customerMode === 'existing' ? next.customerId : null;

        setState({
            ...next,
            items: applyCustomerPrices(next, (productId) => customerPrice(catalog, customerId, productId)),
        });
    }

    function selectCustomer(customer: CatalogCustomer) {
```

Ganti (14 dari 25):

```tsx
        void changeCustomer({
            ...state,
            customerMode: 'existing',
            customerUuid: customer.uuid,
```

menjadi:

```tsx
        changeCustomer({
            ...state,
            customerMode: 'existing',
            customerId: customer.id,
```

Ganti (15 dari 25):

```tsx
        void changeCustomer({
            ...state,
            customerMode: 'new',
            customerUuid: crypto.randomUUID(),
```

menjadi:

```tsx
        changeCustomer({
            ...state,
            customerMode: 'new',
            customerId: null,
```

Ganti (16 dari 25):

```tsx
        void changeCustomer({
            ...state,
            customerMode: 'none',
            customerUuid: null,
```

menjadi:

```tsx
        changeCustomer({
            ...state,
            customerMode: 'none',
            customerId: null,
```

Ganti (17 dari 25):

```tsx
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
            setAlert({
                variant: 'success',
                text: 'Tersimpan di HP. Nomor transaksi dibuat saat terhubung ke internet.',
            });
            setLastSaved({ uuid: state.uuid, id: null, number: null });
        }

        if (startNew || !state.editing) {
            // Form kosong lagi dengan tanggal sekarang (tugas 20).
            setState(emptyForm());
            setResults({});
            window.scrollTo({ top: 0 });
```

menjadi:

```tsx
    function save(status: SaveStatus, startNew = false) {
        setAlert(null);
        const found = validateForm(state, config.decimal_units);
        setErrors(found);

        if (Object.keys(found).length > 0) {
            return;
        }

        const payload = formPayload(state, status, startNew);
        const options = {
            // Jika server menolak atau internet putus, isian tetap di layar. Setelah tersimpan, server membuka
            // detail transaksi atau form kosong (tugas 20).
            preserveState: 'errors' as const,
            onError: (received: FormErrors) => {
                setErrors(received);
                setAlert(Object.values(received)[0]);
            },
            onFinish: () => setSaving(false),
        };

        setSaving(true);

        if (state.transactionId === null) {
            router.post('/transactions', payload, options);
        } else {
            router.put(`/transactions/${state.transactionId}`, payload, options);
```

Ganti (18 dari 25):

```tsx
        event.preventDefault();
        void save('confirmed');
```

menjadi:

```tsx
        event.preventDefault();
        save('confirmed');
```

Ganti (19 dari 25):

```tsx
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
```

menjadi:

```tsx
                    <Alert variant="destructive" className="mb-3">
                        {alert}
```

Ganti (20 dari 25):

```tsx
                                    onClick={() => void save('draft')}
```

menjadi:

```tsx
                                    onClick={() => save('draft')}
```

Ganti (21 dari 25):

```tsx
                            onClick={() => void save('confirmed', true)}
```

menjadi:

```tsx
                            onClick={() => save('confirmed', true)}
```

Ganti (22 dari 25):

```tsx
                                            <button
                                                key={customer.uuid}
```

menjadi:

```tsx
                                            <button
                                                key={customer.id}
```

Ganti (23 dari 25):

```tsx
                    // Data lokal sedang diperbarui atau pencarian belum selesai: tunggu sebelum menawarkan barang baru.
                    const searchReady = searched?.term === row.search && !syncing;
```

menjadi:

```tsx
                    // Pencarian belum selesai: tunggu sebelum menawarkan barang baru.
                    const searchReady = searched?.term === row.search;
```

Ganti (24 dari 25):

```tsx
                                                results={rowResults}
                                                onPick={(product) => void pickProduct(row, product)}
```

menjadi:

```tsx
                                                results={rowResults}
                                                onPick={(product) => pickProduct(row, product)}
```

Ganti (25 dari 25):

```tsx
                                                            onPick={(product) => void pickProduct(row, product)}
```

menjadi:

```tsx
                                                            onPick={(product) => pickProduct(row, product)}
```

### 5. Halaman

Ganti seluruh isi `resources/js/pages/transactions/create.tsx` dengan:

```tsx
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { TransactionForm } from '@/components/transaction-form';
import type { FormCatalog } from '@/types';

// Transaksi baru (tugas 07, React sejak tugas 55, disimpan langsung ke server sejak tugas 83).
export default function TransactionCreate({
    catalog,
    savedTransaction,
}: {
    catalog: FormCatalog;
    savedTransaction: { id: number; number: string } | null;
}) {
    return (
        <AppLayout>
            <Head title="Transaksi baru" />
            <h1 className="mb-3 text-2xl font-semibold">Transaksi baru</h1>
            {savedTransaction && (
                <p className="mb-3">
                    <Link href={`/transactions/${savedTransaction.id}`} className="underline">
                        Lihat {savedTransaction.number}
                    </Link>
                </p>
            )}
            <TransactionForm catalog={catalog} />
        </AppLayout>
    );
}
```

Ganti seluruh isi `resources/js/pages/transactions/edit.tsx` dengan:

```tsx
import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { TransactionForm } from '@/components/transaction-form';
import { formFromTransaction } from '@/lib/transaction-form';
import type { FormCatalog, TransactionFormData } from '@/types';

// Ubah transaksi atau draf (tugas 15 dan 16, React sejak tugas 55, disimpan langsung ke server sejak tugas 83).
export default function TransactionEdit({
    transaction,
    catalog,
}: {
    transaction: TransactionFormData;
    catalog: FormCatalog;
}) {
    return (
        <AppLayout>
            <Head title={`Ubah ${transaction.number}`} />
            <h1 className="mb-3 text-2xl font-semibold">
                Ubah {transaction.status === 'draft' ? 'draf' : 'transaksi'} {transaction.number}
            </h1>
            <TransactionForm key={transaction.id} catalog={catalog} initial={formFromTransaction(transaction)} />
        </AppLayout>
    );
}
```

```bash
git rm resources/js/lib/transaction-load.ts
git rm resources/js/lib/transaction-save.ts
```

### 6. Server

`app/Support/Props.php`:

Ganti:

```php
    /**
     * Pilihan status bayar (Lunas, Sebagian, Belum bayar) untuk <select> (tugas 49).
```

menjadi:

```php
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
```

`app/Http/Controllers/TransactionController.php`:

Ganti (1 dari 4):

```php
use App\Models\Transaction;
use App\Services\SyncService;
```

menjadi:

```php
use App\Models\Transaction;
use App\Services\CustomerPriceService;
use App\Services\FormCatalogService;
```

Ganti (2 dari 4):

```php
    public function create(): Response
    {
        // Form transaksi React yang menyimpan ke database lokal lalu sinkron (tugas 55).
        return Inertia::render('transactions/create');
```

menjadi:

```php
    public function create(FormCatalogService $catalog): Response
    {
        return Inertia::render('transactions/create', [
            'catalog' => $catalog->build(),
            // Diisi setelah "Simpan & transaksi baru" (tugas 20): tautan ke transaksi yang baru disimpan.
            'savedTransaction' => session('saved_transaction'),
        ]);
```

Ganti (3 dari 4):

```php
    public function edit(Transaction $transaction): Response|RedirectResponse
```

menjadi:

```php
    public function edit(Transaction $transaction, FormCatalogService $catalog, CustomerPriceService $customerPrices): Response|RedirectResponse
```

Ganti (4 dari 4):

```php
        // Bentuknya sama dengan /sync/pull: form membaca dan menyimpan lewat database lokal (tugas 55).
        return Inertia::render('transactions/edit', [
            'transaction' => SyncService::transactionRecord($transaction->load('items.product', 'customer')),
```

menjadi:

```php
        return Inertia::render('transactions/edit', [
            'transaction' => Props::transactionForm(
                $transaction->load('items.product.currentPrice', 'customer'),
                $transaction->customer_id === null ? [] : $customerPrices->activeForCustomer($transaction->customer_id),
            ),
            'catalog' => $catalog->build(),
```

### 7. Tes

```bash
git rm tests/e2e/transaksi-offline.spec.js
```

Buat `tests/js/catalog.test.ts` dengan isi persis ini:

```ts
import { describe, expect, it } from 'vite-plus/test';
import {
    customerDisplayName,
    customerPrice,
    priceAt,
    productPrice,
    searchCustomers,
    searchProducts,
} from '@/lib/catalog';
import type { FormCatalog } from '@/types';

// Tugas 83: pencarian dan harga di browser dari catalog yang dimuat bersama halaman (FormCatalogTest di server).

const catalog: FormCatalog = {
    products: [
        {
            id: 1,
            name: 'GULA PASIR',
            unit: 'kg',
            // Urut terbaru dulu, sama dengan FormCatalogService.
            prices: [
                { sell_price: 18000, effective_from: '2026-12-03T09:30:00+07:00' },
                { sell_price: 15000, effective_from: '2026-11-05T09:30:00+07:00' },
            ],
        },
        { id: 2, name: 'GULA SACHET', unit: 'pcs', prices: [] },
    ],
    customers: [
        { id: 7, name: 'BU SARI', phone: '6281211112222', address: 'JL. MAWAR', sale_type: 'wholesale' },
        { id: 8, name: 'PAK BUDI', phone: null, address: null, sale_type: 'retail' },
    ],
    customer_prices: [
        { customer_id: 7, product_id: 1, sell_price: null, effective_from: '2026-12-04T00:00:00+07:00' },
        { customer_id: 7, product_id: 1, sell_price: 14000, effective_from: '2026-11-20T00:00:00+07:00' },
    ],
};

describe('harga', () => {
    it('harga pada waktu tertentu: terbaru yang tidak melewati waktu itu; tanpa waktu: yang paling baru', () => {
        const { prices } = catalog.products[0];
        expect(priceAt(prices)?.sell_price).toBe(18000);
        expect(priceAt(prices, new Date('2026-12-01T12:00:00+07:00'))?.sell_price).toBe(15000);
        expect(priceAt(prices, new Date('2026-10-01T12:00:00+07:00'))).toBeNull();
        expect(priceAt([])).toBeNull();
    });

    it('harga umum: sebelum harga pertama dipakai harga pertama; tanpa harga: null', () => {
        expect(productPrice(catalog, 1)).toBe(18000);
        expect(productPrice(catalog, 1, new Date('2026-12-01T12:00:00+07:00'))).toBe(15000);
        expect(productPrice(catalog, 1, new Date('2026-10-01T12:00:00+07:00'))).toBe(15000);
        expect(productPrice(catalog, 2)).toBeNull();
        expect(productPrice(catalog, 99)).toBeNull();
    });

    it('harga pelanggan: yang dihentikan, pelanggan lain, dan pembeli umum menjadi null', () => {
        expect(customerPrice(catalog, 7, 1, new Date('2026-12-01T12:00:00+07:00'))).toBe(14000);
        expect(customerPrice(catalog, 7, 1, new Date('2026-11-10T12:00:00+07:00'))).toBeNull();
        expect(customerPrice(catalog, 7, 1)).toBeNull();
        expect(customerPrice(catalog, 8, 1)).toBeNull();
        expect(customerPrice(catalog, null, 1)).toBeNull();
    });
});

describe('cari', () => {
    it('barang: dikelompokkan per satuan beserta harga saat ini, tahan salah ketik', () => {
        const found = searchProducts(catalog, 'gula', ['pcs', 'kg']);
        expect(found.map((product) => [product.name, product.price])).toEqual([
            ['GULA SACHET', null],
            ['GULA PASIR', 18000],
        ]);
        expect(searchProducts(catalog, 'gual pasir', ['kg']).map((product) => product.id)).toEqual([1]);
        expect(searchProducts(catalog, '  ', ['kg'])).toEqual([]);
    });

    it('pelanggan: lewat nama atau nomor HP, paling banyak 8', () => {
        expect(searchCustomers(catalog, 'sari').map((customer) => customer.id)).toEqual([7]);
        expect(searchCustomers(catalog, '0812-1111').map((customer) => customer.id)).toEqual([7]);
        expect(searchCustomers(catalog, '  ')).toEqual([]);

        const many = Array.from({ length: 12 }, (_, i) => ({ ...catalog.customers[1], id: 100 + i }));
        expect(searchCustomers({ ...catalog, customers: many }, 'budi')).toHaveLength(8);
    });

    it('nama tampilan pelanggan sama dengan Customer::displayName()', () => {
        expect(customerDisplayName(catalog.customers[0])).toBe('BU SARI - JL. MAWAR');
        expect(customerDisplayName(catalog.customers[1])).toBe('PAK BUDI');
    });
});
```

Ganti seluruh isi `tests/js/transaction-form.test.ts` dengan:

```ts
import { describe, expect, it } from 'vite-plus/test';
import {
    applyCustomerPrices,
    emptyForm,
    emptyRow,
    ensureTrailingRow,
    filledRows,
    formFromTransaction,
    formPayload,
    needsPriceChoice,
    newCustomerFromSearch,
    remaining,
    rowSubtotal,
    total,
    validateForm,
    type FormRow,
    type FormState,
} from '@/lib/transaction-form';
import type { TransactionFormData } from '@/types';

// Tugas 55: logika form transaksi React. Sejak tugas 83 kiriman langsung ke server (lihat TransactionStoreTest).

const row = (patch: Partial<FormRow>): FormRow => ({
    ...emptyRow(),
    mode: 'existing',
    product_id: 1,
    name: 'GULA',
    unit: 'kg',
    list_price: 18000,
    unit_price: '18.000',
    ...patch,
});
const form = (patch: Partial<FormState> = {}): FormState => ({
    ...emptyForm(new Date('2026-12-17T10:00:00')),
    ...patch,
});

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
        const state = form({
            items: [row({ quantity: '2' }), row({ unit_price: '5.000' }), emptyRow()],
            paymentStatus: 'partial',
            paidAmount: '10.000',
        });
        expect(total(state)).toBe(41000);
        expect(remaining(state)).toBe(31000);
    });
});

describe('validasi (sama dengan TransactionService)', () => {
    it('baris yang belum memilih barang dan form tanpa barang', () => {
        expect(validateForm(form({ items: [{ ...emptyRow(), search: 'gula' }, emptyRow()] }), [])).toEqual({
            'items.0.search': 'Pilih barang dari daftar atau buat sebagai barang baru.',
        });
        expect(validateForm(form({ items: [emptyRow()] }), [])).toEqual({
            items: 'Pilih atau buat barang terlebih dahulu.',
        });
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
        expect(validateForm(form({ ...base, paidAmount: '' }), ['kg']).paid_amount).toBe(
            'Isi nominal yang sudah dibayar.',
        );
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
        const untouched = row({ key: 'a', product_id: 1 });
        const typed = row({ key: 'b', product_id: 2, list_price: 5000, unit_price: '4.500' });
        const withCustomer = applyCustomerPrices(
            form({ customerMode: 'existing', items: [untouched, typed] }),
            (productId) => (productId === 1 ? 17000 : 4000),
        );

        expect(withCustomer[0]).toMatchObject({ unit_price: '17.000', customer_price: 17000 });
        expect(withCustomer[1]).toMatchObject({ unit_price: '4.500', customer_price: 4000 });

        const cleared = applyCustomerPrices(
            form({ customerMode: 'none', items: [{ ...withCustomer[0], price_mode: 'customer_price' }] }),
            () => null,
        );
        expect(cleared[0]).toMatchObject({ unit_price: '18.000', customer_price: null, price_mode: 'this_only' });
    });

    it('"+ Pelanggan baru": angka menjadi nomor HP, teks menjadi nama', () => {
        expect(newCustomerFromSearch('0812 3456')).toEqual({ customerName: '', customerPhone: '0812 3456' });
        expect(newCustomerFromSearch('Bu Sari')).toEqual({ customerName: 'Bu Sari', customerPhone: '' });
    });
});

describe('kiriman ke server', () => {
    it('tanggal berjalan dikirim kosong, tanggal manual dikirim apa adanya', () => {
        expect(formPayload(form({ items: [row({})] }), 'confirmed').transacted_at).toBeNull();
        expect(
            formPayload(form({ autoTime: false, transactedAt: '2026-12-15T08:00', items: [row({})] }), 'confirmed')
                .transacted_at,
        ).toBe('2026-12-15T08:00');
    });

    it('barang lama, barang baru, pelanggan baru, dan nominal bayar', () => {
        const state = form({
            paymentStatus: 'partial',
            paidAmount: '10.000',
            note: ' ',
            customerMode: 'new',
            customerName: 'Bu Sari',
            customerPhone: '0812',
            customerAddress: 'Jl. A',
            items: [
                row({ quantity: '1,5', price_mode: 'new_price' }),
                row({
                    mode: 'new',
                    product_id: null,
                    name: 'Kopi',
                    unit: 'pak',
                    cost_price: '1.500',
                    unit_price: '2.000',
                }),
                emptyRow(),
            ],
        });

        expect(formPayload(state, 'draft', true)).toEqual({
            uuid: state.uuid,
            version: null,
            status: 'draft',
            start_new: true,
            transacted_at: null,
            sale_type: 'retail',
            payment_status: 'partial',
            paid_amount: 10000,
            note: null,
            customer: { name: 'Bu Sari', phone: '0812', address: 'Jl. A' },
            items: [
                { quantity: '1.5', unit_price: 18000, discount: 0, product_id: 1, price_mode: 'new_price' },
                {
                    quantity: '1',
                    unit_price: 2000,
                    discount: 0,
                    new_product: { name: 'Kopi', unit: 'pak', cost_price: 1500 },
                },
            ],
        });
    });

    it('pelanggan lama dikirim dengan id, pembeli umum kosong', () => {
        const existing = form({ customerMode: 'existing', customerId: 7, items: [row({})] });
        expect(formPayload(existing, 'confirmed').customer).toEqual({ id: 7 });
        expect(formPayload(form({ items: [row({})] }), 'confirmed').customer).toBeNull();
    });
});

describe('form ubah', () => {
    const transaction: TransactionFormData = {
        id: 5,
        uuid: 't1',
        version: 4,
        number: 'TRX-1',
        status: 'confirmed',
        transacted_at: '2026-12-15T08:00',
        sale_type: 'wholesale',
        payment_status: 'partial',
        paid_amount: 10000,
        note: 'catatan',
        customer: { id: 7, display_name: 'BU SARI - JL. A', phone: '62812' },
        items: [
            {
                product_id: 1,
                product_name: 'GULA',
                unit: 'kg',
                quantity: 1.5,
                unit_price: 18000,
                discount: 1000,
                list_price: 19000,
                customer_price: null,
            },
        ],
    };

    it('diisi dari transaksi: waktu asli, jenis penjualan nota, nominal sebagian, baris kosong', () => {
        const state = formFromTransaction(transaction);

        expect(state).toMatchObject({
            uuid: 't1',
            transactionId: 5,
            originalStatus: 'confirmed',
            version: 4,
            transactedAt: '2026-12-15T08:00',
            autoTime: false,
            saleType: 'wholesale',
            paymentStatus: 'partial',
            paidAmount: '10.000',
            note: 'catatan',
            customerMode: 'existing',
            customerId: 7,
            customerLabel: 'BU SARI - JL. A (62812)',
        });
        expect(state.items).toHaveLength(2);
        expect(state.items[0]).toMatchObject({
            mode: 'existing',
            product_id: 1,
            quantity: '1,5',
            unit_price: '18.000',
            discount: '1.000',
            list_price: 19000,
            name: 'GULA',
        });
    });

    it('kiriman ubah membawa versi saat form dibuka', () => {
        expect(formPayload(formFromTransaction(transaction), 'confirmed')).toMatchObject({
            version: 4,
            transacted_at: '2026-12-15T08:00',
            customer: { id: 7 },
            items: [{ product_id: 1, quantity: '1.5', unit_price: 18000, discount: 1000, price_mode: 'this_only' }],
        });
    });

    it('pembeli umum', () => {
        expect(formFromTransaction({ ...transaction, customer: null })).toMatchObject({
            customerMode: 'none',
            customerId: null,
            customerLabel: '',
        });
    });
});
```

`tests/js/limits.test.ts`:

Ganti:

```ts
                        mode: 'existing',
                        product_uuid: 'p',
```

menjadi:

```ts
                        mode: 'existing',
                        product_id: 1,
```

Ganti seluruh isi `tests/Feature/TransactionFormPageTest.php` dengan:

```php
<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\User;
use App\Services\CustomerPriceService;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 55 dan 83: halaman form transaksi React beserta data yang dimuat bersamanya. Simpan diuji di TransactionStoreTest.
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
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 15000, 'effective_from' => now()->subDays(9)]);
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 18000, 'effective_from' => now()->subDay()]);
    }

    public function test_create_page_brings_the_catalog(): void
    {
        $this->get('/transactions/create')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('transactions/create')
            ->where('savedTransaction', null)
            ->where('catalog.products.0.id', $this->gula->id)
            ->has('catalog.products.0.prices', 1)
            ->where('catalog.products.0.prices.0.sell_price', 18000)
            ->where('catalog.customers', [])
            ->where('catalog.customer_prices', []));
    }

    public function test_link_to_saved_transaction_is_shown_once(): void
    {
        $this->post('/transactions', [
            'uuid' => (string) Str::uuid(),
            'status' => 'confirmed',
            'start_new' => true,
            'payment_status' => 'paid',
            'items' => [['product_id' => $this->gula->id, 'quantity' => '1', 'unit_price' => 18000]],
        ])->assertRedirect('/transactions/create');

        $this->get('/transactions/create')->assertInertia(fn (Assert $page) => $page
            ->has('savedTransaction.id')
            ->has('savedTransaction.number')
            ->where('flash.success', fn (string $message) => str_ends_with($message, 'berhasil disimpan.')));
        $this->get('/transactions/create')->assertInertia(fn (Assert $page) => $page->where('savedTransaction', null));
    }

    public function test_edit_page_brings_the_transaction_with_current_prices(): void
    {
        $customer = Customer::factory()->create(['name' => 'BU SARI', 'phone' => '62812', 'address' => 'JL. MAWAR']);
        $transaction = app(TransactionService::class)->create([
            'transacted_at' => now()->subHour()->format('Y-m-d H:i'),
            'payment_status' => 'unpaid',
            'customer' => ['id' => $customer->id],
            'items' => [['product_id' => $this->gula->id, 'quantity' => '1,5', 'unit_price' => 17500, 'discount' => 500]],
        ])->fresh();
        app(CustomerPriceService::class)->set($customer->id, $this->gula->id, 16000);

        $this->get("/transactions/{$transaction->id}/edit")->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('transactions/edit')
            ->has('catalog.products', 1)
            ->where('transaction', [
                'id' => $transaction->id,
                'uuid' => $transaction->uuid,
                'version' => $transaction->version,
                'number' => $transaction->number,
                'status' => 'confirmed',
                'transacted_at' => now()->format('Y-m-d').'T13:00',
                'sale_type' => 'retail',
                'payment_status' => 'unpaid',
                'paid_amount' => 0,
                'note' => null,
                'customer' => ['id' => $customer->id, 'display_name' => 'BU SARI - JL. MAWAR', 'phone' => '62812'],
                'items' => [[
                    'product_id' => $this->gula->id,
                    'product_name' => 'GULA',
                    'unit' => 'kg',
                    'quantity' => 1.5,
                    'unit_price' => 17500,
                    'discount' => 500,
                    'list_price' => 18000,
                    'customer_price' => 16000,
                ]],
            ]));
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
}
```

`tests/Feature/FullFlowTest.php`:

Ganti:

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

menjadi:

```php
        // 3. Form transaksi (disimpan langsung ke server sejak tugas 83)
        $response = $this->post('/transactions', [
            'uuid' => (string) Str::uuid(),
            'status' => 'confirmed',
            'transacted_at' => null,
            'sale_type' => 'retail',
            'payment_status' => 'paid',
            'paid_amount' => null,
            'note' => null,
            'customer' => ['name' => 'Bu Sari', 'phone' => '0812-0000-1234', 'address' => ''],
            'items' => [
                ['product_id' => $mi->id, 'quantity' => '2', 'unit_price' => 115000, 'discount' => 0, 'price_mode' => 'this_only'],
                ['new_product' => ['name' => 'Gula', 'unit' => 'kg', 'cost_price' => null], 'quantity' => '1', 'unit_price' => 18000, 'discount' => 0],
            ],
        ]);

        // 4. Database
        $transaction = Transaction::firstOrFail();
        $response->assertRedirect("/transactions/{$transaction->id}");
```

`tests/Feature/TransactionDraftAndEditTest.php`:

Ganti:

```php
        // Form React (sejak tugas 55) menerima transaksi dalam bentuk yang sama dengan /sync/pull.
```

menjadi:

```php
        // Bentuk data untuk form: App\Support\Props::transactionForm() (tugas 83).
```

Buat `tests/e2e/simpan-transaksi-online.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

// Tugas 83: form transaksi menyimpan langsung ke server.

async function newItem(page, name, price) {
    await page.getByPlaceholder('Ketik nama barang').fill(name);
    await page.getByRole('button', { name: `+ Tambah "${name}" sebagai barang baru` }).click();
    await page.getByLabel('Harga jual').fill(price);
}

test('galat ditampilkan di form tanpa menyimpan', async ({ page }) => {
    await page.goto('/transactions/create');
    await newItem(page, `Diskon ${Date.now()}`, '1000');
    await page.getByLabel('Diskon').fill('5000');
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await expect(page.getByText('Diskon melebihi nilai baris.')).toBeVisible();

    await page.getByLabel('Diskon').fill('0');
    await page.getByLabel('Jumlah').fill('8991234567890');
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await expect(page.getByText('Kolom jumlah tidak boleh lebih dari 999.999.')).toBeVisible();
    await expect(page).toHaveURL(/\/transactions\/create$/);
});

test('internet putus: isian tetap di layar dan bisa dikirim lagi', async ({ page, context }) => {
    const name = `Putus ${Date.now()}`;
    await page.goto('/transactions/create');
    await newItem(page, name, '3000');
    await page.getByLabel('Jumlah').fill('4');

    await context.setOffline(true);
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await expect(page.locator('[data-connection-banner]')).toBeInViewport();
    await expect(page.getByLabel('Harga jual')).toHaveValue('3.000');
    await expect(page.getByLabel('Jumlah')).toHaveValue('4');
    await expect(page.getByRole('button', { name: 'Simpan transaksi' })).toBeEnabled();

    await context.setOffline(false);
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
    await expect(page.getByText('Rp12.000').first()).toBeVisible();
});

test('jawaban server hilang di jalan: kirim ulang tidak membuat transaksi ganda', async ({ page }) => {
    const name = `Ganda ${Date.now()}`;
    await page.goto('/transactions/create');
    await newItem(page, name, '7000');

    // Server memproses kiriman pertama, tetapi jawabannya tidak sampai ke browser.
    await page.route(
        '**/transactions',
        async (route) => {
            await route.fetch({ maxRedirects: 0 });
            await route.abort();
        },
        { times: 1 },
    );
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await expect(page.locator('[data-connection-banner]')).toHaveText(
        'Server tidak bisa dihubungi. Isian belum tersimpan, coba lagi sebentar lagi.',
    );

    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
    await expect(
        page.getByText(/Transaksi TRX-\d{8}-\d{3} sudah tersimpan dari kiriman sebelumnya\. Periksa isinya\./),
    ).toBeVisible();

    // Hanya ada satu penjualan untuk barang ini.
    await page.getByRole('link', { name: name.toUpperCase() }).click();
    await page.waitForURL(/\/products\/\d+$/);
    await expect(page.getByRole('main').getByRole('link', { name: /TRX-\d{8}-\d{3}/ })).toHaveCount(1);
});

test('transaksi yang sudah diubah di perangkat lain tidak tertimpa', async ({ page, browser }) => {
    await page.goto('/transactions/create');
    await newItem(page, `Bentrok ${Date.now()}`, '2000');
    await page.getByLabel('Status bayar').selectOption('unpaid');
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
    const url = page.url();

    // Dua perangkat membuka form ubah transaksi yang sama.
    const laptop = await browser.newContext({ storageState: 'tests/e2e/.auth/owner.json' });
    const other = await laptop.newPage();
    await page.goto(`${url}/edit`);
    await other.goto(`${url}/edit`);

    await other.getByLabel('Catatan').fill('dari laptop');
    await other.getByRole('button', { name: 'Simpan perubahan' }).click();
    await other.waitForURL(/\/transactions\/\d+$/);
    await laptop.close();

    await page.getByLabel('Catatan').fill('dari HP');
    await page.getByRole('button', { name: 'Simpan perubahan' }).click();
    await expect(page.getByText(/Transaksi ini sudah diubah di perangkat lain/)).toBeVisible();
    await expect(page.getByLabel('Catatan')).toHaveValue('dari HP');

    // Simpan lagi tanpa memuat ulang tetap ditolak. Setelah dimuat ulang, isi terbaru tampil dan bisa diubah.
    await page.getByRole('button', { name: 'Simpan perubahan' }).click();
    await expect(page.getByText(/Transaksi ini sudah diubah di perangkat lain/)).toBeVisible();
    await page.reload();
    await expect(page.getByLabel('Catatan')).toHaveValue('dari laptop');
    await page.getByLabel('Catatan').fill('dari HP');
    await page.getByRole('button', { name: 'Simpan perubahan' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
    await expect(page.getByText('dari HP')).toBeVisible();
});
```

## Kriteria selesai

- [ ] `transaction-form.tsx` tidak mengimpor `dexie`, `lib/db`, `lib/sync-engine`, atau `lib/local-queries`.
- [ ] Transaksi yang disimpan langsung ada di `/transactions` dengan nomor TRX, tanpa "Nomor menyusul".
- [ ] Keempat tes di `simpan-transaksi-online.spec.js` lulus.
- [ ] `composer lint:check` dan `composer types:check` lulus.
- [ ] `npm run check` tanpa galat (16 peringatan, semuanya peringatan lama).
- [ ] `npm run typecheck` lulus.
- [ ] `npm run test:unit` lulus (99 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus (424 tes).
- [ ] `npm run test:e2e` lulus (100 tes termasuk `setup`).

## Jangan lakukan

- Jangan mengubah `bulk-transactions-form.tsx`, `bulk-form.ts`, atau `bulk-save.ts`. Itu tugas 84.
- Jangan menyimpan isian form di `localStorage`, `sessionStorage`, atau IndexedDB.
- Jangan memakai `fetch` atau `axios`. Kirim lewat `router` dari Inertia.
- Jangan mengubah `preserveState: 'errors'`. Dengan `true` form tidak kosong setelah "Simpan & transaksi baru"; dengan `false` isian hilang saat server menolak.
