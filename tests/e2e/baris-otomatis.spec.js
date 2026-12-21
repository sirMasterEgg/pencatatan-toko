import { test, expect } from '@playwright/test';
import { chooseOption } from './helpers.js';

async function createProduct(page, name, price) {
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await chooseOption(page.getByLabel('Satuan'), 'pcs');
    await page.getByLabel('Harga jual').fill(price);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
}

test('form transaksi: baris barang baru muncul sendiri, tanpa tombol tambah barang', async ({ page }) => {
    const suffix = Date.now();
    const kopi = `Kopi Otomatis ${suffix}`;
    const teh = `Teh Otomatis ${suffix}`;
    await createProduct(page, kopi, '3000');
    await createProduct(page, teh, '2000');

    await page.goto('/transactions/create');
    await expect(page.getByRole('button', { name: '+ Tambah barang' })).toHaveCount(0);
    const search = page.getByPlaceholder('Ketik nama barang');
    await expect(search).toHaveCount(1);

    // Mengetik di baris pertama memunculkan baris kosong kedua.
    await search.first().fill(`kopi otomatis ${suffix}`);
    await expect(search).toHaveCount(2);
    await page.getByRole('option', { name: new RegExp(`^${kopi}`, 'i') }).click();
    await expect(search).toHaveCount(1);

    await search.fill(`teh otomatis ${suffix}`);
    await page.getByRole('option', { name: new RegExp(`^${teh}`, 'i') }).click();
    await expect(search).toHaveCount(1);
    await expect(page.getByText('Rp5.000').first()).toBeVisible();

    // Baris kosong di bawah diabaikan saat simpan.
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
    await expect(page.getByText(kopi.toUpperCase())).toBeVisible();
    await expect(page.getByText(teh.toUpperCase())).toBeVisible();
});

test('input transaksi terlewat: baris barang baru muncul sendiri', async ({ page }) => {
    const suffix = Date.now();
    const roti = `Roti Otomatis ${suffix}`;
    await createProduct(page, roti, '4000');

    await page.goto('/transactions/bulk');
    await expect(page.getByRole('button', { name: '+ Tambah barang' })).toHaveCount(0);

    await page.getByLabel('Barang baris 1').fill(`roti otomatis ${suffix}`);
    await expect(page.getByLabel('Barang baris 2')).toBeVisible();
    await page.getByRole('option', { name: new RegExp(roti, 'i') }).click();
    await expect(page.getByText('Ikut nota 1')).toBeVisible();
    await expect(page.getByText('1 nota, 1 baris')).toBeVisible();

    // Nota baru menggantikan baris kosong di bawah.
    await page.getByRole('button', { name: '+ Nota baru' }).click();
    await expect(page.getByLabel('Nota baris 2')).toHaveValue('2');
    await expect(page.getByText('Ikut nota 1')).toHaveCount(0);

    await page.getByRole('button', { name: 'Simpan semua' }).click();
    await page.waitForURL(/\/transactions$/);
    await expect(page.getByText('1 transaksi terlewat berhasil disimpan.')).toBeVisible();
});
