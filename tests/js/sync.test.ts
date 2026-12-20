import { beforeEach, describe, expect, it } from 'vite-plus/test';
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
    uuid,
    id: 1,
    name,
    unit: 'kg',
    code: null,
    status: 'active',
    tags: [],
    version: 1,
    created_at: null,
    ...extra,
});

const transaction = (uuid: string, extra: Partial<LocalTransaction> = {}): LocalTransaction => ({
    uuid,
    id: 1,
    number: 'TRX-1',
    transacted_at: new Date().toISOString(),
    customer_uuid: null,
    sale_type: 'retail',
    status: 'confirmed',
    payment_status: 'paid',
    total: 1000,
    paid_amount: 1000,
    note: null,
    input_source: 'form',
    archived: false,
    version: 1,
    items: [],
    ...extra,
});

const pull = (extra: Partial<PullResponse>): PullResponse => ({
    cursor: '2026-12-17 10:00:00',
    full: false,
    products: [],
    product_prices: [],
    customers: [],
    customer_prices: [],
    transactions: [],
    deleted: [],
    ...extra,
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

        await applyPull(
            db,
            pull({
                products: [product('p1', 'GULA SERVER'), product('p2', 'TEH')],
                product_prices: [
                    {
                        id: 7,
                        product_uuid: 'p2',
                        sell_price: 5000,
                        cost_price: null,
                        effective_from: '2026-12-01T00:00:00+07:00',
                        note: null,
                    },
                ],
            }),
        );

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

    it('baris harga yang dihapus server ikut terhapus (tugas 79)', async () => {
        await db.productPrices.put({
            key: 's:7',
            id: 7,
            product_uuid: 'p',
            sell_price: 5000,
            cost_price: null,
            effective_from: '2027-01-01T08:00:00+07:00',
            note: null,
        });
        await db.productPrices.put({
            key: 's:8',
            id: 8,
            product_uuid: 'p',
            sell_price: 4000,
            cost_price: null,
            effective_from: '2026-12-01T08:00:00+07:00',
            note: null,
        });
        await db.customerPrices.put({
            key: 's:3',
            id: 3,
            customer_uuid: 'c',
            product_uuid: 'p',
            sell_price: 4500,
            effective_from: '2027-01-01T08:00:00+07:00',
            note: null,
        });

        await applyPull(
            db,
            pull({
                deleted: [
                    { entity: 'product_prices', uuid: '7' },
                    { entity: 'customer_prices', uuid: '3' },
                ],
            }),
        );

        expect(await db.productPrices.toCollection().primaryKeys()).toEqual(['s:8']);
        expect(await db.customerPrices.count()).toBe(0);
    });

    it('membuang transaksi lunas lebih dari 90 hari dan arsip, menyimpan yang belum lunas', async () => {
        const old = new Date(Date.now() - 120 * 86400_000).toISOString();

        await applyPull(
            db,
            pull({
                transactions: [
                    transaction('lunas-lama', { transacted_at: old }),
                    transaction('utang-lama', { transacted_at: old, payment_status: 'unpaid', paid_amount: 0 }),
                    transaction('arsip', { status: 'cancelled', archived: true }),
                    transaction('baru'),
                ],
            }),
        );

        expect((await db.transactions.toCollection().primaryKeys()).sort()).toEqual(['baru', 'utang-lama']);
    });
});

describe('applyPushResults', () => {
    it('applied: data server disimpan dan uuid kembar diganti di semua tempat', async () => {
        await db.products.put(product('device-p', 'KOPI', { id: null }));
        await db.transactions.put(
            transaction('t1', {
                id: null,
                number: null,
                items: [
                    {
                        product_uuid: 'device-p',
                        quantity: 1,
                        unit: 'kg',
                        unit_price: 1,
                        list_price: null,
                        customer_price: null,
                        discount: 0,
                        subtotal: 1,
                    },
                ],
            }),
        );
        await enqueue(db, 'transaction.create', 't1', { uuid: 't1' });
        await enqueue(db, 'product.add_price', 'device-p', { product_uuid: 'device-p', sell_price: 9 });
        const ops = await db.outbox.orderBy('seq').toArray();

        await applyPushResults(
            db,
            [ops[0]],
            [
                {
                    id: ops[0].id,
                    status: 'applied',
                    entity: 'transactions',
                    record: {
                        ...transaction('t1', {
                            id: 50,
                            number: 'TRX-50',
                            items: [
                                {
                                    product_uuid: 'server-p',
                                    quantity: 1,
                                    unit: 'kg',
                                    unit_price: 1,
                                    list_price: 1,
                                    customer_price: null,
                                    discount: 0,
                                    subtotal: 1,
                                },
                            ],
                        }),
                    },
                    aliases: { 'device-p': 'server-p' },
                },
            ],
        );

        expect((await db.transactions.get('t1'))?.number).toBe('TRX-50');
        expect(await db.products.get('device-p')).toBeUndefined();
        const left = await db.outbox.toArray();
        expect(left).toHaveLength(1);
        expect(left[0].entity_uuid).toBe('server-p');
        expect(left[0].payload.product_uuid).toBe('server-p');
    });

    it('conflict: data server menggantikan data lokal dan masuk daftar masalah', async () => {
        await db.customers.put({
            uuid: 'c1',
            id: 3,
            name: 'LOKAL',
            phone: null,
            address: null,
            note: null,
            sale_type: 'retail',
            version: 1,
        });
        await enqueue(db, 'customer.update', 'c1', { uuid: 'c1', name: 'LOKAL', base_version: 1 });
        const [op] = await db.outbox.toArray();

        await applyPushResults(
            db,
            [op],
            [
                {
                    id: op.id,
                    status: 'conflict',
                    entity: 'customers',
                    message: 'Pelanggan ini sudah diubah dari perangkat lain.',
                    record: {
                        uuid: 'c1',
                        id: 3,
                        name: 'SERVER',
                        phone: null,
                        address: null,
                        note: null,
                        sale_type: 'retail',
                        version: 2,
                    },
                },
            ],
        );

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
        await db.productPrices.put({
            key: `l:${op.id}`,
            id: null,
            product_uuid: 'p1',
            sell_price: 9,
            cost_price: null,
            effective_from: 'x',
            note: null,
        });

        await applyPushResults(
            db,
            [op],
            [
                {
                    id: op.id,
                    status: 'applied',
                    entity: 'product_prices',
                    record: {
                        id: 12,
                        product_uuid: 'p1',
                        sell_price: 9,
                        cost_price: null,
                        effective_from: 'x',
                        note: null,
                    },
                },
            ],
        );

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
            get: async () => {
                throw new Error('Tidak ada koneksi ke server.');
            },
            post: async () => {
                throw new Error('Tidak ada koneksi ke server.');
            },
        };
        const engine = new SyncEngine(db, http);
        await enqueue(db, 'customer.create', 'c1', { uuid: 'c1' });

        await engine.syncNow();

        expect(engine.status).toMatchObject({ state: 'error', error: 'Tidak ada koneksi ke server.' });
        expect(await db.outbox.count()).toBe(1);
    });
});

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
