import { test, expect } from '@playwright/test';
import { chooseOption, dateTimeField, overflowingElements, pickDate } from './helpers.js';

// Kolom tanggal dan pilihan bawaan browser diganti date picker, time picker, dan combobox (pola resmi shadcn),
// agar rupanya sama di Safari, Chrome, dan Firefox.
test.describe('date picker dan time picker', () => {
    test.use({ viewport: { width: 320, height: 568 } });

    test('form transaksi: tanggal lewat kalender, jam lewat time picker, tetap muat di HP 320px', async ({ page }) => {
        await page.goto('/transactions/create');
        await expect(page.locator('input[type="date"], input[type="datetime-local"], select')).toHaveCount(0);

        const field = dateTimeField(page, 'Tanggal');
        await page.getByLabel('Tanggal', { exact: true }).click();
        await expect(page.locator('[data-slot="calendar"]')).toBeVisible();
        expect(await overflowingElements(page)).toEqual([]);
        await page.keyboard.press('Escape');

        await field.getByLabel('Jam').fill('07:45');
        await expect(field).toHaveAttribute('data-value', /T07:45$/);
        await expect(page.getByRole('button', { name: 'Pakai waktu sekarang' })).toBeVisible();
    });

    test('pilihan memakai combobox, bukan select bawaan', async ({ page }) => {
        await page.goto('/transactions/create');
        const payment = page.getByLabel('Status bayar', { exact: true });
        await expect(payment).toHaveAttribute('role', 'combobox');
        await chooseOption(payment, 'unpaid');
        await expect(payment).toHaveText('Belum bayar');
        expect(await overflowingElements(page)).toEqual([]);
    });

    test('jam seukuran tombol tanggal di sebelahnya (14px)', async ({ page }) => {
        await page.goto('/transactions/create');
        const field = dateTimeField(page, 'Tanggal');
        const time = await field.getByLabel('Jam').evaluate((el) => getComputedStyle(el).fontSize);
        const date = await page.getByLabel('Tanggal', { exact: true }).evaluate((el) => getComputedStyle(el).fontSize);
        expect(time).toBe('14px');
        expect(time).toBe(date);
    });

    test('placeholder seukuran teks lain (14px)', async ({ page }) => {
        await page.goto('/transactions/create');
        const size = await page
            .getByPlaceholder('Ketik nama barang')
            .evaluate((el) => getComputedStyle(el, '::placeholder').fontSize);
        expect(size).toBe('14px');
    });

    test('input transaksi terlewat: jenis penjualan dan status bayar sama lebar, selebar kartu', async ({ page }) => {
        await page.goto('/transactions/bulk');
        const sale = await page.getByLabel('Jenis penjualan baris 1').boundingBox();
        const payment = await page.getByLabel('Status bayar baris 1').boundingBox();
        const row = await page.getByLabel('Pelanggan baris 1').boundingBox();
        expect(Math.abs(sale.width - payment.width)).toBeLessThan(1);
        expect(Math.abs(sale.x - row.x)).toBeLessThan(1);
        expect(Math.abs(payment.x + payment.width - (row.x + row.width))).toBeLessThan(1);
    });

    test('saringan transaksi: tanggal Dari bisa dipilih lalu dikosongkan', async ({ page }) => {
        await page.goto('/transactions');
        const from = page.getByLabel('Dari', { exact: true });
        await expect(from).toHaveText(/Pilih tanggal/);

        await pickDate(page, from, '2024-02-29');
        await expect(from).toHaveAttribute('data-value', '2024-02-29');
        await expect(from).toHaveText(/29\/02\/2024/);
        await page.getByRole('button', { name: 'Terapkan' }).click();
        await expect(page).toHaveURL(/from=2024-02-29/);

        await page.getByLabel('Dari', { exact: true }).click();
        await page.getByRole('button', { name: 'Kosongkan' }).click();
        await expect(page.getByLabel('Dari', { exact: true })).toHaveAttribute('data-value', '');
    });
});
