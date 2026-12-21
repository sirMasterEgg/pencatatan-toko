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
