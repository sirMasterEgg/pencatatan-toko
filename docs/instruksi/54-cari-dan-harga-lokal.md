# Tugas 54: Cari Barang, Pelanggan, dan Harga di Perangkat

Baca dulu: `00-aturan-umum.md`, lalu `00b-aturan-react-offline.md`
Prasyarat: tugas 01 sampai 53 selesai.

## Tujuan

Form transaksi offline (tugas 55) harus bisa mencari barang dan pelanggan, dan mengisi harga, tanpa bertanya ke server. Tugas ini memindahkan aturan itu ke TypeScript, membaca dari database lokal (tugas 53). Belum ada perubahan di layar.

| Modul | Padanan di server | Isi |
|---|---|---|
| `lib/search.ts` | `ProductSearchService` (tugas 28), `TransactionForm::searchProducts` (tugas 23) | Cari barang tahan salah ketik; hasil form transaksi maks 20, dikelompokkan per satuan |
| `lib/phone.ts` | `Phone::normalize` | Merapikan nomor HP |
| `lib/local-queries.ts` | `Product::currentPrice`, `ProductService::priceAt`, `CustomerPriceService::priceAt`, `Customer::displayName`, `TransactionForm::searchCustomers` | Harga berlaku, harga pelanggan, nama tampilan, cari barang dan pelanggan di database lokal |

Hasilnya harus **sama persis** dengan versi PHP. Tes unit di tugas ini memakai kasus yang sama dengan `tests/Feature/ProductSearchTest.php`.

Satu perubahan kecil di server: `/sync/pull` kini juga mengirim `settings` (daftar satuan dan satuan desimal dari `config/shop.php`), disimpan perangkat di `meta` dengan kunci `settings`.

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 28, cari tahan salah ketik | Hanya di PHP | Juga di TypeScript untuk data lokal. Jika aturan di salah satu diubah, yang lain wajib ikut diubah |
| 00b, larangan menulis ulang logika bisnis di TypeScript | Dilarang | Pengecualian yang disebut tugas ini: pencarian, harga berlaku, nomor HP, nama tampilan |
| 51, `SyncService::pull` | Tanpa `settings` | Ditambah `settings` |

Tidak ada tes lama yang diubah.

## Yang dibuat

- `resources/js/lib/search.ts`
- `resources/js/lib/phone.ts`
- `resources/js/lib/local-queries.ts`
- `tests/js/search.test.ts`
- `tests/Feature/SyncSettingsTest.php`

## Yang diubah

- `app/Services/SyncService.php`
- `resources/js/lib/sync.ts`
- `README.md` di akar proyek

## Langkah

### 1. Server

Di `app/Services/SyncService.php`, method `pull`, ganti:

```php
            'deleted' => $since === null ? [] :
```

dengan:

```php
            // Pengaturan toko untuk form offline (tugas 54).
            'settings' => [
                'units' => config('shop.units'),
                'decimal_units' => config('shop.decimal_units'),
            ],
            'deleted' => $since === null ? [] :
```

### 2. Mesin sinkron menyimpan pengaturan

Di `resources/js/lib/sync.ts`, pada tipe `PullResponse`, ganti:

```ts
    deleted: { entity: string; uuid: string }[];
};
```

dengan (hanya kemunculan pertama, di tipe `PullResponse`):

```ts
    deleted: { entity: string; uuid: string }[];
    settings?: { units: string[]; decimal_units: string[] };
};
```

Masih di file itu, di akhir fungsi `applyPull`, ganti:

```ts
        await db.transactions.filter((row) => !pending.has(row.uuid) && oldAndSettled(row, now)).delete();
    });
```

dengan:

```ts
        await db.transactions.filter((row) => !pending.has(row.uuid) && oldAndSettled(row, now)).delete();
    });

    // Daftar satuan dari config/shop.php, dipakai form offline (tugas 54).
    if (data.settings) {
        await db.meta.put({ key: 'settings', value: JSON.stringify(data.settings) });
    }
```

### 3. Modul baru

Buat `resources/js/lib/search.ts`:

