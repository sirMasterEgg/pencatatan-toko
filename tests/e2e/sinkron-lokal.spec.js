import { test, expect } from '@playwright/test';

// Tugas 53: database lokal di perangkat terisi lewat sinkron otomatis.
async function countLocal(page, store) {
    return page.evaluate(
        (name) =>
            new Promise((resolve, reject) => {
                const open = indexedDB.open('catatan-toko');
                open.onerror = () => reject(open.error);
                open.onsuccess = () => {
                    const request = open.result.transaction(name).objectStore(name).count();
                    request.onsuccess = () => resolve(request.result);
                };
            }),
        store,
    );
}

test('sinkron mengisi database lokal dan menampilkan status', async ({ page }) => {
    const suffix = Date.now();
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(`Lokal ${suffix}`);
    await page.getByLabel('Satuan').selectOption('pcs');
    await page.getByLabel('Harga jual').fill('2500');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);

    await expect(page.locator('[data-sync-status="idle"]')).toContainText(/Tersinkron \d{2}[.:]\d{2}/);
    await expect.poll(() => countLocal(page, 'products')).toBeGreaterThan(0);
    await expect.poll(() => countLocal(page, 'productPrices')).toBeGreaterThan(0);
    expect(await countLocal(page, 'outbox')).toBe(0);

    // Sinkron berjalan di latar: tunggu sampai barang baru ada di database lokal.
    const hasProduct = () =>
        page.evaluate(
            (name) =>
                new Promise((resolve) => {
                    const open = indexedDB.open('catatan-toko');
                    open.onsuccess = () => {
                        const request = open.result.transaction('products').objectStore('products').getAll();
                        request.onsuccess = () => resolve(request.result.some((row) => row.name === name));
                    };
                }),
            `LOKAL ${suffix}`,
        );
    await expect.poll(hasProduct).toBe(true);

    // Ketuk status untuk sinkron lagi.
    await page.locator('[data-sync-status]').click();
    await expect(page.locator('[data-sync-status="idle"]')).toBeVisible();
});

test('saat offline, sinkron gagal tanpa galat di halaman', async ({ page, context }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto('/');
    await expect(page.locator('[data-sync-status="idle"]')).toBeVisible();
    await context.setOffline(true);
    await page.locator('[data-sync-status]').click();
    await expect(page.locator('[data-sync-status="error"]')).toContainText('Gagal sinkron');
    await context.setOffline(false);

    expect(errors).toEqual([]);
});
