import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { LocalDatabase } from '@/lib/db';
import { enqueue } from '@/lib/sync';
import {
    applyCustomerPrices,
    emptyForm,
    emptyRow,
    ensureTrailingRow,
    filledRows,
    needsPriceChoice,
    newCustomerFromSearch,
    operationData,
    remaining,
    rowSubtotal,
    total,
    validateForm,
    type FormRow,
    type FormState,
} from '@/lib/transaction-form';
import { formFromTransaction } from '@/lib/transaction-load';
import { saveLocal, submitTransaction, successMessage } from '@/lib/transaction-save';
import type { LocalTransaction } from '@/types/local';

// Tugas 55: logika form transaksi React. Menggantikan tes Livewire TransactionForm
// (TransactionFormTest, TransactionTimeTest, TransactionSaveAndNewTest, dan sebagian AutoRowTest,
// CustomerPriceTransactionTest, PartialPaymentTest, SaleTypeTest).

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
const form = (patch: Partial<FormState> = {}): FormState => ({
    ...emptyForm(new Date('2026-12-17T10:00:00')),
    ...patch,
});

describe('baris barang (tugas 38)', () => {
    it('form baru punya satu baris kosong; baris kosong baru muncul setelah mengetik', () => {
        const state = emptyForm();
        expect(state.items).toHaveLength(1);
        expect(ensureTrailingRow(state.items)).toHaveLength(1);

        const typed = [{ ...state.items[0], search: 'gu' }];
        expect(ensureTrailingRow(typed)).toHaveLength(2);
        expect(ensureTrailingRow(ensureTrailingRow(typed))).toHaveLength(2);
    });

    it('baris kosong tidak ikut disimpan', () => {
        expect(filledRows([row({}), emptyRow()])).toHaveLength(1);
    });
});

describe('hitungan', () => {
    it('subtotal memahami koma desimal, titik ribuan, dan diskon', () => {
        expect(rowSubtotal(row({ quantity: '1,5', unit_price: '18.000' }))).toBe(27000);
        expect(rowSubtotal(row({ quantity: '2', unit_price: '115.000', discount: '5.000' }))).toBe(225000);
        expect(rowSubtotal(row({ quantity: '', unit_price: '1000' }))).toBe(0);
    });

    it('total dan sisa bayar sebagian', () => {
        const state = form({
            items: [row({ quantity: '2' }), row({ unit_price: '5.000' }), emptyRow()],
            paymentStatus: 'partial',
            paidAmount: '10.000',
        });
        expect(total(state)).toBe(41000);
        expect(remaining(state)).toBe(31000);
    });
});

