import { describe, expect, it } from 'vite-plus/test';
import { normalizePhone } from '@/lib/phone';
import { allowedTypos, distance, matchProducts, productSearchResults } from '@/lib/search';

// Tugas 54: pencarian di browser. Kasus disalin dari tests/Feature/ProductSearchTest.php,
// agar hasilnya sama dengan hasil di server.

const names = (list: string[], term: string) =>
    matchProducts(
        list.map((name) => ({ name })),
        term,
    ).map((p) => p.name);

describe('matchProducts (sama dengan ProductSearchService)', () => {
    it('jarak salah ketik termasuk huruf tertukar', () => {
        expect(distance('KOPI', 'KOPI')).toBe(0);
        expect(distance('GUAL', 'GULA')).toBe(1);
        expect(distance('MINYK', 'MINYAK')).toBe(1);
        expect(distance('BERAS', 'BERAZ')).toBe(1);
        expect(distance('SABNU', 'SABUN')).toBe(1);
        expect(distance('SABUT', 'SABNU')).toBe(2);
    });

    it('batas salah ketik tergantung panjang kata', () => {
        expect(allowedTypos('TEH')).toBe(0);
        expect(allowedTypos('GULA')).toBe(1);
        expect(allowedTypos('MENTEGA')).toBe(1);
        expect(allowedTypos('MARGARIN')).toBe(2);
    });

    it('cocok persis diurutkan nama, semua kata harus cocok dalam urutan apa pun', () => {
        const list = ['GULA PASIR', 'GULA MERAH', 'KOPI'];
        expect(names(list, 'gula')).toEqual(['GULA MERAH', 'GULA PASIR']);
        expect(names(list, 'pasir gula')).toEqual(['GULA PASIR']);
        expect(names(list, 'gul pas')).toEqual(['GULA PASIR']);
        expect(names(list, 'gulapasir')).toEqual(['GULA PASIR']);
    });

    it('salah ketik menemukan barang jika tidak ada yang cocok persis', () => {
        const list = ['GULA PASIR', 'MINYAK GORENG', 'MARGARIN'];
        expect(names(list, 'gual')).toEqual(['GULA PASIR']);
        expect(names(list, 'minyk goreng')).toEqual(['MINYAK GORENG']);
        expect(names(list, 'mnyak')).toEqual(['MINYAK GORENG']);
        expect(names(list, 'margarn')).toEqual(['MARGARIN']);
        expect(names(list, 'margrn')).toEqual([]);
    });

    it('barang mirip disembunyikan jika ada yang cocok persis; kata pendek tanpa toleransi', () => {
        expect(names(['KOPI BUBUK', 'TOPI'], 'kopi')).toEqual(['KOPI BUBUK']);
        expect(names(['TEH CELUP'], 'tek')).toEqual([]);
    });

    it('hasil mirip urut dari yang paling sedikit salahnya, lalu nama', () => {
        expect(names(['DETERGEN', 'DETERJEN'], 'deterjem')).toEqual(['DETERJEN', 'DETERGEN']);
        expect(names(['DETERGEN', 'DETERJEN'], 'detergan')).toEqual(['DETERGEN', 'DETERJEN']);
    });

    it('kata kunci kosong tidak menghasilkan apa pun; kode ikut dicari jika diminta', () => {
        expect(names(['GULA'], '   ')).toEqual([]);
        expect(names(['GULA'], '-')).toEqual([]);
        expect(matchProducts([{ name: 'GULA', code: 'GP-01' }], 'gp01', true)).toHaveLength(1);
        expect(matchProducts([{ name: 'GULA', code: 'GP-01' }], 'gp01')).toHaveLength(0);
    });

    it('hasil form transaksi: maksimal 20, dikelompokkan per satuan lalu nama', () => {
        const items = [
            { name: 'GULA B', unit: 'kg' },
            { name: 'GULA A', unit: 'kg' },
            { name: 'GULA SACHET', unit: 'pcs' },
            { name: 'GULA LAIN', unit: 'ton' },
        ];
        expect(productSearchResults(items, 'gula', ['pcs', 'kg']).map((p) => p.name)).toEqual([
            'GULA SACHET',
            'GULA A',
            'GULA B',
            'GULA LAIN',
        ]);

        const many = Array.from({ length: 25 }, (_, i) => ({ name: `GULA ${String(i).padStart(2, '0')}`, unit: 'kg' }));
        expect(productSearchResults(many, 'gula', ['kg'])).toHaveLength(20);
    });
});

describe('normalizePhone', () => {
    it('sama dengan App\\Support\\Phone', () => {
        expect(normalizePhone('0812-3456-7890')).toBe('6281234567890');
        expect(normalizePhone('812 3456')).toBe('628123456');
        expect(normalizePhone('+62 812')).toBe('62812');
        expect(normalizePhone('---')).toBeNull();
    });
});
