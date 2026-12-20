import { test, expect } from '@playwright/test';

// Tugas 60: pemeriksaan akhir migrasi React dan offline-first.

test('halaman form dan mode offline rapi di 375px tanpa galat konsol', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(`${page.url()} ${m.text()}`));
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);

    for (const [url, title] of [
        ['/transactions/create', 'Transaksi baru - Catatan Toko'],
        ['/transactions/bulk', 'Input transaksi terlewat - Catatan Toko'],
        ['/offline', 'Offline - Catatan Toko'],
    ]) {
        await page.goto(url);
        await expect(page).toHaveTitle(title);
        expect(await overflow(), url).toBe(false);
    }

    // Setiap menu mode offline.
    for (const menu of [
        /^Transaksi baru/,
        /^Input transaksi terlewat/,
        /^Transaksi di HP/,
        /^Barang/,
        /^Pelanggan/,
        /^Perlu ditinjau/,
    ]) {
        await page.getByRole('button', { name: menu }).click();
        expect(await overflow(), String(menu)).toBe(false);
        await page.getByRole('button', { name: 'Menu offline' }).click();
    }

    expect(errors).toEqual([]);
});

test('dua perangkat: data dari HP yang offline muncul di perangkat lain setelah sinkron', async ({
    page,
    context,
    browser,
}) => {
    const suffix = Date.now();
    const customer = `Dua Perangkat ${suffix}`;

    // Perangkat A (HP) offline mencatat pelanggan baru.
    await page.goto('/');
    await page.evaluate(async () => {
        await navigator.serviceWorker.ready;
        if (!navigator.serviceWorker.controller) {
            await new Promise((resolve) =>
                navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }),
            );
        }
    });
    await expect(page.locator('[data-sync-status="idle"]')).toBeVisible();
    await context.setOffline(true);
    await page.getByRole('link', { name: 'Buka mode offline' }).click();
    await page.getByRole('button', { name: /^Pelanggan/ }).click();
    await page.getByRole('button', { name: 'Tambah pelanggan' }).click();
    await page.getByLabel('Nama').fill(customer);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await expect(page.getByRole('heading', { name: customer.toUpperCase() })).toBeVisible();

    // Perangkat B (laptop) belum melihatnya.
    const laptop = await browser.newContext({ storageState: 'tests/e2e/.auth/owner.json' });
    const other = await laptop.newPage();
    await other.goto(`/customers?q=${suffix}`);
    await expect(other.getByText('Belum ada pelanggan.')).toBeVisible();

    // A online dan sinkron; B sekarang melihatnya, di halaman server dan di database lokalnya.
    await context.setOffline(false);
    await page.locator('[data-sync-status]').click();
    await expect(page.locator('[data-sync-status="idle"]')).toContainText('Tersinkron');

    await other.goto(`/customers?q=${suffix}`);
    await expect(other.getByRole('link', { name: customer.toUpperCase() })).toBeVisible();
    await other.goto('/offline');
    await other.getByRole('button', { name: /^Pelanggan/ }).click();
    await other.getByPlaceholder('Cari nama atau nomor HP').fill(String(suffix));
    await expect(other.locator('[data-local-customer]').filter({ hasText: customer.toUpperCase() })).toBeVisible();
    await laptop.close();
});
