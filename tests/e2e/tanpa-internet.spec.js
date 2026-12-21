import { test, expect } from '@playwright/test';
import { closeMobileMenu } from './helpers.js';

// Tugas 82: aplikasi butuh internet. Saat internet putus, halaman yang terbuka tetap ada dan pita peringatan tampil.

test('manifest dan ikon untuk layar utama HP tersedia', async ({ page, request }) => {
    await page.goto('/');
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/manifest.webmanifest');

    const manifest = await (await request.get('/manifest.webmanifest')).json();
    expect(manifest.name).toBe('Catatan Toko');
    expect(manifest.start_url).toBe('/');
    expect(manifest.display).toBe('standalone');
    expect(manifest.icons.map((icon) => icon.sizes)).toEqual(['192x192', '512x512', '512x512']);

    for (const icon of manifest.icons) {
        const response = await request.get(icon.src);
        expect(response.status(), icon.src).toBe(200);
        expect(response.headers()['content-type']).toContain('image/png');
    }
});

test('internet putus: pita tampil dan halaman tidak berpindah', async ({ page, context }) => {
    await page.goto('/');
    const banner = page.locator('[data-connection-banner]');
    await expect(banner).toHaveCount(0);

    await context.setOffline(true);
    await expect(banner).toHaveText('Tidak ada internet. Data belum bisa disimpan sampai terhubung lagi.');

    // Pindah halaman gagal: tetap di beranda, tanpa halaman offline.
    // Sejak tugas 97 menu ada di menu samping (Sidebar resmi), di HP dibuka dengan "Buka menu".
    const menu = page.getByRole('navigation', { name: 'Menu samping' });
    await page.getByRole('button', { name: 'Buka menu' }).click();
    await menu.getByRole('link', { name: 'Barang' }).click();
    await expect(page).toHaveURL(/\/$/);
    await closeMobileMenu(page);
    await expect(page.getByRole('heading', { name: 'Beranda', level: 1 })).toBeVisible();

    await context.setOffline(false);
    await page.getByRole('button', { name: 'Buka menu' }).click();
    await menu.getByRole('link', { name: 'Barang' }).click();
    await expect(page).toHaveURL(/\/products$/);
    await expect(banner).toHaveCount(0);
});

test('service worker, cache, dan database lokal versi lama dihapus', async ({ page, context }) => {
    // Meniru HP yang pernah membuka versi lama: service worker terpasang dan cache terisi.
    await context.route('**/sw.js', (route) =>
        route.fulfill({
            contentType: 'text/javascript',
            body: "self.addEventListener('install', () => self.skipWaiting());",
        }),
    );
    await page.goto('/');
    await page.evaluate(async () => {
        await navigator.serviceWorker.register('/sw.js');
        await navigator.serviceWorker.ready;
        await caches.open('lama');
        await new Promise((resolve) => {
            const open = indexedDB.open('catatan-toko');
            open.onsuccess = () => {
                open.result.close();
                resolve();
            };
        });
    });

    await page.reload();

    await expect
        .poll(() =>
            page.evaluate(async () => [
                (await navigator.serviceWorker.getRegistrations()).length,
                (await caches.keys()).length,
                (await indexedDB.databases()).length,
            ]),
        )
        .toEqual([0, 0, 0]);
    await expect(page.getByRole('link', { name: 'Mode offline' })).toHaveCount(0);
});
