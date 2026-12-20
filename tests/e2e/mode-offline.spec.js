import { test, expect } from '@playwright/test';

// Tugas 57: mode offline. Barang, pelanggan, dan transaksi dicatat tanpa internet, lalu terkirim saat online.
test('mode offline: tambah barang, pelanggan, dan transaksi tanpa internet', async ({ page, context }) => {
    const suffix = Date.now();
    const product = `Offline Barang ${suffix}`;
    const customer = `Offline Pelanggan ${suffix}`;

    await page.goto('/');
    await page.evaluate(async () => {
        await navigator.serviceWorker.ready;
        if (!navigator.serviceWorker.controller) {
            await new Promise((resolve) =>
                navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }),
            );
        }
    });
    await expect(page.locator('[data-sync-status="idle"]')).toBeVisible();

    await context.setOffline(true);
    await page.getByRole('link', { name: 'Buka mode offline' }).click();
    await expect(page.getByRole('heading', { name: 'Sedang offline' })).toBeVisible();

    // Barang baru.
    await page.getByRole('button', { name: /^Barang/ }).click();
    await page.getByRole('button', { name: 'Tambah barang' }).click();
    await page.getByLabel('Nama').fill(product);
    await page.getByLabel('Satuan').selectOption('pcs');
    await page.getByLabel('Harga jual').fill('7000');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await expect(page.getByRole('heading', { name: product.toUpperCase() })).toBeVisible();
    await expect(page.getByText('Rp7.000').first()).toBeVisible();

    // Harga baru dari perangkat.
    await page.getByLabel('Harga jual').fill('7500');
    await page.getByRole('button', { name: 'Simpan harga' }).click();
    await expect(page.getByText('Harga baru tersimpan di HP.')).toBeVisible();

    // Pelanggan baru dengan harga khusus.
    await page.getByRole('button', { name: 'Menu offline' }).click();
    await page.getByRole('button', { name: /^Pelanggan/ }).click();
    await page.getByRole('button', { name: 'Tambah pelanggan' }).click();
    await page.getByLabel('Nama').fill(customer);
    await page.getByLabel('Nomor HP').fill('0899-' + String(suffix).slice(-7));
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await expect(page.getByRole('heading', { name: customer.toUpperCase() })).toBeVisible();
    await page.getByLabel('Barang', { exact: true }).fill(product);
    await page.getByRole('button', { name: `${product.toUpperCase()} (pcs)`, exact: true }).click();
    await page.getByLabel('Harga pelanggan').fill('6500');
    await page.getByRole('button', { name: 'Simpan harga khusus' }).click();
    await expect(page.locator('[data-special-price]')).toHaveCount(1);

    // Transaksi untuk pelanggan itu memakai harga khusus.
    await page.getByRole('button', { name: 'Menu offline' }).click();
    await page.getByRole('button', { name: 'Transaksi baru' }).click();
    await page.getByPlaceholder(/Cari nama atau nomor HP/).fill(String(suffix).slice(-7));
    await page.getByRole('button', { name: new RegExp(customer, 'i') }).click();
    await page.getByPlaceholder('Ketik nama barang').fill(product);
    await page
        .getByRole('button', { name: new RegExp(product, 'i') })
        .first()
        .click();
    await expect(page.getByLabel('Harga satuan')).toHaveValue('6.500');
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await expect(page.getByText('Tersimpan di HP. Nomor transaksi dibuat saat terhubung ke internet.')).toBeVisible();

    await page.getByRole('button', { name: 'Menu offline' }).click();
    await page.getByRole('button', { name: /^Transaksi di HP/ }).click();
    await expect(page.locator('[data-local-transaction]').filter({ hasText: 'Nomor menyusul' }).first()).toBeVisible();
    await expect(page.locator('[data-sync-status]')).toContainText(/\d+ menunggu dikirim/);

    // Online: semua terkirim ke server.
    await context.setOffline(false);
    await page.locator('[data-sync-status]').click();
    await expect(page.locator('[data-sync-status="idle"]')).toContainText('Tersinkron');
    await expect(page.locator('[data-local-transaction]').filter({ hasText: 'Nomor menyusul' })).toHaveCount(0);

    await page.goto(`/customers?q=${suffix}`);
    await page.getByRole('link', { name: new RegExp(customer, 'i') }).click();
    await expect(page.locator('[data-special-price]')).toContainText('Rp6.500');
    // Riwayat harga khusus dan transaksi terakhir sama-sama Rp6.500.
    await expect(page.getByRole('cell', { name: 'Rp6.500' })).toHaveCount(2);

    await page.goto(`/products?q=${suffix}`);
    await expect(page.locator('[data-product-row]').filter({ hasText: product.toUpperCase() })).toContainText(
        'Rp7.500',
    );
});
