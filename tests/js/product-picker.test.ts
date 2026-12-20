import { describe, expect, it } from 'vite-plus/test';
import { MAX_PICKER_RESULTS, pickerLabel, pickerResults, type PickerProduct } from '@/lib/product-picker';

// Tugas 80: kolom cari barang di form harga khusus.

const item = (key: string, name: string, extra: Partial<PickerProduct> = {}): PickerProduct => ({
    key,
    name,
    unit: 'kg',
    ...extra,
});

describe('pickerLabel', () => {
    it('sama dengan teks pilihan lama', () => {
        expect(pickerLabel(item('1', 'GULA PASIR', { sell_price: 18000 }))).toBe('GULA PASIR (kg) - Rp18.000');
        expect(pickerLabel(item('1', 'GULA PASIR', { sell_price: null }))).toBe('GULA PASIR (kg)');
        expect(pickerLabel(item('u', 'GULA PASIR'))).toBe('GULA PASIR (kg)');
    });
});

describe('pickerResults', () => {
    const products = [
        item('1', 'GULA PASIR', { code: 'GP01' }),
        item('2', 'GULA MERAH'),
        item('3', 'KOPI BUBUK', { code: 'KB02' }),
    ];

    it('kosong tanpa kata kunci', () => {
        expect(pickerResults(products, '')).toEqual([]);
        expect(pickerResults(products, '   ')).toEqual([]);
    });

    it('mencari nama sejak huruf pertama, urut nama', () => {
        expect(pickerResults(products, 'gula').map((p) => p.key)).toEqual(['2', '1']);
        expect(pickerResults(products, 'g').map((p) => p.key)).toEqual(['2', '1']);
    });

    it('mencari kode', () => {
        expect(pickerResults(products, 'kb02').map((p) => p.key)).toEqual(['3']);
    });

    it('tahan salah ketik', () => {
        expect(pickerResults(products, 'kopo bubuk').map((p) => p.key)).toEqual(['3']);
    });

    it('paling banyak 20 hasil', () => {
        const many = Array.from({ length: 30 }, (_, i) => item(String(i), `BARANG ${String(i).padStart(2, '0')}`));

        expect(pickerResults(many, 'barang')).toHaveLength(MAX_PICKER_RESULTS);
    });
});
