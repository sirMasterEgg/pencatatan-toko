# Tugas 70: Ubahan Saat Sinkron Berjalan dan Hapus Draf

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, lalu `00c-aturan-tampilan-tiga-layar.md`
Prasyarat: tugas 01 sampai 69 selesai.

## Masalah

| Bug | Keadaan | Akibat |
|---|---|---|
| 4a | Data diubah **saat** kirimannya sedang berjalan | Isian baru digabung ke operasi yang sedang dikirim, lalu ikut terhapus saat jawaban datang. Ubahan hilang tanpa pesan |
| 4b | Server sudah menyimpan, tetapi jawabannya hilang di jalan, lalu data diubah | Operasi dikirim ulang dengan id yang sama. Server mengenali id itu dan mengabaikan isian baru. Ubahan hilang tanpa pesan |
| 3 | Draf yang ada di server diubah lalu dihapus saat offline | Versi draf naik karena ubahannya, jadi hapusnya dianggap bentrok dengan perubahan HP itu sendiri. Draf tetap ada di server |

Keadaan yang mirip: form ubah dibuka, sinkron selesai di belakang layar, lalu form disimpan. Sebelum tugas ini perangkat mencoba membuat data yang sama dua kali atau bentrok dengan dirinya sendiri.

## Tujuan

Tidak ada ubahan yang hilang diam-diam, dan perangkat tidak pernah bentrok dengan perubahannya sendiri. Perubahan dari perangkat **lain** tetap menjadi konflik (aturan 30).

## Cara kerja

| Keadaan | Yang dilakukan |
|---|---|
| Operasi akan dikirim | Ditandai `sent: true` di antrean sebelum dikirim. Operasi bertanda `sent` tidak pernah diubah lagi |
| Data diubah atau draf dihapus, operasi lamanya sudah `sent` | Dicatat sebagai **operasi susulan** di belakangnya. Ubahan berikutnya digabung ke susulan itu |
| Memilih kiriman | Kiriman dipotong sebelum operasi susulan, karena `base_version`-nya baru diketahui dari jawaban operasi pertama |
| Operasi pertama diterima | `base_version` susulan diisi versi dari server. Data di HP tidak ditimpa (isinya lebih baru), hanya id, nomor, dan versinya |
| Operasi pertama ditolak atau konflik | Tidak masuk "Perlu ditinjau", karena isiannya sudah diganti susulan. Jika yang ditolak adalah pembuatan, susulannya dikirim sebagai pembuatan |
| Hapus draf, ubahannya belum terkirim | Ubahan dibuang, hapusnya memakai `base_version` ubahan itu |
| Form dibuka sebelum sinkron, disimpan sesudahnya | `ownBase()` meneruskan `base_version` melewati versi yang dihasilkan HP ini sendiri. Jika perangkat lain ikut mengubah, rantainya putus dan hasilnya tetap konflik |

Kolom `sent` tidak diindeks, jadi skema Dexie tidak berubah dan `db.version` tidak naik. Antrean lama di HP (tanpa `sent`) tetap terkirim.

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 53, `enqueue()` | Menggabung ke operasi apa pun yang masih di antrean | Hanya ke operasi yang belum pernah dikirim |
| 53, `enqueue()` hapus draf | Hanya membuang operasi pembuatan | Juga membuang ubahan yang belum terkirim |
| 53, `applyPushResults` | Data server selalu menimpa data lokal | Tidak jika ada operasi susulan |
| 53, `SyncEngine.push` | Sampai 100 operasi sekaligus | Sama, tetapi dipotong sebelum operasi susulan |

Tes lama yang diubah: hanya tanda "memang gagal" untuk bug 3, 4a, dan 4b di `tests/js/offline-edit.test.ts` dan `tests/e2e/ubah-sebelum-terkirim.spec.js`.

## Yang dibuat

- `tests/js/in-flight.test.ts`

## Yang diubah

- `resources/js/types/local.ts`
- `resources/js/lib/sync.ts`, `transaction-save.ts`, `catalog-save.ts`
- `tests/js/offline-edit.test.ts`, `tests/e2e/ubah-sebelum-terkirim.spec.js`

## Langkah

### 1. Penanda di antrean

Di `resources/js/types/local.ts`, cari:

```ts
    entity_uuid: string; // data yang diubah operasi ini
    payload: Record<string, unknown>;
    created_at: string;
};
```

