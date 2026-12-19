// Sinkronisasi database lokal dengan server (tugas 53).
//
// - enqueue(): catat perubahan di outbox. Data lokal diubah oleh pemanggil (tugas 55-57).
// - SyncEngine.syncNow(): kirim outbox ke /sync/push, lalu ambil perubahan dari /sync/pull.
// - Selama sebuah data masih punya operasi di outbox, data server untuk uuid itu tidak menimpa data lokal.
// - Hasil "conflict" dan "rejected" dari server dipindah ke tabel problems untuk ditinjau (tugas 58).
import type { LocalDatabase } from '@/lib/db';
import { sendOrder } from '@/lib/unsent';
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
    id: string = newId(), // id operasi; harga lokal memakai kunci "l:<id operasi>" (tugas 57)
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

        // Data yang dibuat ulang sebelum pembuatannya terkirim (misalnya transaksi ditolak lalu diperbaiki, tugas 58):
        // isian operasi pembuatan yang lama diganti, agar server tidak menerima dua pembuatan dengan uuid yang sama.
        const sameCreate = pending.find((op) => op.type === type && type.endsWith('.create'));

        if (sameCreate) {
            await db.outbox.update(sameCreate.seq!, { payload });

            return;
        }

        const sameUpdate = pending.find((op) => op.type === type && type.endsWith('.update'));

        if (sameUpdate) {
            await db.outbox.update(sameUpdate.seq!, {
                payload: { ...sameUpdate.payload, ...payload, base_version: sameUpdate.payload.base_version },
            });

            return;
        }

        await db.outbox.add({ id, type, entity_uuid: entityUuid, payload, created_at: new Date().toISOString() });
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
        if (from === to) {
            continue; // Bukan barang kembar, hanya barang ini sendiri. Jangan dihapus dari HP.
        }

        // Harga awal barang baru dari perangkat (tugas 57) tidak dipakai: barang lama punya harganya sendiri.
        await db.productPrices.where('key').startsWith(`l:p:${from}`).delete();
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
            // Harga awal barang baru yang dicatat lokal (tugas 57) sudah ada di server.
            await db.productPrices.where('key').startsWith(`l:p:${op.entity_uuid}`).delete();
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
                // Data yang tadinya ditolak sudah diperbaiki dan diterima: kartunya di "Perlu ditinjau" ditutup (tugas 69).
                await db.problems.filter((row) => row.status === 'rejected' && row.type === op.type && op.type.endsWith('.create') && row.payload.uuid === op.payload.uuid).delete();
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
            const operations = sendOrder(await this.db.outbox.orderBy('seq').toArray()).slice(0, PUSH_BATCH);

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
