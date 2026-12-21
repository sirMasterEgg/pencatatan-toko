import { test, expect } from '@playwright/test';
import { answerConfirm, overflowingElements, rgbOf, sameColor } from './helpers.js';

// Tugas 87 sampai 94: tema Modern Minimal, komponen shadcn, dan tampilan rapi di HP kecil (320px).
// Proyek e2e memakai Pixel 5 (Android). iPhone ditiru dengan user agent saja (tanpa WebKit).
const IPHONE_UA =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const DESKTOP_UA =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const iphone = { userAgent: IPHONE_UA };
const laptop = { userAgent: DESKTOP_UA, viewport: { width: 1440, height: 900 }, isMobile: false };
// HP kecil: 320 x 568 (misalnya iPhone SE generasi pertama, atau HP Android dengan huruf sistem diperbesar).
const small = { viewport: { width: 320, height: 568 } };

const radius = (locator) => locator.evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));
const css = (locator, property) => locator.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), property);

// Barang baru lewat form barang. Mengembalikan nama yang tersimpan (huruf besar).
async function newProduct(page, name, price, unit = 'pcs') {
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await page.getByLabel('Satuan').selectOption(unit);
    await page.getByLabel('Harga jual').fill(price);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
    return name.toUpperCase();
}

test.describe('Tugas 87: tema Modern Minimal', () => {
    test('Android: warna biru #3b82f6, huruf Inter, sudut 6px, latar putih', async ({ page }) => {
        await page.goto('/transactions');
        // Sejak tugas 95 warna ditulis tweakcn sebagai oklch (sama dengan #3b82f6), jadi dibandingkan sebagai RGB.
        expect(sameColor(await rgbOf(page.locator('html'), '--primary'), [59, 130, 246])).toBe(true);
        expect(await css(page.locator('body'), 'font-family')).toContain('Inter');
        expect(sameColor(await rgbOf(page.locator('body')), [255, 255, 255])).toBe(true);
        await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#ffffff');
        const button = page.getByRole('main').getByRole('link', { name: 'Transaksi baru', exact: true });
        // Sejak tugas 96 tombol resmi shadcn: rounded-md (4px).
        expect(await radius(button)).toBe(4);
        expect(await radius(page.locator('[data-slot="card"]').first())).toBe(10);
    });

    test.describe('iPhone', () => {
        test.use(iphone);

        test('gaya sama dengan Android: sudut 6px, judul 24px, kartu bergaris', async ({ page }) => {
            await page.goto('/transactions');
            await expect(page.locator('html')).toHaveAttribute('data-platform', 'ios');
            const button = page.getByRole('main').getByRole('link', { name: 'Transaksi baru', exact: true });
            // Sejak tugas 96 tombol resmi shadcn: rounded-md (4px).
            expect(await radius(button)).toBe(4);
            expect(await css(page.locator('main h1'), 'font-size')).toBe('24px');
            expect(sameColor(await rgbOf(page.locator('body')), [255, 255, 255])).toBe(true);
            await page.goto('/products/create');
            expect(await css(page.locator('[data-slot="card"]').first(), 'border-top-color')).not.toBe(
                'rgba(0, 0, 0, 0)',
            );
        });
    });

    test.describe('laptop', () => {
        test.use(laptop);

        test('sudut tombol 6px', async ({ page }) => {
            await page.goto('/transactions');
            const button = page.getByRole('main').getByRole('link', { name: 'Transaksi baru', exact: true });
            // Sejak tugas 96 tombol resmi shadcn: rounded-md (4px).
            expect(await radius(button)).toBe(4);
        });
    });
});

test.describe('Tugas 88: menu Lainnya memakai Sheet', () => {
    test('Android: Sheet dari bawah, ditutup dengan Batal atau Escape', async ({ page }) => {
        await page.goto('/');
        const sheet = page.locator('#mainNav');
        await expect(sheet).toHaveCount(0);

        await page.getByRole('button', { name: 'Buka menu' }).click();
        await expect(page.getByRole('dialog', { name: 'Menu lainnya' })).toBeVisible();
        await expect(sheet).toHaveClass(/\bshow\b/);
        await expect(sheet.getByRole('link', { name: 'Laporan', exact: true })).toBeVisible();
        await expect(sheet.getByRole('link', { name: 'Input transaksi terlewat' })).toBeVisible();
        await expect(sheet.getByRole('button', { name: 'Keluar' })).toBeVisible();
        await sheet.getByRole('button', { name: 'Batal' }).click();
        await expect(sheet).toHaveCount(0);

        await page.getByRole('button', { name: 'Buka menu' }).click();
        await expect(sheet).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(sheet).toHaveCount(0);
    });

    test.describe('iPhone', () => {
        test.use(iphone);

        test('menu bawah sama dengan Android: label 12px, menu aktif berlatar biru muda', async ({ page }) => {
            await page.goto('/');
            const home = page
                .getByRole('navigation', { name: 'Menu bawah' })
                .getByRole('link', { name: 'Beranda', exact: true });
            await expect(home).toHaveCSS('font-size', '12px');
            // bg-accent = #e0f2fe.
            expect(sameColor(await rgbOf(home.locator('span').first()), [224, 242, 254])).toBe(true);
            await page.getByRole('button', { name: 'Buka menu' }).click();
            await page.locator('#mainNav').getByRole('button', { name: 'Batal' }).click();
            await expect(page.locator('#mainNav')).toHaveCount(0);
        });
    });
});

