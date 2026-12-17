# Tugas 53: Database Lokal (Dexie) dan Mesin Sinkron

Baca dulu: `00-aturan-umum.md`, lalu `00b-aturan-react-offline.md`
Prasyarat: tugas 01 sampai 52 selesai.

## Tujuan

Setiap perangkat menyimpan salinan data di database lokal browser (IndexedDB, lewat Dexie) dan menyinkronkannya dengan server memakai `/sync/push` dan `/sync/pull` dari tugas 51. Belum ada form yang menulis ke database lokal; itu tugas 55 sampai 57. Tugas ini membuat fondasinya:

| Bagian | Isi |
|---|---|
| Database lokal `catatan-toko` | Tabel `products`, `productPrices`, `customers`, `customerPrices`, `transactions`, `outbox` (perubahan yang menunggu dikirim), `problems` (konflik dan penolakan, untuk tugas 58), `meta` (cursor dan waktu sinkron terakhir) |
| `enqueue()` | Mencatat perubahan di outbox, dengan aturan penggabungan (lihat di bawah) |
| `SyncEngine.syncNow()` | Kirim outbox (paling banyak 100 per kiriman) lalu tarik perubahan. Panggilan bersamaan memakai proses yang sama |
| Kapan sinkron | Setiap kali halaman React setelah login dibuka, saat koneksi kembali, setiap 60 detik saat online, dan saat status sinkron di navbar diketuk |
| Status di navbar | "Tersinkron HH.MM", "Menyinkronkan...", "N menunggu dikirim", atau "Gagal sinkron" (pesan lengkap di tooltip) |
| Tes unit TypeScript | Vitest dengan IndexedDB tiruan: `npm run test:unit` |

### Aturan database lokal

1. Data dari server ditulis dengan `bulkPut` (menimpa). Data yang masih punya operasi di outbox **tidak** ditimpa, agar perubahan lokal yang belum terkirim tidak hilang.
2. Sinkron pertama (tanpa cursor) membuang salinan lama lalu mengisi semuanya, kecuali data yang masih punya operasi di outbox.
3. Harga dari server disimpan dengan kunci `s:<id>`. Harga yang dicatat di perangkat dan belum terkirim memakai kunci `l:<id operasi>`, lalu diganti `s:<id>` setelah server menerimanya.
4. Transaksi lunas atau dibatalkan yang lebih tua dari 90 hari, dan transaksi arsip, dibuang dari perangkat. Draf dan transaksi belum lunas selalu disimpan.
5. Hasil push `applied`: data server disimpan, operasi dibuang dari outbox. Jika ada `aliases` (barang atau pelanggan kembar), uuid perangkat diganti uuid server di semua tabel dan di outbox.
6. Hasil `conflict`: data server menggantikan data lokal, operasi pindah ke `problems`. Hasil `rejected`: data lokal dibiarkan, operasi pindah ke `problems`.
7. Gagal koneksi, sesi habis (401/419), atau galat server: outbox tidak disentuh, status menjadi "Gagal sinkron". Dicoba lagi nanti.

### Aturan penggabungan outbox

Agar perubahan berturut-turut dari perangkat yang sama tidak dianggap konflik oleh server:

| Operasi baru | Jika di outbox sudah ada | Hasil |
|---|---|---|
| `*.update` | `*.create` untuk data yang sama | Isian digabung ke operasi `create`; tidak ada operasi baru |
| `*.update` | `*.update` untuk data yang sama | Isian lama diganti, `base_version` lama dipertahankan |
| `transaction.delete_draft` | `transaction.create` untuk draf yang sama | Semua operasi draf itu dibuang; tidak ada yang dikirim |
| harga (`*.add_price`, `customer_price.*`) | apa pun | Selalu operasi baru |

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 44, navbar React | Brand, menu, Keluar | Ditambah status sinkron di kanan atas |
| 00, bagian 4, tes | PHPUnit dan Playwright | Ditambah Vitest untuk TypeScript (`tests/js/`) |

Tidak ada tes lama yang diubah.

## Yang dibuat

