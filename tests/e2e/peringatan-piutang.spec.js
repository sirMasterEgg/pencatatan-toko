import { test, expect } from '@playwright/test';
import { pickDateTime, chooseOption } from './helpers.js';

test('peringatan belum lunas tampil di laporan dan beranda dari tanggal berapa pun', async ({ page }) => {
    const name = `Piutang ${Date.now()}`;

    // Transaksi belum bayar tiga hari lalu.
    await page.goto('/transactions/create');
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
    const pad = (n) => String(n).padStart(2, '0');
    const local = `${threeDaysAgo.getFullYear()}-${pad(threeDaysAgo.getMonth() + 1)}-${pad(threeDaysAgo.getDate())}T10:00`;
    await pickDateTime(page, 'Tanggal', local);
    await chooseOption(page.getByLabel('Status bayar'), 'unpaid');
    await page.getByPlaceholder('Ketik nama barang').fill(name);
    await page.getByRole('button', { name: `+ Tambah "${name}" sebagai barang baru` }).click();
    await page.getByLabel('Harga jual').fill('7500');
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
    const number = (await page.getByRole('heading', { level: 1 }).textContent()).trim();

    // Laporan hari ini tetap memperingatkan transaksi itu.
    await page.goto('/reports/daily');
    const warning = page.locator('[data-outstanding]');
    await expect(warning).toBeVisible();
    await expect(warning).toContainText('transaksi belum lunas');
    await expect(warning.getByRole('link', { name: new RegExp(number) })).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    await page.goto('/');
    await expect(page.locator('[data-outstanding]').getByRole('link', { name: new RegExp(number) })).toBeVisible();

    // Setelah lunas, transaksi itu hilang dari peringatan.
    await page
        .locator('[data-outstanding]')
        .getByRole('link', { name: new RegExp(number) })
        .click();
    await chooseOption(page.getByLabel('Status bayar', { exact: true }), 'paid');
    await page.getByRole('button', { name: 'Simpan status bayar' }).click();
    await page.goto('/reports/daily');
    await expect(page.getByRole('link', { name: new RegExp(number) })).toHaveCount(0);
});
