import { test, expect } from '@playwright/test';

// Tugas 66: tampilan HP mengikuti panduan Android dan iOS. Sejak tugas 97 navigasi memakai Sidebar resmi shadcn:
// Android dan iPhone sama. Tombol Catat ada di navbar (halaman utama menu saja), tombol "Kembali" di halaman lain.
// Tes e2e berjalan dengan emulasi Pixel 5 (Android). iPhone ditiru dengan user agent.
const IPHONE_UA =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

async function checkNavigation(page) {
    await page.goto('/');

    // Tombol Catat di navbar, tanpa tombol melayang.
    const add = page.getByRole('link', { name: 'Catat transaksi baru' });
    await expect(add).toHaveCount(1);
    await expect(add).toBeVisible();
    expect(await add.evaluate((el) => !!el.closest('header.navbar'))).toBe(true);

    // Semua tujuan di menu samping. Menu aktif bertanda aria-current.
    await page.getByRole('button', { name: 'Buka menu' }).click();
    const menu = page.getByRole('navigation', { name: 'Menu samping' });
    for (const label of ['Beranda', 'Transaksi', 'Barang', 'Pelanggan', 'Laporan']) {
        await expect(menu.getByRole('link', { name: label, exact: true })).toBeVisible();
    }
    await expect(menu.getByRole('link', { name: 'Beranda', exact: true })).toHaveAttribute('aria-current', 'page');
    await menu.getByRole('link', { name: 'Laporan', exact: true }).click();
    await expect(page).toHaveURL(/\/reports\/daily$/);

    // Beranda tidak punya tombol kembali. Halaman lain punya, menuju satu tingkat di atasnya.
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Kembali' })).toHaveCount(0);
    await expect(page.locator('.navbar-brand')).toBeVisible();
    await page.goto('/products/create');
    await expect(page.locator('.navbar-brand')).toHaveCount(0);
    await page.getByRole('link', { name: 'Kembali' }).click();
    await expect(page).toHaveURL(/\/products$/);
    await expect(page.getByRole('heading', { name: 'Barang', level: 1 })).toBeVisible();

    // Tombol Catat hanya di halaman utama menu. Di form dan detail tidak tampil.
    for (const url of ['/products', '/customers', '/transactions', '/reports/daily']) {
        await page.goto(url);
        await expect(page.getByRole('link', { name: 'Catat transaksi baru' })).toBeVisible();
    }
    for (const url of [
        '/transactions/create',
        '/transactions/bulk',
        '/products/create',
        '/customers/create',
        '/products/bulk-price',
    ]) {
        await page.goto(url);
        await expect(page.locator('h1').first()).toBeVisible();
        await expect(page.getByRole('link', { name: 'Catat transaksi baru' })).toHaveCount(0);
    }
}

test.describe('Android', () => {
    test('tombol Catat di navbar, menu samping, dan tombol kembali', async ({ page }) => {
        await checkNavigation(page);
    });
});

test.describe('iOS', () => {
    test.use({ userAgent: IPHONE_UA });

    test('sama dengan Android sejak tugas 97', async ({ page }) => {
        await checkNavigation(page);
        await page.goto('/');
        await page.getByRole('link', { name: 'Catat transaksi baru' }).click();
        await expect(page).toHaveURL(/\/transactions\/create$/);
        await expect(page.getByRole('link', { name: 'Kembali' })).toHaveAttribute('href', '/transactions');
    });
});