- `resources/js/types/local.ts`
- `resources/js/lib/db.ts`
- `resources/js/lib/sync.ts`
- `resources/js/lib/sync-engine.ts`
- `resources/js/hooks/use-live-query.ts`
- `resources/js/hooks/use-sync-status.ts`
- `resources/js/components/sync-status.tsx`
- `vitest.config.ts`
- `tests/js/sync.test.ts`
- `tests/e2e/sinkron-lokal.spec.js`

## Yang diubah

- `package.json`, `package-lock.json`
- `tsconfig.json`
- `resources/js/layouts/app-layout.tsx`
- `README.md` di akar proyek

## Langkah

### 1. Pasang paket

```bash
npm install dexie@^4.4
```

```bash
npm install -D vitest@^5.1 fake-indexeddb@^6.2
```

Tambahkan skrip `test:unit` di `package.json`, sehingga bagian `"scripts"` menjadi:

```json
    "scripts": {
        "build": "vite build",
        "dev": "vite",
        "test:e2e": "playwright test",
        "typecheck": "tsc --noEmit",
        "test:unit": "vitest run"
    },
```

Di `tsconfig.json`, ganti baris `"include"` menjadi:

```json
    "include": ["resources/js/**/*.ts", "resources/js/**/*.tsx", "tests/js/**/*.ts"]
```

### 2. Tipe dan database lokal

Buat `resources/js/types/local.ts`:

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
    payload: Record<string, unknown>;
    created_at: string;
};

export type MetaRow = { key: string; value: string | null };
```

Buat `resources/js/lib/db.ts`:

```ts
import Dexie, { type EntityTable } from 'dexie';
import type {
    LocalCustomer,
    LocalCustomerPrice,
    LocalProduct,
    LocalProductPrice,
    LocalTransaction,
    MetaRow,
    OutboxOperation,
    SyncProblem,
} from '@/types/local';

// Database lokal di browser (IndexedDB lewat Dexie, tugas 53). Nama database: "catatan-toko".
// Jika skema diubah di tugas berikutnya, tambah db.version(<n+1>) baru. Jangan mengubah versi yang sudah ada.
export class LocalDatabase extends Dexie {
    products!: EntityTable<LocalProduct, 'uuid'>;
    productPrices!: EntityTable<LocalProductPrice, 'key'>;
    customers!: EntityTable<LocalCustomer, 'uuid'>;
    customerPrices!: EntityTable<LocalCustomerPrice, 'key'>;
    transactions!: EntityTable<LocalTransaction, 'uuid'>;
    outbox!: EntityTable<OutboxOperation, 'seq'>;
    problems!: EntityTable<SyncProblem, 'id'>;
    meta!: EntityTable<MetaRow, 'key'>;

    constructor(name = 'catatan-toko') {
        super(name);

        this.version(1).stores({
            products: '&uuid, id, name, status',
            productPrices: '&key, product_uuid',
            customers: '&uuid, id, name, phone',
            customerPrices: '&key, customer_uuid, product_uuid',
            transactions: '&uuid, id, transacted_at, status',
            outbox: '++seq, &id, entity_uuid',
            problems: '++id, op_id',
            meta: '&key',
        });
    }
}

export const db = new LocalDatabase();

export async function getMeta(key: string): Promise<string | null> {
    return (await db.meta.get(key))?.value ?? null;
}

export async function setMeta(key: string, value: string | null): Promise<void> {
    await db.meta.put({ key, value });
}
```

### 3. Mesin sinkron

Buat `resources/js/lib/sync.ts`:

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
};

export type PushResult = {
    id: string;
    status: 'applied' | 'conflict' | 'rejected';
    entity?: 'transactions' | 'products' | 'customers' | 'product_prices' | 'customer_prices';
    record?: Record<string, unknown> | null;
    aliases?: Record<string, string>;
    deleted?: string;
    message?: string;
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

    /** Kirim semua outbox lalu ambil perubahan. Panggilan bersamaan memakai proses yang sama. */
    syncNow(): Promise<void> {
        this.running ??= this.run().finally(() => {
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

Buat `resources/js/lib/sync-engine.ts`:

```ts
import { db } from '@/lib/db';
import { SyncEngine } from '@/lib/sync';

