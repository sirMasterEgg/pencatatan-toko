import { test, expect } from '@playwright/test';

test.describe('Tugas 01: setup proyek', () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test.describe('terautentikasi', () => {
        test.use({ storageState: 'tests/e2e/.auth/owner.json' });
        test('beranda menampilkan judul dan gaya Tailwind', async ({ page }) => {
            const response = await page.goto('/');

            expect(response.status()).toBe(200);
            await expect(page).toHaveTitle('Beranda - Catatan Toko');
            await expect(page.getByRole('heading', { name: 'Beranda', level: 1 })).toBeVisible();
            await expect(page.getByRole('link', { name: '+ Transaksi baru' })).toBeVisible();

            // Sejak tugas 44 beranda adalah halaman React dengan Tailwind (text-2xl = 24px, bukan h1 bawaan 32px).
            await expect(page.locator('#app header.navbar')).toBeVisible();
            const fontSize = await page.evaluate(() => getComputedStyle(document.querySelector('h1')).fontSize);
            expect(fontSize).toBe('24px');
        });
    });

    test('halaman memakai bahasa Indonesia dan viewport HP', async ({ page }) => {
        await page.goto('/login');

        await expect(page.locator('html')).toHaveAttribute('lang', 'id');
        await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /width=device-width/);
        // Tamu: navbar tidak tampil.
        await expect(page.locator('header.navbar')).toHaveCount(0);
        // Tidak ada guliran horizontal di layar HP.
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
        expect(overflow).toBe(false);
    });
});