Ganti dengan:

```ts
    entity_uuid: string; // data yang diubah operasi ini
    payload: Record<string, unknown>;
    created_at: string;
    /** Sudah pernah dikirim (tugas 70): server mungkin sudah memprosesnya, jadi isinya tidak boleh diubah lagi. */
    sent?: boolean;
};
```

### 2. Antrean dan mesin sinkron

Kerjakan penggantian di bawah sesuai urutan.

Di `resources/js/lib/sync.ts`, cari:

```ts
    'customer.update': 'customer.create',
};

/**
```

Ganti dengan:

```ts
    'customer.update': 'customer.create',
};

const CREATE_OF_UPDATE = Object.fromEntries(Object.entries(UPDATE_OF_CREATE).map(([update, create]) => [create, update])) as Partial<Record<OperationType, OperationType>>;

/** Operasi yang membawa isi data itu sendiri, bukan tambahan seperti harga. */
const isContent = (op: OutboxOperation) => /\.(create|update|delete_draft)$/.test(op.type);

// Versi yang dihasilkan perubahan dari HP ini sendiri: "<uuid>:<versi sebelum>" => versi sesudah. Cukup di memori,
// karena hanya dipakai form yang sedang terbuka saat sinkron berjalan (tugas 70).
const ownVersions = new WeakMap<LocalDatabase, Map<string, number>>();

function rememberOwnVersion(db: LocalDatabase, uuid: string, from: number, to: number): void {
    const versions = ownVersions.get(db) ?? new Map<string, number>();
    ownVersions.set(db, versions.set(`${uuid}:${from}`, to));
}

/** base_version form yang dibuka sebelum sinkron, diteruskan melewati perubahan dari HP ini saja. Perubahan perangkat lain tetap konflik. */
function ownBase(db: LocalDatabase, uuid: string, base: number): number {
    const next = ownVersions.get(db)?.get(`${uuid}:${base}`);

    return next === undefined || next <= base ? base : ownBase(db, uuid, next);
}

/**
```

Di `resources/js/lib/sync.ts`, cari:

```ts
 * - Hapus draf yang pembuatannya belum terkirim: operasi pembuatan dibuang, tidak ada yang dikirim.
```

Ganti dengan:

```ts
 * - Hapus draf yang pembuatannya belum terkirim: operasi pembuatan dibuang, tidak ada yang dikirim.
 * - Hapus draf yang perubahannya belum terkirim: perubahan itu dibuang, cukup hapusnya yang dikirim (tugas 70).
 *
 * Operasi yang sudah pernah dikirim tidak diubah lagi (tugas 70). Server mengenali id-nya dan mengabaikan isian baru,
 * jadi perubahan berikutnya menjadi operasi susulan. base_version-nya dibetulkan saat jawaban operasi pertama datang.
```

Di `resources/js/lib/sync.ts`, cari:

```ts
        const pending = await db.outbox.where('entity_uuid').equals(entityUuid).toArray();
```

Ganti dengan:

```ts
        const queued = await db.outbox.where('entity_uuid').equals(entityUuid).sortBy('seq');
        const pending = queued.filter((op) => !op.sent);

        // Pembuatannya sudah dikirim tetapi jawabannya belum ada: isian baru dikirim sebagai ubahan.
        if (CREATE_OF_UPDATE[type] && queued.some((op) => op.sent && op.type === type)) {
            type = CREATE_OF_UPDATE[type]!;
            payload = { ...payload, base_version: 1 };
        }

        if (typeof payload.base_version === 'number') {
            payload = { ...payload, base_version: ownBase(db, entityUuid, payload.base_version) };
        }

```

Di `resources/js/lib/sync.ts`, cari:

```ts
        const sameUpdate = pending.find((op) => op.type === type && type.endsWith('.update'));

        if (sameUpdate) {
            await db.outbox.update(sameUpdate.seq!, {
                payload: { ...sameUpdate.payload, ...payload, base_version: sameUpdate.payload.base_version },
```

Ganti dengan:

```ts
        const update = pending.find((op) => op.type.endsWith('.update'));

        if (update && type === 'transaction.delete_draft') {
            await db.outbox.delete(update.seq!);
            payload = { ...payload, base_version: update.payload.base_version };
        } else if (update && update.type === type) {
            await db.outbox.update(update.seq!, {
                payload: { ...update.payload, ...payload, base_version: update.payload.base_version },
```

