import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { overflowingElements } from './helpers.js';

const upload = (page, text) =>
    page.getByLabel('File CSV').setInputFiles({ name: 'barang.csv', mimeType: 'text/csv', buffer: Buffer.from(text) });

// Impor barang dari CSV, ekspor lagi, ubah harganya, lalu impor ulang.
test('impor barang baru, ekspor hasil filter, lalu perbarui harga lewat CSV', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const name = `CSV BARANG ${Date.now()}`;

    await page.goto('/products');
    await page.getByRole('link', { name: 'Impor CSV' }).click();
    await expect(page.getByRole('heading', { name: 'Impor barang dari CSV' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Periksa file' })).toBeDisabled();
    expect(await overflowingElements(page)).toEqual([]);

    await upload(page, 'Barang;Harga\nGula;1000');
    await page.getByRole('button', { name: 'Periksa file' }).click();
    await expect(page.getByText('Kolom Nama dan Satuan tidak ditemukan')).toBeVisible();

    await upload(page, `Nama;Satuan;Harga jual;Tag\n${name};kg;18.000;SEMBAKO\nSALAH;ember;1000;`);
    await page.getByRole('button', { name: 'Periksa file' }).click();
    await expect(page.getByRole('heading', { name: 'Pratinjau impor barang' })).toBeVisible();
    await expect(page.locator('[data-import-section="error"]')).toContainText('Satuan "ember" tidak dikenal');
    await expect(page.locator('[data-import-section="create"]')).toContainText(name);
    expect(await overflowingElements(page)).toEqual([]);
    await page.getByRole('button', { name: 'Simpan 1 barang' }).click();
    await expect(page.getByText('Impor selesai: 1 barang baru, 0 barang diperbarui. 1 baris dilewati.')).toBeVisible();

    await page.goto(`/products?q=${encodeURIComponent(name)}`);
    const downloading = page.waitForEvent('download');
    await page.getByRole('link', { name: 'Ekspor CSV' }).click();
    const download = await downloading;
    expect(download.suggestedFilename()).toMatch(/^barang-\d{4}-\d{2}-\d{2}\.csv$/);
    const csv = await readFile(await download.path(), 'utf8');
    expect(csv).toContain(`"${name}",kg,,18000,,SEMBAKO,Aktif,Tidak,`);

    await page.goto('/products/import');
    await upload(page, csv.replace('18000', '19500'));
    await page.getByRole('button', { name: 'Periksa file' }).click();
    await expect(page.locator('[data-import-section="update"]')).toContainText('Harga jual: Rp18.000 → Rp19.500');
    await page.getByRole('button', { name: 'Simpan 1 barang' }).click();
    await expect(page.getByText('Impor selesai: 0 barang baru, 1 barang diperbarui.')).toBeVisible();

    expect(errors).toEqual([]);
});
