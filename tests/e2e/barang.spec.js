import { test, expect } from '@playwright/test';
import { chooseOption } from './helpers.js';

test('barang: tambah, lihat detail, tambah harga, ubah nama', async ({ page }) => {
    const name = `Gula E2E ${Date.now()}`;

    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await chooseOption(page.getByLabel('Satuan'), 'kg');
    await page.getByLabel('Harga jual').fill('15000');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();

    // Tugas 11: setelah simpan kembali ke daftar barang.
    await page.waitForURL(/\/products$/);
    await expect(page.getByText('Barang berhasil ditambahkan.')).toBeVisible();

    // Tugas 14: nama tersimpan dalam huruf besar.
    await expect(page.getByText(name.toUpperCase(), { exact: true })).toBeVisible();

    await page.goto(`/products?q=${encodeURIComponent(name)}`);
    await page.getByRole('link', { name }).click();
    await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible();
    await expect(page.getByText('Rp15.000').first()).toBeVisible();

    await page.getByLabel('Harga jual').fill('17500');
    await page.getByRole('button', { name: 'Simpan harga' }).click();
    await expect(page.getByText('Harga baru berhasil disimpan.')).toBeVisible();
    await expect(page.getByText('Rp17.500').first()).toBeVisible();

    await page.getByRole('link', { name: 'Ubah' }).click();
    await page.getByLabel('Nama').fill(`${name} Baru`);
    await page.getByRole('button', { name: 'Simpan' }).click();
    await expect(page.getByText('Barang berhasil diperbarui.')).toBeVisible();

    await page.goto('/products');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
});

test('barang: simpan dan tambah lagi membuka form kosong', async ({ page }) => {
    const name = `Kopi E2E ${Date.now()}`;

    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await chooseOption(page.getByLabel('Satuan'), 'pcs');
    await page.getByLabel('Harga jual').fill('5000');
    await page.getByRole('button', { name: 'Simpan dan tambah lagi' }).click();

    await page.waitForURL(/\/products\/create$/);
    await expect(page.getByText('Barang berhasil ditambahkan.')).toBeVisible();
    await expect(page.getByLabel('Nama')).toHaveValue('');
    await expect(page.getByLabel('Harga jual')).toHaveValue('');

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    await page.goto(`/products?q=${encodeURIComponent(name)}`);
    await expect(page.getByRole('link', { name })).toBeVisible();
});

test('barang: kolom harga langsung diberi titik ribuan', async ({ page }) => {
    const name = `Minyak E2E ${Date.now()}`;

    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await chooseOption(page.getByLabel('Satuan'), 'liter');

    await page.getByLabel('Harga jual').pressSequentially('1500000');
    await expect(page.getByLabel('Harga jual')).toHaveValue('1.500.000');

    // Menyisipkan angka di tengah tetap rapi dan kursor tidak lompat ke akhir.
    await page.getByLabel('Harga modal').pressSequentially('12000');
    await page.getByLabel('Harga modal').press('Home');
    await page.getByLabel('Harga modal').press('ArrowRight');
    await page.getByLabel('Harga modal').pressSequentially('5');
    await expect(page.getByLabel('Harga modal')).toHaveValue('152.000');
    await page.getByLabel('Harga modal').pressSequentially('9');
    await expect(page.getByLabel('Harga modal')).toHaveValue('1.592.000');

    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);

    await page.goto(`/products?q=${encodeURIComponent(name)}`);
    await expect(page.getByText('Rp1.500.000')).toBeVisible();
});
