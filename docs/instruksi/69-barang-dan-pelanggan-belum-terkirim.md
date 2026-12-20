# Tugas 69: Barang dan Pelanggan Baru yang Belum Terkirim

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, lalu `00c-aturan-tampilan-tiga-layar.md`
Prasyarat: tugas 01 sampai 68 selesai.

## Masalah

Server hanya mengenal barang dan pelanggan yang pembuatannya sudah sampai. Tiga keadaan membuat perangkat menyebut uuid yang belum dikenal server:

| Bug | Keadaan | Akibat |
|---|---|---|
| 1 | Nota offline dengan barang atau pelanggan **baru** diubah lagi sebelum terkirim | Nama dan satuan barang baru hilang dari antrean. Server menjawab "Barang tidak ditemukan.", "Perbaiki" juga gagal, dan barangnya hanya ada di HP |
| 2 | Nota lama di antrean diubah sehingga memakai barang yang dibuat belakangan | Nota terkirim lebih dulu daripada barangnya, lalu ditolak |
| 5 | Barang atau pelanggan baru ditolak server (misalnya kode kembar), lalu "Perbaiki" | Dikirim sebagai `*.update`, padahal datanya belum ada di server, jadi ditolak lagi |

## Tujuan

1. Setiap operasi transaksi membawa data lengkap barang dan pelanggan yang belum dikenal server.
2. Operasi "barang baru" dan "pelanggan baru" selalu dikirim sebelum transaksi yang memakainya.
3. "Perbaiki" untuk barang dan pelanggan yang ditolak mengirim pembuatan baru. Setelah diterima, kartunya di "Perlu ditinjau" tertutup sendiri.

## Cara kerja

Barang dan pelanggan yang belum dikenal server punya `id: null` di database lokal.

| Bagian | Isi |
|---|---|
| `embedUnsent()` | Dipanggil tepat sebelum `enqueue()` di form transaksi dan input transaksi terlewat. `product_uuid` milik barang ber-`id` null diganti `new_product` (uuid, nama, satuan, harga modal), dan pelanggan ber-`id` null dikirim lengkap. Kecuali jika operasi `product.create` / `customer.create` miliknya masih di antrean |
| `sendOrder()` | Mengurutkan antrean saat dikirim: pembuatan yang dicatat belakangan didahulukan **hanya** jika dipakai transaksi sebelumnya. Urutan lain tidak berubah |
| `creationQueued()` | Dipakai "Perbaiki": jika tidak ada lagi operasi di antrean yang akan membuat data itu, kirim `*.create`, bukan `*.update` |
| Server | `new_product` yang uuid-nya sudah ada memakai barang itu. Jadi barang yang sama boleh ikut di beberapa nota dan hanya dibuat sekali |

Nota yang sudah terlanjur ditolak karena bug 1 sebelum tugas ini bisa diselamatkan: buka "Perlu ditinjau", ketuk "Perbaiki", lalu simpan. Datanya masih ada di HP.

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 53, `SyncEngine.push` | Antrean dikirim persis menurut `seq` | Menurut `sendOrder()` |
| 57, `saveProduct` dan `saveCustomer` | Data lama selalu dikirim sebagai `*.update` | `*.create` jika server belum mengenalnya |
| 58, kartu "Perlu ditinjau" | Hanya hilang jika ditutup | Kartu pembuatan yang ditolak juga hilang setelah datanya diterima server |
| 58, "Buang dari HP" untuk nota | Harga lokal dari nota itu ikut dihapus | Harga barang yang belum dikenal server dipertahankan, karena barangnya juga tetap ada di HP |
| 51, `SyncService::transactionData` | `new_product` dicari menurut nama dan satuan | Dicari menurut uuid dulu, lalu nama dan satuan |

Tes lama yang diubah:

- `tests/js/catalog.test.ts`: satu baris. Pelanggan di tes itu bertanda "sudah pernah diubah server" (`version: 7`) tetapi `id`-nya kosong, keadaan yang tidak mungkin terjadi. Ditambahkan `id: 5`. Pemeriksaannya tidak berubah.
- `tests/js/offline-edit.test.ts` dan `tests/e2e/ubah-sebelum-terkirim.spec.js`: tanda "memang gagal" untuk bug 1, 2, dan 5 dicabut.

## Yang dibuat

- `resources/js/lib/unsent.ts`
- `tests/js/unsent.test.ts`
- `tests/Feature/UnsentReferenceTest.php`

