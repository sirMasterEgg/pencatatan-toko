import { test, expect } from '@playwright/test';
import { chooseOption } from './helpers.js';

// Tugas 83: form transaksi menyimpan langsung ke server.

async function newItem(page, name, price) {
    await page.getByPlaceholder('Ketik nama barang').fill(name);
    await page.getByRole('button', { name: `+ Tambah "${name}" sebagai barang baru` }).click();
    await page.getByLabel('Harga jual').fill(price);
}

test('galat ditampilkan di form tanpa menyimpan', async ({ page }) => {
    await page.goto('/transactions/create');
    await newItem(page, `Diskon ${Date.now()}`, '1000');
    await page.getByLabel('Diskon').fill('5000');
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await expect(page.getByText('Diskon melebihi nilai baris.')).toBeVisible();

    await page.getByLabel('Diskon').fill('0');
    await page.getByLabel('Jumlah').fill('8991234567890');
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await expect(page.getByText('Kolom jumlah tidak boleh lebih dari 999.999.')).toBeVisible();
    await expect(page).toHaveURL(/\/transactions\/create$/);
});

test('internet putus: isian tetap di layar dan bisa dikirim lagi', async ({ page, context }) => {
    const name = `Putus ${Date.now()}`;
    await page.goto('/transactions/create');
    await newItem(page, name, '3000');
    await page.getByLabel('Jumlah').fill('4');

    await context.setOffline(true);
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await expect(page.locator('[data-connection-banner]')).toBeInViewport();
    await expect(page.getByLabel('Harga jual')).toHaveValue('3.000');
    await expect(page.getByLabel('Jumlah')).toHaveValue('4');
    await expect(page.getByRole('button', { name: 'Simpan transaksi' })).toBeEnabled();

    await context.setOffline(false);
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
    await expect(page.getByText('Rp12.000').first()).toBeVisible();
});

test('jawaban server hilang di jalan: kirim ulang tidak membuat transaksi ganda', async ({ page }) => {
    const name = `Ganda ${Date.now()}`;
    await page.goto('/transactions/create');
    await newItem(page, name, '7000');

    // Server memproses kiriman pertama, tetapi jawabannya tidak sampai ke browser.
    await page.route(
        '**/transactions',
        async (route) => {
            await route.fetch({ maxRedirects: 0 });
            await route.abort();
        },
        { times: 1 },
    );
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await expect(page.locator('[data-connection-banner]')).toHaveText(
        'Server tidak bisa dihubungi. Isian belum tersimpan, coba lagi sebentar lagi.',
    );

    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
    await expect(
        page.getByText(/Transaksi TRX-\d{8}-\d{3} sudah tersimpan dari kiriman sebelumnya\. Periksa isinya\./),
    ).toBeVisible();

    // Hanya ada satu penjualan untuk barang ini.
    await page.getByRole('link', { name: name.toUpperCase() }).click();
    await page.waitForURL(/\/products\/\d+$/);
    await expect(page.getByRole('main').getByRole('link', { name: /TRX-\d{8}-\d{3}/ })).toHaveCount(1);
});

test('transaksi yang sudah diubah di perangkat lain tidak tertimpa', async ({ page, browser }) => {
    await page.goto('/transactions/create');
    await newItem(page, `Bentrok ${Date.now()}`, '2000');
    await chooseOption(page.getByLabel('Status bayar'), 'unpaid');
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
    const url = page.url();

    // Dua perangkat membuka form ubah transaksi yang sama.
    const laptop = await browser.newContext({ storageState: 'tests/e2e/.auth/owner.json' });
    const other = await laptop.newPage();
    await page.goto(`${url}/edit`);
    await other.goto(`${url}/edit`);

    await other.getByLabel('Catatan').fill('dari laptop');
    await other.getByRole('button', { name: 'Simpan perubahan' }).click();
    await other.waitForURL(/\/transactions\/\d+$/);
    await laptop.close();

    await page.getByLabel('Catatan').fill('dari HP');
    await page.getByRole('button', { name: 'Simpan perubahan' }).click();
    await expect(page.getByText(/Transaksi ini sudah diubah di perangkat lain/)).toBeVisible();
    await expect(page.getByLabel('Catatan')).toHaveValue('dari HP');

    // Simpan lagi tanpa memuat ulang tetap ditolak. Setelah dimuat ulang, isi terbaru tampil dan bisa diubah.
    await page.getByRole('button', { name: 'Simpan perubahan' }).click();
    await expect(page.getByText(/Transaksi ini sudah diubah di perangkat lain/)).toBeVisible();
    await page.reload();
    await expect(page.getByLabel('Catatan')).toHaveValue('dari laptop');
    await page.getByLabel('Catatan').fill('dari HP');
    await page.getByRole('button', { name: 'Simpan perubahan' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
    await expect(page.getByText('dari HP')).toBeVisible();
});
