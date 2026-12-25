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

    await page.getByLabel('Satuan baru', { exact: true }).fill(name);
    await page.getByRole('button', { name: 'Tambah satuan' }).click();
    const row = page.locator(`[data-unit-row="${name}"]`);
    await expect(row).toContainText('Belum dipakai');
    await expect(page.getByLabel('Satuan baru', { exact: true })).toHaveValue('');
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

test('pengaturan: warna satuan dipilih dari rekomendasi atau bebas', async ({ page }) => {
    const name = `w${Date.now()}`;
    const picker = page.locator('[data-color-picker]');

    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/settings');
    await page.getByLabel('Satuan baru', { exact: true }).fill(name);
    await page.getByRole('button', { name: 'Warna satuan baru' }).click();
    await expect(picker.getByRole('radio')).toHaveCount(9);
    await expect(picker.getByRole('radio', { name: 'Biru, dipakai sak' })).toBeVisible();
    await picker.getByRole('radio', { name: 'Cokelat' }).click();
    await picker.getByRole('button', { name: 'Pakai warna ini' }).click();
    await page.getByRole('button', { name: 'Tambah satuan' }).click();

    const row = page.locator(`[data-unit-row="${name}"]`);
    const open = row.getByRole('button', { name: `Warna satuan ${name}` });
    await open.click();
    await expect(picker.getByRole('radio', { name: 'Cokelat' })).toBeChecked();
    expect(await overflowingElements(page)).toEqual([]);

    await picker.getByLabel('Warna lain').fill('#ffff00');
    await picker.getByRole('button', { name: 'Simpan warna' }).click();
    await expect(page.getByText(`Warna satuan ${name} disimpan.`)).toBeVisible();
    await page.reload();
    await open.click();
    await expect(picker.getByLabel('Warna lain')).toHaveValue('#ffff00');
    await page.keyboard.press('Escape');

    await row.getByRole('button', { name: `Hapus satuan ${name}` }).click();
    await answerConfirm(page);
    await expect(row).toHaveCount(0);
});
