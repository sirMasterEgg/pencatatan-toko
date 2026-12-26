import { describe, expect, it } from 'vite-plus/test';
import { backTarget, entriesToDrop } from '@/lib/navigation';

// detectPlatform (tugas 66) dan isFullScreenForm (tugas 73) dihapus di tugas 97 bersama menu bawah HP.

describe('backTarget (tugas 66)', () => {
    it('halaman utama tidak punya tombol kembali', () => {
        for (const url of [
            '/',
            '/transactions',
            '/products',
            '/customers',
            '/reports/daily',
            '/settings',
            '/users',
            '/groups',
            '/account',
            '/products?q=gula',
            '/reports/daily?date=2026-12-01',
        ]) {
            expect(backTarget(url)).toBeNull();
        }
    });

    it('kembali satu tingkat', () => {
        expect(backTarget('/products/5')).toBe('/products');
        expect(backTarget('/products/5/edit')).toBe('/products/5');
        expect(backTarget('/products/create')).toBe('/products');
        expect(backTarget('/products/bulk-price')).toBe('/products');
        expect(backTarget('/products/bulk-price/preview')).toBe('/products/bulk-price');
        expect(backTarget('/transactions/bulk')).toBe('/transactions');
        expect(backTarget('/transactions/12/edit?x=1')).toBe('/transactions/12');
        expect(backTarget('/customers/3/')).toBe('/customers');
    });

    it('/reports bukan halaman, jadi kembali ke beranda', () => {
        expect(backTarget('/reports/weekly')).toBe('/');
    });
});

describe('entriesToDrop', () => {
    it('ubah dari detail: detail lama dilepas', () => {
        expect(entriesToDrop(['/products?q=a', '/products/5'], '/products/5', true)).toBe(1);
    });

    it('form yang berurutan dilepas, halaman lain tetap', () => {
        expect(entriesToDrop(['/', '/products', '/products/bulk-price'], '/products', true)).toBe(2);
        expect(entriesToDrop(['/products?q=a', '/products/bulk-price'], '/products', true)).toBe(1);
        expect(entriesToDrop(['/transactions'], '/transactions/9', true)).toBe(0);
    });

    it('hapus dari detail: daftar yang sama tidak dobel', () => {
        expect(entriesToDrop(['/transactions'], '/transactions', false)).toBe(1);
        expect(entriesToDrop([], '/transactions', false)).toBe(0);
    });
});
