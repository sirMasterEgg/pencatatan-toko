import { test, expect } from '@playwright/test';
import { chooseOption } from './helpers.js';

async function newProduct(page, name, price) {
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await chooseOption(page.getByLabel('Satuan'), 'pcs');
    await page.getByLabel('Harga jual').fill(price);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
}

test('harga massal: centang tetap ada dan bertambah saat mencari', async ({ page }) => {
    const suffix = Date.now();
    await newProduct(page, `Centang Satu ${suffix}`, '1000');
    await newProduct(page, `Centang Dua ${suffix}`, '2000');
    await newProduct(page, `Lain Tiga ${suffix}`, '3000');

    await page.goto('/products/bulk-price');
    const search = page.getByPlaceholder('Cari nama atau kode');
    const satu = page.getByLabel(new RegExp(`Centang Satu ${suffix}`, 'i'));
    const dua = page.getByLabel(new RegExp(`Centang Dua ${suffix}`, 'i'));
    const tiga = page.getByLabel(new RegExp(`Lain Tiga ${suffix}`, 'i'));
    const selectedCount = page.locator('[data-selected-count]');

    // Cari pertama, centang satu barang.
    await search.fill(`satu ${suffix}`);
    await expect(dua).toBeHidden();
    await satu.check();
    await expect(selectedCount).toHaveText('1 barang dipilih');

    // Cari kedua: barang pertama tersembunyi tetapi tetap tercentang, centang bertambah.
    await search.fill(`dua ${suffix}`);
    await expect(satu).toBeHidden();
    await expect(satu).toBeChecked();
    await dua.check();
    await expect(selectedCount).toHaveText('2 barang dipilih');

    // "Pilih semua" hanya mengenai barang yang tampil.
    await search.fill(`lain ${suffix}`);
    await page.getByLabel(/Pilih semua \(1\)/).check();
    await expect(tiga).toBeChecked();
    await expect(selectedCount).toHaveText('3 barang dipilih');
    await page.getByLabel(/Pilih semua \(1\)/).uncheck();
    await expect(tiga).not.toBeChecked();
    await expect(satu).toBeChecked();
    await expect(selectedCount).toHaveText('2 barang dipilih');

    // Pencarian tanpa hasil.
    await search.fill(`tidak ada ${suffix}`);
    await expect(page.getByText('Tidak ada barang yang cocok.')).toBeVisible();

    // Hanya yang dipilih.
    await search.fill('');
    await page.getByLabel('Tampilkan hanya yang dipilih').check();
    await expect(satu).toBeVisible();
    await expect(dua).toBeVisible();
    await expect(tiga).toBeHidden();
    await page.getByLabel('Tampilkan hanya yang dipilih').uncheck();
    await expect(tiga).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    // Kedua barang terpilih ikut ke pratinjau.
    await page.getByLabel('Perubahan harga jual').fill('500');
    await page.getByRole('button', { name: 'Lihat pratinjau' }).click();
    await expect(page.getByRole('heading', { name: 'Pratinjau perubahan harga' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Simpan perubahan harga (2 barang)' })).toBeVisible();
    await expect(page.getByText(`CENTANG SATU ${suffix}`)).toBeVisible();
    await expect(page.getByText(`CENTANG DUA ${suffix}`)).toBeVisible();
    await expect(page.getByText(`LAIN TIGA ${suffix}`)).toHaveCount(0);
});
