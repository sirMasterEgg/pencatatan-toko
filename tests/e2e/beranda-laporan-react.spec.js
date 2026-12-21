import { test, expect } from '@playwright/test';
import { pickDate } from './helpers.js';

// Tugas 44: beranda dan laporan harian adalah halaman React; menu tetap membuka halaman Blade.
test('beranda React: tombol, menu, dan pindah ke halaman Blade', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto('/');
    await expect(page).toHaveTitle('Beranda - Catatan Toko');
    await expect(page.locator('.navbar-brand')).toHaveText('Catatan Toko');
    await expect(page.getByRole('link', { name: '+ Transaksi baru' })).toHaveAttribute('href', '/transactions/create');

    // Menu Barang (masih Blade di tugas 44) terbuka dengan muat ulang penuh, tanpa galat.
    // Sejak tugas 97 ada di menu samping, di HP dibuka dengan "Buka menu".
    await page.getByRole('button', { name: 'Buka menu' }).click();
    await page.getByRole('link', { name: 'Barang', exact: true }).click();
    await page.waitForURL(/\/products$/);
    await expect(page.getByRole('heading', { name: 'Barang', level: 1 })).toBeVisible();
    await expect(page).toHaveTitle('Barang - Catatan Toko');

    // Dari halaman Blade kembali ke laporan React.
    await page.goto('/reports/daily');
    await expect(page).toHaveTitle('Laporan harian - Catatan Toko');
    expect(errors).toEqual([]);
});

test('laporan React: pilih tanggal lewat date picker', async ({ page }) => {
    await page.goto('/reports/daily');
    await pickDate(page, page.getByLabel('Tanggal'), '2020-01-01');
    await page.getByRole('button', { name: 'Lihat' }).click();

    await expect(page).toHaveURL(/date=2020-01-01/);
    // Tanggal juga tampil di tombol date picker; yang diperiksa judul tanggal laporan.
    await expect(page.getByRole('paragraph').filter({ hasText: '01/01/2020' })).toBeVisible();
    await expect(page.getByText('Belum ada transaksi pada tanggal ini.')).toBeVisible();
    await expect(page.getByText('Rp0').first()).toBeVisible();
});
