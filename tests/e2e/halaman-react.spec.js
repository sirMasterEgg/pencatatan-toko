import { test, expect } from '@playwright/test';
import { chooseOption } from './helpers.js';

// Tugas 50: semua halaman React (tugas 43 sampai 49) di lebar 375px:
// judul tab "<halaman> - Catatan Toko", tanpa gulir mendatar, tanpa galat konsol,
// dan pindah antarhalaman lewat menu tanpa memuat ulang browser.
test('semua halaman React rapi di 375px tanpa galat', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(`${page.url()} ${m.text()}`));

    const suffix = Date.now();

    // Data uji: satu barang, satu pelanggan, satu transaksi.
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(`Barang Cek ${suffix}`);
    await chooseOption(page.getByLabel('Satuan'), 'pcs');
    await page.getByLabel('Harga jual').fill('5000');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
    await page.goto(`/products?q=${encodeURIComponent(`Barang Cek ${suffix}`)}`);
    await page.getByRole('link', { name: new RegExp(`BARANG CEK ${suffix}`) }).click();
    await page.waitForURL(/\/products\/\d+$/);
    const productUrl = new URL(page.url()).pathname;

    await page.goto('/customers/create');
    await page.getByLabel('Nama').fill(`Pelanggan Cek ${suffix}`);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/customers$/);
    await page.goto(`/customers?q=${suffix}`);
    await page.getByRole('link', { name: new RegExp(`PELANGGAN CEK ${suffix}`) }).click();
    await page.waitForURL(/\/customers\/\d+$/);
    const customerUrl = new URL(page.url()).pathname;

    await page.goto('/transactions/create');
    await page.getByPlaceholder('Ketik nama barang').fill(`Barang Cek ${suffix}`);
    await page
        .getByRole('option', { name: new RegExp(`Barang Cek ${suffix}`, 'i') })
        .first()
        .click();
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
    const transactionUrl = new URL(page.url()).pathname;

    const pages = [
        ['/', 'Beranda'],
        ['/reports/daily', 'Laporan harian'],
        ['/products', 'Barang'],
        ['/products/create', 'Tambah Barang'],
        [productUrl, `BARANG CEK ${suffix}`],
        [`${productUrl}/edit`, 'Ubah Barang'],
        ['/products/bulk-price', 'Ubah harga massal'],
        ['/customers', 'Pelanggan'],
        ['/customers/create', 'Tambah Pelanggan'],
        [customerUrl, `PELANGGAN CEK ${suffix}`],
        [`${customerUrl}/edit`, 'Ubah Pelanggan'],
        ['/transactions', 'Transaksi'],
        [transactionUrl, null],
    ];

    for (const [url, title] of pages) {
        await page.goto(url);
        await expect(page.locator('#app header.navbar')).toBeVisible();
        if (title) {
            await expect(page).toHaveTitle(`${title} - Catatan Toko`);
        }
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
        expect(overflow, `gulir mendatar di ${url}`).toBe(false);
    }

    // Pindah lewat menu antarhalaman React tidak memuat ulang browser (penanda di window tetap ada).
    await page.goto('/');
    await page.evaluate(() => {
        window.__tetap = true;
    });
    for (const [label, path] of [
        ['Barang', /\/products$/],
        ['Pelanggan', /\/customers$/],
        ['Transaksi', /\/transactions$/],
        ['Laporan', /\/reports\/daily$/],
    ]) {
        // Sejak tugas 97 semua menu ada di menu samping (Sidebar resmi), di HP dibuka dengan "Buka menu".
        const menu = page.locator('[data-slot="sidebar"][data-mobile="true"]');
        await page.getByRole('button', { name: 'Buka menu' }).click();
        await menu.getByRole('link', { name: label, exact: true }).click();
        await expect(page).toHaveURL(path);
        // Menu tertutup lagi setelah dipilih.
        await expect(menu).toHaveCount(0);
    }
    expect(await page.evaluate(() => window.__tetap)).toBe(true);

    expect(errors).toEqual([]);
});
