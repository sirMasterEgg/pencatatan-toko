import { test, expect } from '@playwright/test';

// Tugas 55: form transaksi menyimpan ke database lokal dulu. Saat offline, transaksi menunggu
// di perangkat dan terkirim setelah koneksi kembali.
test('transaksi dicatat saat offline lalu terkirim saat online', async ({ page, context }) => {
    const suffix = Date.now();
    const name = `Offline ${suffix}`;

    // Barang dibuat online, lalu form dibuka dan menunggu data lokal tersinkron.
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await page.getByLabel('Satuan').selectOption('pcs');
    await page.getByLabel('Harga jual').fill('3000');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
    await page.goto('/transactions/create');
    await expect(page.locator('[data-sync-status="idle"]')).toBeVisible();

    await context.setOffline(true);

    // Cari barang bekerja dari database lokal.
    await page.getByPlaceholder('Ketik nama barang').fill(String(suffix));
    await page
        .getByRole('button', { name: new RegExp(name, 'i') })
        .first()
        .click();
    await expect(page.getByLabel('Harga satuan')).toHaveValue('3.000');
    await page.getByLabel('Jumlah').fill('4');
    await page.getByLabel('Status bayar').selectOption('unpaid');
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();

    await expect(page.getByText('Tersimpan di HP. Nomor transaksi dibuat saat terhubung ke internet.')).toBeVisible();
    await expect(page.getByPlaceholder('Ketik nama barang')).toHaveValue('');
    await expect(page.locator('[data-sync-status]')).toContainText('1 menunggu dikirim');

    await context.setOffline(false);
    await page.locator('[data-sync-status]').click();
    await expect(page.locator('[data-sync-status="idle"]')).toContainText('Tersinkron');

    await page.goto('/transactions?payment_status=unpaid');
    await page.locator('[data-transaction-row]').filter({ hasText: 'Rp12.000' }).first().click();
    await expect(page.getByRole('heading', { name: /TRX-\d{8}-\d{3}/, level: 1 })).toBeVisible();
    await expect(page.getByRole('link', { name: name.toUpperCase() })).toBeVisible();
});

test('galat dari server ditampilkan di form tanpa menyimpan', async ({ page }) => {
    await page.goto('/transactions/create');
    const name = `Diskon ${Date.now()}`;
    await page.getByPlaceholder('Ketik nama barang').fill(name);
    await page.getByRole('button', { name: `+ Tambah "${name}" sebagai barang baru` }).click();
    await page.getByLabel('Harga jual').fill('1000');
    await page.getByLabel('Diskon').fill('5000');
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();

    // Diperiksa di perangkat sebelum dikirim, dengan pesan yang sama seperti server.
    await expect(page.getByText('Diskon melebihi nilai baris.')).toBeVisible();
    await expect(page).toHaveURL(/\/transactions\/create$/);
});
