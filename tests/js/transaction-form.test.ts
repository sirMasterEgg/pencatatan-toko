import { describe, expect, it } from 'vite-plus/test';
import {
    applyCustomerPrices,
    emptyForm,
    emptyRow,
    ensureTrailingRow,
    filledRows,
    formFromTransaction,
    formPayload,
    needsPriceChoice,
    newCustomerFromSearch,
    remaining,
    rowSubtotal,
    total,
    validateForm,
    type FormRow,
    type FormState,
} from '@/lib/transaction-form';
import type { TransactionFormData } from '@/types';

// Tugas 55: logika form transaksi React. Sejak tugas 83 kiriman langsung ke server (lihat TransactionStoreTest).

const row = (patch: Partial<FormRow>): FormRow => ({
    ...emptyRow(),
    mode: 'existing',
    product_id: 1,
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
        const untouched = row({ key: 'a', product_id: 1 });
        const typed = row({ key: 'b', product_id: 2, list_price: 5000, unit_price: '4.500' });
        const withCustomer = applyCustomerPrices(
            form({ customerMode: 'existing', items: [untouched, typed] }),
            (productId) => (productId === 1 ? 17000 : 4000),
        );

        expect(withCustomer[0]).toMatchObject({ unit_price: '17.000', customer_price: 17000 });
        expect(withCustomer[1]).toMatchObject({ unit_price: '4.500', customer_price: 4000 });

        const cleared = applyCustomerPrices(
            form({ customerMode: 'none', items: [{ ...withCustomer[0], price_mode: 'customer_price' }] }),
            () => null,
        );
        expect(cleared[0]).toMatchObject({ unit_price: '18.000', customer_price: null, price_mode: 'this_only' });
    });

    it('"+ Pelanggan baru": angka menjadi nomor HP, teks menjadi nama', () => {
        expect(newCustomerFromSearch('0812 3456')).toEqual({ customerName: '', customerPhone: '0812 3456' });
        expect(newCustomerFromSearch('Bu Sari')).toEqual({ customerName: 'Bu Sari', customerPhone: '' });
    });
});

describe('kiriman ke server', () => {
    it('tanggal berjalan dikirim kosong, tanggal manual dikirim apa adanya', () => {
        expect(formPayload(form({ items: [row({})] }), 'confirmed').transacted_at).toBeNull();
        expect(
            formPayload(form({ autoTime: false, transactedAt: '2026-12-15T08:00', items: [row({})] }), 'confirmed')
                .transacted_at,
        ).toBe('2026-12-15T08:00');
    });

    it('barang lama, barang baru, pelanggan baru, dan nominal bayar', () => {
        const state = form({
            paymentStatus: 'partial',
            paidAmount: '10.000',
            note: ' ',
            customerMode: 'new',
            customerName: 'Bu Sari',
            customerPhone: '0812',
            customerAddress: 'Jl. A',
            items: [
                row({ quantity: '1,5', price_mode: 'new_price' }),
                row({
                    mode: 'new',
                    product_id: null,
                    name: 'Kopi',
                    unit: 'pak',
                    cost_price: '1.500',
                    unit_price: '2.000',
                }),
                emptyRow(),
            ],
        });

        expect(formPayload(state, 'draft', true)).toEqual({
            uuid: state.uuid,
            version: null,
            status: 'draft',
            start_new: true,
            transacted_at: null,
            sale_type: 'retail',
            payment_status: 'partial',
            paid_amount: 10000,
            note: null,
            customer: { name: 'Bu Sari', phone: '0812', address: 'Jl. A' },
            items: [
                { quantity: '1.5', unit_price: 18000, discount: 0, product_id: 1, price_mode: 'new_price' },
                {
                    quantity: '1',
                    unit_price: 2000,
                    discount: 0,
                    new_product: { name: 'Kopi', unit: 'pak', cost_price: 1500 },
                },
            ],
        });
    });

    it('pelanggan lama dikirim dengan id, pembeli umum kosong', () => {
        const existing = form({ customerMode: 'existing', customerId: 7, items: [row({})] });
        expect(formPayload(existing, 'confirmed').customer).toEqual({ id: 7 });
        expect(formPayload(form({ items: [row({})] }), 'confirmed').customer).toBeNull();
    });
});

describe('form ubah', () => {
    const transaction: TransactionFormData = {
        id: 5,
        uuid: 't1',
        version: 4,
        number: 'TRX-1',
        status: 'confirmed',
        transacted_at: '2026-12-15T08:00',
        sale_type: 'wholesale',
        payment_status: 'partial',
        paid_amount: 10000,
        note: 'catatan',
        customer: { id: 7, display_name: 'BU SARI - JL. A', phone: '62812' },
        items: [
            {
                product_id: 1,
                product_name: 'GULA',
                unit: 'kg',
                quantity: 1.5,
                unit_price: 18000,
                discount: 1000,
                list_price: 19000,
                customer_price: null,
            },
        ],
    };

    it('diisi dari transaksi: waktu asli, jenis penjualan nota, nominal sebagian, baris kosong', () => {
        const state = formFromTransaction(transaction);

        expect(state).toMatchObject({
            uuid: 't1',
            transactionId: 5,
            originalStatus: 'confirmed',
            version: 4,
            transactedAt: '2026-12-15T08:00',
            autoTime: false,
            saleType: 'wholesale',
            paymentStatus: 'partial',
            paidAmount: '10.000',
            note: 'catatan',
            customerMode: 'existing',
            customerId: 7,
            customerLabel: 'BU SARI - JL. A (62812)',
        });
        expect(state.items).toHaveLength(2);
        expect(state.items[0]).toMatchObject({
            mode: 'existing',
            product_id: 1,
            quantity: '1,5',
            unit_price: '18.000',
            discount: '1.000',
            list_price: 19000,
            name: 'GULA',
        });
    });

    it('kiriman ubah membawa versi saat form dibuka', () => {
        expect(formPayload(formFromTransaction(transaction), 'confirmed')).toMatchObject({
            version: 4,
            transacted_at: '2026-12-15T08:00',
            customer: { id: 7 },
            items: [{ product_id: 1, quantity: '1.5', unit_price: 18000, discount: 1000, price_mode: 'this_only' }],
        });
    });

    it('pembeli umum', () => {
        expect(formFromTransaction({ ...transaction, customer: null })).toMatchObject({
            customerMode: 'none',
            customerId: null,
            customerLabel: '',
        });
    });
});
