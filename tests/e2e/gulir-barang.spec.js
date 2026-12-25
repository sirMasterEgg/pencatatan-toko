import { test, expect } from '@playwright/test';
import { answerConfirm, chooseOption, overflowingElements } from './helpers.js';

// Daftar barang gulir tanpa batas: 20 barang per muat, sisanya menyusul saat digulir.
const suffix = Date.now();
const tag = `GULIR ${suffix}`;
const list = `/products?tags[]=${encodeURIComponent(tag)}`;
const rows = (page) => page.locator('[data-product-row]');
const scrollDown = (page) => page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage({ storageState: 'tests/e2e/.auth/owner.json' });
    const lines = Array.from(
        { length: 45 },
        (_, i) => `GULIR ${suffix} ${String(i + 1).padStart(2, '0')};pcs;1000;${tag}`,
    );
    await page.goto('/products/import');
    await page.getByLabel('File CSV').setInputFiles({
        name: 'barang.csv',
        mimeType: 'text/csv',
        buffer: Buffer.from(['Nama;Satuan;Harga jual;Tag', ...lines].join('\n')),
    });
    await page.getByRole('button', { name: 'Periksa file' }).click();
    await page.getByRole('button', { name: 'Simpan 45 barang' }).click();
    await expect(page.getByText('Impor selesai: 45 barang baru')).toBeVisible();
    await page.close();
});

test('menggulir memuat barang berikutnya sampai habis, lalu kembali dari detail di posisi semula', async ({ page }) => {
    await page.goto(list);
    await expect(rows(page)).toHaveCount(20);
    await expect(page.getByText('Menampilkan 20 dari 45 barang')).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Halaman' })).toHaveCount(0);
    expect(await overflowingElements(page)).toEqual([]);

    await scrollDown(page);
    await expect(rows(page)).toHaveCount(40);
    await scrollDown(page);
    await expect(rows(page)).toHaveCount(45);
    await expect(page.getByText('Menampilkan 45 dari 45 barang')).toBeVisible();
    expect(page.url()).not.toContain('page=');

    const names = await page.locator('[data-product-name]').allTextContents();
    expect(names).toEqual([...new Set(names)].sort());

    await page.getByRole('link', { name: `GULIR ${suffix} 42` }).scrollIntoViewIfNeeded();
    // Inertia mencatat posisi gulir sesaat setelah berhenti menggulir.
    await page.waitForTimeout(300);
    await page.getByRole('link', { name: `GULIR ${suffix} 42` }).click();
    await page.waitForURL(/\/products\/\d+$/);
    await page.goBack();
    await expect(rows(page)).toHaveCount(45);
    await expect(page.getByRole('link', { name: `GULIR ${suffix} 42` })).toBeInViewport();
});

test('centang bertahan saat barang bertambah, dan daftar mulai dari atas setelah filter diganti', async ({ page }) => {
    await page.goto(list);
    await page.getByRole('checkbox', { name: 'Pilih semua yang tampil' }).check();
    await expect(page.getByText('20 barang dipilih')).toBeVisible();

    await scrollDown(page);
    await expect(rows(page)).toHaveCount(40);
    await expect(page.getByText('20 barang dipilih')).toBeVisible();
    await expect(page.getByRole('checkbox', { name: 'Pilih semua yang tampil' })).not.toBeChecked();
    await page.getByRole('checkbox', { name: `Pilih GULIR ${suffix} 35` }).check();
    await expect(page.getByText('21 barang dipilih')).toBeVisible();

    await chooseOption(page.getByLabel('Aksi', { exact: true }), 'set_status');
    await chooseOption(page.getByLabel('Status baru'), 'inactive');
    await page.getByRole('button', { name: 'Terapkan' }).click();
    await answerConfirm(page, { message: 'Ubah status untuk 21 barang?' });
    await expect(page.getByText('21 barang diubah.')).toBeVisible();

    // Setelah aksi massal, daftar dimuat ulang dan tetap bisa digulir sampai habis.
    await scrollDown(page);
    await expect(rows(page)).toHaveCount(40);
    await scrollDown(page);
    await expect(rows(page)).toHaveCount(45);

    await chooseOption(page.getByLabel('Urutkan'), 'name_desc');
    await page.getByRole('button', { name: 'Cari', exact: true }).click();
    await expect(page).toHaveURL(/sort=name_desc/);
    await expect(rows(page).first()).toContainText(`GULIR ${suffix} 45`);
    await expect(rows(page)).toHaveCount(20);
    await scrollDown(page);
    await expect(rows(page)).toHaveCount(40);
    await expect(rows(page).last()).toContainText(`GULIR ${suffix} 06`);
});

test('gagal memuat menampilkan tombol Coba lagi', async ({ page }) => {
    await page.goto(list);
    await expect(rows(page)).toHaveCount(20);
    await page.route(/page=2/, (route) => route.abort());
    await scrollDown(page);
    await expect(page.getByText('Barang berikutnya gagal dimuat.')).toBeVisible();

    await page.unroute(/page=2/);
    await page.getByRole('button', { name: 'Coba lagi' }).click();
    await expect(rows(page)).toHaveCount(40);
});

test('tombol kembali ke atas tampil setelah digulir jauh, lalu membawa ke awal daftar', async ({ page }) => {
    const button = page.getByRole('button', { name: 'Kembali ke atas' });

    for (const viewport of [
        { width: 320, height: 568 },
        { width: 1440, height: 800 },
    ]) {
        await page.setViewportSize(viewport);
        await page.goto(list);
        await expect(rows(page)).toHaveCount(20);
        await expect(button).toHaveCount(0);

        await scrollDown(page);
        await expect(button).toBeInViewport({ ratio: 1 });
        expect(await overflowingElements(page)).toEqual([]);

        await button.click();
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
        await expect(button).toHaveCount(0);
        // Barang yang sudah dimuat tidak hilang.
        expect(await rows(page).count()).toBeGreaterThanOrEqual(40);
    }
});
