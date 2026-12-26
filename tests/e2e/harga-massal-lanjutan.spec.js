import { test, expect } from '@playwright/test';
import { answerConfirm, chooseOption } from './helpers.js';

// Tugas 76 sampai 79: ubah harga massal lanjutan.

async function newProduct(page, name, price, cost = '') {
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await chooseOption(page.getByLabel('Satuan'), 'pcs');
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

test('harga massal: dua kelompok dengan angka berbeda (tugas 77)', async ({ page }) => {
    const suffix = Date.now();
    await newProduct(page, `Grup Minyak ${suffix}`, '18000');
    await newProduct(page, `Grup Gula ${suffix}`, '16000');

    await page.goto('/products/bulk-price');
    const first = page.locator('[data-group="1"]');
    await first.getByPlaceholder('Cari nama atau kode').fill(`minyak ${suffix}`);
    await first.getByLabel(new RegExp(`Grup Minyak ${suffix}`, 'i')).check();
    await first.getByLabel('Perubahan harga jual').fill('1000');

    await page.getByRole('button', { name: '+ Tambah kelompok' }).click();
    const second = page.locator('[data-group="2"]');
    await expect(second.getByRole('heading', { name: 'Kelompok 2' })).toBeVisible();

    // Barang yang sudah di kelompok 1 tidak bisa dicentang di kelompok 2.
    await second.getByPlaceholder('Cari nama atau kode').fill(String(suffix));
    await expect(second.getByLabel(new RegExp(`Grup Minyak ${suffix}`, 'i'))).toBeDisabled();
    await expect(second.getByText('Kelompok 1', { exact: true })).toBeVisible();
    await expect(second.getByLabel(/Pilih semua \(1\)/)).toBeVisible();

    await second.getByLabel(new RegExp(`Grup Gula ${suffix}`, 'i')).check();
    await second.getByLabel('Perubahan harga jual').fill('500');

    // Enter di kolom cari tidak mengirim form.
    await second.getByPlaceholder('Cari nama atau kode').press('Enter');
    await expect(page.getByRole('heading', { name: 'Ubah harga massal' })).toBeVisible();

    await page.getByRole('button', { name: 'Lihat pratinjau' }).click();
    await expect(page.getByRole('heading', { name: 'Pratinjau perubahan harga' })).toBeVisible();
    await expect(page.locator('[data-preview-group="1"]')).toContainText('Harga jual naik Rp1.000.');
    await expect(page.locator('[data-preview-group="1"]')).toContainText('Rp19.000');
    await expect(page.locator('[data-preview-group="2"]')).toContainText('Harga jual naik Rp500.');
    await expect(page.locator('[data-preview-group="2"]')).toContainText('Rp16.500');

    await page.getByRole('button', { name: 'Simpan perubahan harga (2 barang)' }).click();
    await page.waitForURL(/\/products$/);
    await expect(page.getByText('Harga 2 barang berhasil diubah.')).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
});

test('harga massal: hapus kelompok (tugas 77)', async ({ page }) => {
    await newProduct(page, `Hapus Grup ${Date.now()}`, '1000');
    await page.goto('/products/bulk-price');
    await expect(page.getByRole('button', { name: 'Hapus kelompok' })).toHaveCount(0);
    await page.getByRole('button', { name: '+ Tambah kelompok' }).click();
    await expect(page.getByRole('button', { name: 'Hapus kelompok' })).toHaveCount(2);
    await page.locator('[data-group="2"]').getByRole('button', { name: 'Hapus kelompok' }).click();
    await expect(page.locator('[data-group="2"]')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Hapus kelompok' })).toHaveCount(0);
});

test('harga massal: log tersimpan dan bisa dibuka (tugas 78)', async ({ page }) => {
    const suffix = Date.now();
    await newProduct(page, `Log Barang ${suffix}`, '7000');

    await page.goto(`/products/bulk-price?q=${suffix}`);
    await page.getByLabel(new RegExp(`Log Barang ${suffix}`, 'i')).check();
    await page.getByLabel('Perubahan harga jual').fill('250');
    await page.getByRole('button', { name: 'Lihat pratinjau' }).click();
    await page.getByRole('button', { name: 'Simpan perubahan harga (1 barang)' }).click();
    await page.waitForURL(/\/products$/);
    await expect(page.getByText(/barang berhasil diubah/)).toBeVisible();

    await page.goto('/products/bulk-price');
    await page.getByRole('link', { name: 'Log ubah harga massal' }).click();
    await expect(page.getByRole('heading', { name: 'Log ubah harga massal' })).toBeVisible();
    await page.locator('[data-bulk-price-log]').first().click();

    await expect(page.getByRole('heading', { name: /Log ubah harga massal #\d+/ })).toBeVisible();
    await expect(page.locator('[data-log-group="1"]')).toContainText('jual +Rp250, modal tetap');
    await expect(page.locator('[data-log-item]').filter({ hasText: `LOG BARANG ${suffix}` })).toContainText(
        'Harga jual: Rp7.000 → Rp7.250',
    );

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
});

test('harga massal: batalkan dari detail log (tugas 79)', async ({ page }) => {
    const suffix = Date.now();
    await newProduct(page, `Batal Satu ${suffix}`, '5000');
    await newProduct(page, `Batal Dua ${suffix}`, '6000');

    await page.goto(`/products/bulk-price?q=${suffix}`);
    await page.getByLabel(/Pilih semua \(2\)/).check();
    await page.getByLabel('Perubahan harga jual').fill('1000');
    await page.getByRole('button', { name: 'Lihat pratinjau' }).click();
    await page.getByRole('button', { name: 'Simpan perubahan harga (2 barang)' }).click();
    await page.waitForURL(/\/products$/);
    await expect(page.getByText(/barang berhasil diubah/)).toBeVisible();

    await page.goto('/products/bulk-price/logs');
    await page.locator('[data-bulk-price-log]').first().click();
    await expect(page.getByRole('heading', { name: /Log ubah harga massal #\d+/ })).toBeVisible();

    // Batalkan satu barang.
    const satu = page.locator('[data-log-item]').filter({ hasText: `BATAL SATU ${suffix}` });
    await satu.getByRole('button', { name: 'Batalkan' }).click();
    await answerConfirm(page, { message: 'Batalkan perubahan harga barang ini?' });
    await expect(page.getByText(`Perubahan harga BATAL SATU ${suffix} dibatalkan.`)).toBeVisible();
    await expect(satu.getByText('Dibatalkan', { exact: true })).toBeVisible();
    await expect(page.getByText('Sebagian dibatalkan')).toBeVisible();

    // Batalkan sisanya.
    await page.getByRole('button', { name: 'Batalkan semua (1 barang)' }).click();
    await answerConfirm(page);
    await expect(page.getByText('1 barang dibatalkan.')).toBeVisible();
    await expect(page.getByRole('button', { name: /Batalkan semua/ })).toHaveCount(0);

    await page.goto(`/products?q=${suffix}`);
    await expect(page.getByText('Rp5.000')).toBeVisible();
    await expect(page.getByText('Rp6.000')).toBeVisible();
});
