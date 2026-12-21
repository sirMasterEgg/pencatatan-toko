import { describe, expect, it } from 'vite-plus/test';
import {
    customerDisplayName,
    customerPrice,
    priceAt,
    productPrice,
    searchCustomers,
    searchProducts,
} from '@/lib/catalog';
import type { FormCatalog } from '@/types';

// Tugas 83: pencarian dan harga di browser dari catalog yang dimuat bersama halaman (FormCatalogTest di server).

const catalog: FormCatalog = {
    products: [
        {
            id: 1,
            name: 'GULA PASIR',
            unit: 'kg',
            // Urut terbaru dulu, sama dengan FormCatalogService.
            prices: [
                { sell_price: 18000, effective_from: '2026-12-03T09:30:00+07:00' },
                { sell_price: 15000, effective_from: '2026-11-05T09:30:00+07:00' },
            ],
        },
        { id: 2, name: 'GULA SACHET', unit: 'pcs', prices: [] },
    ],
    customers: [
        { id: 7, name: 'BU SARI', phone: '6281211112222', address: 'JL. MAWAR', sale_type: 'wholesale' },
        { id: 8, name: 'PAK BUDI', phone: null, address: null, sale_type: 'retail' },
    ],
    customer_prices: [
        { customer_id: 7, product_id: 1, sell_price: null, effective_from: '2026-12-04T00:00:00+07:00' },
        { customer_id: 7, product_id: 1, sell_price: 14000, effective_from: '2026-11-20T00:00:00+07:00' },
    ],
};

describe('harga', () => {
    it('harga pada waktu tertentu: terbaru yang tidak melewati waktu itu; tanpa waktu: yang paling baru', () => {
        const { prices } = catalog.products[0];
        expect(priceAt(prices)?.sell_price).toBe(18000);
        expect(priceAt(prices, new Date('2026-12-01T12:00:00+07:00'))?.sell_price).toBe(15000);
        expect(priceAt(prices, new Date('2026-10-01T12:00:00+07:00'))).toBeNull();
        expect(priceAt([])).toBeNull();
    });

    it('harga umum: sebelum harga pertama dipakai harga pertama; tanpa harga: null', () => {
        expect(productPrice(catalog, 1)).toBe(18000);
        expect(productPrice(catalog, 1, new Date('2026-12-01T12:00:00+07:00'))).toBe(15000);
        expect(productPrice(catalog, 1, new Date('2026-10-01T12:00:00+07:00'))).toBe(15000);
        expect(productPrice(catalog, 2)).toBeNull();
        expect(productPrice(catalog, 99)).toBeNull();
    });

    it('harga pelanggan: yang dihentikan, pelanggan lain, dan pembeli umum menjadi null', () => {
        expect(customerPrice(catalog, 7, 1, new Date('2026-12-01T12:00:00+07:00'))).toBe(14000);
        expect(customerPrice(catalog, 7, 1, new Date('2026-11-10T12:00:00+07:00'))).toBeNull();
        expect(customerPrice(catalog, 7, 1)).toBeNull();
        expect(customerPrice(catalog, 8, 1)).toBeNull();
        expect(customerPrice(catalog, null, 1)).toBeNull();
    });
});

describe('cari', () => {
    it('barang: dikelompokkan per satuan beserta harga saat ini, tahan salah ketik', () => {
        const found = searchProducts(catalog, 'gula', ['pcs', 'kg']);
        expect(found.map((product) => [product.name, product.price])).toEqual([
            ['GULA SACHET', null],
            ['GULA PASIR', 18000],
        ]);
        expect(searchProducts(catalog, 'gual pasir', ['kg']).map((product) => product.id)).toEqual([1]);
        expect(searchProducts(catalog, '  ', ['kg'])).toEqual([]);
    });

    it('pelanggan: lewat nama atau nomor HP, paling banyak 8', () => {
        expect(searchCustomers(catalog, 'sari').map((customer) => customer.id)).toEqual([7]);
        expect(searchCustomers(catalog, '0812-1111').map((customer) => customer.id)).toEqual([7]);
        expect(searchCustomers(catalog, '  ')).toEqual([]);

        const many = Array.from({ length: 12 }, (_, i) => ({ ...catalog.customers[1], id: 100 + i }));
        expect(searchCustomers({ ...catalog, customers: many }, 'budi')).toHaveLength(8);
    });

    it('nama tampilan pelanggan sama dengan Customer::displayName()', () => {
        expect(customerDisplayName(catalog.customers[0])).toBe('BU SARI - JL. MAWAR');
        expect(customerDisplayName(catalog.customers[1])).toBe('PAK BUDI');
    });
});