Di `resources/js/lib/sync.ts`, cari:

```ts
}

/** Terapkan jawaban /sync/push: data dari server disimpan, operasi dibuang dari outbox. */
```

Ganti dengan:

```ts
}

/** Operasi susulan: ubahan atau hapus untuk data yang sama, dicatat setelah operasi ini dikirim (tugas 70). */
async function followUpOf(db: LocalDatabase, entityUuid: string): Promise<OutboxOperation | undefined> {
    return (await db.outbox.where('entity_uuid').equals(entityUuid).sortBy('seq')).find(isContent);
}

/** Operasi ini diterima, tetapi data di HP sudah lebih baru: cukup catat id, nomor, dan versi dari server. */
async function rebaseFollowUp(db: LocalDatabase, followUp: OutboxOperation, result: PushResult): Promise<void> {
    const { id, number, version } = result.record as { id: number; number?: string; version: number };
    await db.outbox.update(followUp.seq!, { payload: { ...followUp.payload, base_version: version } });

    if (result.entity === 'transactions') {
        await db.transactions.update(followUp.entity_uuid, { id, number, version });
    } else if (result.entity === 'products') {
        await db.products.update(followUp.entity_uuid, { id, version });
    } else if (result.entity === 'customers') {
        await db.customers.update(followUp.entity_uuid, { id, version });
    }
}

/** Terapkan jawaban /sync/push: data dari server disimpan, operasi dibuang dari outbox. */
```

Di `resources/js/lib/sync.ts`, cari:

```ts
                await applyRecord(db, op, result);
                // Data yang tadinya ditolak sudah diperbaiki dan diterima: kartunya di "Perlu ditinjau" ditutup (tugas 69).
                await db.problems.filter((row) => row.status === 'rejected' && row.type === op.type && op.type.endsWith('.create') && row.payload.uuid === op.payload.uuid).delete();
            } else {
```

Ganti dengan:

```ts

                if (isContent(op) && result.record) {
                    rememberOwnVersion(db, String(result.record.uuid ?? op.entity_uuid), Number(op.payload.base_version ?? 1), Number(result.record.version));
                }

                const followUp = isContent(op) && result.record ? await followUpOf(db, String(result.record.uuid ?? op.entity_uuid)) : undefined;

                if (followUp) {
                    await rebaseFollowUp(db, followUp, result);
                } else {
                    await applyRecord(db, op, result);
                }

                // Data yang tadinya ditolak sudah diperbaiki dan diterima: kartunya di "Perlu ditinjau" ditutup (tugas 69).
                await db.problems.filter((row) => row.status === 'rejected' && row.type === op.type && op.type.endsWith('.create') && row.payload.uuid === op.payload.uuid).delete();
            } else {
                const followUp = isContent(op) ? await followUpOf(db, op.entity_uuid) : undefined;

                if (followUp) {
                    // Isiannya sudah diganti operasi susulan, jadi yang ini tidak perlu ditinjau (tugas 70).
                    // Pembuatan yang ditolak: susulannya dikirim sebagai pembuatan. Hapus draf: tidak ada yang perlu dihapus.
                    if (op.type.endsWith('.create')) {
                        if (followUp.type === 'transaction.delete_draft') {
                            await db.outbox.delete(followUp.seq!);
                        } else {
                            const { base_version: _ignored, ...rest } = followUp.payload;
                            await db.outbox.update(followUp.seq!, { type: op.type, payload: { ...op.payload, ...rest } });
                        }
                    }

                    continue;
                }

```

Di `resources/js/lib/sync.ts`, cari:

```ts
    private async push(): Promise<void> {
        for (;;) {
            const operations = sendOrder(await this.db.outbox.orderBy('seq').toArray()).slice(0, PUSH_BATCH);
```

Ganti dengan:

```ts
    /**
     * Operasi berikutnya yang dikirim, ditandai sent sebelum dikirim (tugas 70). Operasi susulan menunggu kiriman
     * berikutnya, karena base_version-nya baru diketahui dari jawaban operasi sebelumnya untuk data yang sama.
     */
    private async nextBatch(): Promise<OutboxOperation[]> {
        return this.db.transaction('rw', this.db.outbox, async () => {
            const batch: OutboxOperation[] = [];
            const seen = new Set<string>();

            for (const op of sendOrder(await this.db.outbox.orderBy('seq').toArray()).slice(0, PUSH_BATCH)) {
                if (isContent(op) && seen.has(op.entity_uuid)) {
                    break;
                }

                if (isContent(op)) {
                    seen.add(op.entity_uuid);
                }

                batch.push(op);
            }

            await this.db.outbox.where('seq').anyOf(batch.map((op) => op.seq!)).modify({ sent: true });

            return batch;
        });
    }

    private async push(): Promise<void> {
        for (;;) {
            const operations = await this.nextBatch();
```

