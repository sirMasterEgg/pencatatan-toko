import { test, expect } from '@playwright/test';
import { answerConfirm, chooseOption } from './helpers.js';

test('arsip: transaksi dibatalkan diarsipkan, tersembunyi, lalu dikeluarkan lagi', async ({ page }) => {
    const name = `Arsip ${Date.now()}`;

    await page.goto('/transactions/create');
    await page.getByPlaceholder('Ketik nama barang').fill(name);
    await page.getByRole('button', { name: `+ Tambah "${name}" sebagai barang baru` }).click();
    await page.getByLabel('Harga jual').fill('4000');
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
    const url = page.url();
    const number = (await page.getByRole('heading', { level: 1 }).textContent()).trim();

    // Transaksi aktif tidak punya tombol Arsipkan.
    await expect(page.getByRole('button', { name: 'Arsipkan' })).toHaveCount(0);

    await page.getByRole('button', { name: 'Batalkan transaksi' }).click();
    await answerConfirm(page);
    await expect(page.getByText('Transaksi dibatalkan.')).toBeVisible();

    await page.getByRole('button', { name: 'Arsipkan' }).click();
    await page.waitForURL(/\/transactions$/);
    await expect(page.getByText(`Transaksi ${number} dipindah ke arsip.`)).toBeVisible();
    await expect(page.getByRole('link', { name: new RegExp(number) })).toHaveCount(0);

    await chooseOption(page.getByLabel('Status', { exact: true }), 'archived');
    await page.getByRole('button', { name: 'Terapkan' }).click();
    await expect(page.getByRole('link', { name: new RegExp(number) })).toBeVisible();

    await page.goto(url);
    await expect(page.getByText(/Diarsipkan pada/)).toBeVisible();
    await page.getByRole('button', { name: 'Keluarkan dari arsip' }).click();
    await expect(page.getByText('Transaksi dikeluarkan dari arsip.')).toBeVisible();

    await page.goto('/transactions');
    await expect(page.getByRole('link', { name: new RegExp(number) })).toBeVisible();
});