## Yang diubah

- `resources/js/lib/transaction-save.ts`, `bulk-save.ts`, `catalog-save.ts`, `sync.ts`, `problems.ts`
- `app/Services/SyncService.php`
- `tests/js/catalog.test.ts`, `tests/js/offline-edit.test.ts`, `tests/e2e/ubah-sebelum-terkirim.spec.js`

## Langkah

### 1. Modul baru

Buat `resources/js/lib/unsent.ts` dengan isi persis ini:

```ts
// Barang dan pelanggan yang dibuat di perangkat dan belum dikenal server (tugas 69). Cirinya: id masih null.
//
// Form transaksi hanya mengingat uuid barang dan pelanggan. Untuk data yang belum dikenal server, uuid saja tidak cukup:
// server menjawab "Barang tidak ditemukan." Karena itu nama dan satuannya ikut ditulis di isian operasi transaksi.
import type { LocalDatabase } from '@/lib/db';
import { priceAt } from '@/lib/local-queries';
import type { OutboxOperation } from '@/types/local';

type Row = Record<string, unknown>;
type NewData = { uuid?: string; name?: string } | null | undefined;

const isCatalogCreate = (op: OutboxOperation) => op.type === 'product.create' || op.type === 'customer.create';

/**
 * Lengkapi isian transaksi (transaction.create / transaction.update): barang dan pelanggan yang belum dikenal server
 * dikirim lengkap, kecuali jika operasi pembuatannya sendiri masih di antrean (sendOrder() mengirimnya lebih dulu).
 * Aman walaupun data yang sama ikut di beberapa transaksi: server memakai yang sudah dibuat dengan uuid itu.
 */
export async function embedUnsent(db: LocalDatabase, data: Row): Promise<Row> {
    const queued = new Set((await db.outbox.toArray()).filter(isCatalogCreate).map((op) => op.entity_uuid));

    const items = await Promise.all(
        ((data.items ?? []) as Row[]).map(async (item) => {
            const product = item.product_uuid ? await db.products.get(item.product_uuid as string) : undefined;

            if (!product || product.id !== null || queued.has(product.uuid)) {
                return item;
            }

            const { product_uuid: _uuid, ...rest } = item;
            const price = priceAt(await db.productPrices.where('product_uuid').equals(product.uuid).toArray());

            return { ...rest, new_product: { uuid: product.uuid, name: product.name, unit: product.unit, cost_price: price?.cost_price ?? null } };
        }),
    );

    const chosen = data.customer as NewData;
    const customer = chosen?.uuid && !chosen.name ? await db.customers.get(chosen.uuid) : undefined;

    if (!customer || customer.id !== null || queued.has(customer.uuid)) {
        return { ...data, items };
    }

    return { ...data, items, customer: { uuid: customer.uuid, name: customer.name, phone: customer.phone, address: customer.address } };
}

/** Apakah antrean masih berisi operasi yang akan membuat barang atau pelanggan ini di server. */
export async function creationQueued(db: LocalDatabase, uuid: string): Promise<boolean> {
    return (await db.outbox.toArray()).some((op) => {
        const data = op.payload.data as { customer?: NewData; items?: { new_product?: NewData }[] } | undefined;

        return (
            (isCatalogCreate(op) && op.entity_uuid === uuid) ||
            (data?.customer?.uuid === uuid && !!data.customer.name) ||
            !!data?.items?.some((item) => item.new_product?.uuid === uuid)
        );
    });
}

/**
 * Urutan kirim: sesuai urutan dicatat, kecuali "barang baru" dan "pelanggan baru" yang dicatat belakangan
 * tetapi dipakai transaksi yang lebih dulu ada di antrean. Server memproses berurutan, jadi pembuatannya didahulukan.
 */
export function sendOrder(operations: OutboxOperation[]): OutboxOperation[] {
    const creates = new Map(operations.filter(isCatalogCreate).map((op) => [op.entity_uuid, op]));
    const ordered = new Set<OutboxOperation>();

    for (const op of operations) {
        const data = op.payload.data as { customer?: NewData; items?: { product_uuid?: string }[] } | undefined;

        for (const uuid of [data?.customer?.uuid, ...(data?.items ?? []).map((item) => item.product_uuid)]) {
            const create = uuid ? creates.get(uuid) : undefined;

            if (create) {
                ordered.add(create);
            }
        }

        ordered.add(op);
    }

    return [...ordered];
}
```

