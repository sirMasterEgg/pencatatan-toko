import { describe, expect, it } from 'vite-plus/test';
import { newRow, validateNota } from '@/lib/bulk-form';
import { emptyForm, emptyRow, validateForm, type FormRow } from '@/lib/transaction-form';

// Tugas 68: batas jumlah dan harga di form. Pesannya sama dengan server (TransactionStoreTest).

const QUANTITY = 'Kolom jumlah tidak boleh lebih dari 999.999.';
const price = (label: string) => `Kolom ${label} tidak boleh lebih dari Rp999.999.999.`;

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
});
