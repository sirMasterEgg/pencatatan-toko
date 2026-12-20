import { beforeEach, describe, expect, it } from 'vite-plus/test';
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
    await db.products.put({
        uuid: 'gula',
        id: 1,
        name: 'GULA',
        unit: 'kg',
        code: null,
        status: 'active',
        tags: [],
        version: 1,
        created_at: null,
    });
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
            return op.type === 'transaction.delete_draft'
                ? { id: op.id, status: 'applied', entity, record: null, deleted: op.payload.uuid }
                : { id: op.id, status: 'rejected', message: 'uuid salah' };
        }

        if (current && op.payload.base_version !== current.version) {
            return {
                id: op.id,
                status: 'conflict',
                entity,
                record: current,
                message: 'Sudah diubah dari perangkat lain.',
            };
        }

        if (op.type === 'transaction.delete_draft') {
            rows.delete(op.payload.uuid);

            return { id: op.id, status: 'applied', entity, record: null, deleted: op.payload.uuid };
        }

        // Transaksi baru di server sungguhan langsung berversi 2.
        const record = {
            ...current,
            ...op.payload,
            ...op.payload.data,
            data: undefined,
            id: 7,
            number: 'TRX-7',
            version: (current?.version ?? 1) + 1,
        };
        rows.set(op.payload.uuid, record);

        return { id: op.id, status: 'applied', entity, record };
    }

    const http: Http = {
        async get<T>() {
            return {
                cursor: 'c',
                full: false,
                products: [],
                product_prices: [],
                customers: [],
                customer_prices: [],
                transactions: [],
                deleted: [],
            } satisfies PullResponse as T;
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

    return {
        http,
        rows,
        batches,
        duringNextPush: (run: () => Promise<void> | void) => (hook = run),
        rejectNext: (message: string) => (reject = message),
    };
}

const lost = () => {
    throw new Error('Tidak ada koneksi ke server.');
};
const draft = (patch: Partial<FormState> = {}): FormState => ({
    ...emptyForm(),
    items: [{ ...emptyRow(), mode: 'existing', product_uuid: 'gula', name: 'GULA', unit: 'kg', unit_price: '18.000' }],
    ...patch,
});
const reopen = async (uuid: string, note: string) => ({
    ...(await formFromTransaction(db, (await db.transactions.get(uuid))!)),
    note,
});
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

        expect((await db.outbox.toArray()).map((op) => [op.type, op.payload.base_version])).toEqual([
            ['transaction.delete_draft', 2],
        ]);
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
