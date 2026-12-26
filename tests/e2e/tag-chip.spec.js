import { test, expect } from '@playwright/test';
import { chooseOption } from './helpers.js';

test('tag chip: banyak tag di form barang dan filter daftar barang', async ({ page }) => {
    const suffix = Date.now();
    const name = `Chip Satu ${suffix}`;
    const other = `Chip Dua ${suffix}`;
    // Nama tag selalu disimpan dan ditampilkan huruf kapital.
    const sembako = `SEMBAKO ${suffix}`;
    const minuman = `MINUMAN ${suffix}`;
    const dapur = `DAPUR ${suffix}`;

    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await chooseOption(page.getByLabel('Satuan'), 'pcs');
    await page.getByLabel('Harga jual').fill('1000');

    const chipText = page.getByRole('combobox', { name: 'Tag' });
    await chipText.fill(sembako);
    await chipText.press('Enter');
    await chipText.pressSequentially(`${minuman},`);
    await chipText.fill(`${dapur}`);
    await chipText.press('Enter');

    // Nama ganda tidak menambah chip.
    await chipText.fill(sembako.toLowerCase());
    await chipText.press('Enter');
    await expect(page.locator('[data-chip]')).toHaveCount(3);

    // Hapus satu chip dengan tombol x, lalu Backspace di kolom kosong menghapus chip terakhir.
    await page.getByRole('button', { name: `Hapus tag ${minuman}` }).click();
    await chipText.press('Backspace');
    await expect(page.locator('[data-chip]')).toHaveCount(1);

    // Teks yang belum menjadi chip ikut tersimpan saat form dikirim.
    await chipText.fill(minuman);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    await page.getByRole('button', { name: 'Simpan dan tambah lagi' }).click();
    await page.waitForURL(/\/products\/create$/);
    // Form React (sejak tugas 46) tetap di alamat yang sama: tunggu pesan sukses sebelum mengisi lagi.
    await expect(page.getByText('Barang berhasil ditambahkan.')).toBeVisible();

    await page.getByLabel('Nama').fill(other);
    await chooseOption(page.getByLabel('Satuan'), 'pcs');
    await page.getByLabel('Harga jual').fill('2000');
    await chipText.fill(dapur);
    await chipText.press('Enter');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);

    // Filter: Sembako saja, lalu Sembako ATAU Dapur. Tag dicari di kolom filter, yang ditekan menjadi chip.
    await page.getByRole('button', { name: 'Filter lainnya' }).click();
    const filters = page.locator('#productFilters');
    const tagFilter = filters.getByRole('combobox', { name: 'Tag' });
    // Daftar tag tidak dipajang sebelum kolomnya disentuh.
    await expect(page.getByRole('option', { name: sembako })).toHaveCount(0);
    await tagFilter.fill(sembako.toLowerCase());
    await page.getByRole('option', { name: sembako }).click();
    await expect(filters.locator('[data-chip]')).toHaveText([sembako]);
    await expect(tagFilter).toHaveValue('');

    // Tag yang tidak ada tidak bisa dijadikan chip, dan sisa ketikan tidak ikut menyaring.
    await tagFilter.fill(`TIDAK ADA ${suffix}`);
    await expect(page.getByText('Tag tidak ditemukan.')).toBeVisible();
    await tagFilter.press('Enter');
    await expect(filters.locator('[data-chip]')).toHaveCount(1);
    await tagFilter.press('Escape');
    await page.getByRole('button', { name: 'Cari' }).click();
    await expect(page.getByText(name.toUpperCase())).toBeVisible();
    await expect(page.getByText(other.toUpperCase())).toHaveCount(0);

    // Setelah mencari, chip yang dipakai menyaring tetap tampil di kolom.
    await expect(filters.locator('[data-chip]')).toHaveText([sembako]);
    await tagFilter.fill(dapur);
    await page.getByRole('option', { name: dapur }).click();
    await page.getByRole('button', { name: 'Cari' }).click();
    await expect(page.getByText(name.toUpperCase())).toBeVisible();
    await expect(page.getByText(other.toUpperCase())).toBeVisible();

    // Menekan chip mengeluarkannya dari filter.
    await filters.getByRole('button', { name: `Hapus tag ${sembako}` }).click();
    await expect(filters.locator('[data-chip]')).toHaveText([dapur]);

    // Detail barang menampilkan chipnya.
    await page.getByText(name.toUpperCase()).click();
    // Pindah halaman lewat Inertia tidak langsung: tunggu judul halaman detail.
    await expect(page.getByRole('heading', { name: name.toUpperCase(), level: 1 })).toBeVisible();
    await expect(page.getByText(sembako, { exact: true })).toBeVisible();
    await expect(page.getByText(minuman, { exact: true })).toBeVisible();
    await expect(page.getByText(dapur, { exact: true })).toHaveCount(0);
});

test('tag: tidak ada lagi tulisan kategori di halaman barang', async ({ page }) => {
    await page.goto('/products/create');
    await expect(page.getByText('Kategori')).toHaveCount(0);
    await expect(page.getByText('Tag', { exact: true })).toBeVisible();

    await page.goto('/products');
    await page.getByRole('button', { name: 'Filter lainnya' }).click();
    await expect(page.getByText(/kategori/i)).toHaveCount(0);
    await expect(page.locator('#productFilters')).toContainText('Tag (pilih satu atau lebih)');
});
