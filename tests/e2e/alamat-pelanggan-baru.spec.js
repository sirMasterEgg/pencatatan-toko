import { test, expect } from '@playwright/test';

test('form transaksi: pelanggan baru dengan alamat opsional', async ({ page }) => {
    const suffix = Date.now();
    const item = `Roti ${suffix}`;

    await page.goto('/transactions/create');
    await page.getByPlaceholder('Ketik nama barang').fill(item);
    await page.getByRole('button', { name: `+ Tambah "${item}" sebagai barang baru` }).click();
    await page.getByLabel('Harga jual').fill('5000');

    await page.getByPlaceholder(/Cari nama atau nomor HP/).fill(`Bu Lina ${suffix}`);
    await page.getByRole('button', { name: '+ Pelanggan baru' }).click();
    await expect(page.getByLabel('Alamat (opsional)')).toBeVisible();
    await page.getByLabel('Alamat (opsional)').fill('jl. mawar 7');

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
    await expect(page.getByText(`BU LINA ${suffix} - JL. MAWAR 7`)).toBeVisible();
});
