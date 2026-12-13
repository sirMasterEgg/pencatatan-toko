import { test, expect } from '@playwright/test';

test('satu saluran: tidak ada pilihan saluran di form, detail, dan laporan', async ({ page }) => {
    const name = `Satu Pintu ${Date.now()}`;

    await page.goto('/transactions/create');
    await expect(page.getByLabel('Status bayar')).toBeVisible();
    await expect(page.getByText('Saluran')).toHaveCount(0);

    await page.getByPlaceholder('Ketik nama barang').fill(name);
    await page.getByRole('button', { name: `+ Tambah "${name}" sebagai barang baru` }).click();
    await page.getByLabel('Harga jual').fill('5000');
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
    await expect(page.getByText('Saluran')).toHaveCount(0);

    await page.goto('/transactions/bulk');
    await expect(page.getByText('Saluran')).toHaveCount(0);

    await page.goto('/reports/daily');
    await expect(page.getByText('Per saluran')).toHaveCount(0);
});
