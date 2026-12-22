import { test, expect } from '@playwright/test';
import { chooseOption } from './helpers.js';

// Tugas 46: form tambah, ubah, dan detail barang sebagai halaman React.
test('barang React: form tambah, detail, harga baru, dan ubah', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const suffix = Date.now();
    const name = `react barang ${suffix}`;

    await page.goto('/products/create');
    await expect(page).toHaveTitle('Tambah Barang - Catatan Toko');
    // Nama tampil huruf besar saat diketik (tugas 14).
    expect(await page.getByLabel('Nama').evaluate((el) => getComputedStyle(el).textTransform)).toBe('uppercase');

    await page.getByLabel('Nama').fill(name);
    await chooseOption(page.getByLabel('Satuan'), 'kg');
    await page.getByLabel('Harga jual').fill('15000');
    await expect(page.getByLabel('Harga jual')).toHaveValue('15.000');
    await page.getByLabel('Harga modal').fill('12000');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
    await expect(page.getByText('Barang berhasil ditambahkan.')).toBeVisible();

    // Nama dan satuan kembar: galat dari server tampil tanpa menghapus isian.
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await chooseOption(page.getByLabel('Satuan'), 'kg');
    await page.getByLabel('Harga jual').fill('1000');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await expect(page.getByText('Barang dengan nama dan satuan ini sudah ada.')).toBeVisible();
    await expect(page.getByLabel('Nama')).toHaveValue(name);
    await expect(page.getByLabel('Harga jual')).toHaveValue('1.000');

    await page.goto(`/products?q=${encodeURIComponent(name)}`);
    await page.getByRole('link', { name: new RegExp(name.toUpperCase()) }).click();
    await expect(page.getByRole('heading', { name: name.toUpperCase(), level: 1 })).toBeVisible();
    await expect(page).toHaveTitle(`${name.toUpperCase()} - Catatan Toko`);

    // Harga modal saat ini sudah terisi dengan titik ribuan. Harga baru menambah riwayat.
    await expect(page.getByLabel('Harga modal')).toHaveValue('12.000');
    await page.getByLabel('Harga jual').fill('16500');
    await page.getByLabel('Catatan').fill('naik');
    await page.getByRole('button', { name: 'Simpan harga' }).click();
    await expect(page.getByText('Harga baru berhasil disimpan.')).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Rp16.500' })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Rp15.000' })).toBeVisible();
    await expect(page.getByLabel('Harga jual')).toHaveValue('');

    // Harga jual boleh kosong jika hanya harga modal yang berubah: harga jual tetap.
    await page.getByLabel('Harga modal').fill('13000');
    await page.getByRole('button', { name: 'Simpan harga' }).click();
    await expect(page.getByRole('cell', { name: 'Rp13.000' })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Rp16.500' })).toHaveCount(2);

    // Ubah: tidak ada tombol "Simpan dan tambah lagi", status bisa diganti.
    await page.getByRole('link', { name: 'Ubah' }).click();
    await expect(page.getByRole('heading', { name: 'Ubah barang' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Simpan dan tambah lagi' })).toHaveCount(0);
    await chooseOption(page.getByLabel('Status'), 'inactive');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await expect(page.getByText('Barang berhasil diperbarui.')).toBeVisible();
    await expect(page.getByText('Nonaktif')).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);
});