### 3. Form yang masih terbuka saat sinkron selesai

Di `resources/js/lib/transaction-save.ts`, cari:

```ts
        if (state.editing) {
```

Ganti dengan:

```ts
        // Form yang dibuka sebelum transaksinya diterima server tetap dianggap mengubah, bukan membuat lagi (tugas 70).
        if (state.editing || (snapshot.transaction?.id ?? null) !== null) {
```

Di `resources/js/lib/catalog-save.ts`, cari:

```ts
            await db.products.put({ ...current, name: normalizeText(input.name), unit: input.unit, code, tags, status });

            // Barang yang belum dikenal server (ditolak, tugas 58) dikirim lagi sebagai barang baru, dengan harga dari HP (tugas 69).
            if (current.id === null && !(await creationQueued(db, uuid))) {
```

Ganti dengan:

```ts
            const id = (await db.products.get(uuid))?.id ?? current.id; // terisi jika sinkron selesai saat form terbuka (tugas 70)
            await db.products.put({ ...current, id, name: normalizeText(input.name), unit: input.unit, code, tags, status });

            // Barang yang belum dikenal server (ditolak, tugas 58) dikirim lagi sebagai barang baru, dengan harga dari HP (tugas 69).
            if (id === null && !(await creationQueued(db, uuid))) {
```

Di `resources/js/lib/catalog-save.ts`, cari:

```ts
        await db.customers.put(record);
        // Pelanggan yang belum dikenal server (ditolak, tugas 58) dikirim lagi sebagai pelanggan baru (tugas 69).
        const create = current === null || (current.id === null && !(await creationQueued(db, uuid)));
```

Ganti dengan:

```ts
        record.id = (await db.customers.get(uuid))?.id ?? record.id; // terisi jika sinkron selesai saat form terbuka (tugas 70)
        await db.customers.put(record);
        // Pelanggan yang belum dikenal server (ditolak, tugas 58) dikirim lagi sebagai pelanggan baru (tugas 69).
        const create = current === null || (record.id === null && !(await creationQueued(db, uuid)));
```

### 4. Tes yang diubah

Di `tests/js/offline-edit.test.ts`, cari:

```ts
    it.fails('BUG 3: ubah lalu hapus draf yang sudah ada di server tidak boleh bentrok dengan dirinya sendiri', async () => {
```

Ganti dengan:

```ts
    it('ubah lalu hapus draf yang sudah ada di server tidak boleh bentrok dengan dirinya sendiri', async () => {
```

Di `tests/js/offline-edit.test.ts`, cari:

```ts
    it.fails('BUG 4a: ubahan yang dibuat selama permintaan berjalan tetap terkirim', async () => {
```

Ganti dengan:

```ts
    it('ubahan yang dibuat selama permintaan berjalan tetap terkirim', async () => {
```

Di `tests/js/offline-edit.test.ts`, cari:

```ts
    it.fails('BUG 4b: ubahan setelah jawaban server hilang di jalan tetap terkirim', async () => {
```

Ganti dengan:

```ts
    it('ubahan setelah jawaban server hilang di jalan tetap terkirim', async () => {
```

Di `tests/e2e/ubah-sebelum-terkirim.spec.js`, cari:

```js
test('BUG 3: draf yang diubah lalu dihapus saat offline ikut terhapus di server', async ({ page, context }) => {
    test.fail();
```

Ganti dengan:

