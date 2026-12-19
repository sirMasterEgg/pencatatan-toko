import { test, expect } from '@playwright/test';

// Tugas 66: tampilan HP mengikuti panduan Android (Material 3) dan iOS (Human Interface Guidelines).
// Tes e2e berjalan dengan emulasi Pixel 5 (Android). Tampilan iOS diuji dengan user agent iPhone.
const IPHONE_UA =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

test.describe('Android', () => {
    test('menu bawah, tombol Catat melayang, dan tombol kembali', async ({ page }) => {
        await page.goto('/');
        await expect(page.locator('html')).toHaveAttribute('data-platform', 'android');

        const bottom = page.getByRole('navigation', { name: 'Menu bawah' });
        for (const label of ['Beranda', 'Transaksi', 'Barang', 'Pelanggan']) {
            await expect(bottom.getByRole('link', { name: label, exact: true })).toBeVisible();
        }
        await expect(bottom.getByRole('link', { name: 'Beranda', exact: true })).toHaveAttribute(
            'aria-current',
            'page',
        );
        // Label 12px (Material 3).
        await expect(bottom.getByRole('link', { name: 'Beranda', exact: true })).toHaveCSS('font-size', '12px');

        // Tombol Catat melayang di kanan bawah, di atas menu bawah.
        const fab = page.getByRole('link', { name: 'Catat transaksi baru' });
        await expect(fab).toHaveCount(1);
        await expect(fab).toBeVisible();
        const fabBox = await fab.boundingBox();
        const navBox = await bottom.boundingBox();
        expect(fabBox.y + fabBox.height).toBeLessThanOrEqual(navBox.y);
        expect(fabBox.width).toBeGreaterThanOrEqual(48);

        // Laporan ada di lembar Lainnya, bukan di menu bawah.
        await page.getByRole('button', { name: 'Buka menu' }).click();
        await page.getByRole('link', { name: 'Laporan', exact: true }).click();
        await expect(page).toHaveURL(/\/reports\/daily$/);

        // Beranda tidak punya tombol kembali. Halaman lain punya, menuju satu tingkat di atasnya.
        await page.goto('/');
        await expect(page.getByRole('link', { name: 'Kembali' })).toHaveCount(0);
        await expect(page.locator('.navbar-brand')).toBeVisible();
        await page.goto('/products/create');
        await expect(page.locator('.navbar-brand')).toBeHidden();
        await page.getByRole('link', { name: 'Kembali' }).click();
        await expect(page).toHaveURL(/\/products$/);
        await expect(page.getByRole('heading', { name: 'Barang', level: 1 })).toBeVisible();

        // Tombol melayang hanya di halaman utama menu. Di form dan detail tidak tampil, agar tidak menutupi tombol simpan.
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
    });
});

test.describe('iOS', () => {
    test.use({ userAgent: IPHONE_UA });

    test('tombol Catat di navbar dan menu bawah gaya iOS', async ({ page }) => {
        await page.goto('/');
        await expect(page.locator('html')).toHaveAttribute('data-platform', 'ios');

        // Tidak ada tombol melayang. Tombol Catat ada di navbar atas.
        const add = page.getByRole('link', { name: 'Catat transaksi baru' });
        await expect(add).toBeVisible();
        expect(await add.evaluate((el) => !!el.closest('nav.navbar'))).toBe(true);

        // Label 10px dan menu aktif tanpa pil (Human Interface Guidelines).
        const home = page
            .getByRole('navigation', { name: 'Menu bawah' })
            .getByRole('link', { name: 'Beranda', exact: true });
        await expect(home).toHaveCSS('font-size', '10px');
        await expect(home.locator('span').first()).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');

        await add.click();
        await expect(page).toHaveURL(/\/transactions\/create$/);
        await expect(page.getByRole('link', { name: 'Kembali' })).toHaveAttribute('href', '/transactions');
    });
});
