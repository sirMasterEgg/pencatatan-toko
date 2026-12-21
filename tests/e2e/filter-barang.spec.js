import { test, expect } from '@playwright/test';
import { chooseOption } from './helpers.js';

async function newProduct(page, name, unit, price) {
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await chooseOption(page.getByLabel('Satuan', { exact: true }), unit);
    await page.getByLabel('Harga jual').fill(price);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
}

test('daftar barang: filter satuan dan rentang harga, lalu urutkan', async ({ page }) => {
    const suffix = Date.now();
    await newProduct(page, `Filter Beras ${suffix}`, 'kg', '12000');
    await newProduct(page, `Filter Gula ${suffix}`, 'kg', '18000');
    await newProduct(page, `Filter Sabun ${suffix}`, 'pcs', '4000');

    await page.goto('/products');
    await page.getByPlaceholder('Cari nama atau kode').fill(String(suffix));

    await page.getByRole('button', { name: 'Filter lainnya' }).click();
    await chooseOption(page.getByLabel('Satuan', { exact: true }), 'kg');
    await page.getByLabel('Harga minimal').pressSequentially('15000');
    await expect(page.getByLabel('Harga minimal')).toHaveValue('15.000');
    await page.getByRole('button', { name: 'Cari' }).click();

    await expect(page.getByText(`FILTER GULA ${suffix}`)).toBeVisible();
    await expect(page.getByText(`FILTER BERAS ${suffix}`)).toHaveCount(0);
    await expect(page.getByText(`FILTER SABUN ${suffix}`)).toHaveCount(0);
    // Panel filter tetap terbuka karena ada filter yang dipakai.
    await expect(page.getByLabel('Satuan', { exact: true })).toHaveAttribute('data-value', 'kg');

    await page.getByRole('link', { name: 'Reset' }).click();
    // Tunggu daftar tanpa filter tampil (Inertia) sebelum mengetik lagi.
    await expect(page).toHaveURL(/\/products$/);
    await page.getByPlaceholder('Cari nama atau kode').fill(String(suffix));
    await chooseOption(page.getByLabel('Urutkan'), 'price_desc');
    await page.getByRole('button', { name: 'Cari' }).click();

    // Daftar barang React (sejak tugas 45): baris ditandai data-product-row, nama data-product-name.
    // toHaveText menunggu sampai hasil pencarian Inertia tampil.
    await expect(page.locator('[data-product-row] [data-product-name]')).toHaveText([
        `FILTER GULA ${suffix}`,
        `FILTER BERAS ${suffix}`,
        `FILTER SABUN ${suffix}`,
    ]);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
});