describe('validasi (sama dengan TransactionService)', () => {
    it('baris yang belum memilih barang dan form tanpa barang', () => {
        expect(validateForm(form({ items: [{ ...emptyRow(), search: 'gula' }, emptyRow()] }), [])).toEqual({
            'items.0.search': 'Pilih barang dari daftar atau buat sebagai barang baru.',
        });
        expect(validateForm(form({ items: [emptyRow()] }), [])).toEqual({
            items: 'Pilih atau buat barang terlebih dahulu.',
        });
    });

    it('jumlah, harga, diskon, dan satuan bilangan bulat', () => {
        const errors = validateForm(
            form({
                items: [
                    row({ quantity: '' }),
                    row({ quantity: '1,5', unit: 'pcs' }),
                    row({ quantity: '0,1234' }),
                    row({ unit_price: '' }),
                    row({ unit_price: '1.000', discount: '2.000' }),
                ],
            }),
            ['kg'],
        );

        expect(errors).toEqual({
            'items.0.quantity': 'Kolom jumlah wajib diisi.',
            'items.1.quantity': 'Jumlah untuk satuan pcs harus bilangan bulat.',
            'items.2.quantity': 'Jumlah paling banyak 3 angka di belakang koma.',
            'items.3.unit_price': 'Kolom harga satuan wajib diisi.',
            'items.4.discount': 'Diskon melebihi nilai baris.',
        });
        expect(validateForm(form({ items: [row({ quantity: '0,5' })] }), ['kg'])).toEqual({});
    });

    it('tanggal manual di masa depan, pelanggan baru tanpa nama, harga pelanggan tanpa pelanggan', () => {
        const now = new Date('2026-12-17T10:00:00');
        const errors = validateForm(
            form({
                autoTime: false,
                transactedAt: '2026-12-18T10:00',
                customerMode: 'new',
                customerName: ' ',
                items: [row({ mode: 'new', name: '', price_mode: 'this_only' })],
            }),
            ['kg'],
            now,
        );
        expect(errors).toEqual({
            transacted_at: 'Tanggal transaksi tidak boleh di masa depan.',
            'customer.name': 'Kolom nama pelanggan wajib diisi.',
            'items.0.new_product.name': 'Kolom nama barang wajib diisi.',
        });

        expect(validateForm(form({ items: [row({ price_mode: 'customer_price' })] }), ['kg'])).toEqual({
            'items.0.price_mode': 'Pilih pelanggan dulu untuk menyimpan harga pelanggan.',
        });
    });

    it('bayar sebagian wajib lebih dari 0 dan kurang dari total', () => {
        const base = { items: [row({})], paymentStatus: 'partial' as const };
        expect(validateForm(form({ ...base, paidAmount: '' }), ['kg']).paid_amount).toBe(
            'Isi nominal yang sudah dibayar.',
        );
        expect(validateForm(form({ ...base, paidAmount: '18.000' }), ['kg']).paid_amount).toBe(
            'Nominal dibayar harus kurang dari total. Pilih "Lunas" jika sudah dibayar penuh.',
        );
        expect(validateForm(form({ ...base, paidAmount: '5.000' }), ['kg'])).toEqual({});
    });
});

describe('harga pelanggan (tugas 18)', () => {
    it('pilihan harga hanya tampil jika harga diketik beda dari acuan', () => {
        expect(needsPriceChoice(row({ unit_price: '18.000' }))).toBe(false);
        expect(needsPriceChoice(row({ unit_price: '17.000' }))).toBe(true);
        expect(needsPriceChoice(row({ unit_price: '17.000', customer_price: 17000 }))).toBe(false);
        expect(needsPriceChoice(row({ mode: 'new', unit_price: '1' }))).toBe(false);
    });

    it('ganti pelanggan: harga yang belum diubah mengikuti acuan baru, harga ketikan tetap', () => {
        const untouched = row({ key: 'a', product_uuid: 'gula' });
        const typed = row({ key: 'b', product_uuid: 'teh', list_price: 5000, unit_price: '4.500' });
        const withCustomer = applyCustomerPrices(form({ customerMode: 'existing', items: [untouched, typed] }), {
            gula: 17000,
            teh: 4000,
        });

        expect(withCustomer[0]).toMatchObject({ unit_price: '17.000', customer_price: 17000 });
        expect(withCustomer[1]).toMatchObject({ unit_price: '4.500', customer_price: 4000 });

        const cleared = applyCustomerPrices(
            form({ customerMode: 'none', items: [{ ...withCustomer[0], price_mode: 'customer_price' }] }),
            {},
        );
        expect(cleared[0]).toMatchObject({ unit_price: '18.000', customer_price: null, price_mode: 'this_only' });
    });

    it('"+ Pelanggan baru": angka menjadi nomor HP, teks menjadi nama', () => {
        expect(newCustomerFromSearch('0812 3456')).toEqual({ customerName: '', customerPhone: '0812 3456' });
        expect(newCustomerFromSearch('Bu Sari')).toEqual({ customerName: 'Bu Sari', customerPhone: '' });
    });
});