```ts
// Pencarian barang tahan salah ketik di perangkat (tugas 54). Padanan persis App\Services\ProductSearchService,
// agar hasil cari di form transaksi offline sama dengan hasil cari di server.
//
// 1. Kata kunci dan nama barang dipecah menjadi kata (huruf dan angka saja), huruf besar.
// 2. Cocok persis: setiap kata kunci ada di dalam salah satu kata nama (atau kode), atau kata kunci
//    tanpa spasi ada di dalam nama tanpa spasi ("gulapasir" cocok dengan "GULA PASIR").
// 3. Jika ada yang cocok persis, hanya itu yang dikembalikan, urut nama.
// 4. Jika tidak ada, cocok mirip: setiap kata kunci boleh salah ketik (0 salah untuk 1-3 huruf,
//    1 untuk 4-7 huruf, 2 untuk 8 huruf atau lebih), urut dari yang paling sedikit salahnya, lalu nama.

/** Kata-kata huruf besar dari sebuah teks. Sama dengan ProductSearchService::words(). */
export function words(text: string | null | undefined): string[] {
    return (text ?? '')
        .trim()
        .toUpperCase()
        .split(/[^\p{L}\p{N}]+/u)
        .filter((part) => part !== '');
}

/** Jumlah salah ketik yang dibolehkan untuk satu kata kunci. */
export function allowedTypos(word: string): number {
    const length = [...word].length;

    return length >= 8 ? 2 : length >= 4 ? 1 : 0;
}

/** Jarak salah ketik (tambah, hapus, ganti, tukar huruf bersebelahan). Sama dengan ProductSearchService::distance(). */
export function distance(first: string, second: string): number {
    const a = [...first];
    const b = [...second];
    const d: number[][] = [];

    for (let i = 0; i <= a.length; i++) {
        d[i] = [i];
    }
    for (let j = 0; j <= b.length; j++) {
        d[0][j] = j;
    }

    for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
            const cost = a[i - 1] === b[j - 1] ? 0 : 1;
            d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);

            if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
                d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
            }
        }
    }

    return d[a.length][b.length];
}

function bestDistance(word: string, candidateWords: string[]): number | null {
    const allowed = allowedTypos(word);

    if (allowed === 0) {
        return null;
    }

    const length = [...word].length;
    let best: number | null = null;

    for (const candidate of candidateWords) {
        const letters = [...candidate];
        const options = [candidate];

        for (const prefixLength of [length - 1, length, length + 1]) {
            if (prefixLength > 0 && prefixLength < letters.length) {
                options.push(letters.slice(0, prefixLength).join(''));
            }
        }

        for (const option of options) {
            if (Math.abs([...option].length - length) > allowed) {
                continue;
            }

            const value = distance(word, option);

            if (value <= allowed && (best === null || value < best)) {
                best = value;
            }
        }
    }

    return best;
}

// Urutan nama seperti strcmp di PHP: berdasarkan kode huruf, bukan aturan bahasa.
const byName = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

export type Searchable = { name: string; code?: string | null };

/** Barang yang cocok dengan kata kunci, sudah diurutkan. Padanan ProductSearchService::matchingIds(). */
export function matchProducts<T extends Searchable>(items: T[], term: string, includeCode = false): T[] {
    const termWords = words(term);

    if (termWords.length === 0) {
        return [];
    }

    const candidates = items.map((item) => {
        const text = item.name + (includeCode && item.code ? ` ${item.code}` : '');
        const itemWords = words(text);

        return { item, words: itemWords, compact: itemWords.join('') };
    });

    const compactTerm = termWords.join('');
    const exact = candidates
        .filter((c) => c.compact.includes(compactTerm) || termWords.every((w) => c.words.some((cw) => cw.includes(w))))
        .sort((x, y) => byName(x.item.name, y.item.name))
        .map((c) => c.item);

    if (exact.length > 0) {
        return exact;
    }

    return candidates
        .map((c) => {
            let total = 0;

            for (const word of termWords) {
                const best = bestDistance(word, c.words);

                if (best === null) {
                    return null;
                }

                total += best;
            }

            return { item: c.item, total };
        })
        .filter((row): row is { item: T; total: number } => row !== null)
        .sort((x, y) => x.total - y.total || byName(x.item.name, y.item.name))
        .map((row) => row.item);
}

/**
 * Hasil cari barang di form transaksi (tugas 23 dan 28): paling banyak 20 barang menurut urutan matchProducts,
 * lalu dikelompokkan per satuan (urutan satuan dari pengaturan) dan urut nama di dalam kelompok.
 */
export function productSearchResults<T extends Searchable & { unit: string }>(items: T[], term: string, units: string[]): T[] {
    const order = (unit: string) => {
        const index = units.indexOf(unit);

        return index === -1 ? Number.MAX_SAFE_INTEGER : index;
    };

    return matchProducts(items, term)
        .slice(0, 20)
        .sort((a, b) => order(a.unit) - order(b.unit) || byName(a.name, b.name));
}
```

