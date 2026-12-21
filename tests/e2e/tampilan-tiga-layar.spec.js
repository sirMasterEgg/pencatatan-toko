import { test, expect } from '@playwright/test';
import { chooseOption } from './helpers.js';

// Tugas 65: tiga tampilan. HP (375px) memakai menu bawah, tablet (1024px) rail kiri, laptop (1440px) sidebar kiri.
// Semua halaman tanpa gulir mendatar dan tanpa galat konsol, dan tombol simpan form transaksi selalu terlihat.
const screens = [
    { name: 'HP kecil', width: 320, height: 568 },
    { name: 'HP', width: 375, height: 800 },
    { name: 'tablet', width: 1024, height: 768 },
    { name: 'laptop', width: 1440, height: 900 },
];

// Lebar isi halaman dibandingkan dengan lebar layar yang benar-benar terlihat (visualViewport).
// innerWidth tidak dipakai: di emulasi HP nilainya ikut melebar jika isi halaman melebar.
const overflow = (page) =>
    page.evaluate(() => document.documentElement.scrollWidth > Math.ceil(window.visualViewport.width));

for (const screen of screens) {
    test(`tampilan ${screen.name} rapi di semua halaman`, async ({ page }) => {
        await page.setViewportSize({ width: screen.width, height: screen.height });
        const errors = [];
        page.on('pageerror', (e) => errors.push(e.message));
        page.on('console', (m) => m.type() === 'error' && errors.push(`${page.url()} ${m.text()}`));

        const suffix = `${screen.name}${Date.now()}`;

        await page.goto('/products/create');
        await page.getByLabel('Nama').fill(`Barang Layar ${suffix}`);
        await chooseOption(page.getByLabel('Satuan'), 'pcs');
        await page.getByLabel('Harga jual').fill('7000');
        await page.getByRole('button', { name: 'Simpan', exact: true }).click();
        await page.waitForURL(/\/products$/);
        await page.goto(`/products?q=${encodeURIComponent(`Barang Layar ${suffix}`)}`);
        await page
            .getByRole('link', { name: new RegExp(`BARANG LAYAR ${suffix}`, 'i') })
            .first()
            .click();
        await page.waitForURL(/\/products\/\d+$/);
        const productUrl = new URL(page.url()).pathname;

        await page.goto('/customers/create');
        await page.getByLabel('Nama').fill(`Pelanggan Layar ${suffix}`);
        await page.getByRole('button', { name: 'Simpan', exact: true }).click();
        await page.waitForURL(/\/customers$/);
        await page.goto(`/customers?q=${encodeURIComponent(suffix)}`);
        await page
            .getByRole('link', { name: new RegExp(`PELANGGAN LAYAR ${suffix}`, 'i') })
            .first()
            .click();
        await page.waitForURL(/\/customers\/\d+$/);
        const customerUrl = new URL(page.url()).pathname;

        // Form transaksi: tombol simpan terlihat tanpa menggulir, di semua ukuran.
        await page.goto('/transactions/create');
        await expect(page.getByRole('button', { name: 'Simpan transaksi' })).toBeInViewport();
        await page.getByPlaceholder('Ketik nama barang').fill(`Barang Layar ${suffix}`);
        await page
            .getByRole('option', { name: new RegExp(`Barang Layar ${suffix}`, 'i') })
            .first()
            .click();
        await expect(page.locator('[data-form-total]')).toHaveText('Rp7.000');
        await expect(page.getByRole('button', { name: 'Simpan transaksi' })).toBeInViewport();
        await page.getByRole('button', { name: 'Simpan transaksi' }).click();
        await page.waitForURL(/\/transactions\/\d+$/);
        const transactionUrl = new URL(page.url()).pathname;

        for (const url of [
            '/',
            '/reports/daily',
            '/products',
            '/products/create',
            productUrl,
            `${productUrl}/edit`,
            '/products/bulk-price',
            '/customers',
            '/customers/create',
            customerUrl,
            `${customerUrl}/edit`,
            '/transactions',
            '/transactions/create',
            '/transactions/bulk',
            transactionUrl,
        ]) {
            await page.goto(url);
            await expect(page.locator('h1').first()).toBeVisible();
            expect(await overflow(page), `gulir mendatar di ${url} (${screen.name})`).toBe(false);
        }

        // Navigasi (sejak tugas 97 Sidebar resmi): di HP tersembunyi dan dibuka dengan "Buka menu",
        // di tablet dan laptop selalu tampil di kiri.
        await page.goto('/');
        const side = page.getByRole('navigation', { name: 'Menu samping' });
        if (screen.width < 768) {
            await expect(side).toHaveCount(0);
            await expect(page.locator('.navbar-brand')).toBeVisible();
            await page.getByRole('button', { name: 'Buka menu' }).click();
        } else {
            await expect(page.locator('.navbar-brand')).toBeHidden();
        }
        await expect(side).toBeVisible();
        await side.getByRole('link', { name: 'Barang', exact: true }).click();
        await expect(page).toHaveURL(/\/products$/);
        if (screen.width >= 768) {
            await expect(side.getByRole('link', { name: 'Barang', exact: true })).toHaveAttribute(
                'aria-current',
                'page',
            );
        }
        if (screen.name === 'laptop') {
            // Sidebar laptop punya submenu dan tombol Transaksi baru.
            await expect(page.getByRole('link', { name: 'Ubah harga massal' }).first()).toBeVisible();
            await expect(page.getByRole('link', { name: 'Transaksi baru', exact: true }).first()).toBeVisible();
        }

        // Halaman login (tamu).
        await page.context().clearCookies();
        await page.goto('/login');
        expect(await overflow(page), `gulir mendatar di /login (${screen.name})`).toBe(false);

        expect(errors).toEqual([]);
    });
}
