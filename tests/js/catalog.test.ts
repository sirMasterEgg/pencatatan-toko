import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { addProductPrice, normalizeTags, saveCustomer, saveProduct, setCustomerPrice } from '@/lib/catalog-save';
import { LocalDatabase } from '@/lib/db';
import { applyPushResults } from '@/lib/sync';

// Tugas 57: barang, pelanggan, dan harga dicatat di perangkat.

let db: LocalDatabase;
let counter = 0;
const units = ['pcs', 'kg'];
const product = {
    name: 'teh  botol',
    unit: 'pcs',
    tags: ['Minuman', 'minuman', ' '],
    code: '',
    sell_price: '5.000',
    cost_price: '',
    status: 'active',
};

beforeEach(async () => {
    db = new LocalDatabase(`tes-katalog-${++counter}`);
    await db.open();
});

describe('barang', () => {
    it('tag dirapikan seperti ProductService::normalizeTags', () => {
        expect(normalizeTags(['  Sembako ', 'sembako', '', 'Dapur'])).toEqual(['Sembako', 'Dapur']);
    });

    it('tambah barang: huruf besar, harga awal lokal, dan operasi product.create', async () => {
        const now = new Date('2026-12-17T08:00:00Z');
        const { errors, uuid } = await saveProduct(db, product, units, null, now);

        expect(errors).toEqual({});
        expect(await db.products.get(uuid)).toMatchObject({
            name: 'TEH BOTOL',
            status: 'active',
            tags: ['Minuman'],
            id: null,
        });
        expect(await db.productPrices.get(`l:p:${uuid}`)).toMatchObject({
            sell_price: 5000,
            effective_from: now.toISOString(),
        });
        const [op] = await db.outbox.toArray();
        expect(op).toMatchObject({ type: 'product.create', entity_uuid: uuid });
        expect(op.payload).toMatchObject({
            uuid,
            name: 'teh  botol',
            unit: 'pcs',
            sell_price: '5.000',
            effective_from: now.toISOString(),
        });
    });

    it('validasi: wajib diisi, nama dan satuan kembar, kode kembar, terlalu banyak tag', async () => {
        await saveProduct(db, { ...product, code: 'TB1' }, units, null);

        const { errors } = await saveProduct(
            db,
            { ...product, name: 'TEH BOTOL', code: 'TB1', tags: Array.from({ length: 11 }, (_, i) => `t${i}`) },
            units,
            null,
        );
        expect(errors).toEqual({
            name: 'Barang dengan nama dan satuan ini sudah ada.',
            code: 'Kode sudah dipakai.',
            tags: 'Tag paling banyak 10.',
        });

        const empty = await saveProduct(db, { ...product, name: '', unit: '', sell_price: '' }, units, null);
        expect(empty.errors).toEqual({
            name: 'Kolom nama wajib diisi.',
            unit: 'Kolom satuan wajib diisi.',
            sell_price: 'Kolom harga jual wajib diisi.',
        });
    });

    it('ubah barang: base_version dari data lokal, satuan terkunci jika dipakai transaksi', async () => {
        const { uuid } = await saveProduct(db, product, units, null);
        await db.outbox.clear();
        await db.products.update(uuid, { id: 3, version: 4 });
        const current = (await db.products.get(uuid))!;

        await saveProduct(db, { ...product, name: 'teh', status: 'inactive' }, units, current);
        const [op] = await db.outbox.toArray();
        expect(op.payload).toMatchObject({ uuid, base_version: 4, name: 'teh', status: 'inactive' });
        expect((await db.products.get(uuid))?.status).toBe('inactive');

        await db.transactions.put({
            uuid: 't',
            id: 1,
            number: 'X',
            transacted_at: '2026-12-01T00:00:00Z',
            customer_uuid: null,
            sale_type: 'retail',
            status: 'confirmed',
            payment_status: 'paid',
            total: 1,
            paid_amount: 1,
            note: null,
            input_source: 'form',
            archived: false,
            version: 1,
            items: [
                {
                    product_uuid: uuid,
                    quantity: 1,
                    unit: 'pcs',
                    unit_price: 1,
                    list_price: 1,
                    customer_price: null,
                    discount: 0,
                    subtotal: 1,
                },
            ],
        });
        const { errors } = await saveProduct(db, { ...product, unit: 'kg' }, units, (await db.products.get(uuid))!);
        expect(errors.unit).toBe('Satuan tidak bisa diubah karena barang sudah dipakai di transaksi.');
    });

    it('harga baru lokal diganti baris server setelah tersinkron; harga awal barang baru dibuang', async () => {
        const { uuid } = await saveProduct(db, product, units, null);
        await addProductPrice(db, uuid, { sell_price: '6.000', cost_price: '', note: 'naik' });
        const [create, price] = await db.outbox.orderBy('seq').toArray();
        expect(await db.productPrices.get(`l:${price.id}`)).toMatchObject({ sell_price: 6000, note: 'naik' });

        await applyPushResults(
            db,
            [create, price],
            [
                {
                    id: create.id,
                    status: 'applied',
                    entity: 'products',
                    record: {
                        uuid,
                        id: 9,
                        name: 'TEH BOTOL',
                        unit: 'pcs',
                        code: null,
                        status: 'active',
                        tags: [],
                        version: 2,
                        created_at: null,
                    },
                },
                {
                    id: price.id,
                    status: 'applied',
                    entity: 'product_prices',
                    record: {
                        id: 31,
                        product_uuid: uuid,
                        sell_price: 6000,
                        cost_price: null,
                        effective_from: 'x',
                        note: 'naik',
                    },
                },
            ],
        );

        expect(await db.productPrices.toCollection().primaryKeys()).toEqual(['s:31']);
    });
});