### 2. Form transaksi dan input transaksi terlewat

Di `resources/js/lib/transaction-save.ts`, cari:

```ts
import { filledRows, operationData, rowSubtotal, total, type FormErrors, type FormState } from '@/lib/transaction-form';
```

Ganti dengan:

```ts
import { filledRows, operationData, rowSubtotal, total, type FormErrors, type FormState } from '@/lib/transaction-form';
import { embedUnsent } from '@/lib/unsent';
```

Di `resources/js/lib/transaction-save.ts`, cari:

```ts
        const payload = { uuid: state.uuid, status, input_source: 'form', data };
```

Ganti dengan:

```ts
        const payload = { uuid: state.uuid, status, input_source: 'form', data: await embedUnsent(db, data) };
```

Di `resources/js/lib/bulk-save.ts`, cari:

```ts
import { enqueue, type SyncEngine } from '@/lib/sync';
```

Ganti dengan:

```ts
import { enqueue, type SyncEngine } from '@/lib/sync';
import { embedUnsent } from '@/lib/unsent';
```

Di `resources/js/lib/bulk-save.ts`, cari:

```ts
        await db.transaction('rw', [db.transactions, db.outbox], async () => {
```

Ganti dengan:

```ts
        await db.transaction('rw', [db.transactions, db.products, db.productPrices, db.customers, db.outbox], async () => {
```

Di `resources/js/lib/bulk-save.ts`, cari:

```ts
            await enqueue(db, 'transaction.create', uuid, { uuid, status: 'confirmed', input_source: 'bulk', data });
```

Ganti dengan:

```ts
            await enqueue(db, 'transaction.create', uuid, { uuid, status: 'confirmed', input_source: 'bulk', data: await embedUnsent(db, data) });
```

### 3. "Perbaiki" barang dan pelanggan

Di `resources/js/lib/catalog-save.ts`, cari:

```ts
import { normalizePhone } from '@/lib/phone';
import { enqueue, newId } from '@/lib/sync';
```

Ganti dengan:

```ts
import { priceAt } from '@/lib/local-queries';
import { normalizePhone } from '@/lib/phone';
import { enqueue, newId } from '@/lib/sync';
import { creationQueued } from '@/lib/unsent';
```

Di `resources/js/lib/catalog-save.ts`, cari:

```ts
            await db.products.put({ ...current, name: normalizeText(input.name), unit: input.unit, code, tags, status });
```

Ganti dengan:

```ts
            await db.products.put({ ...current, name: normalizeText(input.name), unit: input.unit, code, tags, status });

            // Barang yang belum dikenal server (ditolak, tugas 58) dikirim lagi sebagai barang baru, dengan harga dari HP (tugas 69).
            if (current.id === null && !(await creationQueued(db, uuid))) {
                const price = priceAt(await db.productPrices.where('product_uuid').equals(uuid).toArray());
                await enqueue(db, 'product.create', uuid, {
                    uuid, name: input.name, unit: input.unit, tags, code,
                    sell_price: price?.sell_price ?? null, cost_price: price?.cost_price ?? null, effective_from: price?.effective_from ?? now.toISOString(),
                });

                return;
            }

```

Di `resources/js/lib/catalog-save.ts`, cari:

```ts
        await enqueue(db, current ? 'customer.update' : 'customer.create', uuid, current ? { ...payload, base_version: current.version } : payload);
```

Ganti dengan:

```ts
        // Pelanggan yang belum dikenal server (ditolak, tugas 58) dikirim lagi sebagai pelanggan baru (tugas 69).
        const create = current === null || (current.id === null && !(await creationQueued(db, uuid)));
        await enqueue(db, create ? 'customer.create' : 'customer.update', uuid, create ? payload : { ...payload, base_version: current.version });
```

### 4. Mesin sinkron

Di `resources/js/lib/sync.ts`, cari:

```ts
import type { LocalDatabase } from '@/lib/db';
```

Ganti dengan:

```ts
import type { LocalDatabase } from '@/lib/db';
import { sendOrder } from '@/lib/unsent';
```

Di `resources/js/lib/sync.ts`, cari:

```ts
    for (const [from, to] of Object.entries(aliases)) {
```

Ganti dengan:

```ts
    for (const [from, to] of Object.entries(aliases)) {
        if (from === to) {
            continue; // Bukan barang kembar, hanya barang ini sendiri. Jangan dihapus dari HP.
        }

```

