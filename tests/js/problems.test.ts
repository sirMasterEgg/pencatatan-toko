import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { LocalDatabase } from '@/lib/db';
import { describeProblem, discardRejected, dismissProblem } from '@/lib/problems';
import { enqueue } from '@/lib/sync';
import { formFromTransaction } from '@/lib/transaction-load';
import type { LocalTransaction, SyncProblem } from '@/types/local';

// Tugas 58: daftar "Perlu ditinjau".

let db: LocalDatabase;
let counter = 0;

beforeEach(async () => {
    db = new LocalDatabase(`tes-tinjau-${++counter}`);
    await db.open();
});

const problem = (extra: Partial<SyncProblem>): SyncProblem => ({
    op_id: 'op',
    type: 'transaction.update',
    status: 'conflict',
    message: 'Transaksi ini sudah diubah dari perangkat lain.',
    payload: { uuid: 't1' },
    created_at: '2026-12-17T10:00:00Z',
    ...extra,
});

const transaction = (extra: Partial<LocalTransaction> = {}): LocalTransaction => ({
    uuid: 't1',
    id: null,
    number: null,
    transacted_at: '2026-12-17T10:00:00Z',
    customer_uuid: null,
    sale_type: 'retail',
    status: 'confirmed',
    payment_status: 'paid',
    total: 0,
    paid_amount: 0,
    note: null,
    input_source: 'form',
    archived: false,
    version: 1,
    items: [],
    ...extra,
});

describe('ringkasan masalah', () => {
    it('konflik dan penolakan diberi judul dan status yang mudah dibaca', () => {
        const conflict = describeProblem({ ...problem({}), id: 1 });
        expect(conflict).toMatchObject({
            title: 'Ubah transaksi',
            status: 'Bentrok dengan perubahan lain',
            entity: 'transaction',
            entityUuid: 't1',
            rejectedCreate: false,
        });

        const rejected = describeProblem({
            ...problem({
                type: 'product.create',
                status: 'rejected',
                message: 'Kolom nama wajib diisi.',
                payload: { uuid: 'p1' },
                errors: { name: ['Kolom nama wajib diisi.'], unit: ['Kolom satuan wajib diisi.'] },
            }),
            id: 2,
        });
        expect(rejected).toMatchObject({
            title: 'Barang baru',
            status: 'Ditolak server',
            entity: 'product',
            entityUuid: 'p1',
            rejectedCreate: true,
            details: ['Kolom satuan wajib diisi.'],
        });

        const price = describeProblem({
            ...problem({
                type: 'customer_price.set',
                status: 'rejected',
                payload: { customer_uuid: 'c1', product_uuid: 'p1' },
            }),
            id: 3,
        });
        expect(price).toMatchObject({ entity: 'customer', entityUuid: 'c1', rejectedCreate: false });
    });
});

describe('tindakan', () => {
    it('tutup hanya menghapus catatan masalah', async () => {
        await db.transactions.put(transaction());
        const id = (await db.problems.add(problem({}))) as number;

        await dismissProblem(db, id);

        expect(await db.problems.count()).toBe(0);
        expect(await db.transactions.count()).toBe(1);
    });

    it('buang dari HP menghapus data yang ditolak beserta harga lokalnya', async () => {
        await db.products.put({
            uuid: 'p1',
            id: null,
            name: 'X',
            unit: 'pcs',
            code: null,
            status: 'active',
            tags: [],
            version: 1,
            created_at: null,
        });
        await db.productPrices.put({
            key: 'l:p:p1',
            id: null,
            product_uuid: 'p1',
            sell_price: 1,
            cost_price: null,
            effective_from: 'x',
            note: null,
        });
        const id = (await db.problems.add(
            problem({ type: 'product.create', status: 'rejected', payload: { uuid: 'p1' } }),
        )) as number;

        await discardRejected(db, describeProblem({ ...(await db.problems.get(id))!, id }));

        expect(await db.products.count()).toBe(0);
        expect(await db.productPrices.count()).toBe(0);
        expect(await db.problems.count()).toBe(0);
    });

    it('transaksi yang belum pernah diterima server dibuka ulang sebagai transaksi baru', async () => {
        const fresh = await formFromTransaction(db, transaction({ id: null }));
        expect(fresh.editing).toBe(false);

        const synced = await formFromTransaction(db, transaction({ id: 4, number: 'TRX-1' }));
        expect(synced.editing).toBe(true);
    });

    it('pembuatan ulang data yang sama mengganti operasi pembuatan yang belum terkirim', async () => {
        await enqueue(db, 'transaction.create', 't1', { uuid: 't1', note: 'lama' });
        await enqueue(db, 'transaction.create', 't1', { uuid: 't1', note: 'baru' });

        const ops = await db.outbox.toArray();
        expect(ops).toHaveLength(1);
        expect(ops[0].payload).toEqual({ uuid: 't1', note: 'baru' });
    });
});
