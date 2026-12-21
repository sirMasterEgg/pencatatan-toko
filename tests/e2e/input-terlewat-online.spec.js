import { test, expect } from '@playwright/test';
import { answerConfirm, chooseOption } from './helpers.js';

// Tugas 84: input transaksi terlewat dan drafnya disimpan langsung ke server.

async function createProduct(page, name, price) {
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await chooseOption(page.getByLabel('Satuan'), 'pcs');
    await page.getByLabel('Harga jual').fill(price);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
}

async function pickProduct(page, row, name) {
    await page.getByLabel(`Barang baris ${row}`).fill(name);
    await page.getByRole('option', { name: new RegExp(name, 'i') }).click();
    await expect(page.getByLabel(`Barang baris ${row}`)).toHaveCount(0);
}

test('draf yang disimpan di HP bisa dilanjutkan di laptop', async ({ page, browser }) => {
    const name = `Draf Dua ${Date.now()}`;
    await createProduct(page, name, '6000');
    await page.goto('/transactions/bulk');
    await pickProduct(page, 1, name);
    await page.getByLabel('Jumlah baris 1').fill('3');
    await page.getByRole('button', { name: 'Simpan draf' }).click();
    await expect(page.getByText(/Draf tersimpan \d{2}\/\d{2}\/\d{4} \d{2}:\d{2}\./)).toBeVisible();

    const laptop = await browser.newContext({ storageState: 'tests/e2e/.auth/owner.json' });
    const other = await laptop.newPage();
    await other.goto('/transactions/bulk');
    await expect(other.getByText(name.toUpperCase())).toBeVisible();
    await expect(other.getByLabel('Jumlah baris 1')).toHaveValue('3');
    await other.getByRole('button', { name: 'Simpan semua' }).click();
    await other.waitForURL(/\/transactions$/);
    await expect(other.getByText('1 transaksi terlewat berhasil disimpan.')).toBeVisible();
    await laptop.close();

    // HP masih membuka draf yang sama: menyimpannya lagi tidak membuat transaksi ganda.
    await page.getByRole('button', { name: 'Simpan semua' }).click();
    await page.waitForURL(/\/transactions$/);
    await page.goto(`/products?q=${encodeURIComponent(name)}`);
    await page.getByRole('link', { name: new RegExp(name, 'i') }).click();
    await page.waitForURL(/\/products\/\d+$/);
    await expect(page.getByRole('main').getByRole('link', { name: /TRX-\d{8}-\d{3}/ })).toHaveCount(1);
});

test('nota yang ditolak server tetap di layar, draf berisi sisanya', async ({ page, browser }) => {
    const suffix = Date.now();
    const good = `Nota Benar ${suffix}`;
    const gone = `Nota Nonaktif ${suffix}`;
    await createProduct(page, good, '5000');
    await createProduct(page, gone, '4000');

    await page.goto('/transactions/bulk');
    await pickProduct(page, 1, good);
    await page.getByRole('button', { name: '+ Nota baru' }).click();
    await expect(page.getByLabel('Nota baris 2')).toHaveValue('2');
    await pickProduct(page, 2, gone);
    await page.getByRole('button', { name: 'Simpan draf' }).click();
    await expect(page.getByText(/Draf tersimpan/)).toBeVisible();

    // Barang kedua dinonaktifkan dari perangkat lain setelah halaman ini dibuka.
    const laptop = await browser.newContext({ storageState: 'tests/e2e/.auth/owner.json' });
    const other = await laptop.newPage();
    await other.goto(`/products?q=${encodeURIComponent(gone)}`);
    await other.getByRole('link', { name: new RegExp(gone, 'i') }).click();
    await other.waitForURL(/\/products\/\d+$/);
    await other.goto(`${other.url()}/edit`);
    await chooseOption(other.getByLabel('Status'), 'inactive');
    await other.getByRole('button', { name: 'Simpan', exact: true }).click();
    await other.waitForURL(/\/products\/\d+$/);
    await laptop.close();

    await page.getByRole('button', { name: 'Simpan semua' }).click();
    await expect(page.getByText('1 transaksi tersimpan')).toBeVisible();
    await expect(page.getByText('Barang ini sudah tidak aktif.')).toBeVisible();
    await expect(page.getByText(good.toUpperCase())).toHaveCount(0);

    // Draf di server sekarang hanya berisi nota yang belum tersimpan, dengan barang nonaktif dikosongkan.
    await page.waitForLoadState('networkidle');
    await page.reload();
    await expect(page.getByLabel('Barang baris 1')).toHaveValue(gone.toUpperCase());
    await expect(page.getByText('1 nota, 1 baris')).toBeVisible();

    await page.getByRole('button', { name: 'Buang draf' }).click();
    await answerConfirm(page);
    await expect(page.getByLabel('Barang baris 1')).toHaveValue('');
});

test('internet putus: tabel tetap di layar dan bisa dikirim lagi', async ({ page, context }) => {
    const name = `Bulk Putus ${Date.now()}`;
    await createProduct(page, name, '4000');
    await page.goto('/transactions/bulk');
    await pickProduct(page, 1, name);

    await context.setOffline(true);
    await page.getByRole('button', { name: 'Simpan semua' }).click();
    await expect(page.locator('[data-connection-banner]')).toBeInViewport();
    await expect(page.getByText(name.toUpperCase())).toBeVisible();

    await context.setOffline(false);
    await page.getByRole('button', { name: 'Simpan semua' }).click();
    await page.waitForURL(/\/transactions$/);
    await expect(page.getByText('1 transaksi terlewat berhasil disimpan.')).toBeVisible();
});