Di `resources/js/lib/sync.ts`, cari:

```ts
                await applyAliases(db, result.aliases ?? {});
                await applyRecord(db, op, result);
```

Ganti dengan:

```ts
                await applyAliases(db, result.aliases ?? {});
                await applyRecord(db, op, result);
                // Data yang tadinya ditolak sudah diperbaiki dan diterima: kartunya di "Perlu ditinjau" ditutup (tugas 69).
                await db.problems.filter((row) => row.status === 'rejected' && row.type === op.type && op.type.endsWith('.create') && row.payload.uuid === op.payload.uuid).delete();
```

Di `resources/js/lib/sync.ts`, cari:

```ts
            const operations = await this.db.outbox.orderBy('seq').limit(PUSH_BATCH).toArray();
```

Ganti dengan:

```ts
            const operations = sendOrder(await this.db.outbox.orderBy('seq').toArray()).slice(0, PUSH_BATCH);
```

### 5. "Buang dari HP"

Di `resources/js/lib/problems.ts`, cari:

```ts
                await db.productPrices.where('key').startsWith(`l:tx:${uuid}:`).delete();
```

Ganti dengan:

```ts
                // Barang baru dari nota itu tetap ada di HP (sama seperti draf yang dihapus), jadi harganya juga (tugas 69).
                const unsent = new Set(await db.products.filter((row) => row.id === null).primaryKeys());
                await db.productPrices.where('key').startsWith(`l:tx:${uuid}:`).filter((row) => !unsent.has(row.product_uuid)).delete();
```

### 6. Server

Di `app/Services/SyncService.php`, cari:

```php
                $same = isset($new['name'], $new['unit']) ? $this->products->findByNameAndUnit($new['name'], $new['unit']) : null;

                if ($same) {
                    // Barang dengan nama dan satuan yang sama sudah dibuat perangkat lain.
                    $this->alias('products', $new['uuid'], $same->uuid);
                    $aliases[$new['uuid']] = $same->uuid;
```

Ganti dengan:

```php
                // Barang ini sudah dibuat operasi sebelumnya (tugas 69), atau barang dengan nama dan satuan yang sama
                // sudah dibuat perangkat lain.
                $same = $this->findProduct($new['uuid'])
                    ?? (isset($new['name'], $new['unit']) ? $this->products->findByNameAndUnit($new['name'], $new['unit']) : null);

                if ($same) {
                    if ($same->uuid !== $new['uuid']) {
                        $this->alias('products', $new['uuid'], $same->uuid);
                        $aliases[$new['uuid']] = $same->uuid;
                    }

```

### 7. Tes yang diubah

Di `tests/js/catalog.test.ts`, cari:

```ts
        await db.customers.update(uuid, { version: 7 });
```

Ganti dengan:

```ts
        await db.customers.update(uuid, { id: 5, version: 7 });
```

Di `tests/js/offline-edit.test.ts`, cari:

```ts
import { saveLocal } from '@/lib/transaction-save';
```

Ganti dengan:

```ts
import { saveLocal } from '@/lib/transaction-save';
import { sendOrder } from '@/lib/unsent';
```

Di `tests/js/offline-edit.test.ts`, cari:

```ts
    it.fails('BUG 1a: barang baru dari nota itu tetap ikut dikirim setelah nota diubah', async () => {
```

Ganti dengan:

```ts
    it('barang baru dari nota itu tetap ikut dikirim setelah nota diubah', async () => {
```

Di `tests/js/offline-edit.test.ts`, cari:

```ts
    it.fails('BUG 1b: pelanggan baru dari nota itu tetap ikut dikirim setelah nota diubah', async () => {
```

Ganti dengan:

```ts
    it('pelanggan baru dari nota itu tetap ikut dikirim setelah nota diubah', async () => {
```

Di `tests/js/offline-edit.test.ts`, cari:

```ts
    it.fails('BUG 2: barang yang dibuat belakangan dikirim sebelum transaksi yang memakainya', async () => {
```

Ganti dengan:

```ts
    it('barang yang dibuat belakangan dikirim sebelum transaksi yang memakainya', async () => {
```

Di `tests/js/offline-edit.test.ts`, cari:

```ts
        const types = (await ops()).map((op) => op.type);
```

Ganti dengan:

