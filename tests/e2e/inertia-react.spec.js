import { test, expect } from '@playwright/test';
import { owner } from './helpers.js';

// Tugas 43: halaman login sudah React (Inertia + Tailwind), halaman lain masih Blade.
test.describe('Tugas 43: Inertia dan React', () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test('halaman login dirender React dengan Tailwind', async ({ page }) => {
        const errors = [];
        page.on('pageerror', (e) => errors.push(e.message));
        page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

        await page.goto('/login');

        await expect(page).toHaveTitle('Masuk - Catatan Toko');
        await expect(page.locator('#app [data-slot="card"]')).toBeVisible();
        // Tailwind termuat: tombol utama berwarna gelap (bg-primary), bukan biru Bootstrap.
        const bg = await page
            .getByRole('button', { name: 'Masuk' })
            .evaluate((el) => getComputedStyle(el).backgroundColor);
        expect(bg).not.toBe('rgb(13, 110, 253)');
        expect(errors).toEqual([]);
    });

    test('login lewat React lalu pindah ke beranda Blade', async ({ page }) => {
        await page.goto('/login');
        await page.getByLabel('Username atau email').fill(owner.email);
        await page.getByLabel('Kata sandi').fill(owner.password);
        await page.getByLabel('Ingat saya').check();
        await page.getByRole('button', { name: 'Masuk' }).click();

        await page.waitForURL('/');
        await expect(page.getByRole('heading', { name: 'Beranda', level: 1 })).toBeVisible();
        await expect(page).toHaveTitle('Beranda - Catatan Toko');
    });

    test('galat validasi tampil tanpa muat ulang', async ({ page }) => {
        await page.goto('/login');
        await page.getByLabel('Username atau email').fill(owner.email);
        await page.getByLabel('Kata sandi').fill('salah-sekali');
        await page.getByRole('button', { name: 'Masuk' }).click();

        await expect(page.getByText('Username, email, atau kata sandi salah.')).toBeVisible();
        // Kata sandi dikosongkan kembali, email tetap.
        await expect(page.getByLabel('Kata sandi')).toHaveValue('');
        await expect(page.getByLabel('Username atau email')).toHaveValue(owner.email);
    });
});
