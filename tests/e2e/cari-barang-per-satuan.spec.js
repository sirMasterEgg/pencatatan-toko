import { test, expect } from '@playwright/test';
import { chooseOption } from './helpers.js';

async function newProduct(page, name, unit, price) {
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await chooseOption(page.getByLabel('Satuan'), unit);
    await page.getByLabel('Harga jual').fill(price);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
}

test('form transaksi: hasil cari barang dikelompokkan per satuan lalu urut nama', async ({ page }) => {
    const suffix = Date.now();
    await newProduct(page, `Grup Pasir ${suffix}`, 'kg', '18000');
    await newProduct(page, `Grup Merah ${suffix}`, 'kg', '20000');
    await newProduct(page, `Grup Sachet ${suffix}`, 'pcs', '1000');

    await page.goto('/transactions/create');
    await page.getByPlaceholder('Ketik nama barang').fill(String(suffix));

    // Form React (sejak tugas 55): hasil cari ditandai data-product-results, tiap baris data-result-line.
    const list = page.locator('[data-product-results]').first();
    await expect(list.getByRole('option', { name: new RegExp(`GRUP SACHET ${suffix}`) })).toBeVisible();
    const lines = (await list.locator('[data-result-line]').allInnerTexts()).map((t) => t.split('\n')[0].trim());
    expect(lines).toEqual(['pcs', `GRUP SACHET ${suffix}`, 'kg', `GRUP MERAH ${suffix}`, `GRUP PASIR ${suffix}`]);

    await list.getByRole('option', { name: new RegExp(`GRUP MERAH ${suffix}`) }).click();
    await expect(page.getByLabel(/^Harga per /)).toHaveValue('20.000');
});

test('form transaksi: satuan tampil sebagai lencana, di harga, dan di kolom jumlah', async ({ page }) => {
    const name = `SATUAN KEMBAR ${Date.now()}`;
    await newProduct(page, name, 'kg', '8500');
    await newProduct(page, name, 'sak', '410000');

    const rows = page.locator('[data-product-row]').filter({ hasText: name });
    await expect(rows.filter({ hasText: 'Rp8.500 / kg' }).locator('[data-unit="kg"]')).toBeVisible();
    await expect(rows.filter({ hasText: 'Rp410.000 / sak' }).locator('[data-unit="sak"]')).toBeVisible();

    await page.goto('/transactions/create');
    await page.getByPlaceholder('Ketik nama barang').fill(name);
    const option = page.getByRole('option').filter({ hasText: 'Rp410.000 / sak' });
    await expect(option.locator('[data-unit="sak"]')).toBeVisible();
    await option.click();

    await expect(page.getByLabel('Harga per sak')).toHaveValue('410.000');
    await expect(page.locator('[data-quantity-unit]')).toHaveText('sak');
    await expect(page.getByLabel('Jumlah')).toHaveValue('1');
});
