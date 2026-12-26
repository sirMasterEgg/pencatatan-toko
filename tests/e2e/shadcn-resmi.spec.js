import { test, expect } from '@playwright/test';
import { closeMobileMenu, overflowingElements, rgbOf, sameColor, chooseOption } from './helpers.js';

// Tugas 95 sampai 102: komponen shadcn resmi apa adanya dan tema tweakcn "Modern Minimal".
// Proyek e2e memakai Pixel 5 (Android, lebar 393px).
const css = (locator, property) => locator.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), property);

test.describe('Tugas 95: tema tweakcn Modern Minimal', () => {
    test('warna, bayangan, dan huruf dari tweakcn, ditambah warna status', async ({ page }) => {
        await page.goto('/');
        const root = page.locator('html');
        // Nilai tweakcn: primary oklch(0.6231 0.188 259.8145) = #3b82f6, foreground oklch(0.3211 0 0) = #333333.
        expect(sameColor(await rgbOf(root, '--primary'), [59, 130, 246])).toBe(true);
        expect(sameColor(await rgbOf(root, '--foreground'), [51, 51, 51])).toBe(true);
        expect(sameColor(await rgbOf(root, '--accent'), [224, 242, 254])).toBe(true);
        expect((await css(root, '--shadow-color')).trim()).not.toBe('');
        expect((await css(root, '--tracking-normal')).trim()).not.toBe('');
        // Tambahan di luar tweakcn: warna status.
        expect(sameColor(await rgbOf(root, '--success'), [0, 0, 0])).toBe(false);
        expect(sameColor(await rgbOf(root, '--warning'), [0, 0, 0])).toBe(false);

        expect(await css(page.locator('body'), 'font-family')).toContain('Inter');
        const loaded = await page.evaluate(async () => {
            await document.fonts.ready;
            return [...document.fonts].some(
                (font) => font.family.replace(/"/g, '') === 'Inter' && font.status === 'loaded',
            );
        });
        expect(loaded).toBe(true);
    });
});

test.describe('Tugas 97: navigasi Sidebar resmi', () => {
    const mobileMenu = (page) => page.locator('[data-slot="sidebar"][data-mobile="true"]');

    test('HP: menu samping terbuka dari kiri, tertutup dengan ketukan di luar atau setelah memilih', async ({
        page,
    }) => {
        await page.goto('/');
        await expect(page.getByRole('navigation', { name: 'Menu bawah' })).toHaveCount(0);
        await expect(mobileMenu(page)).toHaveCount(0);

        await page.getByRole('button', { name: 'Buka menu' }).click();
        const menu = mobileMenu(page);
        await expect(menu).toBeVisible();
        await expect.poll(async () => Math.round((await menu.boundingBox()).x)).toBe(0);
        await expect(menu.getByRole('link', { name: 'Transaksi baru', exact: true })).toBeVisible();
        await expect(menu.getByRole('link', { name: 'Input transaksi terlewat' })).toBeVisible();
        await expect(menu.getByRole('link', { name: 'Ubah harga massal' })).toBeVisible();
        await expect(menu.getByRole('button', { name: 'Keluar' })).toBeVisible();
        await closeMobileMenu(page);
        await expect(menu).toHaveCount(0);

        await page.getByRole('button', { name: 'Buka menu' }).click();
        await mobileMenu(page).getByRole('link', { name: 'Input transaksi terlewat' }).click();
        await expect(page).toHaveURL(/\/transactions\/bulk$/);
        await expect(mobileMenu(page)).toHaveCount(0);
    });

    test.describe('tablet', () => {
        test.use({ viewport: { width: 1024, height: 768 } });

        test('menu samping bisa diciutkan menjadi ikon dan tetap ciut di halaman berikutnya', async ({ page }) => {
            await page.goto('/');
            const sidebar = page.locator('[data-slot="sidebar-container"]');
            expect(Math.round((await sidebar.boundingBox()).width)).toBe(256);

            await page.getByRole('button', { name: 'Buka menu' }).click();
            await expect(page.locator('[data-slot="sidebar"]')).toHaveAttribute('data-collapsible', 'icon');
            await expect.poll(async () => Math.round((await sidebar.boundingBox()).width)).toBe(48);
            await expect(page.getByRole('link', { name: 'Ubah harga massal' })).toBeHidden();

            await page.getByRole('navigation', { name: 'Menu samping' }).getByRole('link', { name: 'Barang' }).click();
            await expect(page).toHaveURL(/\/products$/);
            await expect(page.locator('[data-slot="sidebar"]')).toHaveAttribute('data-collapsible', 'icon');

            // Dibuka lagi, agar tes lain tidak ikut melihat menu yang ciut.
            await page.getByRole('button', { name: 'Buka menu' }).click();
            await expect(page.locator('[data-slot="sidebar"]')).toHaveAttribute('data-state', 'expanded');
        });
    });

    test.describe('laptop', () => {
        test.use({ viewport: { width: 1440, height: 900 }, isMobile: false });

        test('submenu aktif tanpa menandai menu induk', async ({ page }) => {
            await page.goto('/products/bulk-price');
            const side = page.getByRole('navigation', { name: 'Menu samping' });
            await expect(side.getByRole('link', { name: 'Ubah harga massal' })).toHaveAttribute('aria-current', 'page');
            await expect(side.getByRole('link', { name: 'Barang', exact: true })).not.toHaveAttribute(
                'aria-current',
                'page',
            );
            await expect(page.getByRole('link', { name: 'Transaksi baru', exact: true }).first()).toBeVisible();
        });
    });
});

test.describe('Tugas 102: form transaksi memakai komponen resmi', () => {
    test('cari pelanggan berupa InputGroup, pilihan harga berupa RadioGroup', async ({ page }) => {
        const name = `Radio Harga ${Date.now()}`;
        await page.goto('/products/create');
        await page.getByLabel('Nama').fill(name);
        await chooseOption(page.getByLabel('Satuan'), 'pcs');
        await page.getByLabel('Harga jual').fill('4000');
        await page.getByRole('button', { name: 'Simpan', exact: true }).click();
        await page.waitForURL(/\/products$/);

        await page.goto('/transactions/create');
        await expect(page.getByRole('heading', { name: 'Data transaksi', level: 2 })).toBeVisible();
        await expect(page.getByLabel('Cari pelanggan')).toHaveAttribute('data-slot', 'input-group-control');

        await page.getByPlaceholder('Ketik nama barang').fill(name);
        await page.getByRole('option', { name: new RegExp(name, 'i') }).click();
        await page.getByLabel(/^Harga per /).fill('4500');
        const newPrice = page.getByRole('radio', { name: 'Jadikan harga baru' });
        await expect(newPrice).toHaveAttribute('data-slot', 'radio-group-item');
        await newPrice.check();
        await expect(newPrice).toBeChecked();
        await expect(page.getByRole('radio', { name: 'Hanya nota ini' })).not.toBeChecked();
    });
});

test.describe('Tugas 101: Table resmi di HP kecil', () => {
    test.use({ viewport: { width: 320, height: 568 } });

    test('riwayat harga: tabel digulir di dalam wadahnya, judul kolom tetap tampil', async ({ page }) => {
        const name = `Tabel Resmi ${Date.now()}`;
        await page.goto('/products/create');
        await page.getByLabel('Nama').fill(name);
        await chooseOption(page.getByLabel('Satuan'), 'pcs');
        await page.getByLabel('Harga jual').fill('12500');
        await page.getByRole('button', { name: 'Simpan', exact: true }).click();
        await page.waitForURL(/\/products$/);
        await page.goto(`/products?q=${encodeURIComponent(name)}`);
        await page.getByRole('link', { name: name.toUpperCase() }).click();
        await page.waitForURL(/\/products\/\d+$/);

        const table = page.locator('[data-slot="table"]').first();
        await expect(table.getByRole('columnheader', { name: 'Harga jual' })).toBeVisible();
        await expect(table.getByRole('cell', { name: 'Rp12.500', exact: true })).toBeVisible();
        const container = page.locator('[data-slot="table-container"]').first();
        expect(await container.evaluate((el) => getComputedStyle(el).overflowX)).toBe('auto');
        await expect(page.locator('table[data-stack]')).toHaveCount(0);
        expect(await overflowingElements(page)).toEqual([]);
    });
});

test.describe('Tugas 100: daftar memakai Item, Empty, dan Pagination resmi', () => {
    test('daftar pelanggan dan barang berupa Item, hasil kosong berupa Empty', async ({ page }) => {
        const suffix = Date.now();
        await page.goto('/customers/create');
        await page.getByLabel('Nama').fill(`Pelanggan Item ${suffix}`);
        await page.getByRole('button', { name: 'Simpan', exact: true }).click();
        await page.waitForURL(/\/customers$/);

        await page.goto(`/customers?q=${suffix}`);
        const row = page.locator('[data-customer-row]');
        await expect(row).toHaveCount(1);
        await expect(row).toHaveAttribute('data-slot', 'item');
        await row.click();
        await expect(page).toHaveURL(/\/customers\/\d+$/);

        await page.goto(`/customers?q=TidakAdaPelanggan${suffix}`);
        await expect(page.locator('[data-slot="empty"]')).toContainText('Belum ada pelanggan.');

        await page.goto('/');
        // Ringkasan laporan: satu Card berisi empat angka.
        await expect(page.locator('[data-slot="card"]').filter({ hasText: 'Rata-rata nota' })).toHaveCount(1);
    });
});

test.describe('Tugas 99: form memakai FieldGroup dan InputGroup', () => {
    test('form barang, kolom tag, dan filter tag memakai komponen resmi', async ({ page }) => {
        const suffix = Date.now();
        await page.goto('/products/create');
        await expect(page.locator('form [data-slot="field-group"]').first()).toBeVisible();

        const tag = page.getByRole('combobox', { name: 'Tag' });
        await expect(tag).toHaveAttribute('data-slot', 'input-group-control');
        await tag.fill(`Rak ${suffix}`);
        await tag.press('Enter');
        await expect(page.getByRole('button', { name: `Hapus tag Rak ${suffix}` })).toHaveAttribute(
            'data-slot',
            'badge',
        );

        await page.getByLabel('Nama').fill(`Barang Form ${suffix}`);
        await chooseOption(page.getByLabel('Satuan'), 'pcs');
        await page.getByLabel('Harga jual').fill('2500');
        await page.getByRole('button', { name: 'Simpan', exact: true }).click();
        await page.waitForURL(/\/products$/);

        await expect(page.getByLabel('Cari', { exact: true })).toHaveAttribute('data-slot', 'input-group-control');
        await expect(page.getByLabel('Urutkan')).toBeVisible();
        await page.getByRole('button', { name: 'Filter lainnya' }).click();
        const tagFilter = page.locator('#productFilters').getByRole('combobox', { name: 'Tag' });
        await expect(tagFilter).toHaveAttribute('data-slot', 'input-group-control');
        await tagFilter.fill(`rak ${suffix}`);
        await page.getByRole('option', { name: `RAK ${suffix}` }).click();
        await expect(page.getByRole('button', { name: `Hapus tag Rak ${suffix}` })).toHaveAttribute(
            'data-slot',
            'badge',
        );
    });
});

test.describe('Tugas 98: toast dan peringatan koneksi', () => {
    test('pesan berhasil tampil sebagai toast Sonner lalu hilang sendiri', async ({ page }) => {
        await page.goto('/customers/create');
        await page.getByLabel('Nama').fill(`Pelanggan Toast ${Date.now()}`);
        await page.getByRole('button', { name: 'Simpan', exact: true }).click();
        await page.waitForURL(/\/customers$/);
        const toast = page.locator('[data-sonner-toast]').first();
        await expect(toast).toBeVisible();
        await expect(toast).toHaveAttribute('data-type', 'success');
        // Bukan Alert di atas halaman lagi.
        await expect(page.getByRole('main').locator('[data-slot="alert"]')).toHaveCount(0);
        await expect(toast).toBeHidden({ timeout: 10_000 });
    });

    test('internet putus: peringatan memakai Alert resmi', async ({ page, context }) => {
        await page.goto('/');
        await context.setOffline(true);
        const banner = page.locator('[data-connection-banner]');
        await expect(banner).toHaveAttribute('data-slot', 'alert');
        await expect(banner).toHaveAttribute('data-status', 'warning');
        await context.setOffline(false);
    });
});

test.describe('Tugas 96: komponen resmi dipasang ulang', () => {
    const height = async (locator) => Math.round((await locator.boundingBox()).height);
    const radius = (locator) => locator.evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));

    test('tinggi dan sudut mengikuti shadcn resmi di HP dan tablet', async ({ page }) => {
        for (const width of [393, 1024]) {
            await page.setViewportSize({ width, height: 800 });
            await page.goto('/products/create');
            // Input, NativeSelect, dan Button ukuran default: h-9 (36px), sudut rounded-md (4px). Card: rounded-xl (10px).
            expect(await height(page.getByLabel('Nama'))).toBe(36);
            expect(await height(page.getByLabel('Satuan'))).toBe(36);
            const save = page.getByRole('button', { name: 'Simpan', exact: true });
            expect(await height(save)).toBe(36);
            expect(await radius(save)).toBe(4);
            expect(await radius(page.locator('[data-slot="card"]').first())).toBe(10);
            await expect(page.locator('[data-slot="field"]').first()).toBeVisible();
        }
    });

    test('lencana status hijau dan kuning dari StatusBadge, kotak centang Radix', async ({ page }) => {
        await page.goto('/products/create');
        await page.getByLabel('Nama').fill(`Lencana Status ${Date.now()}`);
        await chooseOption(page.getByLabel('Satuan'), 'pcs');
        await page.getByLabel('Harga jual').fill('1500');
        await page.getByRole('button', { name: 'Simpan', exact: true }).click();
        await page.waitForURL(/\/products$/);
        const badge = page.locator('[data-slot="badge"][data-status]').first();
        await expect(badge).toBeVisible();
        await expect(page.getByRole('checkbox', { name: 'Pilih semua yang tampil' })).toHaveAttribute(
            'data-slot',
            'checkbox',
        );
        await page.getByRole('checkbox', { name: 'Pilih semua yang tampil' }).check();
        await expect(page.getByText(/^[1-9]\d* barang dipilih$/)).toBeVisible();
    });
});
