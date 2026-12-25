import { test, expect } from '@playwright/test';
import { answerConfirm, overflowingElements } from './helpers.js';

// Halaman Pengaturan: tambah satuan, ubah desimalnya, lalu hapus.
test('pengaturan: tambah, ubah, dan hapus satuan', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const name = `uji${Date.now()}`;

    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Buka menu' }).click();
    await page.getByRole('link', { name: 'Pengaturan', exact: true }).click();
    await expect(page).toHaveTitle('Pengaturan - Catatan Toko');

    await page.getByLabel('Satuan baru').fill(name);
    await page.getByRole('button', { name: 'Tambah satuan' }).click();
    const row = page.locator(`[data-unit-row="${name}"]`);
    await expect(row).toContainText('Belum dipakai');
    await expect(page.getByLabel('Satuan baru')).toHaveValue('');
    expect(await overflowingElements(page)).toEqual([]);

    const decimal = row.getByRole('switch');
    await decimal.click();
    await expect(decimal).toBeChecked();

    await page.goto('/products/create');
    await expect(page.getByLabel('Satuan')).toBeVisible();

    await page.goto('/settings');
    await expect(decimal).toBeChecked();
    await row.getByRole('button', { name: `Hapus satuan ${name}` }).click();
    await answerConfirm(page, { message: `Hapus satuan ${name}?` });
    await expect(row).toHaveCount(0);

    expect(errors).toEqual([]);
});
