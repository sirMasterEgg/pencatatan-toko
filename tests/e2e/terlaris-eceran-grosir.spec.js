import { test, expect } from '@playwright/test';
import { chooseOption } from './helpers.js';

async function sell(page, product, saleType, price) {
    await page.goto('/transactions/create');
    await chooseOption(page.getByLabel('Jenis penjualan'), saleType);
    await page.getByPlaceholder('Ketik nama barang').fill(product);
    await page.getByRole('button', { name: `+ Tambah "${product}" sebagai barang baru` }).click();
    await page.getByLabel('Harga jual').fill(price);
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
}

test('laporan: barang terlaris dipisah eceran dan grosir', async ({ page }) => {
    const suffix = Date.now();
    const eceran = `Eceran Laku ${suffix}`;
    const grosir = `Grosir Laku ${suffix}`;

    await sell(page, eceran, 'retail', '9999000');
    await sell(page, grosir, 'wholesale', '9999000');

    await page.goto('/reports/daily');
    // Kartu shadcn/ui ditandai data-slot="card" (laporan React sejak tugas 44).
    const retailCard = page.locator('[data-slot="card"]', {
        has: page.getByRole('heading', { name: 'Barang terlaris eceran' }),
    });
    const wholesaleCard = page.locator('[data-slot="card"]', {
        has: page.getByRole('heading', { name: 'Barang terlaris grosir' }),
    });

    await expect(retailCard.getByText(eceran.toUpperCase())).toBeVisible();
    await expect(retailCard.getByText(grosir.toUpperCase())).toHaveCount(0);
    await expect(wholesaleCard.getByText(grosir.toUpperCase())).toBeVisible();
    await expect(wholesaleCard.getByText(eceran.toUpperCase())).toHaveCount(0);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
});
