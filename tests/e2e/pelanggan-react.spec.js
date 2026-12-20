import { test, expect } from '@playwright/test';

// Tugas 48: halaman pelanggan sebagai halaman React.
test('pelanggan React: tambah, cari, harga khusus, dan hentikan', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const suffix = Date.now();
    const name = `react pelanggan ${suffix}`;

    const product = `Barang Khusus ${suffix}`;
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(product);
    await page.getByLabel('Satuan').selectOption('pcs');
    await page.getByLabel('Harga jual').fill('5000');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);

    await page.goto('/customers/create');
    await expect(page).toHaveTitle('Tambah Pelanggan - Catatan Toko');
    // Nama dan alamat tampil huruf besar saat diketik (tugas 24).
    expect(await page.getByLabel('Nama').evaluate((el) => getComputedStyle(el).textTransform)).toBe('uppercase');
    expect(await page.getByLabel('Alamat').evaluate((el) => getComputedStyle(el).textTransform)).toBe('uppercase');

    await page.getByLabel('Nama').fill(name);
    await page.getByLabel('Alamat').fill('jl. react');
    await page.getByLabel('Jenis penjualan bawaan').selectOption('wholesale');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/customers$/);
    await expect(page.getByText('Pelanggan berhasil ditambahkan.')).toBeVisible();

    // Cari lewat Enter.
    await page.getByPlaceholder('Cari nama atau nomor HP').fill(String(suffix));
    await page.getByPlaceholder('Cari nama atau nomor HP').press('Enter');
    await expect(page).toHaveURL(new RegExp(`q=${suffix}`));
    await page.getByRole('link', { name: `${name.toUpperCase()} - JL. REACT` }).click();
    await expect(page.getByRole('heading', { name: `${name.toUpperCase()} - JL. REACT`, level: 1 })).toBeVisible();
    await expect(page.getByText('Grosir', { exact: true })).toBeVisible();
    await expect(page.getByText('Belum ada harga khusus.')).toBeVisible();

    // Harga khusus untuk barang tadi, lalu dihentikan.
    await page.getByLabel('Barang', { exact: true }).fill(product);
    await page.getByRole('button', { name: `${product.toUpperCase()} (pcs) - Rp5.000` }).click();
    await page.getByLabel('Harga pelanggan').fill('4321');
    await expect(page.getByLabel('Harga pelanggan')).toHaveValue('4.321');
    await page.getByRole('button', { name: 'Simpan harga khusus' }).click();
    await expect(page.getByText('Harga khusus berhasil disimpan.')).toBeVisible();
    await expect(page.locator('[data-special-price]')).toHaveCount(1);
    await expect(page.getByLabel('Harga pelanggan')).toHaveValue('');

    page.once('dialog', (dialog) => {
        expect(dialog.message()).toBe('Hentikan harga khusus barang ini?');
        dialog.accept();
    });
    await page.getByRole('button', { name: 'Hentikan' }).click();
    await expect(page.getByText('Harga khusus dihentikan.')).toBeVisible();
    await expect(page.locator('[data-special-price]')).toHaveCount(0);
    await expect(page.getByRole('cell', { name: 'Dihentikan', exact: true })).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);
});
