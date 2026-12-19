import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { newRow, validateNota } from '@/lib/bulk-form';
import { addProductPrice, saveProduct, setCustomerPrice } from '@/lib/catalog-save';
import { LocalDatabase } from '@/lib/db';
import { emptyForm, emptyRow, validateForm, type FormRow } from '@/lib/transaction-form';

// Tugas 68: batas jumlah dan harga di perangkat. Pesannya sama dengan server (LimitsAndServerErrorTest).

const QUANTITY = 'Kolom jumlah tidak boleh lebih dari 999.999.';
const price = (label: string) => `Kolom ${label} tidak boleh lebih dari Rp999.999.999.`;

let db: LocalDatabase;
let counter = 0;

beforeEach(async () => {
    db = new LocalDatabase(`tes-batas-${++counter}`);
    await db.open();
});

describe('batas jumlah dan harga', () => {
    const errors = (patch: Partial<FormRow>) =>
        validateForm(
            {
                ...emptyForm(),
                items: [
                    {
                        ...emptyRow(),
                        mode: 'existing',
                        product_uuid: 'p',
                        name: 'GULA',
                        unit: 'kg',
                        unit_price: '1.000',
                        ...patch,
                    },
                ],
            },
            ['kg'],
        );

    it('form transaksi: tepat di batas diterima, di atasnya ditolak', () => {
        expect(errors({ quantity: '999999', unit_price: '999.999.999' })).toEqual({});
        expect(errors({ quantity: '8991234567890' })).toEqual({ 'items.0.quantity': QUANTITY });
        expect(errors({ quantity: '999999,001' })).toEqual({ 'items.0.quantity': QUANTITY });
        expect(errors({ unit_price: '1.000.000.000' })).toEqual({ 'items.0.unit_price': price('harga satuan') });
        expect(errors({ mode: 'new', cost_price: '1.000.000.000' })).toEqual({
            'items.0.new_product.cost_price': price('harga modal'),
        });
    });

    it('input transaksi terlewat', () => {
        const row = newRow({
            date: '2026-12-01',
            product_uuid: 'p',
            unit: 'pcs',
            quantity: '8991234567890',
            unit_price: '1.000.000.000',
        });
        expect(validateNota([row], [])[row.key]).toEqual({ quantity: QUANTITY, unit_price: price('harga satuan') });
    });

    it('barang baru, harga baru, dan harga pelanggan', async () => {
        const high = '1.000.000.000';
        const input = {
            name: 'teh',
            unit: 'pcs',
            tags: [],
            code: '',
            sell_price: high,
            cost_price: high,
            status: 'active',
        };
        expect((await saveProduct(db, input, ['pcs'], null)).errors).toEqual({
            sell_price: price('harga jual'),
            cost_price: price('harga modal'),
        });
        expect(await addProductPrice(db, 'p', { sell_price: high, cost_price: '', note: '' })).toEqual({
            sell_price: price('harga jual'),
        });
        expect(await addProductPrice(db, 'p', { sell_price: '1', cost_price: high, note: '' })).toEqual({
            cost_price: price('harga modal'),
        });
        expect(await setCustomerPrice(db, 'c', 'p', { sell_price: high, note: '' })).toEqual({
            sell_price: price('harga pelanggan'),
        });
        expect(await db.outbox.count()).toBe(0);
    });
});
