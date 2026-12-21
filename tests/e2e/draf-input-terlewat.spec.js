import { test, expect } from '@playwright/test';
import { answerConfirm, chooseOption } from './helpers.js';

async function createProduct(page, name, price) {
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await chooseOption(page.getByLabel('Satuan'), 'pcs');
    await page.getByLabel('Harga jual').fill(price);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
}

test('input transaksi terlewat: simpan draf, lanjutkan, lalu simpan semua', async ({ page }) => {
    const suffix = Date.now();
    const susu = `Susu Draf ${suffix}`;
    await createProduct(page, susu, '6000');

    await page.goto('/transactions/bulk');
    await page.getByLabel('Barang baris 1').fill(`susu draf ${suffix}`);
    await page.getByRole('option', { name: new RegExp(susu, 'i') }).click();
    await page.getByLabel('Jumlah baris 1').fill('3');
    await page.getByLabel('Jumlah baris 1').blur();
    await expect(page.getByText('Rp18.000').first()).toBeVisible();

    await page.getByRole('button', { name: 'Simpan draf' }).click();
    await expect(page.getByText(/Draf tersimpan/)).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    // Buka lagi: isian kembali.
    await page.goto('/transactions');
    await page.goto('/transactions/bulk');
    await expect(page.getByText(/Draf tersimpan/)).toBeVisible();
    await expect(page.getByText(susu.toUpperCase())).toBeVisible();
    await expect(page.getByLabel('Jumlah baris 1')).toHaveValue('3');

    await page.getByRole('button', { name: 'Simpan semua' }).click();
    await page.waitForURL(/\/transactions$/);
    await expect(page.getByText('1 transaksi terlewat berhasil disimpan.')).toBeVisible();

    // Setelah tersimpan, draf hilang.
    await page.goto('/transactions/bulk');
    await expect(page.getByText(/Draf tersimpan/)).toHaveCount(0);
    await expect(page.getByLabel('Barang baris 1')).toHaveValue('');
});

test('input transaksi terlewat: buang draf mengosongkan tabel', async ({ page }) => {
    const suffix = Date.now();
    const teh = `Teh Draf ${suffix}`;
    await createProduct(page, teh, '3000');

    await page.goto('/transactions/bulk');
    await page.getByLabel('Barang baris 1').fill(`teh draf ${suffix}`);
    await page.getByRole('option', { name: new RegExp(teh, 'i') }).click();
    await page.getByRole('button', { name: 'Simpan draf' }).click();
    await expect(page.getByText(/Draf tersimpan/)).toBeVisible();

    await page.getByRole('button', { name: 'Buang draf' }).click();
    await answerConfirm(page);
    await expect(page.getByText(/Draf tersimpan/)).toHaveCount(0);
    await expect(page.getByLabel('Barang baris 1')).toHaveValue('');

    await page.reload();
    await expect(page.getByText(/Draf tersimpan/)).toHaveCount(0);
});
