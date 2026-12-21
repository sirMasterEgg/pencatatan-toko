import { test, expect } from '@playwright/test';
import { chooseOption } from './helpers.js';

test('jenis penjualan: mengikuti setelan pelanggan, bisa diganti per nota', async ({ page }) => {
    const suffix = Date.now();
    const customer = `Toko Grosir ${suffix}`;
    const product = `Beras Grosir ${suffix}`;

    await page.goto('/customers/create');
    await page.getByLabel('Nama').fill(customer);
    await chooseOption(page.getByLabel('Jenis penjualan bawaan'), 'wholesale');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/customers$/);

    await page.goto('/transactions/create');
    await expect(page.getByLabel('Jenis penjualan')).toHaveAttribute('data-value', 'retail');

    await page.getByPlaceholder(/Cari nama atau nomor HP/).fill(customer);
    await page.getByRole('option', { name: new RegExp(customer, 'i') }).click();
    await expect(page.getByLabel('Jenis penjualan')).toHaveAttribute('data-value', 'wholesale');

    await page.getByPlaceholder('Ketik nama barang').fill(product);
    await page.getByRole('button', { name: `+ Tambah "${product}" sebagai barang baru` }).click();
    await page.getByLabel('Harga jual').fill('250000');

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
    await expect(page.getByText('Grosir', { exact: true })).toBeVisible();

    // Pelanggan diganti ke pembeli umum: kembali ke Eceran.
    await page.goto('/transactions/create');
    await page.getByPlaceholder(/Cari nama atau nomor HP/).fill(customer);
    await page.getByRole('option', { name: new RegExp(customer, 'i') }).click();
    await page.getByRole('button', { name: 'Ganti' }).click();
    await expect(page.getByLabel('Jenis penjualan')).toHaveAttribute('data-value', 'retail');
});
