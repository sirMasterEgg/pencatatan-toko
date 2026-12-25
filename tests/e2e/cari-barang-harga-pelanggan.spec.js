import { test, expect } from '@playwright/test';
import { chooseOption } from './helpers.js';

// Tugas 80: kolom cari barang di form harga khusus.

async function newProduct(page, name, price, code = '') {
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await chooseOption(page.getByLabel('Satuan'), 'kg');
    if (code) {
        await page.getByLabel('Kode').fill(code);
    }
    await page.getByLabel('Harga jual').fill(price);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
}

async function newCustomer(page, name) {
    await page.goto('/customers/create');
    await page.getByLabel('Nama').fill(name);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/customers$/);
    await page.goto(`/customers?q=${encodeURIComponent(name)}`);
    await page.getByRole('link', { name }).click();
    await page.waitForURL(/\/customers\/\d+$/);
}

test('harga pelanggan: cari barang dengan nama, kode, dan salah ketik', async ({ page }) => {
    const suffix = Date.now();
    const product = `Gula Pasir Cari ${suffix}`;
    const label = `${product.toUpperCase()} (kg) - Rp18.000`;
    await newProduct(page, product, '18000', `GPC${suffix}`);
    await newCustomer(page, `Bu Cari ${suffix}`);

    const search = page.getByLabel('Barang', { exact: true });

    // Salah ketik tetap ketemu.
    await search.fill(`pasirr ${suffix}`);
    await expect(page.getByRole('option', { name: label })).toBeVisible();

    // Tidak ada yang cocok.
    await search.fill(`tidakada ${suffix}`);
    await expect(page.getByText('Tidak ada barang yang cocok.')).toBeVisible();

    // Kode, lalu Enter memilih satu-satunya hasil tanpa mengirim form.
    await search.fill(`gpc${suffix}`);
    await search.press('Enter');
    const selected = page.locator('[data-selected-product]');
    await expect(selected.locator('[data-unit="kg"]')).toBeVisible();
    await expect(selected).toContainText(product.toUpperCase());
    await expect(selected).toContainText('Rp18.000 / kg');
    await expect(page.getByText('Harga khusus berhasil disimpan.')).toHaveCount(0);

    // Ganti memunculkan kolom cari lagi.
    await page.getByRole('button', { name: 'Ganti' }).click();
    await expect(page.locator('[data-selected-product]')).toHaveCount(0);
    await search.fill(product);
    await page.getByRole('option', { name: label }).click();

    await page.getByLabel('Harga pelanggan').fill('17000');
    await page.getByRole('button', { name: 'Simpan harga khusus' }).click();
    await expect(page.getByText('Harga khusus berhasil disimpan.')).toBeVisible();
    await expect(page.locator('[data-special-price]')).toHaveCount(1);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
});