test.describe('Tugas 89: dialog konfirmasi', () => {
    test('hapus draf memakai AlertDialog, bukan window.confirm', async ({ page }) => {
        page.on('dialog', (dialog) => {
            throw new Error(`window.confirm masih dipakai: ${dialog.message()}`);
        });
        const name = `Draf Dialog ${Date.now()}`;
        await page.goto('/transactions/create');
        await page.getByPlaceholder('Ketik nama barang').fill(name);
        await page.getByRole('button', { name: `+ Tambah "${name}" sebagai barang baru` }).click();
        await page.getByLabel('Harga jual').fill('5000');
        await page.getByRole('button', { name: 'Simpan draf' }).click();
        await page.waitForURL(/\/transactions\/\d+$/);

        // Batal: dialog tertutup, draf tetap ada.
        await page.getByRole('button', { name: 'Hapus draf' }).click();
        await expect(page.getByRole('alertdialog')).toBeVisible();
        await answerConfirm(page, { message: 'Hapus draf ini? Tindakan ini tidak bisa dibatalkan.', accept: false });
        await expect(page.getByRole('button', { name: 'Hapus draf' })).toBeVisible();

        // Ya, lanjutkan: draf terhapus.
        await page.getByRole('button', { name: 'Hapus draf' }).click();
        await answerConfirm(page);
        await page.waitForURL(/\/transactions$/);
        await expect(page.getByText(/Draf TRX-\d{8}-\d{3} berhasil dihapus\./)).toBeVisible();
    });
});

test.describe('Tugas 90: tabel bertumpuk di HP', () => {
    test.use(small);

    test('riwayat harga: kartu berlabel di HP, tabel biasa di tablet', async ({ page }) => {
        const name = await newProduct(page, `Tabel Tumpuk ${Date.now()}`, '12500');
        await page.goto(`/products?q=${encodeURIComponent(name)}`);
        await page.getByRole('link', { name }).click();
        await page.waitForURL(/\/products\/\d+$/);

        const table = page.locator('table[data-stack]').first();
        await expect(table.locator('thead')).toHaveCSS('position', 'absolute');
        const cell = table.getByRole('cell', { name: 'Rp12.500', exact: true });
        await expect(cell).toBeVisible();
        expect(await cell.evaluate((el) => getComputedStyle(el, '::before').content)).toContain('Harga jual');
        expect(await overflowingElements(page)).toEqual([]);

        await page.setViewportSize({ width: 1024, height: 768 });
        await expect(table.getByRole('columnheader', { name: 'Harga jual' })).toBeVisible();
        expect(await cell.evaluate((el) => getComputedStyle(el, '::before').content)).toBe('none');
    });
});

test.describe('Tugas 91: hasil cari memakai Command', () => {
    test('barang dan pelanggan dipilih dari daftar pilihan (option)', async ({ page }) => {
        const suffix = Date.now();
        const name = await newProduct(page, `Cari Command ${suffix}`, '4000');
        await page.goto('/customers/create');
        await page.getByLabel('Nama').fill(`Pelanggan Command ${suffix}`);
        await page.getByRole('button', { name: 'Simpan', exact: true }).click();
        await page.waitForURL(/\/customers$/);

        await page.goto('/transactions/create');
        await page.getByLabel('Cari pelanggan').fill(`Pelanggan Command ${suffix}`);
        await page.getByRole('listbox', { name: 'Hasil cari pelanggan' }).getByRole('option').first().click();
        await expect(page.getByText(new RegExp(`PELANGGAN COMMAND ${suffix}`))).toBeVisible();

        await page.getByPlaceholder('Ketik nama barang').fill(`Cari Command ${suffix}`);
        const results = page.getByRole('listbox', { name: 'Hasil cari barang' });
        await expect(results.getByRole('option')).toHaveCount(1);
        await results.getByRole('option', { name: new RegExp(name) }).click();
        await expect(page.getByLabel('Harga satuan')).toHaveValue('4.000');

        // Barang baru yang mirip: daftar "Barang yang mirip" tetap di dalam kotak peringatannya.
        await page.getByPlaceholder('Ketik nama barang').last().fill(`Cari Command ${suffix}`);
        await page.getByRole('button', { name: `+ Tambah "Cari Command ${suffix}" sebagai barang baru` }).click();
        const similar = page.getByRole('alert').filter({ hasText: 'Barang yang mirip' });
        await expect(similar.getByRole('option', { name: new RegExp(name) })).toBeVisible();
        const alertBox = await similar.boundingBox();
        const listBox = await similar.locator('[data-slot="command"]').boundingBox();
        expect(listBox.y + listBox.height).toBeLessThanOrEqual(alertBox.y + alertBox.height);
    });
});

