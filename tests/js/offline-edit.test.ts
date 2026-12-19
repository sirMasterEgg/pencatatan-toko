import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { saveCustomer, saveProduct } from '@/lib/catalog-save';
import { LocalDatabase } from '@/lib/db';
import { enqueue, SyncEngine, type Http, type PullResponse, type PushResult } from '@/lib/sync';
import { emptyForm, emptyRow, type FormRow, type FormState } from '@/lib/transaction-form';
import { formFromTransaction } from '@/lib/transaction-load';
import { saveLocal } from '@/lib/transaction-save';
import { sendOrder } from '@/lib/unsent';

// Perubahan beruntun di perangkat sebelum operasi pertamanya selesai terkirim.
// Semuanya pernah gagal dan diperbaiki di tugas 69 dan 70.

type Payload = Record<string, any>;
type Op = { id: string; type: string; payload: Payload };

let db: LocalDatabase;
let counter = 0;

beforeEach(async () => {
    db = new LocalDatabase(`tes-ubah-offline-${++counter}`);
    await db.open();
});

const row = (patch: Partial<FormRow>): FormRow => ({
    ...emptyRow(),
    mode: 'existing',
    product_uuid: 'gula',
    name: 'GULA',
    unit: 'kg',
    list_price: 18000,
    unit_price: '18.000',
    ...patch,
});
const form = (patch: Partial<FormState> = {}): FormState => ({ ...emptyForm(), ...patch });
const productInput = {
    name: 'teh',
    unit: 'pcs',
    tags: [],
    code: '',
    sell_price: '5.000',
    cost_price: '',
    status: 'active',
};
const customerInput = { name: 'bu sari', phone: '0812-1', address: '', sale_type: 'retail', note: '' };
const ops = async () => (await db.outbox.orderBy('seq').toArray()) as unknown as Op[];
const reopen = async (uuid: string) => formFromTransaction(db, (await db.transactions.get(uuid))!);

/** Server tiruan yang, seperti SyncService::push, menyimpan jawaban per id operasi dan tidak memproses id yang sama dua kali. */
function fakeServer() {
    const customers = new Map<string, Payload>();
    const answered = new Map<string, PushResult>();
    let intercept: (() => Promise<void> | void) | null = null;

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
            const results = (body as { operations: Op[] }).operations.map((op) => {
                if (!answered.has(op.id)) {
                    const record = {
                        ...op.payload,
                        id: 1,
                        version: ((customers.get(op.payload.uuid)?.version as number) ?? 0) + 1,
                    };
                    customers.set(op.payload.uuid, record);
                    answered.set(op.id, { id: op.id, status: 'applied', entity: 'customers', record });
                }

                return answered.get(op.id)!;
            });
            const hook = intercept;
            intercept = null;
            await hook?.();

            return { results } as T;
        },
    };

    return { http, customers, onNextResponse: (hook: () => Promise<void> | void) => (intercept = hook) };
}

describe('transaksi offline diubah sebelum terkirim', () => {
    it('transaksi dengan barang dan pelanggan lama: isian terbaru yang terkirim, satu operasi', async () => {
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
        const state = form({ items: [row({}), emptyRow()] });
        await saveLocal(db, state, 'confirmed');

        const edited = await reopen(state.uuid);
        edited.items[0].quantity = '3';
        await saveLocal(db, edited, 'confirmed');

        const sent = await ops();
        expect(sent).toHaveLength(1);
        expect(sent[0].type).toBe('transaction.create');
        expect(sent[0].payload.data.items[0]).toMatchObject({ product_uuid: 'gula', quantity: '3' });
    });

    it('barang baru dari nota itu tetap ikut dikirim setelah nota diubah', async () => {
        const state = form({
            items: [
                row({
                    mode: 'new',
                    product_uuid: 'p-baru',
                    name: 'KOPI',
                    unit: 'pak',
                    list_price: null,
                    unit_price: '2.000',
                }),
                emptyRow(),
            ],
        });
        await saveLocal(db, state, 'confirmed');

        const edited = await reopen(state.uuid);
        edited.items[0].quantity = '3';
        await saveLocal(db, edited, 'confirmed');

        // Nama dan satuan barang baru harus ada di salah satu operasi. Kalau tidak, server menjawab "Barang tidak ditemukan."
        const sent = await ops();
        expect(
            sent.some(
                (op) =>
                    op.payload.uuid === 'p-baru' ||
                    op.payload.data?.items.some((item: Payload) => item.new_product?.uuid === 'p-baru'),
            ),
        ).toBe(true);
    });

    it('pelanggan baru dari nota itu tetap ikut dikirim setelah nota diubah', async () => {
        const state = form({
            customerMode: 'new',
            customerUuid: 'c-baru',
            customerName: 'Bu Sari',
            items: [row({}), emptyRow()],
        });
        await saveLocal(db, state, 'confirmed');
        await saveLocal(db, { ...(await reopen(state.uuid)), note: 'ubah' }, 'confirmed');

        // Tanpa nama, server menjawab "Pelanggan tidak ditemukan."
        const sent = await ops();
        expect(
            sent.some((op) => (op.payload.uuid === 'c-baru' && op.payload.name) || op.payload.data?.customer?.name),
        ).toBe(true);
    });

    it('barang yang dibuat belakangan dikirim sebelum transaksi yang memakainya', async () => {
        const state = form({ items: [row({}), emptyRow()] });
        await saveLocal(db, state, 'draft');
        const { uuid } = await saveProduct(db, productInput, ['pcs'], null);

        const edited = await reopen(state.uuid);
        edited.items.splice(1, 0, row({ product_uuid: uuid, name: 'TEH', unit: 'pcs', unit_price: '5.000' }));
        await saveLocal(db, edited, 'draft');

        const types = sendOrder(await db.outbox.orderBy('seq').toArray()).map((op) => op.type);
        expect(types.indexOf('product.create')).toBeLessThan(types.indexOf('transaction.create'));
    });

    it('ubah lalu hapus draf yang sudah ada di server tidak boleh bentrok dengan dirinya sendiri', async () => {
        await enqueue(db, 'transaction.update', 't1', { uuid: 't1', status: 'draft', base_version: 2, data: {} });
        await enqueue(db, 'transaction.delete_draft', 't1', { uuid: 't1', base_version: 2 });

        // Server menaikkan versi setelah update, jadi delete dengan base_version 2 menjadi "conflict". Cukup hapusnya yang dikirim.
        expect((await ops()).map((op) => op.type)).toEqual(['transaction.delete_draft']);
    });
});