```ts
        const types = sendOrder(await db.outbox.orderBy('seq').toArray()).map((op) => op.type);
```

Di `tests/js/offline-edit.test.ts`, cari:

```ts
    it.fails('BUG 5a: barang yang ditolak dikirim lagi sebagai barang baru', async () => {
```

Ganti dengan:

```ts
    it('barang yang ditolak dikirim lagi sebagai barang baru', async () => {
```

Di `tests/js/offline-edit.test.ts`, cari:

```ts
    it.fails('BUG 5b: pelanggan yang ditolak dikirim lagi sebagai pelanggan baru', async () => {
```

Ganti dengan:

```ts
    it('pelanggan yang ditolak dikirim lagi sebagai pelanggan baru', async () => {
```

Di `tests/e2e/ubah-sebelum-terkirim.spec.js`, cari:

```js
test('BUG 1: transaksi offline dengan barang baru tetap terkirim setelah jumlahnya diubah', async ({ page, context }) => {
    test.fail();
```

Ganti dengan:

```js
// Tugas 69 (dulu BUG 1): nama barang baru hilang saat nota diubah, lalu server menolak "Barang tidak ditemukan."
test('transaksi offline dengan barang baru tetap terkirim setelah jumlahnya diubah', async ({ page, context }) => {
```

Di `tests/e2e/ubah-sebelum-terkirim.spec.js`, cari:

```js
    await goOnlineAndSync(page, context);

    await page.goto(`/products?q=${encodeURIComponent(name)}`);
    await expect(page.locator('[data-product-row]').filter({ hasText: name.toUpperCase() })).toContainText('Rp5.000');
});

test('BUG 3: draf yang diubah lalu dihapus saat offline ikut terhapus di server', async ({ page, context }) => {
```

Ganti dengan:

```js
    await goOnlineAndSync(page, context);

    await page.goto(`/products?q=${encodeURIComponent(name)}`);
    await expect(page.locator('[data-product-row]').filter({ hasText: name.toUpperCase() })).toContainText('Rp5.000');
});

// Tugas 69 (dulu BUG 5): "Perbaiki" mengirim ulang barang yang ditolak sebagai barang baru.
test('barang baru yang ditolak karena kode kembar bisa diperbaiki', async ({ page, context, browser }) => {
    const stamp = Date.now();
    await goOffline(page, context);
    await page.getByRole('button', { name: /^Barang/ }).click();
    await page.getByRole('button', { name: 'Tambah barang' }).click();
    await page.getByLabel('Nama').fill(`Kode HP ${stamp}`);
    await page.getByLabel('Satuan').selectOption('pcs');
    await page.getByLabel('Harga jual').fill('7000');
    await page.getByLabel('Kode').fill(`K${stamp}`);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await expect(page.getByRole('heading', { name: `KODE HP ${stamp}` })).toBeVisible();

    // Sementara itu, perangkat lain memakai kode yang sama.
    const other = await browser.newContext({ storageState: 'tests/e2e/.auth/owner.json' });
    const otherPage = await other.newPage();
    await otherPage.goto('/products/create');
    await otherPage.getByLabel('Nama').fill(`Kode Laptop ${stamp}`);
    await otherPage.getByLabel('Satuan').selectOption('pcs');
    await otherPage.getByLabel('Harga jual').fill('1000');
    await otherPage.getByLabel('Kode').fill(`K${stamp}`);
    await otherPage.getByRole('button', { name: 'Simpan', exact: true }).click();
    await otherPage.waitForURL(/\/products$/);
    await other.close();

    await goOnlineAndSync(page, context);
    await page.goto('/offline?view=problems');
    const card = page.locator('[data-problem]').filter({ hasText: 'Barang baru' });
    await expect(card).toContainText('Ditolak server');
    await card.getByRole('button', { name: 'Perbaiki' }).click();
    await page.getByLabel('Kode').fill(`K${stamp}B`);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await expect(page.getByRole('heading', { name: `KODE HP ${stamp}` })).toBeVisible();
    await page.locator('[data-sync-status]').click();
    await expect(page.locator('[data-sync-status="idle"]')).toContainText('Tersinkron');

    await page.goto('/offline?view=problems');
    await expect(page.getByText('Tidak ada yang perlu ditinjau.')).toBeVisible();
    await page.goto(`/products?q=${stamp}`);
    await expect(page.locator('[data-product-row]').filter({ hasText: `KODE HP ${stamp}` })).toContainText('Rp7.000');
});

test('BUG 3: draf yang diubah lalu dihapus saat offline ikut terhapus di server', async ({ page, context }) => {
```