```js
// Tugas 70 (dulu BUG 4): server sudah menyimpan nota, tetapi jawabannya tidak sampai ke HP. Ubahan sesudahnya dulu hilang diam-diam.
test('nota yang diubah setelah jawaban server hilang di jalan tetap terkirim', async ({ page, context }) => {
    const name = `Hilang ${Date.now()}`;
    await page.goto('/offline');
    await expect(page.locator('[data-sync-status="idle"]')).toContainText('Tersinkron');
    let dropped = 0;
    await context.route('**/sync/push', async (route) => {
        await route.fetch();
        dropped++;
        await route.abort();
    });
    await saleWithNewProduct(page, name);
    expect(dropped).toBeGreaterThan(0);

    await page.getByRole('button', { name: 'Menu offline' }).click();
    await page.getByRole('button', { name: /^Transaksi di HP/ }).click();
    await page.locator('[data-local-transaction]').filter({ hasText: 'Nomor menyusul' }).first().click();
    await page.getByRole('button', { name: 'Ubah transaksi' }).click();
    await page.getByLabel('Jumlah').fill('3');
    await context.unroute('**/sync/push');
    await page.getByRole('button', { name: 'Simpan perubahan' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);

    await page.reload();
    await expect(page.getByText(name.toUpperCase())).toBeVisible();
    await expect(page.getByText('Rp15.000').first()).toBeVisible();
    await expect(page.locator('[data-problems-alert]')).toHaveCount(0);
});

// Tugas 70 (dulu BUG 3): hapusnya bentrok dengan ubahan dari HP yang sama, jadi drafnya tetap ada di server.
test('draf yang diubah lalu dihapus saat offline ikut terhapus di server', async ({ page, context }) => {
```

## Tes yang wajib ada

Buat `tests/js/in-flight.test.ts` dengan isi persis ini:

