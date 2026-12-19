import { test, expect } from '@playwright/test';

// Tugas 56: input transaksi terlewat menyimpan ke database lokal dulu; saat offline nota menunggu di perangkat.
test('input transaksi terlewat saat offline lalu terkirim saat online', async ({ page, context }) => {
    const suffix = Date.now();
    const name = `Bulk Offline ${suffix}`;

    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await page.getByLabel('Satuan').selectOption('pcs');
    await page.getByLabel('Harga jual').fill('4000');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
    await page.goto('/transactions/bulk');
    await expect(page.locator('[data-sync-status="idle"]')).toBeVisible();

    await context.setOffline(true);
    await page.getByLabel('Barang baris 1').fill(String(suffix));
    await page.getByRole('button', { name: new RegExp(name, 'i') }).click();
    await expect(page.getByLabel('Harga baris 1')).toHaveValue('4.000');
    await page.getByLabel('Jumlah baris 1').fill('5');
    await page.getByLabel('Status bayar baris 1').selectOption('unpaid');
    await page.getByRole('button', { name: 'Simpan semua' }).click();

    await expect(
        page.getByText('1 nota tersimpan di HP. Nomor transaksi dibuat saat terhubung ke internet.'),
    ).toBeVisible();
    await expect(page.getByLabel('Barang baris 1')).toHaveValue('');
    await expect(page.locator('[data-sync-status]')).toContainText('1 menunggu dikirim');

    await context.setOffline(false);
    await page.locator('[data-sync-status]').click();
    await expect(page.locator('[data-sync-status="idle"]')).toContainText('Tersinkron');

    await page.goto('/transactions?payment_status=unpaid');
    await expect(page.locator('[data-transaction-row]').filter({ hasText: 'Rp20.000' }).first()).toBeVisible();
});