describe('isian operasi untuk /sync/push', () => {
    it('waktu otomatis memakai waktu saat simpan, waktu manual memakai isian', () => {
        const saved = new Date('2026-12-17T10:30:00');
        expect(operationData(form({ autoTime: true, items: [row({})] }), saved).transacted_at).toBe(
            saved.toISOString(),
        );
        expect(
            operationData(form({ autoTime: false, transactedAt: '2026-12-15T08:00', items: [row({})] }), saved)
                .transacted_at,
        ).toBe(new Date('2026-12-15T08:00').toISOString());
    });

    it('barang lama, barang baru, pelanggan baru, dan nominal bayar', () => {
        const data = operationData(
            form({
                paymentStatus: 'partial',
                paidAmount: '10.000',
                customerMode: 'new',
                customerUuid: 'c-baru',
                customerName: 'Bu Sari',
                customerPhone: '0812',
                customerAddress: 'Jl. A',
                items: [
                    row({ quantity: '1,5', price_mode: 'new_price' }),
                    row({
                        mode: 'new',
                        product_uuid: 'p-baru',
                        name: 'Kopi',
                        unit: 'pak',
                        cost_price: '1.500',
                        unit_price: '2.000',
                    }),
                    emptyRow(),
                ],
            }),
        );

        expect(data.paid_amount).toBe(10000);
        expect(data.customer).toEqual({ uuid: 'c-baru', name: 'Bu Sari', phone: '0812', address: 'Jl. A' });
        expect(data.items).toEqual([
            { quantity: '1.5', unit_price: 18000, discount: 0, product_uuid: 'gula', price_mode: 'new_price' },
            {
                quantity: '1',
                unit_price: 2000,
                discount: 0,
                new_product: { uuid: 'p-baru', name: 'Kopi', unit: 'pak', cost_price: 1500 },
            },
        ]);
    });
});