// Satu mesin sinkron untuk seluruh aplikasi (tugas 53). Dimulai oleh AppLayout setelah pemilik masuk.
export const syncEngine = new SyncEngine(db);
```

### 4. Hook dan status di navbar

Buat `resources/js/hooks/use-live-query.ts`:

```ts
import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';

// Hasil query Dexie yang ikut berubah saat data lokal berubah (tugas 53).
// Selama query pertama belum selesai, nilainya `initial`.
export function useLiveQuery<T>(query: () => Promise<T>, deps: unknown[], initial: T): T {
    const [value, setValue] = useState<T>(initial);

    useEffect(() => {
        const subscription = liveQuery(query).subscribe({ next: setValue, error: () => undefined });

        return () => subscription.unsubscribe();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);

    return value;
}
```

Buat `resources/js/hooks/use-sync-status.ts`:

```ts
import { useSyncExternalStore } from 'react';
import { syncEngine } from '@/lib/sync-engine';

// Status sinkron terbaru (tugas 53): idle, syncing, atau error, beserta waktu sinkron terakhir.
export function useSyncStatus() {
    return useSyncExternalStore(
        (listener) => syncEngine.subscribe(listener),
        () => syncEngine.status,
    );
}
```

Buat `resources/js/components/sync-status.tsx`:

```tsx
import { RefreshCw } from 'lucide-react';
import { db } from '@/lib/db';
import { syncEngine } from '@/lib/sync-engine';
import { useLiveQuery } from '@/hooks/use-live-query';
import { useSyncStatus } from '@/hooks/use-sync-status';
import { cn } from '@/lib/utils';

function time(iso: string): string {
    return new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
}

// Tombol kecil di navbar (tugas 53): keadaan sinkron dan jumlah perubahan yang belum terkirim.
// Diketuk untuk sinkron sekarang.
export function SyncStatus() {
    const status = useSyncStatus();
    const pending = useLiveQuery(() => db.outbox.count(), [], 0);

    let text = 'Belum sinkron';
    if (status.state === 'syncing') {
        text = 'Menyinkronkan...';
    } else if (pending > 0) {
        text = `${pending} menunggu dikirim`;
    } else if (status.state === 'error') {
        text = 'Gagal sinkron';
    } else if (status.lastSyncAt) {
        text = `Tersinkron ${time(status.lastSyncAt)}`;
    }

    return (
        <button
            type="button"
            className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-primary-foreground/80 hover:text-primary-foreground"
            title={status.error ?? undefined}
            onClick={() => void syncEngine.syncNow()}
            data-sync-status={status.state}
        >
            <RefreshCw className={cn('size-3', status.state === 'syncing' && 'animate-spin')} />
            <span>{text}</span>
        </button>
    );
}
```

Ganti seluruh isi `resources/js/layouts/app-layout.tsx` dengan isi berikut. Yang berubah: import `useEffect`, `SyncStatus`, `syncEngine`; `useEffect` yang memanggil `syncEngine.start()`; dan `<SyncStatus />` sebelum tombol "Buka menu" (tombol itu kehilangan kelas `ml-auto`):

```tsx
import { Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState, type ReactNode } from 'react';
import { Menu } from 'lucide-react';
import { FlashMessages } from '@/components/flash-messages';
import { OfflineBanner } from '@/components/offline-banner';
import { SyncStatus } from '@/components/sync-status';
import { syncEngine } from '@/lib/sync-engine';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { SharedProps } from '@/types';

const menu = [
    { href: '/transactions', label: 'Transaksi' },
    { href: '/products', label: 'Barang' },
    { href: '/customers', label: 'Pelanggan' },
    { href: '/reports/daily', label: 'Laporan' },
];

// Tata letak halaman setelah masuk (tugas 44): navbar dan pesan flash.
// Kelas navbar, navbar-brand, dan id mainNav (dengan kelas show saat terbuka) sengaja dipertahankan
// sebagai penanda untuk tes e2e lama. Tailwind tidak memberi gaya apa pun pada kelas itu.
export default function AppLayout({ children }: { children: ReactNode }) {
    const { appName } = usePage<SharedProps>().props;
    const [open, setOpen] = useState(false);

    // Sinkron database lokal setiap kali halaman dibuka (tugas 53). Proses yang bersamaan digabung.
    useEffect(() => syncEngine.start(), []);

    return (
        <>
            <nav className="navbar bg-primary text-primary-foreground">
                <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-3 py-2">
                    <Link href="/" className="navbar-brand text-lg font-semibold">
                        {appName}
                    </Link>
                    <div className="ml-auto md:order-last">
                        <SyncStatus />
                    </div>
                    <button
                        type="button"
                        className="rounded-md border border-primary-foreground/30 p-1.5 md:hidden"
                        aria-controls="mainNav"
                        aria-expanded={open}
                        aria-label="Buka menu"
                        onClick={() => setOpen(!open)}
                    >
                        <Menu className="size-5" />
                    </button>
                    <div
                        id="mainNav"
                        className={cn(
                            'w-full flex-col gap-2 pb-2 md:flex md:w-auto md:flex-1 md:flex-row md:items-center md:pb-0',
                            open ? 'show flex' : 'hidden',
                        )}
                    >
                        <ul className="flex flex-col gap-1 md:flex-row md:gap-4">
                            {menu.map((item) => (
                                <li key={item.href}>
                                    <Link
                                        href={item.href}
                                        className="block py-1 text-primary-foreground/80 hover:text-primary-foreground"
                                        onClick={() => setOpen(false)}
                                    >
                                        {item.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="w-fit border-primary-foreground/40 bg-transparent text-primary-foreground md:ml-auto"
                            onClick={() => router.post('/logout')}
                        >
                            Keluar
                        </Button>
                    </div>
                </div>
            </nav>
            <OfflineBanner />
            <main className="mx-auto w-full max-w-5xl px-3 py-3">
                <FlashMessages />
                {children}
            </main>
        </>
    );
}
```

### 5. Vitest

Buat `vitest.config.ts` di akar proyek:

```ts
import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

// Tes unit TypeScript (sejak tugas 53): npm run test:unit. Berjalan di Node dengan IndexedDB tiruan (fake-indexeddb).
export default defineConfig({
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./resources/js', import.meta.url)),
        },
    },
    test: {
        include: ['tests/js/**/*.test.ts'],
        environment: 'node',
        setupFiles: ['fake-indexeddb/auto'],
    },
});
```

### 6. README proyek

Perbarui `README.md` di akar proyek: pada baris `Status`, ganti `Tugas 01 sampai 52` menjadi `Tugas 01 sampai 53`.

## Tes yang wajib ada

Buat `tests/js/sync.test.ts` dengan isi persis ini:

```ts
import { beforeEach, describe, expect, it } from 'vitest';
import { LocalDatabase } from '@/lib/db';
import { applyPull, applyPushResults, enqueue, SyncEngine, type Http, type PullResponse } from '@/lib/sync';
import type { LocalProduct, LocalTransaction } from '@/types/local';

// Tugas 53: mesin sinkron database lokal.

let db: LocalDatabase;
let counter = 0;

beforeEach(async () => {
    db = new LocalDatabase(`tes-${++counter}`);
    await db.open();
});

const product = (uuid: string, name: string, extra: Partial<LocalProduct> = {}): LocalProduct => ({
    uuid, id: 1, name, unit: 'kg', code: null, status: 'active', tags: [], version: 1, created_at: null, ...extra,
});

const transaction = (uuid: string, extra: Partial<LocalTransaction> = {}): LocalTransaction => ({
    uuid, id: 1, number: 'TRX-1', transacted_at: new Date().toISOString(), customer_uuid: null, sale_type: 'retail',
    status: 'confirmed', payment_status: 'paid', total: 1000, paid_amount: 1000, note: null, input_source: 'form',
    archived: false, version: 1, items: [], ...extra,
});

const pull = (extra: Partial<PullResponse>): PullResponse => ({
    cursor: '2026-12-17 10:00:00', full: false, products: [], product_prices: [], customers: [], customer_prices: [],
    transactions: [], deleted: [], ...extra,
});

describe('enqueue', () => {
    it('menggabung ubahan ke operasi pembuatan yang belum terkirim', async () => {
        await enqueue(db, 'product.create', 'p1', { uuid: 'p1', name: 'GULA' });
        await enqueue(db, 'product.update', 'p1', { uuid: 'p1', name: 'GULA PASIR', base_version: 1 });

        const ops = await db.outbox.toArray();
        expect(ops).toHaveLength(1);
        expect(ops[0].type).toBe('product.create');
        expect(ops[0].payload).toEqual({ uuid: 'p1', name: 'GULA PASIR' });
    });

    it('mengganti ubahan lama dan mempertahankan base_version pertama', async () => {
        await enqueue(db, 'customer.update', 'c1', { uuid: 'c1', name: 'A', base_version: 3 });
        await enqueue(db, 'customer.update', 'c1', { uuid: 'c1', name: 'B', base_version: 4 });

        const ops = await db.outbox.toArray();
        expect(ops).toHaveLength(1);
        expect(ops[0].payload).toEqual({ uuid: 'c1', name: 'B', base_version: 3 });
    });

    it('hapus draf yang belum terkirim membuang operasinya', async () => {
        await enqueue(db, 'transaction.create', 't1', { uuid: 't1', status: 'draft' });
        await enqueue(db, 'transaction.update', 't1', { uuid: 't1', status: 'draft', base_version: 1 });
        await enqueue(db, 'transaction.delete_draft', 't1', { uuid: 't1', base_version: 1 });

        expect(await db.outbox.count()).toBe(0);
    });

    it('harga tidak pernah digabung', async () => {
        await enqueue(db, 'product.add_price', 'p1', { product_uuid: 'p1', sell_price: 1 });
        await enqueue(db, 'product.add_price', 'p1', { product_uuid: 'p1', sell_price: 2 });

        expect(await db.outbox.count()).toBe(2);
    });
});

describe('applyPull', () => {
    it('menyimpan data dan tidak menimpa data yang masih punya perubahan belum terkirim', async () => {
        await db.products.put(product('p1', 'GULA LOKAL', { id: null }));
        await enqueue(db, 'product.create', 'p1', { uuid: 'p1' });

        await applyPull(db, pull({
            products: [product('p1', 'GULA SERVER'), product('p2', 'TEH')],
            product_prices: [{ id: 7, product_uuid: 'p2', sell_price: 5000, cost_price: null, effective_from: '2026-12-01T00:00:00+07:00', note: null }],
        }));

        expect((await db.products.get('p1'))?.name).toBe('GULA LOKAL');
        expect((await db.products.get('p2'))?.name).toBe('TEH');
        expect((await db.productPrices.get('s:7'))?.sell_price).toBe(5000);
    });

    it('sinkron penuh membuang salinan lama, data dihapus server ikut terhapus', async () => {
        await db.products.put(product('lama', 'LAMA'));
        await db.transactions.put(transaction('draf', { status: 'draft' }));

        await applyPull(db, pull({ full: true, products: [product('baru', 'BARU')] }));
        expect(await db.products.toCollection().primaryKeys()).toEqual(['baru']);

        await db.transactions.put(transaction('draf', { status: 'draft' }));
        await applyPull(db, pull({ deleted: [{ entity: 'transactions', uuid: 'draf' }] }));
        expect(await db.transactions.count()).toBe(0);
    });

    it('membuang transaksi lunas lebih dari 90 hari dan arsip, menyimpan yang belum lunas', async () => {
        const old = new Date(Date.now() - 120 * 86400_000).toISOString();

        await applyPull(db, pull({
            transactions: [
                transaction('lunas-lama', { transacted_at: old }),
                transaction('utang-lama', { transacted_at: old, payment_status: 'unpaid', paid_amount: 0 }),
                transaction('arsip', { status: 'cancelled', archived: true }),
                transaction('baru'),
            ],
        }));

        expect((await db.transactions.toCollection().primaryKeys()).sort()).toEqual(['baru', 'utang-lama']);
    });
});

describe('applyPushResults', () => {
    it('applied: data server disimpan dan uuid kembar diganti di semua tempat', async () => {
        await db.products.put(product('device-p', 'KOPI', { id: null }));
        await db.transactions.put(transaction('t1', {
            id: null, number: null,
            items: [{ product_uuid: 'device-p', quantity: 1, unit: 'kg', unit_price: 1, list_price: null, customer_price: null, discount: 0, subtotal: 1 }],
        }));
        await enqueue(db, 'transaction.create', 't1', { uuid: 't1' });
        await enqueue(db, 'product.add_price', 'device-p', { product_uuid: 'device-p', sell_price: 9 });
        const ops = await db.outbox.orderBy('seq').toArray();

        await applyPushResults(db, [ops[0]], [{
            id: ops[0].id, status: 'applied', entity: 'transactions',
            record: { ...transaction('t1', { id: 50, number: 'TRX-50', items: [{ product_uuid: 'server-p', quantity: 1, unit: 'kg', unit_price: 1, list_price: 1, customer_price: null, discount: 0, subtotal: 1 }] }) },
            aliases: { 'device-p': 'server-p' },
        }]);

        expect((await db.transactions.get('t1'))?.number).toBe('TRX-50');
        expect(await db.products.get('device-p')).toBeUndefined();
        const left = await db.outbox.toArray();
        expect(left).toHaveLength(1);
        expect(left[0].entity_uuid).toBe('server-p');
        expect(left[0].payload.product_uuid).toBe('server-p');
    });

    it('conflict: data server menggantikan data lokal dan masuk daftar masalah', async () => {
        await db.customers.put({ uuid: 'c1', id: 3, name: 'LOKAL', phone: null, address: null, note: null, sale_type: 'retail', version: 1 });
        await enqueue(db, 'customer.update', 'c1', { uuid: 'c1', name: 'LOKAL', base_version: 1 });
        const [op] = await db.outbox.toArray();

        await applyPushResults(db, [op], [{
            id: op.id, status: 'conflict', entity: 'customers', message: 'Pelanggan ini sudah diubah dari perangkat lain.',
            record: { uuid: 'c1', id: 3, name: 'SERVER', phone: null, address: null, note: null, sale_type: 'retail', version: 2 },
        }]);

        expect((await db.customers.get('c1'))?.name).toBe('SERVER');
        expect(await db.outbox.count()).toBe(0);
        const problems = await db.problems.toArray();
        expect(problems).toHaveLength(1);
        expect(problems[0].status).toBe('conflict');
        expect(problems[0].payload.name).toBe('LOKAL');
    });

    it('harga yang tersinkron mengganti baris lokalnya', async () => {
        await enqueue(db, 'product.add_price', 'p1', { product_uuid: 'p1', sell_price: 9 });
        const [op] = await db.outbox.toArray();
        await db.productPrices.put({ key: `l:${op.id}`, id: null, product_uuid: 'p1', sell_price: 9, cost_price: null, effective_from: 'x', note: null });

        await applyPushResults(db, [op], [{
            id: op.id, status: 'applied', entity: 'product_prices',
            record: { id: 12, product_uuid: 'p1', sell_price: 9, cost_price: null, effective_from: 'x', note: null },
        }]);

        expect(await db.productPrices.toCollection().primaryKeys()).toEqual(['s:12']);
    });
});

describe('SyncEngine', () => {
    it('mengirim outbox, lalu menarik perubahan dengan cursor', async () => {
        const calls: string[] = [];
        const http: Http = {
            async get<T>(url: string) {
                calls.push(`GET ${url}`);
                return pull({ cursor: `c${calls.length}`, products: [product('p9', 'SABUN')] }) as T;
            },
            async post<T>(url: string, body: unknown) {
                const ops = (body as { operations: { id: string }[] }).operations;
                calls.push(`POST ${url} ${ops.length}`);
                return { results: ops.map((op) => ({ id: op.id, status: 'applied', record: null })) } as T;
            },
        };
        const engine = new SyncEngine(db, http);
        await enqueue(db, 'customer.create', 'c1', { uuid: 'c1' });

        await engine.syncNow();
        await engine.syncNow();

        expect(calls).toEqual(['POST /sync/push 1', 'GET /sync/pull', 'GET /sync/pull?since=c2']);
        expect(engine.status.state).toBe('idle');
        expect(engine.status.lastSyncAt).not.toBeNull();
        expect((await db.products.get('p9'))?.name).toBe('SABUN');
        expect(await db.outbox.count()).toBe(0);
    });

    it('gagal koneksi: outbox tetap ada dan status error', async () => {
        const http: Http = {
            get: async () => { throw new Error('Tidak ada koneksi ke server.'); },
            post: async () => { throw new Error('Tidak ada koneksi ke server.'); },
        };
        const engine = new SyncEngine(db, http);
        await enqueue(db, 'customer.create', 'c1', { uuid: 'c1' });

        await engine.syncNow();

        expect(engine.status).toMatchObject({ state: 'error', error: 'Tidak ada koneksi ke server.' });
        expect(await db.outbox.count()).toBe(1);
    });
});
```

Buat `tests/e2e/sinkron-lokal.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

// Tugas 53: database lokal di perangkat terisi lewat sinkron otomatis.
async function countLocal(page, store) {
    return page.evaluate(
        (name) =>
            new Promise((resolve, reject) => {
                const open = indexedDB.open('catatan-toko');
                open.onerror = () => reject(open.error);
                open.onsuccess = () => {
                    const request = open.result.transaction(name).objectStore(name).count();
                    request.onsuccess = () => resolve(request.result);
                };
            }),
        store,
    );
}

test('sinkron mengisi database lokal dan menampilkan status', async ({ page }) => {
    const suffix = Date.now();
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(`Lokal ${suffix}`);
    await page.getByLabel('Satuan').selectOption('pcs');
    await page.getByLabel('Harga jual').fill('2500');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);

    await expect(page.locator('[data-sync-status="idle"]')).toContainText(/Tersinkron \d{2}[.:]\d{2}/);
    await expect.poll(() => countLocal(page, 'products')).toBeGreaterThan(0);
    await expect.poll(() => countLocal(page, 'productPrices')).toBeGreaterThan(0);
    expect(await countLocal(page, 'outbox')).toBe(0);

    // Sinkron berjalan di latar: tunggu sampai barang baru ada di database lokal.
    const hasProduct = () => page.evaluate(
        (name) =>
            new Promise((resolve) => {
                const open = indexedDB.open('catatan-toko');
                open.onsuccess = () => {
                    const request = open.result.transaction('products').objectStore('products').getAll();
                    request.onsuccess = () => resolve(request.result.some((row) => row.name === name));
                };
            }),
        `LOKAL ${suffix}`,
    );
    await expect.poll(hasProduct).toBe(true);

    // Ketuk status untuk sinkron lagi.
    await page.locator('[data-sync-status]').click();
    await expect(page.locator('[data-sync-status="idle"]')).toBeVisible();
});

test('saat offline, sinkron gagal tanpa galat di halaman', async ({ page, context }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto('/');
    await expect(page.locator('[data-sync-status="idle"]')).toBeVisible();
    await context.setOffline(true);
    await page.locator('[data-sync-status]').click();
    await expect(page.locator('[data-sync-status="error"]')).toContainText('Gagal sinkron');
    await context.setOffline(false);

    expect(errors).toEqual([]);
});
```

## Kriteria selesai

- [ ] `npm run typecheck` berhasil.
- [ ] `npm run test:unit` lulus: 12 tes.
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua: 446 tes (tidak bertambah).
- [ ] `npm run test:e2e` lulus semua: 64 tes (bertambah 2).
- [ ] Di browser, setelah masuk: navbar menampilkan "Tersinkron HH.MM". Di DevTools > Application > IndexedDB ada database `catatan-toko` berisi barang dan pelanggan.
- [ ] `README.md` proyek sudah diperbarui.

Pada laporan selesai, tambahkan baris `Hasil npm run test:unit: <jumlah lulus dan gagal>`.

## Jangan lakukan

- Jangan memasang `dexie-react-hooks`, pustaka state, atau pustaka HTTP. Hook dan `fetch` di tugas ini sudah cukup.
- Jangan mengubah `db.version(1)` di tugas berikutnya. Perubahan skema memakai `db.version(2)` dan seterusnya.
- Jangan membuang outbox saat sinkron gagal.
- Jangan menimpa data lokal yang masih punya operasi di outbox.
- Jangan menghapus atau melemahkan tes.