test.describe('Tugas 92: form transaksi di HP kecil', () => {
    test.use(small);

    test('nama panjang dan harga besar tidak keluar layar, panel simpan ringkas', async ({ page }) => {
        const name = await newProduct(
            page,
            `Semen Tiga Roda Super Kuat Tahan Air Kemasan Ekonomis 50 Kilogram ${Date.now()}`,
            '999999999',
            'sak',
        );
        await page.goto('/transactions/create');
        const save = page.getByRole('button', { name: 'Simpan transaksi' });
        await expect(save).toBeInViewport();
        await page.getByPlaceholder('Ketik nama barang').fill(name);
        await page.getByRole('option', { name: new RegExp(name.slice(-13)) }).click();
        await expect(page.locator('[data-form-total]')).toHaveText('Rp999.999.999');

        // Jumlah dan Harga satuan sejajar, Diskon di baris berikutnya.
        const quantity = await page.getByLabel('Jumlah').boundingBox();
        const price = await page.getByLabel('Harga satuan').boundingBox();
        const discount = await page.getByLabel('Diskon').boundingBox();
        expect(Math.round(price.y)).toBe(Math.round(quantity.y));
        expect(discount.y).toBeGreaterThan(quantity.y + quantity.height);
        // Isi kolom harga tidak terpotong.
        expect(await page.getByLabel('Harga satuan').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);

        // Panel yang menempel: total dan Simpan transaksi sebaris, Simpan & transaksi baru di bawahnya.
        // Simpan draf di luar panel.
        const panel = page.locator('[data-form-total]').locator('xpath=ancestor::div[contains(@class,"sticky")][1]');
        expect((await panel.boundingBox()).height).toBeLessThanOrEqual(130);
        await expect(panel.getByRole('button')).toHaveCount(2);
        const again = panel.getByRole('button', { name: 'Simpan & transaksi baru' });
        expect((await again.boundingBox()).y).toBeGreaterThan((await save.boundingBox()).y);
        await expect(save).toBeInViewport();
        await expect(again).toBeInViewport();
        await expect(page.getByRole('button', { name: 'Simpan draf' })).toBeVisible();

        expect(await overflowingElements(page)).toEqual([]);
    });

    test('input transaksi terlewat: nama panjang tidak keluar layar', async ({ page }) => {
        const name = await newProduct(page, `PipaPVCRucikaStandarAWDiameterTigaPerempat${Date.now()}`, '125000');
        await page.goto('/transactions/bulk');
        await page.getByLabel('Barang baris 1').fill(name);
        await page.getByRole('option', { name: new RegExp(name) }).click();
        await expect(page.getByLabel('Harga baris 1')).toHaveValue('125.000');
        expect(await overflowingElements(page)).toEqual([]);
    });
});

test.describe('Tugas 93: halaman lain di HP kecil', () => {
    test.use(small);

    test('detail, daftar, beranda, dan laporan rapi dengan nama panjang tanpa spasi', async ({ page }) => {
        const suffix = Date.now();
        const name = await newProduct(page, `BesiBetonUlirSNIDiameterSepuluhMiliPanjang${suffix}`, '87500');
        await page.goto('/customers/create');
        await page.getByLabel('Nama').fill(`TokoBangunanSumberRejekiMakmurSentosa${suffix}`);
        await page.getByLabel('Alamat').fill('JalanRayaPasarMingguGangKelinciNomorSeratusDuaPuluhTiga');
        await page.getByRole('button', { name: 'Simpan', exact: true }).click();
        await page.waitForURL(/\/customers$/);

        await page.goto('/transactions/create');
        await page.getByLabel('Cari pelanggan').fill(`TokoBangunanSumberRejekiMakmurSentosa${suffix}`);
        await page.getByRole('listbox', { name: 'Hasil cari pelanggan' }).getByRole('option').first().click();
        await page.getByPlaceholder('Ketik nama barang').fill(name);
        await page.getByRole('option', { name: new RegExp(name) }).click();
        await page.getByLabel('Status bayar').selectOption('unpaid');
        await page.getByRole('button', { name: 'Simpan transaksi' }).click();
        await page.waitForURL(/\/transactions\/\d+$/);
        const transactionUrl = new URL(page.url()).pathname;
        expect(await overflowingElements(page), transactionUrl).toEqual([]);

        await page.getByRole('link', { name: new RegExp(`TOKOBANGUNAN.*${suffix}`) }).click();
        await page.waitForURL(/\/customers\/\d+$/);
        const customerUrl = new URL(page.url()).pathname;

        await page.goto(`/products?q=${suffix}`);
        await page.getByRole('link', { name: new RegExp(name) }).click();
        await page.waitForURL(/\/products\/\d+$/);
        const productUrl = new URL(page.url()).pathname;

        for (const url of [
            '/',
            '/reports/daily',
            '/transactions',
            `/products?q=${suffix}`,
            productUrl,
            '/customers',
            customerUrl,
            '/products/bulk-price',
        ]) {
            await page.goto(url);
            await expect(page.locator('main h1').first()).toBeVisible();
            expect(await overflowingElements(page), url).toEqual([]);
        }
    });
});