describe('simpan lokal dan kirim', () => {
    let db: LocalDatabase;
    let counter = 0;

    beforeEach(async () => {
        db = new LocalDatabase(`tes-form-${++counter}`);
        await db.open();
    });

    it('menulis transaksi, barang baru, dan pelanggan baru ke database lokal, lalu mencatat operasi', async () => {
        const state = form({
            customerMode: 'new',
            customerUuid: 'c-baru',
            customerName: 'bu sari',
            customerPhone: '0812-1',
            items: [
                row({ mode: 'new', product_uuid: 'p-baru', name: 'kopi  bubuk', unit: 'pak', unit_price: '2.000' }),
                emptyRow(),
            ],
        });

        await saveLocal(db, state, 'draft');

        const local = await db.transactions.get(state.uuid);
        expect(local).toMatchObject({ id: null, number: null, status: 'draft', total: 2000, customer_uuid: 'c-baru' });
        expect(await db.products.get('p-baru')).toMatchObject({ name: 'KOPI BUBUK', status: 'needs_review', id: null });
        expect(await db.customers.get('c-baru')).toMatchObject({ name: 'BU SARI', phone: '628121' });
        const [op] = await db.outbox.toArray();
        expect(op).toMatchObject({ type: 'transaction.create', entity_uuid: state.uuid });
        expect(op.payload).toMatchObject({ uuid: state.uuid, status: 'draft', input_source: 'form' });
    });

    it('offline: tersimpan dan menunggu dikirim', async () => {
        const engine = { syncNow: async () => undefined };
        const result = await submitTransaction(db, engine, form({ items: [row({})] }), 'confirmed', false);

        expect(result).toEqual({ kind: 'queued' });
        expect(await db.outbox.count()).toBe(1);
    });

    it('online diterima: nomor dari server dipakai untuk pesan sukses', async () => {
        const state = form({ items: [row({})] });
        const engine = {
            syncNow: async () => {
                await db.outbox.clear();
                await db.transactions.update(state.uuid, { id: 7, number: 'TRX-20261217-007' });
            },
        };

        const result = await submitTransaction(db, engine, state, 'confirmed', true);

        expect(result.kind).toBe('saved');
        if (result.kind === 'saved') {
            expect(successMessage(result.record, 'confirmed', null)).toBe(
                'Transaksi TRX-20261217-007 berhasil disimpan.',
            );
            expect(successMessage(result.record, 'draft', null)).toBe('Draf TRX-20261217-007 berhasil disimpan.');
            expect(successMessage(result.record, 'confirmed', 'confirmed')).toBe(
                'Transaksi TRX-20261217-007 berhasil diperbarui.',
            );
        }
    });

    it('online ditolak: perubahan lokal dibatalkan dan galat dikembalikan per kolom', async () => {
        const state = form({ items: [row({ mode: 'new', product_uuid: 'p-baru', name: 'X', unit: 'pak' })] });
        const engine = {
            syncNow: async () => {
                const [op] = await db.outbox.toArray();
                await db.outbox.clear();
                await db.problems.add({
                    op_id: op.id,
                    type: op.type,
                    status: 'rejected',
                    message: 'Diskon melebihi nilai baris.',
                    errors: { 'items.0.discount': ['Diskon melebihi nilai baris.'] },
                    payload: op.payload,
                    created_at: new Date().toISOString(),
                });
            },
        };

        const result = await submitTransaction(db, engine, state, 'confirmed', true);

        expect(result).toEqual({
            kind: 'rejected',
            errors: { 'items.0.discount': 'Diskon melebihi nilai baris.' },
            message: 'Diskon melebihi nilai baris.',
        });
        expect(await db.transactions.count()).toBe(0);
        expect(await db.products.count()).toBe(0);
        expect(await db.problems.count()).toBe(0);
    });

    it('ubah draf yang belum terkirim digabung ke operasi pembuatannya', async () => {
        const state = form({ items: [row({})] });
        await saveLocal(db, state, 'draft');
        await saveLocal(
            db,
            { ...state, editing: true, originalStatus: 'draft', baseVersion: 1, note: 'ubah' },
            'confirmed',
        );

        const ops = await db.outbox.toArray();
        expect(ops).toHaveLength(1);
        expect(ops[0].type).toBe('transaction.create');
        expect(ops[0].payload).toMatchObject({ status: 'confirmed', data: { note: 'ubah' } });
        await enqueue(db, 'transaction.delete_draft', state.uuid, { uuid: state.uuid });
        expect(await db.outbox.count()).toBe(0);
    });

    it('form ubah diisi dari transaksi lokal: waktu asli, jenis penjualan nota, nominal sebagian, baris kosong', async () => {
        const base = { id: 1, code: null, tags: [], version: 1, created_at: null };
        await db.products.put({ ...base, uuid: 'gula', name: 'GULA', unit: 'kg', status: 'active' });
        await db.productPrices.put({
            key: 's:1',
            id: 1,
            product_uuid: 'gula',
            sell_price: 19000,
            cost_price: null,
            effective_from: '2026-01-01T00:00:00Z',
            note: null,
        });
        await db.customers.put({
            uuid: 'c1',
            id: 1,
            name: 'BU SARI',
            phone: null,
            address: 'JL. A',
            note: null,
            sale_type: 'retail',
            version: 1,
        });
        const transaction: LocalTransaction = {
            uuid: 't1',
            id: 5,
            number: 'TRX-1',
            transacted_at: '2026-12-15T08:00:00+07:00',
            customer_uuid: 'c1',
            sale_type: 'wholesale',
            status: 'confirmed',
            payment_status: 'partial',
            total: 27000,
            paid_amount: 10000,
            note: 'catatan',
            input_source: 'form',
            archived: false,
            version: 4,
            items: [
                {
                    product_uuid: 'gula',
                    quantity: 1.5,
                    unit: 'kg',
                    unit_price: 18000,
                    list_price: 18000,
                    customer_price: null,
                    discount: 0,
                    subtotal: 27000,
                },
            ],
        };

        const state = await formFromTransaction(db, transaction);

        expect(state).toMatchObject({
            uuid: 't1',
            editing: true,
            originalStatus: 'confirmed',
            baseVersion: 4,
            autoTime: false,
            saleType: 'wholesale',
            paymentStatus: 'partial',
            paidAmount: '10.000',
            note: 'catatan',
            customerMode: 'existing',
            customerUuid: 'c1',
            customerLabel: 'BU SARI - JL. A',
        });
        expect(state.items).toHaveLength(2);
        expect(state.items[0]).toMatchObject({
            quantity: '1,5',
            unit_price: '18.000',
            list_price: 19000,
            name: 'GULA',
        });
    });
});
