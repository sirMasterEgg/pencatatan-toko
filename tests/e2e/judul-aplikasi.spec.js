import { test, expect } from '@playwright/test';

// Tugas 40: server e2e memakai APP_NAME=pencatatan-toko (lihat playwright.config.js),
// tetapi navbar dan judul tab tetap "Catatan Toko".
test('navbar dan judul tab menampilkan Catatan Toko', async ({ page }) => {
    await page.goto('/products');

    await expect(page.locator('.navbar-brand')).toHaveText('Catatan Toko');
    await expect(page).toHaveTitle('Barang - Catatan Toko');
    await expect(page.getByText('pencatatan-toko')).toHaveCount(0);
});
