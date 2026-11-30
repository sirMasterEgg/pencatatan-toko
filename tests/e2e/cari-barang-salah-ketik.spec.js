import { test, expect } from '@playwright/test';

test('cari barang tahan salah ketik di form transaksi dan daftar barang', async ({ page }) => {
    const tag = `Q${Date.now()}`;
    const name = `Kerupuk Udang ${tag}`;

    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await page.getByLabel('Satuan').selectOption('pak');
    await page.getByLabel('Harga jual').fill('12000');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);

    await page.goto('/transactions/create');
    await page.getByPlaceholder('Ketik nama barang').fill(`krupuk udnag ${tag}`);
    const result = page.getByRole('button', { name: new RegExp(`KERUPUK UDANG ${tag}`) });
    await expect(result).toBeVisible();
    await result.click();
    await expect(page.getByLabel('Harga satuan')).toHaveValue('12.000');

    await page.goto('/products');
    await page.getByPlaceholder('Cari nama atau kode').fill(`kerupk ${tag}`);
    await page.getByRole('button', { name: 'Cari', exact: true }).click();
    await expect(page.getByText(`KERUPUK UDANG ${tag}`)).toBeVisible();
});
