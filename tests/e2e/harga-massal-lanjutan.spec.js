import { test, expect } from '@playwright/test';

// Tugas 76 sampai 79: ubah harga massal lanjutan.

async function newProduct(page, name, price, cost = '') {
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await page.getByLabel('Satuan').selectOption('pcs');
    await page.getByLabel('Harga jual').fill(price);
    if (cost) {
        await page.getByLabel('Harga modal').fill(cost);
    }
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
}

test('harga massal: harga jual kosong, hanya harga modal yang berubah (tugas 76)', async ({ page }) => {
    const suffix = Date.now();
    await newProduct(page, `Modal Saja ${suffix}`, '10000', '8000');

    await page.goto(`/products/bulk-price?q=${suffix}`);
    await page.getByLabel(new RegExp(`Modal Saja ${suffix}`, 'i')).check();

    // Keduanya kosong: ditolak.
    await page.getByRole('button', { name: 'Lihat pratinjau' }).click();
    await expect(page.getByText('Isi perubahan harga jual atau perubahan harga modal.')).toBeVisible();

    await page.getByLabel('Perubahan harga modal').fill('500');
    await page.getByRole('button', { name: 'Lihat pratinjau' }).click();
    await expect(page.getByRole('heading', { name: 'Pratinjau perubahan harga' })).toBeVisible();
    await expect(page.getByText('Harga jual tetap. Harga modal naik Rp500.')).toBeVisible();
    await expect(page.getByText('Harga modal: Rp8.000 → Rp8.500')).toBeVisible();

    await page.getByRole('button', { name: 'Simpan perubahan harga (1 barang)' }).click();
    await page.waitForURL(/\/products$/);
    await expect(page.getByText('Harga 1 barang berhasil diubah.')).toBeVisible();
});