describe('ubahan saat sinkron sedang berjalan', () => {
    it('ubahan yang dibuat selama permintaan berjalan tetap terkirim', async () => {
        const server = fakeServer();
        const engine = new SyncEngine(db, server.http);
        const { uuid } = await saveCustomer(db, customerInput, null);
        server.onNextResponse(async () => {
            await saveCustomer(db, { ...customerInput, name: 'bu sari baru' }, (await db.customers.get(uuid))!);
        });

        await engine.syncNow();
        await engine.syncNow();

        expect(server.customers.get(uuid)?.name).toBe('bu sari baru');
    });

    it('ubahan setelah jawaban server hilang di jalan tetap terkirim', async () => {
        const server = fakeServer();
        const engine = new SyncEngine(db, server.http);
        const { uuid } = await saveCustomer(db, customerInput, null);
        server.onNextResponse(() => {
            throw new Error('Tidak ada koneksi ke server.');
        });

        await engine.syncNow(); // server sudah menyimpan, tetapi jawabannya tidak sampai
        expect(await db.outbox.count()).toBe(1);
        await saveCustomer(db, { ...customerInput, name: 'bu sari baru' }, (await db.customers.get(uuid))!);
        await engine.syncNow();

        expect(server.customers.get(uuid)?.name).toBe('bu sari baru');
    });

    it('jawaban hilang di jalan tanpa ubahan: dikirim ulang dan tidak dobel', async () => {
        const server = fakeServer();
        const engine = new SyncEngine(db, server.http);
        const { uuid } = await saveCustomer(db, customerInput, null);
        server.onNextResponse(() => {
            throw new Error('Tidak ada koneksi ke server.');
        });

        await engine.syncNow();
        await engine.syncNow();

        expect(server.customers.size).toBe(1);
        expect(server.customers.get(uuid)?.version).toBe(1);
        expect(await db.outbox.count()).toBe(0);
        expect(engine.status.state).toBe('idle');
    });
});

describe('memperbaiki data baru yang ditolak server ("Perbaiki" di Perlu ditinjau)', () => {
    it('barang yang ditolak dikirim lagi sebagai barang baru', async () => {
        const { uuid } = await saveProduct(db, { ...productInput, code: 'A1' }, ['pcs'], null);
        await db.outbox.clear(); // ditolak server (kode sudah dipakai): operasinya pindah ke problems, barangnya tetap di HP
        await saveProduct(db, { ...productInput, code: 'A2' }, ['pcs'], (await db.products.get(uuid))!);

        expect((await ops()).map((op) => op.type)).toEqual(['product.create']);
    });

    it('pelanggan yang ditolak dikirim lagi sebagai pelanggan baru', async () => {
        const { uuid } = await saveCustomer(db, customerInput, null);
        await db.outbox.clear();
        await saveCustomer(db, { ...customerInput, phone: '0813-1' }, (await db.customers.get(uuid))!);

        expect((await ops()).map((op) => op.type)).toEqual(['customer.create']);
    });
});
