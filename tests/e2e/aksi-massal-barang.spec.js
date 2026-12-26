import { test, expect } from '@playwright/test';
import { answerConfirm, chooseOption } from './helpers.js';

async function createProduct(page, name, tag) {
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await chooseOption(page.getByLabel('Satuan'), 'pcs');
    await page.getByLabel('Harga jual').fill('1000');
    const chipText = page.getByRole('combobox', { name: 'Tag' });
    await chipText.fill(tag);
    await chipText.press('Enter');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
}

// Daftar barang yang disaring dengan satu tag, agar tes tidak tersandung barang dari tes lain.
async function openTag(page, tag) {
    await page.goto(`/products?tags[]=${encodeURIComponent(tag)}`);
}

test('aksi massal: centang barang lalu tambah tag dan ubah status', async ({ page }) => {
    const suffix = Date.now();
    const group = `MASSAL ${suffix}`;
    const names = [`Massal A ${suffix}`, `Massal B ${suffix}`, `Massal C ${suffix}`].map((n) => n.toUpperCase());

    for (const name of names) {
        await createProduct(page, name, group);
    }

    await openTag(page, group);
    const submit = page.getByRole('button', { name: 'Terapkan' });
    // Sebelum ada barang yang dipilih, pilihan aksi dan tombol Terapkan disembunyikan.
    await expect(page.getByText('0 barang dipilih')).toBeVisible();
    await expect(page.getByLabel('Aksi', { exact: true })).toHaveCount(0);
    await expect(submit).toHaveCount(0);

    // Centang dua barang, pilih aksi "Tambah tag".
    await page.getByRole('checkbox', { name: `Pilih ${names[0]}` }).check();
    await page.getByRole('checkbox', { name: `Pilih ${names[1]}` }).check();
    await expect(page.getByText('2 barang dipilih')).toBeVisible();
    await chooseOption(page.getByLabel('Aksi', { exact: true }), 'add_tags');
    await page.getByRole('combobox', { name: 'Tag', exact: true }).fill(`PROMO ${suffix}`);

    // Rapi di layar HP.
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    await submit.click();
    await answerConfirm(page, { message: 'Tambah tag untuk 2 barang?' });
    await expect(page.getByText('2 barang diubah.')).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`tags%5B0%5D=MASSAL`));
    await expect(page.locator('[data-product-row]').getByText(`PROMO ${suffix}`, { exact: true })).toHaveCount(2);

    // Batal di dialog konfirmasi: tidak ada yang berubah.
    await page.getByRole('checkbox', { name: `Pilih ${names[2]}` }).check();
    await chooseOption(page.getByLabel('Aksi', { exact: true }), 'set_status');
    await chooseOption(page.getByLabel('Status baru'), 'inactive');
    await submit.click();
    await answerConfirm(page, { accept: false });
    await expect(page.locator('[data-product-row]').getByText('Nonaktif')).toHaveCount(0);

    // Semua hasil filter: ketiga barang menjadi Nonaktif.
    await page.getByLabel(/Pilih semua 3 barang hasil filter/).check();
    await expect(page.getByText('3 barang dipilih')).toBeVisible();
    await expect(page.getByRole('checkbox', { name: `Pilih ${names[0]}` })).toBeDisabled();
    await submit.click();
    await answerConfirm(page, { message: 'Ubah status untuk 3 barang?' });
    await expect(page.getByText('3 barang diubah.')).toBeVisible();
    await expect(page.locator('[data-product-row]').getByText('Nonaktif')).toHaveCount(3);
});

test('aksi massal: ubah satuan, klik nama barang tetap membuka detail', async ({ page }) => {
    const suffix = Date.now();
    const group = `SATUAN ${suffix}`;
    const name = `Satuan A ${suffix}`.toUpperCase();

    await createProduct(page, name, group);
    await openTag(page, group);

    await page.getByRole('checkbox', { name: `Pilih ${name}` }).check();
    await chooseOption(page.getByLabel('Aksi', { exact: true }), 'set_unit');
    await expect(page.getByText('Barang yang sudah dipakai di transaksi dilewati.')).toBeVisible();
    await chooseOption(page.getByLabel('Satuan baru'), 'dus');
    await page.getByRole('button', { name: 'Terapkan' }).click();
    await answerConfirm(page);
    await expect(page.getByText('1 barang diubah.')).toBeVisible();

    await page.getByText(name, { exact: true }).click();
    await page.waitForURL(/\/products\/\d+$/);
    await expect(page.getByText('dus', { exact: true })).toBeVisible();
});

test('kartu barang: centang bisa dicentang, bagian kartu lain membuka detail', async ({ page }) => {
    const suffix = Date.now();
    const group = `KARTU ${suffix}`;
    const name = `Kartu A ${suffix}`.toUpperCase();

    await createProduct(page, name, group);
    await openTag(page, group);

    // Klik di titik layar (bukan lewat label), agar ketahuan jika tautan kartu menutupi centang.
    const checkbox = page.getByRole('checkbox', { name: `Pilih ${name}` });
    await checkbox.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    const box = await checkbox.boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(checkbox).toBeChecked();
    await expect(page.getByText('1 barang dipilih')).toBeVisible();

    // Ketukan yang meleset 8px dari kotak tetap mengubah centang, tidak membuka detail.
    // Aksi massal yang baru muncul mendorong kartu ke bawah, jadi gulir lagi.
    await checkbox.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    const shifted = await checkbox.boundingBox();
    await page.mouse.click(shifted.x - 8, shifted.y + shifted.height + 8);
    await expect(checkbox).not.toBeChecked();
    await expect(page).toHaveURL(/\/products\?/);

    // Pojok kanan bawah kartu, jauh dari nama barang.
    const card = page.locator('[data-product-row]');
    const cardBox = await card.boundingBox();
    await card.click({ position: { x: cardBox.width - 6, y: cardBox.height - 6 } });
    await page.waitForURL(/\/products\/\d+$/);
});