```ts
import { beforeEach, describe, expect, it } from 'vitest';
import { saveCustomer } from '@/lib/catalog-save';
import { LocalDatabase } from '@/lib/db';
import { enqueue, SyncEngine, type Http, type PullResponse, type PushResult } from '@/lib/sync';
import { emptyForm, emptyRow, type FormState } from '@/lib/transaction-form';
import { formFromTransaction } from '@/lib/transaction-load';
import { saveLocal } from '@/lib/transaction-save';

// Tugas 70: operasi yang sudah dikirim tidak diubah lagi; ubahan berikutnya menjadi operasi susulan.

type Payload = Record<string, any>;
type Op = { id: string; type: string; payload: Payload };

let db: LocalDatabase;
let counter = 0;

beforeEach(async () => {
    db = new LocalDatabase(`tes-susulan-${++counter}`);
    await db.open();
    await db.products.put({ uuid: 'gula', id: 1, name: 'GULA', unit: 'kg', code: null, status: 'active', tags: [], version: 1, created_at: null });
});

/** Server tiruan dengan aturan SyncService::push: jawaban disimpan per id operasi, dan base_version harus cocok. */
function fakeServer() {
    const rows = new Map<string, Payload>();
    const answered = new Map<string, PushResult>();
    const batches: string[][] = [];
    let hook: (() => Promise<void> | void) | null = null;
    let reject: string | null = null;

    function apply(op: Op): PushResult {
        const entity = op.type.startsWith('customer') ? 'customers' : 'transactions';
        const current = rows.get(op.payload.uuid);

        if (reject !== null) {
            const message = reject;
            reject = null;

            return { id: op.id, status: 'rejected', message };
        }

        if (op.type.endsWith('.create') ? current : !current) {
            return op.type === 'transaction.delete_draft' ? { id: op.id, status: 'applied', entity, record: null, deleted: op.payload.uuid } : { id: op.id, status: 'rejected', message: 'uuid salah' };
        }

        if (current && op.payload.base_version !== current.version) {
            return { id: op.id, status: 'conflict', entity, record: current, message: 'Sudah diubah dari perangkat lain.' };
        }

        if (op.type === 'transaction.delete_draft') {
            rows.delete(op.payload.uuid);

            return { id: op.id, status: 'applied', entity, record: null, deleted: op.payload.uuid };
        }

        // Transaksi baru di server sungguhan langsung berversi 2.
        const record = { ...current, ...op.payload, ...op.payload.data, data: undefined, id: 7, number: 'TRX-7', version: (current?.version ?? 1) + 1 };
        rows.set(op.payload.uuid, record);

        return { id: op.id, status: 'applied', entity, record };
    }

    const http: Http = {
        async get<T>() {
            return { cursor: 'c', full: false, products: [], product_prices: [], customers: [], customer_prices: [], transactions: [], deleted: [] } satisfies PullResponse as T;
        },
        async post<T>(_url: string, body: unknown) {
            const operations = (body as { operations: Op[] }).operations;
            batches.push(operations.map((op) => op.type));
            const results = operations.map((op) => {
                if (!answered.has(op.id)) {
                    answered.set(op.id, apply(op));
                }

                return answered.get(op.id)!;
            });
            const run = hook;
            hook = null;
            await run?.();

            return { results } as T;
        },
    };

    return { http, rows, batches, duringNextPush: (run: () => Promise<void> | void) => (hook = run), rejectNext: (message: string) => (reject = message) };
}

const lost = () => {
    throw new Error('Tidak ada koneksi ke server.');
};
const draft = (patch: Partial<FormState> = {}): FormState => ({
    ...emptyForm(),
    items: [{ ...emptyRow(), mode: 'existing', product_uuid: 'gula', name: 'GULA', unit: 'kg', unit_price: '18.000' }],
    ...patch,
});
const reopen = async (uuid: string, note: string) => ({ ...(await formFromTransaction(db, (await db.transactions.get(uuid))!)), note });
const customer = { name: 'sari', phone: '', address: '', sale_type: 'retail', note: '' };

describe('transaksi', () => {
    it('diubah saat pembuatannya sedang dikirim: menjadi ubahan susulan, tanpa konflik', async () => {
        const server = fakeServer();
        const engine = new SyncEngine(db, server.http);
        const state = draft();
        await saveLocal(db, state, 'draft');
        server.duringNextPush(async () => void (await saveLocal(db, await reopen(state.uuid, 'kedua'), 'draft')));
        await engine.syncNow();

        expect(server.batches).toEqual([['transaction.create'], ['transaction.update']]);
        expect(server.rows.get(state.uuid)).toMatchObject({ note: 'kedua', version: 3 });
        expect(await db.transactions.get(state.uuid)).toMatchObject({ note: 'kedua', number: 'TRX-7', version: 3 });
        expect([await db.outbox.count(), await db.problems.count()]).toEqual([0, 0]);
    });

    it('jawaban hilang, lalu diubah dua kali: satu ubahan susulan dengan isian terakhir', async () => {
        const server = fakeServer();
        const engine = new SyncEngine(db, server.http);
        const state = draft();
        await saveLocal(db, state, 'draft');
        server.duringNextPush(lost);
        await engine.syncNow();
        await saveLocal(db, await reopen(state.uuid, 'kedua'), 'draft');
        await saveLocal(db, await reopen(state.uuid, 'ketiga'), 'draft');
        await engine.syncNow();

        expect(server.batches).toEqual([['transaction.create'], ['transaction.create'], ['transaction.update']]);
        expect(server.rows.get(state.uuid)?.note).toBe('ketiga');
        expect(await db.problems.count()).toBe(0);
    });

    it('draf dihapus setelah jawaban pembuatannya hilang: ikut terhapus di server dan tidak muncul lagi di HP', async () => {
        const server = fakeServer();
        const engine = new SyncEngine(db, server.http);
        const state = draft();
        await saveLocal(db, state, 'draft');
        server.duringNextPush(lost);
        await engine.syncNow();
        await enqueue(db, 'transaction.delete_draft', state.uuid, { uuid: state.uuid, base_version: 1 });
        await db.transactions.delete(state.uuid);
        await engine.syncNow();

        expect(server.rows.size).toBe(0);
        expect([await db.transactions.count(), await db.outbox.count(), await db.problems.count()]).toEqual([0, 0, 0]);
    });

    it('pembuatan ditolak padahal isiannya sudah diperbaiki: susulannya dikirim sebagai pembuatan', async () => {
        const server = fakeServer();
        const state = draft();
        await saveLocal(db, state, 'draft');
        server.rejectNext('Jumlah salah.');
        server.duringNextPush(async () => void (await saveLocal(db, await reopen(state.uuid, 'benar'), 'draft')));
        await new SyncEngine(db, server.http).syncNow();

        expect(server.batches).toEqual([['transaction.create'], ['transaction.create']]);
        expect(server.rows.get(state.uuid)?.note).toBe('benar');
        expect(await db.problems.count()).toBe(0);
    });

    it('form dibuka sebelum sinkron dan disimpan sesudahnya: bukan pembuatan kedua dan bukan konflik', async () => {
        const server = fakeServer();
        const engine = new SyncEngine(db, server.http);
        const state = draft();
        await saveLocal(db, state, 'draft');
        const open = await reopen(state.uuid, 'kedua');
        await engine.syncNow();
        await saveLocal(db, open, 'draft');
        await engine.syncNow();

        expect(server.rows.get(state.uuid)).toMatchObject({ note: 'kedua', version: 3 });
        expect(await db.problems.count()).toBe(0);
    });

    it('perubahan dari perangkat lain tetap konflik: yang pertama sinkron menang', async () => {
        const server = fakeServer();
        const engine = new SyncEngine(db, server.http);
        const state = draft();
        await saveLocal(db, state, 'draft');
        const open = await reopen(state.uuid, 'dari HP ini');
        await engine.syncNow();
        server.rows.set(state.uuid, { ...server.rows.get(state.uuid), note: 'dari laptop', version: 3 });
        await saveLocal(db, open, 'draft');
        await engine.syncNow();

        expect(server.rows.get(state.uuid)?.note).toBe('dari laptop');
        expect((await db.transactions.get(state.uuid))?.note).toBe('dari laptop');
        expect((await db.problems.toArray()).map((row) => row.status)).toEqual(['conflict']);
    });

    it('ubahan dikirim lalu diubah lagi, keduanya kalah: hanya satu kartu perlu ditinjau', async () => {
        const server = fakeServer();
        const engine = new SyncEngine(db, server.http);
        const state = draft();
        await saveLocal(db, state, 'draft');
        await engine.syncNow();
        server.rows.set(state.uuid, { ...server.rows.get(state.uuid), note: 'dari laptop', version: 3 });
        await saveLocal(db, await reopen(state.uuid, 'satu'), 'draft');
        server.duringNextPush(async () => void (await saveLocal(db, await reopen(state.uuid, 'dua'), 'draft')));
        await engine.syncNow();

        const problems = await db.problems.toArray();
        expect(problems).toHaveLength(1);
        expect((problems[0].payload.data as Payload).note).toBe('dua');
        expect((await db.transactions.get(state.uuid))?.note).toBe('dari laptop');
    });
});

describe('hapus draf', () => {
    it('ubahan yang belum terkirim dibuang, dan hapusnya memakai base_version ubahan itu', async () => {
        await enqueue(db, 'transaction.update', 't1', { uuid: 't1', base_version: 2 });
        await enqueue(db, 'transaction.delete_draft', 't1', { uuid: 't1', base_version: 5 });

        expect((await db.outbox.toArray()).map((op) => [op.type, op.payload.base_version])).toEqual([['transaction.delete_draft', 2]]);
    });
});

describe('pelanggan', () => {
    it('form dibuka sebelum sinkron dan disimpan sesudahnya', async () => {
        const server = fakeServer();
        const engine = new SyncEngine(db, server.http);
        const { uuid } = await saveCustomer(db, customer, null);
        const open = (await db.customers.get(uuid))!;
        await engine.syncNow();
        await saveCustomer(db, { ...customer, name: 'bu sari' }, open);
        await engine.syncNow();

        expect(server.batches).toEqual([['customer.create'], ['customer.update']]);
        expect(server.rows.get(uuid)?.name).toBe('bu sari');
        expect(await db.problems.count()).toBe(0);
    });
});
```

## Pemeriksaan manual

1. Buat satu draf saat online. Matikan internet, buka mode offline, ubah jumlah draf itu, simpan, lalu hapus drafnya.
2. Nyalakan internet dan ketuk status sinkron. Draf hilang dari daftar transaksi dan "Perlu ditinjau" kosong.

Tulis hasilnya di laporan apa adanya, atau "tidak diperiksa".

## Kriteria selesai

- [ ] `npm run typecheck` berhasil.
- [ ] `npm run test:unit` lulus semua: 128 tes (bertambah 9), tanpa "expected fail".
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua: 377 tes.
- [ ] `npm run test:e2e` lulus semua: 85 tes (bertambah 1). Tes BUG 7 masih bertanda ✘ tetapi dihitung lulus.

## Jangan lakukan

- Jangan mengubah id operasi atau isian operasi yang sudah `sent`.
- Jangan menghapus tanda `sent` setelah kiriman gagal. Perangkat tidak tahu apakah server sudah menyimpannya.
- Jangan mengirim ulang operasi yang kalah konflik secara otomatis (tugas 58), dan jangan mengambil `base_version` dari data lokal terbaru. Keduanya akan menimpa perubahan perangkat lain.
- Jangan mengubah `db.version(1)`.
