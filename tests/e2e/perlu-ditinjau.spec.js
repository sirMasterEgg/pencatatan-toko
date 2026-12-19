import { test, expect } from '@playwright/test';

// Tugas 58: perubahan offline yang kalah konflik masuk daftar "Perlu ditinjau".
test('ubah transaksi offline yang sudah dibayar dari perangkat lain menjadi konflik', async ({
    page,
    context,
    browser,
}) => {
    const name = `Konflik ${Date.now()}`;

    // Transaksi belum bayar dibuat online.
    await page.goto('/transactions/create');
    await page.getByLabel('Status bayar').selectOption('unpaid');
    await page.getByPlaceholder('Ketik nama barang').fill(name);
    await page.getByRole('button', { name: `+ Tambah "${name}" sebagai barang baru` }).click();
    await page.getByLabel('Harga jual').fill('5000');
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
    const url = new URL(page.url()).pathname;
    const number = (await page.getByRole('heading', { level: 1 }).textContent()).trim();
    await page.evaluate(async () => {
        await navigator.serviceWorker.ready;
        if (!navigator.serviceWorker.controller) {
            await new Promise((resolve) =>
                navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }),
            );
        }
    });
    await expect(page.locator('[data-sync-status="idle"]')).toBeVisible();

    // HP ini offline dan mengubah jumlahnya.
    await context.setOffline(true);
    await page.getByRole('link', { name: 'Buka mode offline' }).click();
    await page.getByRole('button', { name: /^Transaksi di HP/ }).click();
    await page.locator('[data-local-transaction]').filter({ hasText: number }).click();
    await page.getByRole('button', { name: 'Ubah transaksi' }).click();
    await page.getByLabel('Jumlah').fill('3');
    await page.getByRole('button', { name: 'Simpan perubahan' }).click();
    await expect(page.getByText('Tersimpan di HP. Nomor transaksi dibuat saat terhubung ke internet.')).toBeVisible();

    // Sementara itu, perangkat lain menandai transaksi itu lunas.
    const other = await browser.newContext({ storageState: 'tests/e2e/.auth/owner.json' });
    const otherPage = await other.newPage();
    await otherPage.goto(url);
    await otherPage.getByLabel('Status bayar', { exact: true }).selectOption('paid');
    await otherPage.getByRole('button', { name: 'Simpan status bayar' }).click();
    await expect(otherPage.getByText('Status bayar diperbarui.')).toBeVisible();
    await other.close();

    // HP ini online lagi: versinya sudah ketinggalan, jadi perubahannya kalah konflik.
    await context.setOffline(false);
    await page.locator('[data-sync-status]').click();
    await expect(page.locator('[data-sync-status="idle"]')).toBeVisible();

    await page.goto('/');
    await expect(page.locator('[data-problems-alert]')).toContainText('1 perubahan dari HP ini perlu ditinjau.');
    await page.getByRole('link', { name: 'Tinjau' }).click();
    await expect(page.getByRole('heading', { name: 'Perlu ditinjau' })).toBeVisible();
    const card = page.locator('[data-problem]');
    await expect(card).toContainText('Ubah transaksi');
    await expect(card).toContainText('Bentrok dengan perubahan lain');
    await expect(card).toContainText('Transaksi ini sudah diubah dari perangkat lain.');

    // Data di HP sudah mengikuti server: jumlah tetap 1 dan lunas.
    await card.getByRole('button', { name: 'Lihat data' }).click();
    await expect(page.getByText('Lunas')).toBeVisible();
    await expect(page.getByText('Rp5.000').first()).toBeVisible();

    await page.getByRole('button', { name: 'Kembali' }).click();
    await page.locator('[data-problem]').getByRole('button', { name: 'Tutup' }).click();
    await expect(page.getByText('Tidak ada yang perlu ditinjau.')).toBeVisible();

    // Server tidak berubah.
    await page.goto(url);
    await expect(page.getByText('Rp5.000').first()).toBeVisible();
});