Buat `resources/js/lib/phone.ts`:

```ts
// Padanan App\Support\Phone::normalize() (tugas 54): "0812-3456" menjadi "628123456".
export function normalizePhone(phone: string | null | undefined): string | null {
    const digits = (phone ?? '').replace(/\D+/g, '');

    if (digits === '') {
        return null;
    }

    if (digits.startsWith('62')) {
        return digits;
    }

    if (digits.startsWith('0')) {
        return `62${digits.slice(1)}`;
    }

    if (digits.startsWith('8')) {
        return `62${digits}`;
    }

    return digits;
}
```

Buat `resources/js/lib/local-queries.ts`:

```ts
// Query data lokal untuk form offline (tugas 54). Aturannya sama dengan server.
import type { LocalDatabase } from '@/lib/db';
import { normalizePhone } from '@/lib/phone';
import { productSearchResults } from '@/lib/search';
import type { LocalCustomer, LocalCustomerPrice, LocalProduct, LocalProductPrice } from '@/types/local';

export type Settings = { units: string[]; decimal_units: string[] };

/** Pengaturan toko (daftar satuan) dari sinkron terakhir. */
export async function settings(db: LocalDatabase): Promise<Settings> {
    const value = (await db.meta.get('settings'))?.value;

    return value ? (JSON.parse(value) as Settings) : { units: [], decimal_units: [] };
}

// Harga yang belum tersinkron (id null) dianggap paling baru di antara harga dengan waktu yang sama.
function newerFirst(a: { effective_from: string; id: number | null }, b: { effective_from: string; id: number | null }): number {
    const time = Date.parse(b.effective_from) - Date.parse(a.effective_from);

    if (time !== 0) {
        return time;
    }

    return (b.id ?? Number.MAX_SAFE_INTEGER) - (a.id ?? Number.MAX_SAFE_INTEGER);
}

/**
 * Harga jual umum yang berlaku pada waktu tertentu (padanan Product::currentPrice): null jika belum ada.
 * Dengan firstAsFallback, harga pertama dipakai jika belum ada harga pada waktu itu (padanan ProductService::priceAt()).
 */
export function priceAt(prices: LocalProductPrice[], at: Date = new Date(), firstAsFallback = false): LocalProductPrice | null {
    const sorted = [...prices].sort(newerFirst);
    const current = sorted.find((price) => Date.parse(price.effective_from) <= at.getTime()) ?? null;

    return current ?? (firstAsFallback ? (sorted.at(-1) ?? null) : null);
}

/** Harga pelanggan yang berlaku untuk satu barang, atau null (tidak ada atau dihentikan). Padanan CustomerPriceService::priceAt(). */
export function customerPriceAt(prices: LocalCustomerPrice[], at: Date = new Date()): number | null {
    const current = [...prices].sort(newerFirst).find((price) => Date.parse(price.effective_from) <= at.getTime());

    return current?.sell_price ?? null;
}

export type ProductOption = LocalProduct & { price: number | null };

/** Barang yang bisa dipilih di transaksi: Aktif atau Perlu dirapikan. */
export async function selectableProducts(db: LocalDatabase): Promise<LocalProduct[]> {
    return db.products.where('status').anyOf('active', 'needs_review').toArray();
}

/** Hasil cari barang di form transaksi beserta harga jual saat ini. */
export async function searchProducts(db: LocalDatabase, term: string): Promise<ProductOption[]> {
    if (term.trim() === '') {
        return [];
    }

    const results = productSearchResults(await selectableProducts(db), term, (await settings(db)).units);

    return Promise.all(
        results.map(async (product) => ({
            ...product,
            price: priceAt(await db.productPrices.where('product_uuid').equals(product.uuid).toArray())?.sell_price ?? null,
        })),
    );
}

/** Harga jual umum yang berlaku untuk satu barang pada waktu itu (null jika belum ada). */
export async function currentPrice(db: LocalDatabase, productUuid: string, at: Date = new Date()): Promise<LocalProductPrice | null> {
    return priceAt(await db.productPrices.where('product_uuid').equals(productUuid).toArray(), at);
}

/** Harga acuan pada tanggal transaksi untuk input transaksi terlewat (padanan ProductService::priceAt()). */
export async function priceOnDate(db: LocalDatabase, productUuid: string, at: Date): Promise<number | null> {
    return priceAt(await db.productPrices.where('product_uuid').equals(productUuid).toArray(), at, true)?.sell_price ?? null;
}

/** Harga pelanggan saat ini untuk satu barang. */
export async function currentCustomerPrice(db: LocalDatabase, customerUuid: string, productUuid: string, at: Date = new Date()): Promise<number | null> {
    const rows = await db.customerPrices.where('customer_uuid').equals(customerUuid).filter((row) => row.product_uuid === productUuid).toArray();

    return customerPriceAt(rows, at);
}

/** "NAMA - ALAMAT", atau "NAMA" jika alamat kosong. Padanan Customer::displayName(). */
export function customerDisplayName(customer: Pick<LocalCustomer, 'name' | 'address'>): string {
    return customer.address ? `${customer.name} - ${customer.address}` : customer.name;
}

/** Cari pelanggan: nama mengandung kata kunci, atau nomor HP mengandung nomor yang dinormalkan. Urut nama, paling banyak 8. */
export async function searchCustomers(db: LocalDatabase, term: string): Promise<LocalCustomer[]> {
    const text = term.trim().toLowerCase();

    if (text === '') {
        return [];
    }

    const phone = normalizePhone(term);
    const all = await db.customers.toArray();

    return all
        .filter((customer) => customer.name.toLowerCase().includes(text) || (phone !== null && (customer.phone ?? '').includes(phone)))
        .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
        .slice(0, 8);
}
```

