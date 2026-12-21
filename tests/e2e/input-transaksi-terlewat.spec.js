import { test, expect } from '@playwright/test';
import { chooseOption } from './helpers.js';

const noOverflow = async (page) => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
};

async function createProduct(page, name, price) {
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await chooseOption(page.getByLabel('Satuan'), 'pcs');
    await page.getByLabel('Harga jual').fill(price);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
}

async function pickProduct(page, row, search, name) {
    await page.getByLabel(`Barang baris ${row}`).fill(search);
    await page.getByRole('option', { name: new RegExp(name, 'i') }).click();
    await expect(page.getByLabel(`Barang baris ${row}`)).toHaveCount(0);
}

test('input transaksi terlewat: beberapa nota sekali simpan', async ({ page }) => {
    const suffix = Date.now();
    const kopi = `Kopi Terlewat ${suffix}`;
    const teh = `Teh Terlewat ${suffix}`;
    const customer = `Bu Tini ${suffix}`;

    await createProduct(page, kopi, '3000');
    await createProduct(page, teh, '2500');
    await page.goto('/customers/create');
    await page.getByLabel('Nama').fill(customer);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/customers$/);

    await page.goto('/transactions');
    await page.getByRole('link', { name: 'Input terlewat' }).click();
    await page.waitForURL(/\/transactions\/bulk$/);
    await expect(page.getByRole('heading', { name: 'Input transaksi terlewat' })).toBeVisible();

    // Nota 1: dua barang, pembeli umum.
    await pickProduct(page, 1, `kopi terlewat ${suffix}`, kopi);
    await expect(page.getByLabel('Harga baris 1')).toHaveValue('3.000');
    await page.getByLabel('Jumlah baris 1').fill('2');
    await page.getByLabel('Jumlah baris 1').blur();
    // Tugas 38: baris kedua muncul sendiri setelah barang baris pertama diketik.
    await expect(page.getByText('Ikut nota 1')).toBeVisible();
    await pickProduct(page, 2, `teh terlewat ${suffix}`, teh);

    // Nota 2: pelanggan, belum bayar, harga diubah.
    await page.getByRole('button', { name: '+ Nota baru' }).click();
    await expect(page.getByLabel('Nota baris 3')).toHaveValue('2');
    await page.getByLabel('Pelanggan baris 3').fill(customer);
    await page.getByRole('option', { name: new RegExp(customer, 'i') }).click();
    await chooseOption(page.getByLabel('Status bayar baris 3'), 'unpaid');
    await pickProduct(page, 3, `kopi terlewat ${suffix}`, kopi);
    await page.getByLabel('Harga baris 3').fill('2800');
    await page.getByLabel('Harga baris 3').blur();

    await expect(page.getByText('2 nota, 3 baris')).toBeVisible();
    await expect(page.getByText('Rp11.300')).toBeVisible();
    await noOverflow(page);

    // Tampilan desktop: kepala tabel terlihat dan tetap tanpa gulir mendatar.
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(page.getByText('Harga satuan').first()).toBeVisible();
    await noOverflow(page);
    await page.setViewportSize({ width: 375, height: 800 });
    await noOverflow(page);

    await page.getByRole('button', { name: 'Simpan semua' }).click();
    await page.waitForURL(/\/transactions$/);
    await expect(page.getByText('2 transaksi terlewat berhasil disimpan.')).toBeVisible();
    await expect(page.getByText(customer.toUpperCase())).toBeVisible();
});

test('input transaksi terlewat: nota yang salah tetap di layar, nota lain tersimpan', async ({ page }) => {
    const suffix = Date.now();
    const roti = `Roti Terlewat ${suffix}`;

    await createProduct(page, roti, '5000');
    await page.goto('/transactions/bulk');

    await pickProduct(page, 1, `roti terlewat ${suffix}`, roti);
    await page.getByRole('button', { name: '+ Nota baru' }).click();
    // Tugas 38: baris 2 sudah ada sebelum "+ Nota baru", jadi tunggu sampai baris itu menjadi nota 2.
    await expect(page.getByLabel('Nota baris 2')).toHaveValue('2');
    await page.getByLabel('Barang baris 2').fill('tidak dipilih');

    await page.getByRole('button', { name: 'Simpan semua' }).click();
    await expect(page.getByText('1 transaksi tersimpan')).toBeVisible();
    await expect(page.getByText('Pilih barang dari daftar.')).toBeVisible();
    await expect(page.getByLabel('Barang baris 1')).toHaveValue('tidak dipilih');
    await noOverflow(page);
});
