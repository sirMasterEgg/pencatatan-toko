import { beforeEach, describe, expect, it } from 'vite-plus/test';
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

const row = (patch: Partial<FormRow>): FormRow => ({
    ...emptyRow(),
    mode: 'existing',
    unit: 'pak',
    unit_price: '2.000',
    ...patch,
});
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
        await db.products.put({
            uuid: 'p-gula',
            id: 1,
            name: 'GULA',
            unit: 'kg',
            code: null,
            status: 'active',
            tags: [],
            version: 1,
            created_at: null,
        });
        const { uuid } = await saveProduct(
            db,
            {
                name: 'teh',
                unit: 'pcs',
                tags: ['Minuman'],
                code: '',
                sell_price: '5.000',
                cost_price: '',
                status: 'active',
            },
            ['pcs'],
            null,
        );
        await saveLocal(
            db,
            form({ items: [row({ product_uuid: 'p-gula' }), row({ product_uuid: uuid })] }),
            'confirmed',
        );

        const [, sale] = await queue();
        expect(items(sale).map((item) => item.product_uuid)).toEqual(['p-gula', uuid]);
    });

    it('input transaksi terlewat', async () => {
        await saveLocal(db, form({ items: [row(newProduct)] }), 'confirmed');
        await db.outbox.clear(); // nota itu ditolak: barangnya hanya ada di HP
        const state = {
            defaultPaymentStatus: 'paid' as const,
            rows: [
                newRow({ date: '2026-12-01', product_uuid: 'p-kopi', name: 'KOPI', unit: 'pak', unit_price: '2.000' }),
            ],
        };
        await submitBulk(db, { syncNow: async () => undefined }, state, [], false);

        const [sale] = await queue();
        expect(items(sale)[0].new_product).toMatchObject({ uuid: 'p-kopi', name: 'KOPI', unit: 'pak' });
    });

    it('creationQueued mengenali barang dan pelanggan baru di dalam isian transaksi', async () => {
        await saveLocal(
            db,
            form({ customerMode: 'new', customerUuid: 'c-sari', customerName: 'sari', items: [row(newProduct)] }),
            'confirmed',
        );

        expect(await creationQueued(db, 'p-kopi')).toBe(true);
        expect(await creationQueued(db, 'c-sari')).toBe(true);
        expect(await creationQueued(db, 'lain')).toBe(false);

        // Selama pembuatannya masih antre, mengubahnya dari halaman pelanggan tetap dikirim sebagai ubahan.
        await saveCustomer(
            db,
            { name: 'bu sari', phone: '', address: '', sale_type: 'retail', note: '' },
            (await db.customers.get('c-sari'))!,
        );
        expect((await queue()).map((op) => op.type)).toEqual(['transaction.create', 'customer.update']);
    });
});

describe('sendOrder', () => {
    const op = (seq: number, type: OutboxOperation['type'], entity_uuid: string, data?: unknown): OutboxOperation => ({
        seq,
        id: `op${seq}`,
        type,
        entity_uuid,
        payload: { uuid: entity_uuid, ...(data ? { data } : {}) },
        created_at: '',
    });

    it('hanya pembuatan yang dipakai transaksi sebelumnya yang didahulukan', () => {
        const sent = sendOrder([
            op(1, 'transaction.create', 't1', {
                customer: { uuid: 'c1' },
                items: [{ product_uuid: 'p1' }, { product_uuid: 'lama' }],
            }),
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
            get: async () => {
                throw new Error('selesai');
            },
            async post<T>(_url: string, body: unknown) {
                const operations = (body as { operations: { id: string; type: string }[] }).operations;
                order.push(...operations.map((row) => row.type));

                return { results: operations.map(({ id }) => ({ id, status: 'applied', record: null })) } as T;
            },
        };
        await db.outbox.bulkAdd([
            op(1, 'transaction.create', 't1', { items: [{ product_uuid: 'p1' }] }),
            op(2, 'product.create', 'p1'),
        ]);
        await new SyncEngine(db, http).syncNow();

        expect(order).toEqual(['product.create', 'transaction.create']);
        expect(await db.outbox.count()).toBe(0);
    });
});

describe('data yang ditolak', () => {
    const input = {
        name: 'teh',
        unit: 'pcs',
        tags: ['Minuman'],
        code: 'A1',
        sell_price: '5.000',
        cost_price: '4.000',
        status: 'active',
    };

    it('barang dikirim lagi lengkap dengan harganya, dan kartunya ditutup setelah diterima', async () => {
        const { uuid } = await saveProduct(db, input, ['pcs'], null);
        const [create] = await queue();
        await applyPushResults(
            db,
            [create],
            [
                {
                    id: create.id,
                    status: 'rejected',
                    message: 'kode sudah dipakai.',
                    errors: { code: ['kode sudah dipakai.'] },
                },
            ],
        );
        expect(await db.problems.count()).toBe(1);

        await saveProduct(
            db,
            { ...input, sell_price: '', cost_price: '', code: 'A2' },
            ['pcs'],
            (await db.products.get(uuid))!,
        );
        const [again] = await queue();
        expect(again).toMatchObject({
            type: 'product.create',
            payload: { uuid, code: 'A2', tags: ['Minuman'], sell_price: 5000, cost_price: 4000 },
        });
        expect(again.payload.effective_from).toBe(create.payload.effective_from);

        await applyPushResults(
            db,
            [again],
            [
                {
                    id: again.id,
                    status: 'applied',
                    entity: 'products',
                    record: { ...(await db.products.get(uuid)), id: 9 },
                },
            ],
        );
        expect(await db.problems.count()).toBe(0);
        expect(await db.products.get(uuid)).toMatchObject({ id: 9, code: 'A2' });
    });

    it('uuid yang dipetakan ke dirinya sendiri tidak menghapus barang dari HP', async () => {
        const { uuid } = await saveProduct(db, input, ['pcs'], null);
        const [create] = await queue();
        await applyPushResults(
            db,
            [create],
            [{ id: create.id, status: 'applied', aliases: { [uuid]: uuid }, record: null }],
        );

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