### 4. README proyek

Perbarui `README.md` di akar proyek: pada baris `Status`, ganti `Tugas 01 sampai 53` menjadi `Tugas 01 sampai 54`.

## Tes yang wajib ada

Buat `tests/js/search.test.ts` dengan isi persis ini:

```ts
import { describe, expect, it } from 'vitest';
import { LocalDatabase } from '@/lib/db';
import { customerDisplayName, customerPriceAt, priceAt, searchCustomers, searchProducts } from '@/lib/local-queries';
import { normalizePhone } from '@/lib/phone';
import { allowedTypos, distance, matchProducts, productSearchResults } from '@/lib/search';
import type { LocalProductPrice } from '@/types/local';

// Tugas 54: pencarian dan harga di perangkat. Kasus disalin dari tests/Feature/ProductSearchTest.php,
// agar hasil di perangkat sama dengan hasil di server.

const names = (list: string[], term: string) => matchProducts(list.map((name) => ({ name })), term).map((p) => p.name);

describe('matchProducts (sama dengan ProductSearchService)', () => {
    it('jarak salah ketik termasuk huruf tertukar', () => {
        expect(distance('KOPI', 'KOPI')).toBe(0);
        expect(distance('GUAL', 'GULA')).toBe(1);
        expect(distance('MINYK', 'MINYAK')).toBe(1);
        expect(distance('BERAS', 'BERAZ')).toBe(1);
        expect(distance('SABNU', 'SABUN')).toBe(1);
        expect(distance('SABUT', 'SABNU')).toBe(2);
    });

    it('batas salah ketik tergantung panjang kata', () => {
        expect(allowedTypos('TEH')).toBe(0);
        expect(allowedTypos('GULA')).toBe(1);
        expect(allowedTypos('MENTEGA')).toBe(1);
        expect(allowedTypos('MARGARIN')).toBe(2);
    });

    it('cocok persis diurutkan nama, semua kata harus cocok dalam urutan apa pun', () => {
        const list = ['GULA PASIR', 'GULA MERAH', 'KOPI'];
        expect(names(list, 'gula')).toEqual(['GULA MERAH', 'GULA PASIR']);
        expect(names(list, 'pasir gula')).toEqual(['GULA PASIR']);
        expect(names(list, 'gul pas')).toEqual(['GULA PASIR']);
        expect(names(list, 'gulapasir')).toEqual(['GULA PASIR']);
    });

    it('salah ketik menemukan barang jika tidak ada yang cocok persis', () => {
        const list = ['GULA PASIR', 'MINYAK GORENG', 'MARGARIN'];
        expect(names(list, 'gual')).toEqual(['GULA PASIR']);
        expect(names(list, 'minyk goreng')).toEqual(['MINYAK GORENG']);
        expect(names(list, 'mnyak')).toEqual(['MINYAK GORENG']);
        expect(names(list, 'margarn')).toEqual(['MARGARIN']);
        expect(names(list, 'margrn')).toEqual([]);
    });

    it('barang mirip disembunyikan jika ada yang cocok persis; kata pendek tanpa toleransi', () => {
        expect(names(['KOPI BUBUK', 'TOPI'], 'kopi')).toEqual(['KOPI BUBUK']);
        expect(names(['TEH CELUP'], 'tek')).toEqual([]);
    });

    it('hasil mirip urut dari yang paling sedikit salahnya, lalu nama', () => {
        expect(names(['DETERGEN', 'DETERJEN'], 'deterjem')).toEqual(['DETERJEN', 'DETERGEN']);
        expect(names(['DETERGEN', 'DETERJEN'], 'detergan')).toEqual(['DETERGEN', 'DETERJEN']);
    });

    it('kata kunci kosong tidak menghasilkan apa pun; kode ikut dicari jika diminta', () => {
        expect(names(['GULA'], '   ')).toEqual([]);
        expect(names(['GULA'], '-')).toEqual([]);
        expect(matchProducts([{ name: 'GULA', code: 'GP-01' }], 'gp01', true)).toHaveLength(1);
        expect(matchProducts([{ name: 'GULA', code: 'GP-01' }], 'gp01')).toHaveLength(0);
    });

    it('hasil form transaksi: maksimal 20, dikelompokkan per satuan lalu nama', () => {
        const items = [
            { name: 'GULA B', unit: 'kg' },
            { name: 'GULA A', unit: 'kg' },
            { name: 'GULA SACHET', unit: 'pcs' },
            { name: 'GULA LAIN', unit: 'ton' },
        ];
        expect(productSearchResults(items, 'gula', ['pcs', 'kg']).map((p) => p.name)).toEqual(['GULA SACHET', 'GULA A', 'GULA B', 'GULA LAIN']);

        const many = Array.from({ length: 25 }, (_, i) => ({ name: `GULA ${String(i).padStart(2, '0')}`, unit: 'kg' }));
        expect(productSearchResults(many, 'gula', ['kg'])).toHaveLength(20);
    });
});

describe('harga dan pelanggan', () => {
    const price = (id: number | null, sell: number, at: string): LocalProductPrice => ({
        key: id === null ? 'l:x' : `s:${id}`, id, product_uuid: 'p', sell_price: sell, cost_price: null, effective_from: at, note: null,
    });

    it('harga berlaku: terbaru yang tidak melewati waktu; harga lokal menang jika waktunya sama', () => {
        const prices = [price(1, 1000, '2026-01-01T00:00:00+07:00'), price(2, 2000, '2026-06-01T00:00:00+07:00'), price(3, 3000, '2099-01-01T00:00:00+07:00')];
        expect(priceAt(prices, new Date('2026-07-01'))?.sell_price).toBe(2000);
        expect(priceAt(prices, new Date('2025-01-01'))).toBeNull();
        expect(priceAt(prices, new Date('2025-01-01'), true)?.sell_price).toBe(1000);
        expect(priceAt([price(5, 1, '2026-01-01T00:00:00Z'), price(null, 2, '2026-01-01T00:00:00Z')], new Date('2026-02-01'))?.sell_price).toBe(2);
    });

    it('harga pelanggan yang dihentikan menjadi null', () => {
        const rows = [
            { key: 's:1', id: 1, customer_uuid: 'c', product_uuid: 'p', sell_price: 900, effective_from: '2026-01-01T00:00:00Z', note: null },
            { key: 's:2', id: 2, customer_uuid: 'c', product_uuid: 'p', sell_price: null, effective_from: '2026-02-01T00:00:00Z', note: null },
        ];
        expect(customerPriceAt(rows, new Date('2026-01-15'))).toBe(900);
        expect(customerPriceAt(rows, new Date('2026-03-01'))).toBeNull();
    });

    it('nomor HP dan nama tampilan sama dengan server', () => {
        expect(normalizePhone('0812-3456-7890')).toBe('6281234567890');
        expect(normalizePhone('812 3456')).toBe('628123456');
        expect(normalizePhone('+62 812')).toBe('62812');
        expect(normalizePhone('---')).toBeNull();
        expect(customerDisplayName({ name: 'BU SARI', address: 'JL. MAWAR' })).toBe('BU SARI - JL. MAWAR');
        expect(customerDisplayName({ name: 'BU SARI', address: null })).toBe('BU SARI');
    });

    it('cari di database lokal: barang aktif dengan harga, pelanggan lewat nama atau nomor HP', async () => {
        const db = new LocalDatabase('tes-cari');
        await db.meta.put({ key: 'settings', value: JSON.stringify({ units: ['kg', 'pcs'], decimal_units: ['kg'] }) });
        const base = { id: 1, code: null, tags: [], version: 1, created_at: null };
        await db.products.bulkPut([
            { ...base, uuid: 'a', name: 'GULA PASIR', unit: 'kg', status: 'active' },
            { ...base, uuid: 'b', name: 'GULA LAMA', unit: 'kg', status: 'inactive' },
        ]);
        await db.productPrices.put({ ...price(1, 18000, '2026-01-01T00:00:00Z'), product_uuid: 'a' });
        const customer = { id: 1, address: null, note: null, sale_type: 'retail' as const, version: 1 };
        await db.customers.bulkPut([
            { ...customer, uuid: 'c1', name: 'BU SARI', phone: '6281211112222' },
            { ...customer, uuid: 'c2', name: 'PAK BUDI', phone: null },
        ]);

        const found = await searchProducts(db, 'gula');
        expect(found.map((p) => [p.name, p.price])).toEqual([['GULA PASIR', 18000]]);
        expect((await searchCustomers(db, 'sari')).map((c) => c.uuid)).toEqual(['c1']);
        expect((await searchCustomers(db, '0812-1111')).map((c) => c.uuid)).toEqual(['c1']);
        expect(await searchCustomers(db, '  ')).toEqual([]);
    });
});
```

