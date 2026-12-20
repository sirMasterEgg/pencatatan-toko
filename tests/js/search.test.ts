import { describe, expect, it } from 'vite-plus/test';
import { LocalDatabase } from '@/lib/db';
import { customerDisplayName, customerPriceAt, priceAt, searchCustomers, searchProducts } from '@/lib/local-queries';
import { normalizePhone } from '@/lib/phone';
import { allowedTypos, distance, matchProducts, productSearchResults } from '@/lib/search';
import type { LocalProductPrice } from '@/types/local';

// Tugas 54: pencarian dan harga di perangkat. Kasus disalin dari tests/Feature/ProductSearchTest.php,
// agar hasil di perangkat sama dengan hasil di server.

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

describe('harga dan pelanggan', () => {
    const price = (id: number | null, sell: number, at: string): LocalProductPrice => ({
        key: id === null ? 'l:x' : `s:${id}`,
        id,
        product_uuid: 'p',
        sell_price: sell,
        cost_price: null,
        effective_from: at,
        note: null,
    });

    it('harga berlaku: terbaru yang tidak melewati waktu; harga lokal menang jika waktunya sama', () => {
        const prices = [
            price(1, 1000, '2026-01-01T00:00:00+07:00'),
            price(2, 2000, '2026-06-01T00:00:00+07:00'),
            price(3, 3000, '2099-01-01T00:00:00+07:00'),
        ];
        expect(priceAt(prices, new Date('2026-07-01'))?.sell_price).toBe(2000);
        expect(priceAt(prices, new Date('2025-01-01'))).toBeNull();
        expect(priceAt(prices, new Date('2025-01-01'), true)?.sell_price).toBe(1000);
        expect(
            priceAt(
                [price(5, 1, '2026-01-01T00:00:00Z'), price(null, 2, '2026-01-01T00:00:00Z')],
                new Date('2026-02-01'),
            )?.sell_price,
        ).toBe(2);
    });

    it('harga pelanggan yang dihentikan menjadi null', () => {
        const rows = [
            {
                key: 's:1',
                id: 1,
                customer_uuid: 'c',
                product_uuid: 'p',
                sell_price: 900,
                effective_from: '2026-01-01T00:00:00Z',
                note: null,
            },
            {
                key: 's:2',
                id: 2,
                customer_uuid: 'c',
                product_uuid: 'p',
                sell_price: null,
                effective_from: '2026-02-01T00:00:00Z',
                note: null,
            },
        ];
        expect(customerPriceAt(rows, new Date('2026-01-15'))).toBe(900);
        expect(customerPriceAt(rows, new Date('2026-03-01'))).toBeNull();
    });

    it('nomor HP dan nama tampilan sama dengan server', () => {
        expect(normalizePhone('0812-3456-7890')).toBe('6281234567890');
        expect(normalizePhone('812 3456')).toBe('628123456');
        expect(normalizePhone('+62 812')).toBe('62812');
        expect(normalizePhone('---')).toBeNull();
        expect(customerDisplayName({ name: 'BU SARI', address: 'JL. MAWAR' })).toBe('BU SARI - JL. MAWAR');
        expect(customerDisplayName({ name: 'BU SARI', address: null })).toBe('BU SARI');
    });

    it('cari di database lokal: barang aktif dengan harga, pelanggan lewat nama atau nomor HP', async () => {
        const db = new LocalDatabase('tes-cari');
        await db.meta.put({ key: 'settings', value: JSON.stringify({ units: ['kg', 'pcs'], decimal_units: ['kg'] }) });
        const base = { id: 1, code: null, tags: [], version: 1, created_at: null };
        await db.products.bulkPut([
            { ...base, uuid: 'a', name: 'GULA PASIR', unit: 'kg', status: 'active' },
            { ...base, uuid: 'b', name: 'GULA LAMA', unit: 'kg', status: 'inactive' },
        ]);
        await db.productPrices.put({ ...price(1, 18000, '2026-01-01T00:00:00Z'), product_uuid: 'a' });
        const customer = { id: 1, address: null, note: null, sale_type: 'retail' as const, version: 1 };
        await db.customers.bulkPut([
            { ...customer, uuid: 'c1', name: 'BU SARI', phone: '6281211112222' },
            { ...customer, uuid: 'c2', name: 'PAK BUDI', phone: null },
        ]);

        const found = await searchProducts(db, 'gula');
        expect(found.map((p) => [p.name, p.price])).toEqual([['GULA PASIR', 18000]]);
        expect((await searchCustomers(db, 'sari')).map((c) => c.uuid)).toEqual(['c1']);
        expect((await searchCustomers(db, '0812-1111')).map((c) => c.uuid)).toEqual(['c1']);
        expect(await searchCustomers(db, '  ')).toEqual([]);
    });
});
