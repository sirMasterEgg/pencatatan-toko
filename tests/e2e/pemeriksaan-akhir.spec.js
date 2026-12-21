import { test, expect } from '@playwright/test';

// Tugas 60: pemeriksaan akhir migrasi React. Sejak tugas 82 tanpa mode offline.

test('halaman form rapi di 375px tanpa galat konsol', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(`${page.url()} ${m.text()}`));
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);

    for (const [url, title] of [
        ['/transactions/create', 'Transaksi baru - Catatan Toko'],
        ['/transactions/bulk', 'Input transaksi terlewat - Catatan Toko'],
    ]) {
        await page.goto(url);
        await expect(page).toHaveTitle(title);
        expect(await overflow(), url).toBe(false);
    }

    expect(errors).toEqual([]);
});

test('dua perangkat: data dari HP langsung tampil di laptop', async ({ page, browser }) => {
    const suffix = Date.now();
    const customer = `Dua Perangkat ${suffix}`;

    await page.goto('/customers/create');
    await page.getByLabel('Nama').fill(customer);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/customers$/);

    const laptop = await browser.newContext({ storageState: 'tests/e2e/.auth/owner.json' });
    const other = await laptop.newPage();
    await other.goto(`/customers?q=${suffix}`);
    await expect(other.getByRole('link', { name: customer.toUpperCase() })).toBeVisible();
    await laptop.close();
});
