import { test, expect } from '@playwright/test';

async function createProduct(page, name, tag) {
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await page.getByLabel('Satuan').selectOption('pcs');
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
    const group = `Massal ${suffix}`;
    const names = [`Massal A ${suffix}`, `Massal B ${suffix}`, `Massal C ${suffix}`].map((n) => n.toUpperCase());

    for (const name of names) {
        await createProduct(page, name, group);
    }

    await openTag(page, group);
    const submit = page.getByRole('button', { name: 'Terapkan' });
    await expect(page.getByText('0 barang dipilih')).toBeVisible();
    await expect(submit).toBeDisabled();

    // Centang dua barang, pilih aksi "Tambah tag".
    await page.getByRole('checkbox', { name: `Pilih ${names[0]}` }).check();
    await page.getByRole('checkbox', { name: `Pilih ${names[1]}` }).check();
    await expect(page.getByText('2 barang dipilih')).toBeVisible();
    await page.getByLabel('Aksi', { exact: true }).selectOption('add_tags');
    await page.getByRole('combobox', { name: 'Tag' }).fill(`Promo ${suffix}`);

    // Rapi di layar HP.
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    page.once('dialog', (dialog) => {
        expect(dialog.message()).toBe('Tambah tag untuk 2 barang?');
        dialog.accept();
    });
    await submit.click();
    await expect(page.getByText('2 barang diubah.')).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`tags%5B0%5D=Massal`));
    await expect(page.locator('[data-product-row]').getByText(`Promo ${suffix}`, { exact: true })).toHaveCount(2);

    // Batal di dialog konfirmasi: tidak ada yang berubah.
    await page.getByRole('checkbox', { name: `Pilih ${names[2]}` }).check();
    await page.getByLabel('Aksi', { exact: true }).selectOption('set_status');
    await page.getByLabel('Status baru').selectOption('inactive');
    page.once('dialog', (dialog) => dialog.dismiss());
    await submit.click();
    await expect(page.locator('[data-product-row]').getByText('Nonaktif')).toHaveCount(0);

    // Semua hasil filter: ketiga barang menjadi Nonaktif.
    await page.getByLabel(/Pilih semua 3 barang hasil filter/).check();
    await expect(page.getByText('3 barang dipilih')).toBeVisible();
    await expect(page.getByRole('checkbox', { name: `Pilih ${names[0]}` })).toBeDisabled();
    page.once('dialog', (dialog) => {
        expect(dialog.message()).toBe('Ubah status untuk 3 barang?');
        dialog.accept();
    });
    await submit.click();
    await expect(page.getByText('3 barang diubah.')).toBeVisible();
    await expect(page.locator('[data-product-row]').getByText('Nonaktif')).toHaveCount(3);
});

test('aksi massal: ubah satuan, klik nama barang tetap membuka detail', async ({ page }) => {
    const suffix = Date.now();
    const group = `Satuan ${suffix}`;
    const name = `Satuan A ${suffix}`.toUpperCase();

    await createProduct(page, name, group);
    await openTag(page, group);

    await page.getByRole('checkbox', { name: `Pilih ${name}` }).check();
    await page.getByLabel('Aksi', { exact: true }).selectOption('set_unit');
    await expect(page.getByText('Barang yang sudah dipakai di transaksi dilewati.')).toBeVisible();
    await page.getByLabel('Satuan baru').selectOption('dus');
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Terapkan' }).click();
    await expect(page.getByText('1 barang diubah.')).toBeVisible();

    await page.getByText(name, { exact: true }).click();
    await page.waitForURL(/\/products\/\d+$/);
    await expect(page.getByText('dus', { exact: true })).toBeVisible();
});
