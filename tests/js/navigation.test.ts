import { describe, expect, it } from 'vite-plus/test';
import { backTarget, isFullScreenForm } from '@/lib/navigation';
import { detectPlatform } from '@/lib/platform';

describe('detectPlatform (tugas 66)', () => {
    it('mengenali iPhone, iPad lama, dan iPadOS yang mengaku Mac', () => {
        expect(detectPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 'iPhone', 5)).toBe('ios');
        expect(detectPlatform('Mozilla/5.0 (iPad; CPU OS 12_0 like Mac OS X)', 'iPad', 5)).toBe('ios');
        expect(detectPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'MacIntel', 5)).toBe('ios');
    });

    it('Mac tanpa layar sentuh bukan iOS', () => {
        expect(detectPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'MacIntel', 0)).toBe('other');
    });

    it('mengenali Android dan sisanya', () => {
        expect(detectPlatform('Mozilla/5.0 (Linux; Android 15; Pixel 9)', 'Linux armv8l', 5)).toBe('android');
        expect(detectPlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'Win32', 0)).toBe('other');
    });
});

describe('backTarget (tugas 66)', () => {
    it('halaman utama tidak punya tombol kembali', () => {
        for (const url of [
            '/',
            '/transactions',
            '/products',
            '/customers',
            '/reports/daily',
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

// Tugas 73: form transaksi tampil layar penuh di HP (tanpa menu bawah).
describe('isFullScreenForm', () => {
    it('transaksi baru, ubah transaksi, dan input transaksi terlewat', () => {
        expect(isFullScreenForm('/transactions/create')).toBe(true);
        expect(isFullScreenForm('/transactions/12/edit')).toBe(true);
        expect(isFullScreenForm('/transactions/bulk?draft=1')).toBe(true);
        expect(isFullScreenForm('/transactions/create/')).toBe(true);
    });

    it('halaman lain tetap memakai menu bawah', () => {
        for (const url of ['/', '/transactions', '/transactions/12', '/products/create', '/customers/3/edit']) {
            expect(isFullScreenForm(url)).toBe(false);
        }
    });
});
