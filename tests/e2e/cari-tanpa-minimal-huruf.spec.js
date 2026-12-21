import { test, expect } from '@playwright/test';

test('form transaksi: cari barang dan pelanggan langsung jalan dari huruf pertama', async ({ page }) => {
    const suffix = Date.now();
    const name = `Wafer ${suffix}`;

    await page.goto('/transactions/create');
    await page.getByPlaceholder('Ketik nama barang').fill(name);
    await page.getByRole('button', { name: `+ Tambah "${name}" sebagai barang baru` }).click();
    await page.getByLabel('Harga jual').fill('2000');
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);

    await page.goto('/transactions/create');
    await page.getByPlaceholder('Ketik nama barang').fill('w');
    await expect(page.getByRole('button', { name: '+ Tambah "w" sebagai barang baru' })).toBeVisible();
    // Form React (sejak tugas 55): hasil cari ditandai data-product-results.
    await expect(page.locator('[data-product-results]').first().getByRole('option').first()).toBeVisible();

    await page.getByPlaceholder(/Cari nama atau nomor HP/).fill('b');
    await expect(page.getByRole('button', { name: '+ Pelanggan baru' })).toBeVisible();
});
