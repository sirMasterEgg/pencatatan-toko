import { test, expect } from '@playwright/test';
import { rgbOf, sameColor } from './helpers.js';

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
        await page.goto('/products');
        const badge = page.locator('[data-slot="badge"][data-status]').first();
        await expect(badge).toBeVisible();
        await expect(page.getByRole('checkbox', { name: 'Pilih semua di halaman ini' })).toHaveAttribute(
            'data-slot',
            'checkbox',
        );
        await page.getByRole('checkbox', { name: 'Pilih semua di halaman ini' }).check();
        await expect(page.getByText(/^[1-9]\d* barang dipilih$/)).toBeVisible();
    });
});
