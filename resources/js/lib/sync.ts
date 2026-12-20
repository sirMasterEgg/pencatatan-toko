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

const CREATE_OF_UPDATE = Object.fromEntries(
    Object.entries(UPDATE_OF_CREATE).map(([update, create]) => [create, update]),
) as Partial<Record<OperationType, OperationType>>;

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
 * Catat satu perubahan di outbox. Agar konflik tidak muncul karena perubahan dari perangkat ini sendiri:
 * - Ubah data yang pembuatannya belum terkirim: isian digabung ke operasi pembuatan itu.
 * - Ubah data yang perubahannya belum terkirim: isian operasi lama diganti, base_version lama tetap dipakai.
 * - Hapus draf yang pembuatannya belum terkirim: operasi pembuatan dibuang, tidak ada yang dikirim.
 * - Hapus draf yang perubahannya belum terkirim: perubahan itu dibuang, cukup hapusnya yang dikirim (tugas 70).
 *
 * Operasi yang sudah pernah dikirim tidak diubah lagi (tugas 70). Server mengenali id-nya dan mengabaikan isian baru,
 * jadi perubahan berikutnya menjadi operasi susulan. base_version-nya dibetulkan saat jawaban operasi pertama datang.
 */
export async function enqueue(
    db: LocalDatabase,
    type: OperationType,
    entityUuid: string,
    payload: Record<string, unknown>,
    id: string = newId(), // id operasi; harga lokal memakai kunci "l:<id operasi>" (tugas 57)
): Promise<void> {
    await db.transaction('rw', db.outbox, async () => {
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

        const create = pending.find(
            (op) =>
                op.type === UPDATE_OF_CREATE[type] ||
                (type === 'transaction.delete_draft' && op.type === 'transaction.create'),
        );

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

        const update = pending.find((op) => op.type.endsWith('.update'));

        if (update && type === 'transaction.delete_draft') {
            await db.outbox.delete(update.seq!);
            payload = { ...payload, base_version: update.payload.base_version };
        } else if (update && update.type === type) {
            await db.outbox.update(update.seq!, {
                payload: { ...update.payload, ...payload, base_version: update.payload.base_version },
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

    await db.transaction(
        'rw',
        [db.products, db.productPrices, db.customers, db.customerPrices, db.transactions],
        async () => {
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
                } else if (row.entity === 'product_prices') {
                    // Harga terjadwal yang dibatalkan di server (tugas 79). uuid berisi id baris server.
                    await db.productPrices.delete(`s:${row.uuid}`);
                } else if (row.entity === 'customer_prices') {
                    await db.customerPrices.delete(`s:${row.uuid}`);
                }
            }

            await db.transactions.filter((row) => !pending.has(row.uuid) && oldAndSettled(row, now)).delete();
        },
    );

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
export async function applyPushResults(
    db: LocalDatabase,
    operations: OutboxOperation[],
    results: PushResult[],
): Promise<void> {
    const byId = new Map(operations.map((op) => [op.id, op]));

    await db.transaction(
        'rw',
        [db.products, db.productPrices, db.customers, db.customerPrices, db.transactions, db.outbox, db.problems],
        async () => {
            for (const result of results) {
                const op = byId.get(result.id);

                if (!op) {
                    continue;
                }

                await db.outbox.delete(op.seq!);

                if (result.status === 'applied') {
                    await applyAliases(db, result.aliases ?? {});

                    if (isContent(op) && result.record) {
                        rememberOwnVersion(
                            db,
                            String(result.record.uuid ?? op.entity_uuid),
                            Number(op.payload.base_version ?? 1),
                            Number(result.record.version),
                        );
                    }

                    const followUp =
                        isContent(op) && result.record
                            ? await followUpOf(db, String(result.record.uuid ?? op.entity_uuid))
                            : undefined;

                    if (followUp) {
                        await rebaseFollowUp(db, followUp, result);
                    } else {
                        await applyRecord(db, op, result);
                    }

                    // Data yang tadinya ditolak sudah diperbaiki dan diterima: kartunya di "Perlu ditinjau" ditutup (tugas 69).
                    await db.problems
                        .filter(
                            (row) =>
                                row.status === 'rejected' &&
                                row.type === op.type &&
                                op.type.endsWith('.create') &&
                                row.payload.uuid === op.payload.uuid,
                        )
                        .delete();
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
                                await db.outbox.update(followUp.seq!, {
                                    type: op.type,
                                    payload: { ...op.payload, ...rest },
                                });
                            }
                        }

                        continue;
                    }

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
        },
    );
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

            await this.db.outbox
                .where('seq')
                .anyOf(batch.map((op) => op.seq!))
                .modify({ sent: true });

            return batch;
        });
    }

    private async push(): Promise<void> {
        for (;;) {
            const operations = await this.nextBatch();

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
        const data = await this.http.get<PullResponse>(
            cursor ? `/sync/pull?since=${encodeURIComponent(cursor)}` : '/sync/pull',
        );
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
