import { test, expect } from '@playwright/test';

// Tugas 52: PWA (manifest, ikon, service worker) dan halaman offline.
test('manifest dan ikon PWA tersedia', async ({ page, request }) => {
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

test('saat offline, halaman yang butuh internet diganti halaman offline', async ({ page, context }) => {
    await page.goto('/');
    // Tunggu service worker aktif dan mengendalikan halaman.
    await page.evaluate(async () => {
        await navigator.serviceWorker.ready;
        if (!navigator.serviceWorker.controller) {
            await new Promise((resolve) =>
                navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }),
            );
        }
    });

    await context.setOffline(true);

    // Pita offline muncul di halaman React yang sedang terbuka.
    await expect(page.locator('[data-offline-banner]')).toBeVisible();

    // Pindah halaman lewat menu: koneksi gagal, halaman offline tampil.
    await page.getByRole('button', { name: 'Buka menu' }).click();
    await page.getByRole('link', { name: 'Barang', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Sedang offline' })).toBeVisible();
    await expect(page).toHaveTitle('Offline - Catatan Toko');

    // Membuka alamat langsung juga menampilkan halaman offline.
    await page.goto('/customers');
    await expect(page.getByRole('heading', { name: 'Sedang offline' })).toBeVisible();

    // Koneksi kembali: halaman memberi tahu dan tombol membuka beranda.
    await context.setOffline(false);
    await expect(page.getByRole('heading', { name: 'Koneksi kembali' })).toBeVisible();
    await page.getByRole('button', { name: 'Buka beranda' }).click();
    await expect(page.getByRole('heading', { name: 'Beranda', level: 1 })).toBeVisible();
});