describe('pelanggan', () => {
    it('tambah dan ubah pelanggan; nomor HP unik setelah dinormalkan', async () => {
        const { errors, uuid } = await saveCustomer(
            db,
            { name: 'bu sari', phone: '0812-1', address: 'jl. a', sale_type: 'wholesale', note: '' },
            null,
        );
        expect(errors).toEqual({});
        expect(await db.customers.get(uuid)).toMatchObject({
            name: 'BU SARI',
            phone: '628121',
            address: 'JL. A',
            sale_type: 'wholesale',
        });

        const dup = await saveCustomer(
            db,
            { name: 'lain', phone: '62 8121', address: '', sale_type: 'retail', note: '' },
            null,
        );
        expect(dup.errors).toEqual({ phone: 'Nomor HP ini sudah dipakai pelanggan lain.' });

        await db.outbox.clear();
        await db.customers.update(uuid, { id: 5, version: 7 });
        await saveCustomer(
            db,
            { name: 'bu sari', phone: '0812-1', address: '', sale_type: 'retail', note: 'baru' },
            (await db.customers.get(uuid))!,
        );
        const [op] = await db.outbox.toArray();
        expect(op).toMatchObject({ type: 'customer.update' });
        expect(op.payload).toMatchObject({ base_version: 7, note: 'baru' });
    });

    it('harga khusus dan hentikan', async () => {
        await setCustomerPrice(db, 'c1', 'p1', { sell_price: '9.000', note: '' });
        await setCustomerPrice(db, 'c1', 'p1', { sell_price: null, note: '' });

        const ops = await db.outbox.orderBy('seq').toArray();
        expect(ops.map((op) => op.type)).toEqual(['customer_price.set', 'customer_price.stop']);
        expect(ops[0].payload).toMatchObject({ customer_uuid: 'c1', product_uuid: 'p1', sell_price: 9000 });
        const rows = await db.customerPrices.toArray();
        expect(rows.map((row) => row.sell_price).sort()).toEqual([9000, null].sort());
        expect(await setCustomerPrice(db, 'c1', 'p1', { sell_price: '', note: '' })).toEqual({
            sell_price: 'Kolom harga pelanggan wajib diisi.',
        });
    });
});