Buat `tests/Feature/SyncSettingsTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

// Tugas 54: daftar satuan ikut dikirim /sync/pull untuk form offline.
class SyncSettingsTest extends TestCase
{
    use RefreshDatabase;

    public function test_pull_sends_shop_units(): void
    {
        $this->actingAs(User::factory()->create())
            ->getJson('/sync/pull')
            ->assertOk()
            ->assertJsonPath('settings.units', config('shop.units'))
            ->assertJsonPath('settings.decimal_units', config('shop.decimal_units'));
    }
}
```

## Kriteria selesai

- [ ] `npm run typecheck` berhasil.
- [ ] `npm run test:unit` lulus: 24 tes (bertambah 12).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua: 447 tes (bertambah 1).
- [ ] `npm run test:e2e` lulus semua: 64 tes (tidak bertambah).
- [ ] `README.md` proyek sudah diperbarui.

## Jangan lakukan

- Jangan memakai `localeCompare` untuk mengurutkan nama. PHP mengurutkan per kode huruf (`strcmp`); pakai perbandingan `<` dan `>` seperti di kode.
- Jangan memasang pustaka pencarian (Fuse.js, MiniSearch, dan sejenisnya).
- Jangan mengubah `ProductSearchService`.
- Jangan menghapus atau melemahkan tes.