## Tes yang wajib ada

Buat `tests/js/unsent.test.ts` dengan isi persis ini:

```ts
import { beforeEach, describe, expect, it } from 'vitest';
import { newRow } from '@/lib/bulk-form';
import { submitBulk } from '@/lib/bulk-save';
import { saveCustomer, saveProduct } from '@/lib/catalog-save';
import { LocalDatabase } from '@/lib/db';
import { describeProblem, discardRejected } from '@/lib/problems';
import { applyPushResults, SyncEngine, type Http } from '@/lib/sync';
import { emptyForm, emptyRow, type FormRow, type FormState } from '@/lib/transaction-form';
import { saveLocal } from '@/lib/transaction-save';
import { creationQueued, sendOrder } from '@/lib/unsent';
import type { OutboxOperation } from '@/types/local';

// Tugas 69: barang dan pelanggan yang belum dikenal server selalu dikirim lengkap dan lebih dulu.

type Item = { product_uuid?: string; new_product?: Record<string, unknown>; quantity?: string };

let db: LocalDatabase;
let counter = 0;

beforeEach(async () => {
    db = new LocalDatabase(`tes-belum-terkirim-${++counter}`);
    await db.open();
});

const row = (patch: Partial<FormRow>): FormRow => ({ ...emptyRow(), mode: 'existing', unit: 'pak', unit_price: '2.000', ...patch });
const form = (patch: Partial<FormState>): FormState => ({ ...emptyForm(), ...patch });
const newProduct = { mode: 'new' as const, product_uuid: 'p-kopi', name: 'kopi', cost_price: '1.500' };
const items = (op: OutboxOperation) => (op.payload.data as { items: Item[] }).items;
const queue = () => db.outbox.orderBy('seq').toArray();

describe('barang dan pelanggan yang belum dikenal server', () => {
    it('barang dari nota lain tetap dikirim lengkap: nama, satuan, dan harga modal', async () => {
        await saveLocal(db, form({ items: [row(newProduct)] }), 'confirmed');
        await saveLocal(db, form({ items: [row({ product_uuid: 'p-kopi', name: 'KOPI' })] }), 'confirmed');

        const [, second] = await queue();
        expect(items(second)[0].product_uuid).toBeUndefined();
        expect(items(second)[0].new_product).toEqual({ uuid: 'p-kopi', name: 'KOPI', unit: 'pak', cost_price: 1500 });
    });

    it('barang yang sudah punya id, atau yang operasi pembuatannya masih antre, cukup uuid', async () => {
        await db.products.put({ uuid: 'p-gula', id: 1, name: 'GULA', unit: 'kg', code: null, status: 'active', tags: [], version: 1, created_at: null });
        const { uuid } = await saveProduct(db, { name: 'teh', unit: 'pcs', tags: ['Minuman'], code: '', sell_price: '5.000', cost_price: '', status: 'active' }, ['pcs'], null);
        await saveLocal(db, form({ items: [row({ product_uuid: 'p-gula' }), row({ product_uuid: uuid })] }), 'confirmed');

        const [, sale] = await queue();
        expect(items(sale).map((item) => item.product_uuid)).toEqual(['p-gula', uuid]);
    });

    it('input transaksi terlewat', async () => {
        await saveLocal(db, form({ items: [row(newProduct)] }), 'confirmed');
        await db.outbox.clear(); // nota itu ditolak: barangnya hanya ada di HP
        const state = { defaultPaymentStatus: 'paid' as const, rows: [newRow({ date: '2026-12-01', product_uuid: 'p-kopi', name: 'KOPI', unit: 'pak', unit_price: '2.000' })] };
        await submitBulk(db, { syncNow: async () => undefined }, state, [], false);

        const [sale] = await queue();
        expect(items(sale)[0].new_product).toMatchObject({ uuid: 'p-kopi', name: 'KOPI', unit: 'pak' });
    });

    it('creationQueued mengenali barang dan pelanggan baru di dalam isian transaksi', async () => {
        await saveLocal(db, form({ customerMode: 'new', customerUuid: 'c-sari', customerName: 'sari', items: [row(newProduct)] }), 'confirmed');

        expect(await creationQueued(db, 'p-kopi')).toBe(true);
        expect(await creationQueued(db, 'c-sari')).toBe(true);
        expect(await creationQueued(db, 'lain')).toBe(false);

        // Selama pembuatannya masih antre, mengubahnya dari halaman pelanggan tetap dikirim sebagai ubahan.
        await saveCustomer(db, { name: 'bu sari', phone: '', address: '', sale_type: 'retail', note: '' }, (await db.customers.get('c-sari'))!);
        expect((await queue()).map((op) => op.type)).toEqual(['transaction.create', 'customer.update']);
    });
});

describe('sendOrder', () => {
    const op = (seq: number, type: OutboxOperation['type'], entity_uuid: string, data?: unknown): OutboxOperation => ({ seq, id: `op${seq}`, type, entity_uuid, payload: { uuid: entity_uuid, ...(data ? { data } : {}) }, created_at: '' });

    it('hanya pembuatan yang dipakai transaksi sebelumnya yang didahulukan', () => {
        const sent = sendOrder([
            op(1, 'transaction.create', 't1', { customer: { uuid: 'c1' }, items: [{ product_uuid: 'p1' }, { product_uuid: 'lama' }] }),
            op(2, 'customer.update', 'c0'),
            op(3, 'product.create', 'p0'),
            op(4, 'product.create', 'p1'),
            op(5, 'customer.create', 'c1'),
        ]);

        expect(sent.map((row) => row.seq)).toEqual([5, 4, 1, 2, 3]);
    });

    it('dipakai saat mengirim', async () => {
        const order: string[] = [];
        const http: Http = {
            get: async () => { throw new Error('selesai'); },
            async post<T>(_url: string, body: unknown) {
                const operations = (body as { operations: { id: string; type: string }[] }).operations;
                order.push(...operations.map((row) => row.type));

                return { results: operations.map(({ id }) => ({ id, status: 'applied', record: null })) } as T;
            },
        };
        await db.outbox.bulkAdd([op(1, 'transaction.create', 't1', { items: [{ product_uuid: 'p1' }] }), op(2, 'product.create', 'p1')]);
        await new SyncEngine(db, http).syncNow();

        expect(order).toEqual(['product.create', 'transaction.create']);
        expect(await db.outbox.count()).toBe(0);
    });
});

describe('data yang ditolak', () => {
    const input = { name: 'teh', unit: 'pcs', tags: ['Minuman'], code: 'A1', sell_price: '5.000', cost_price: '4.000', status: 'active' };

    it('barang dikirim lagi lengkap dengan harganya, dan kartunya ditutup setelah diterima', async () => {
        const { uuid } = await saveProduct(db, input, ['pcs'], null);
        const [create] = await queue();
        await applyPushResults(db, [create], [{ id: create.id, status: 'rejected', message: 'kode sudah dipakai.', errors: { code: ['kode sudah dipakai.'] } }]);
        expect(await db.problems.count()).toBe(1);

        await saveProduct(db, { ...input, sell_price: '', cost_price: '', code: 'A2' }, ['pcs'], (await db.products.get(uuid))!);
        const [again] = await queue();
        expect(again).toMatchObject({ type: 'product.create', payload: { uuid, code: 'A2', tags: ['Minuman'], sell_price: 5000, cost_price: 4000 } });
        expect(again.payload.effective_from).toBe(create.payload.effective_from);

        await applyPushResults(db, [again], [{ id: again.id, status: 'applied', entity: 'products', record: { ...(await db.products.get(uuid)), id: 9 } }]);
        expect(await db.problems.count()).toBe(0);
        expect(await db.products.get(uuid)).toMatchObject({ id: 9, code: 'A2' });
    });

    it('uuid yang dipetakan ke dirinya sendiri tidak menghapus barang dari HP', async () => {
        const { uuid } = await saveProduct(db, input, ['pcs'], null);
        const [create] = await queue();
        await applyPushResults(db, [create], [{ id: create.id, status: 'applied', aliases: { [uuid]: uuid }, record: null }]);

        expect(await db.products.get(uuid)).toBeDefined();
    });

    it('nota dibuang dari HP: barang barunya tetap ada beserta harganya', async () => {
        const state = form({ items: [row(newProduct)] });
        await saveLocal(db, state, 'confirmed');
        const [create] = await queue();
        await applyPushResults(db, [create], [{ id: create.id, status: 'rejected', message: 'ditolak' }]);
        const [problem] = await db.problems.toArray();
        await discardRejected(db, describeProblem(problem));

        expect(await db.transactions.count()).toBe(0);
        expect(await db.products.get('p-kopi')).toBeDefined();
        expect((await db.productPrices.toArray()).map((price) => price.sell_price)).toEqual([2000]);
    });
});
```

