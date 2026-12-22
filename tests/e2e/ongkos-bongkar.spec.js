import { test, expect } from '@playwright/test';
import { chooseOption, overflowingElements } from './helpers.js';

// Halaman ongkos kirim + bongkar dan pilihan per barang untuk menambahkannya ke harga modal.
test('ongkos kirim + bongkar: isi ongkos umum, ongkos khusus, nyalakan dan matikan di barang', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const name = `ongkos barang ${Date.now()}`;

    await page.goto('/products/handling-costs');
    await expect(page).toHaveTitle('Ongkos Kirim & Bongkar - Catatan Toko');
    await page.getByLabel('Ongkos kirim + bongkar').fill('2000');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await expect(page.getByText('Ongkos kirim + bongkar disimpan.')).toBeVisible();

    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await chooseOption(page.getByLabel('Satuan'), 'kg');
    await page.getByLabel('Harga jual').fill('60000');
    await page.getByLabel('Harga modal').fill('50000');
    await page.getByRole('switch', { name: 'Tambahkan ongkos kirim + bongkar' }).click();
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);

    await page.goto(`/products?q=${encodeURIComponent(name)}`);
    await page.getByRole('link', { name: new RegExp(name.toUpperCase()) }).click();
    await expect(page.getByRole('heading', { name: name.toUpperCase(), level: 1 })).toBeVisible();
    await expect(page.locator('[data-handling-cost]')).toContainText('Rp2.000');
    await expect(page.locator('[data-cost-with-handling]')).toHaveText('Rp52.000');
    expect(await overflowingElements(page)).toEqual([]);

    await page.getByRole('link', { name: 'Ubah' }).click();
    const toggle = page.getByRole('switch', { name: 'Tambahkan ongkos kirim + bongkar' });
    await expect(toggle).toBeChecked();
    await page.getByLabel('Ongkos khusus barang ini').fill('3500');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await expect(page.locator('[data-handling-cost]')).toContainText('Ongkos khusus barang ini');
    await expect(page.locator('[data-cost-with-handling]')).toHaveText('Rp53.500');

    await page.getByRole('link', { name: 'Ubah' }).click();
    await expect(page.getByLabel('Ongkos khusus barang ini')).toHaveValue('3.500');
    await toggle.click();
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await expect(page.getByText('Barang berhasil diperbarui.')).toBeVisible();
    await expect(page.locator('[data-handling-cost]')).toHaveText('Tidak dipakai');
    await expect(page.locator('[data-cost-with-handling]')).toHaveText('Rp50.000');

    expect(errors).toEqual([]);
});
