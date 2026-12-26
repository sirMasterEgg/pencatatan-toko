import { test, expect } from '@playwright/test';
import { chooseOption } from './helpers.js';

const row = (page, name) => page.locator('[data-product-row]').filter({ hasText: name });
const productRow = (page) => page.getByPlaceholder('Ketik nama barang').first();

async function createProduct(page, name) {
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await chooseOption(page.getByLabel('Satuan'), 'pcs');
    await page.getByLabel('Harga jual').fill('10000');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
}

async function openFromList(page, name) {
    await page.goto(`/products?q=${encodeURIComponent(name)}`);
    await page.getByRole('link', { name }).click();
    await page.waitForURL(/\/products\/\d+$/);
}

test('kembali ke daftar menampilkan harga terbaru dan filter tetap', async ({ page }) => {
    const name = `KEMBALI HARGA ${Date.now()}`;
    await createProduct(page, name);
    await openFromList(page, name);
    await page.getByLabel('Harga jual').fill('17500');
    await page.getByRole('button', { name: 'Simpan harga' }).click();
    await expect(page.getByText('Harga baru berhasil disimpan.')).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL(/\?q=KEMBALI/);
    await expect(row(page, name)).toContainText('Rp17.500');
});

test('setelah mengubah barang, sekali kembali langsung ke daftar dengan nama baru', async ({ page }) => {
    const name = `KEMBALI UBAH ${Date.now()}`;
    await createProduct(page, name);
    await openFromList(page, name);
    await page.getByRole('link', { name: 'Ubah' }).click();
    await page.getByLabel('Nama').fill(`${name} BARU`);
    await page.getByRole('button', { name: 'Simpan' }).click();
    await expect(page.getByRole('heading', { name: `${name} BARU`, level: 1 })).toBeVisible();

    await page.getByRole('link', { name: 'Kembali' }).click();
    await expect(page).toHaveURL(/\/products\?q=/);
    await expect(row(page, name)).toContainText(`${name} BARU`);
    // Pesan sukses tidak tampil lagi saat halaman detail dibuka lewat riwayat.
    await page.goForward();
    await expect(page.getByRole('heading', { name: `${name} BARU`, level: 1 })).toBeVisible();
});

test('"Kembali" menuju halaman asal, bukan halaman induk', async ({ page }) => {
    const name = `KEMBALI ASAL ${Date.now()}`;
    await createProduct(page, name);
    await page.goto('/transactions');
    await page.locator('header a[href="/transactions/create"]').click();
    await productRow(page).fill(name);
    await page.getByRole('option').first().click();
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
    const detail = page.url();
    await page.getByRole('link', { name }).click();
    await page.waitForURL(/\/products\/\d+$/);

    await page.getByRole('link', { name: 'Kembali' }).click();
    await expect(page).toHaveURL(detail);
    // Form transaksi yang sudah disimpan dilewati, dan daftar memuat transaksi barunya.
    await page.goBack();
    await expect(page).toHaveURL(/\/transactions$/);
    await expect(page.locator(`a[href="${new URL(detail).pathname}"]`)).toBeVisible();
});

test('form terisi: kembali menanyakan dulu, tetap di form atau buang isian', async ({ page }) => {
    await page.goto('/transactions');
    await page.locator('header a[href="/transactions/create"]').click();
    await productRow(page).fill('BELUM DISIMPAN');

    await page.goBack();
    await page.getByRole('button', { name: 'Tetap di form' }).click();
    await expect(page).toHaveURL(/\/transactions\/create$/);
    await expect(productRow(page)).toHaveValue('BELUM DISIMPAN');

    // Kembali saat dialognya terbuka: dialog tertutup, form tetap.
    await page.getByRole('link', { name: 'Kembali' }).click();
    await expect(page.getByRole('alertdialog')).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
    await expect(productRow(page)).toHaveValue('BELUM DISIMPAN');

    await page.goBack();
    await page.getByRole('button', { name: 'Buang isian' }).click();
    await expect(page).toHaveURL(/\/transactions$/);
});

test('form kosong ditinggal tanpa pertanyaan', async ({ page }) => {
    await page.goto('/customers');
    await page.getByRole('link', { name: 'Tambah pelanggan' }).click();
    await expect(page.getByRole('heading', { name: 'Tambah pelanggan' })).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/customers$/);
});

test('kembali menutup menu samping tanpa pindah halaman', async ({ page }) => {
    const menu = page.locator('[data-slot="sidebar"][data-mobile="true"]');
    // Halaman pertama yang dibuka: tanpa entri tambahan, tombol kembali akan menutup aplikasi.
    await page.goto('/transactions');
    await page.getByRole('button', { name: 'Buka menu' }).click();
    await expect(menu).toBeVisible();
    await page.goBack();
    await expect(menu).toHaveCount(0);
    await expect(page).toHaveURL(/\/transactions$/);

    // Pindah lewat menu, lalu sekali kembali ke halaman asal.
    await page.getByRole('button', { name: 'Buka menu' }).click();
    await menu.getByRole('link', { name: 'Pelanggan' }).click();
    await expect(page).toHaveURL(/\/customers$/);
    await expect(menu).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL(/\/transactions$/);
    await expect(page.getByRole('heading', { name: 'Transaksi', level: 1 })).toBeVisible();
});

test('kembali dari pratinjau harga massal tidak mengosongkan isian', async ({ page }) => {
    const name = `KEMBALI MASSAL ${Date.now()}`;
    await createProduct(page, name);
    await page.goto(`/products/bulk-price?q=${encodeURIComponent(name)}`);
    await page.getByRole('checkbox', { name }).check();
    const amount = page.getByLabel(/harga jual/i).first();
    await amount.fill('500');
    await page.getByRole('button', { name: /pratinjau/i }).click();
    await page.waitForURL(/preview$/);
    await page.goBack();
    await expect(amount).toHaveValue('500');
});