Buat `tests/Feature/UnsentReferenceTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\SyncAlias;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

/** Tugas 69: barang baru yang ikut di beberapa transaksi hanya dibuat sekali. */
class UnsentReferenceTest extends TestCase
{
    use RefreshDatabase;

    private string $productUuid;

    private string $customerUuid;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(now()->setTime(12, 0));
        $this->actingAs(User::factory()->create());
        $this->productUuid = (string) Str::uuid();
        $this->customerUuid = (string) Str::uuid();
    }

    private function push(array ...$operations): array
    {
        $operations = array_map(fn (array $op) => ['id' => (string) Str::uuid(), 'type' => $op[0], 'payload' => $op[1]], $operations);

        return $this->postJson('/sync/push', ['operations' => $operations])->assertOk()->json('results');
    }

    private function sale(string $name = 'KOPI'): array
    {
        return ['transaction.create', [
            'uuid' => (string) Str::uuid(),
            'data' => [
                'transacted_at' => now()->subHour()->toIso8601String(),
                'payment_status' => 'unpaid',
                'customer' => ['uuid' => $this->customerUuid, 'name' => 'BU SARI', 'phone' => null, 'address' => null],
                'items' => [['new_product' => ['uuid' => $this->productUuid, 'name' => $name, 'unit' => 'pak', 'cost_price' => null], 'quantity' => '1', 'unit_price' => 2000, 'discount' => 0]],
            ],
        ]];
    }

    public function test_same_new_product_and_customer_in_two_sales_are_created_once(): void
    {
        // Nama di nota kedua berbeda: barang tetap dikenali lewat uuid.
        $results = $this->push($this->sale(), $this->sale('KOPI BUBUK'));

        $this->assertSame(['applied', 'applied'], array_column($results, 'status'));
        $this->assertSame([], $results[1]['aliases']);
        $this->assertSame([1, 1, 1, 2], [Product::count(), Customer::count(), ProductPrice::count(), Transaction::count()]);
        $this->assertSame('KOPI', Product::sole()->name);
        $this->assertSame(0, SyncAlias::count());
    }

    public function test_product_and_customer_from_a_sale_can_be_edited_in_the_same_push(): void
    {
        $results = $this->push(
            $this->sale(),
            ['product.update', ['uuid' => $this->productUuid, 'base_version' => 1, 'name' => 'KOPI HITAM', 'unit' => 'pak', 'tags' => []]],
            ['customer.update', ['uuid' => $this->customerUuid, 'base_version' => 1, 'name' => 'BU SARI', 'phone' => '0812-1111-2222']],
        );

        $this->assertSame(['applied', 'applied', 'applied'], array_column($results, 'status'));
        $this->assertSame('KOPI HITAM', Product::sole()->name);
        $this->assertSame('6281211112222', Customer::sole()->phone);
    }
}
```

## Pemeriksaan manual

1. Matikan internet, buka mode offline, catat nota "Belum bayar" dengan barang baru dan pelanggan baru.
2. Buka "Transaksi di HP", ubah jumlahnya, simpan.
3. Nyalakan internet dan ketuk status sinkron. Nota mendapat nomor, barang dan pelanggannya ada di server, dan "Perlu ditinjau" kosong.

Tulis hasilnya di laporan apa adanya, atau "tidak diperiksa".

## Kriteria selesai

- [ ] `npm run typecheck` berhasil.
- [ ] `npm run test:unit`: 116 lulus dan 3 "expected fail" (119 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua: 377 tes (bertambah 2).
- [ ] `npm run test:e2e` lulus semua: 84 tes (bertambah 1). Tes BUG 3 dan BUG 7 masih bertanda ✘ tetapi dihitung lulus.

## Jangan lakukan

- Jangan mengubah `seq` di antrean. Urutan hanya dihitung saat mengirim.
- Jangan mendahulukan semua pembuatan. Pelanggan baru yang memakai nomor HP bekas pelanggan lain harus tetap dikirim setelah nomor itu dilepas.
- Jangan mengubah baris "existing" menjadi "new" di form. Tampilan form tidak berubah di tugas ini.
