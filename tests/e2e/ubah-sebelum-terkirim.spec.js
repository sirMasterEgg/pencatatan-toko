import { test, expect } from '@playwright/test';

// Data yang dibuat offline lalu diubah lagi sebelum sempat terkirim ke server.
// test.fail() menandai BUG yang sudah dipastikan (lihat tests/js/offline-edit.test.ts). Isi tes adalah perilaku yang
// BENAR; setelah bug diperbaiki Playwright melaporkan tes itu "expected to fail", lalu hapus baris test.fail().

async function goOffline(page, context) {
    await page.goto('/');
    await page.evaluate(async () => {
        await navigator.serviceWorker.ready;
        if (!navigator.serviceWorker.controller) {
            await new Promise((resolve) => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }));
        }
    });
    await expect(page.locator('[data-sync-status="idle"]')).toBeVisible();
    await context.setOffline(true);
    await page.getByRole('link', { name: 'Buka mode offline' }).click();
    await expect(page.getByRole('heading', { name: 'Sedang offline' })).toBeVisible();
}

async function saleWithNewProduct(page, name) {
    await page.getByRole('button', { name: 'Transaksi baru' }).click();
    await page.getByLabel('Status bayar').selectOption('unpaid'); // hanya nota belum bayar yang bisa diubah
    await page.getByPlaceholder('Ketik nama barang').fill(name);
    await page.getByRole('button', { name: `+ Tambah "${name}" sebagai barang baru` }).click();
    await page.getByLabel('Harga jual').fill('5000');
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await expect(page.getByText('Tersimpan di HP. Nomor transaksi dibuat saat terhubung ke internet.')).toBeVisible();
}

async function goOnlineAndSync(page, context) {
    await context.setOffline(false);
    await page.locator('[data-sync-status]').click();
    await expect(page.locator('[data-sync-status="idle"]')).toBeVisible();
}

test('transaksi offline dengan barang baru terkirim jika tidak diubah lagi', async ({ page, context }) => {
    const name = `Utuh ${Date.now()}`;
    await goOffline(page, context);
    await saleWithNewProduct(page, name);
    await goOnlineAndSync(page, context);

    await page.goto(`/products?q=${encodeURIComponent(name)}`);
    await expect(page.locator('[data-product-row]').filter({ hasText: name.toUpperCase() })).toContainText('Rp5.000');
});

// Tugas 69 (dulu BUG 1): nama barang baru hilang saat nota diubah, lalu server menolak "Barang tidak ditemukan."
test('transaksi offline dengan barang baru tetap terkirim setelah jumlahnya diubah', async ({ page, context }) => {
    const name = `Diubah ${Date.now()}`;
    await goOffline(page, context);
    await saleWithNewProduct(page, name);

    await page.getByRole('button', { name: 'Menu offline' }).click();
    await page.getByRole('button', { name: /^Transaksi di HP/ }).click();
    await page.locator('[data-local-transaction]').filter({ hasText: 'Nomor menyusul' }).first().click();
    await page.getByRole('button', { name: 'Ubah transaksi' }).click();
    await page.getByLabel('Jumlah').fill('3');
    await page.getByRole('button', { name: 'Simpan perubahan' }).click();
    await expect(page.getByText('Tersimpan di HP.')).toBeVisible();
    await goOnlineAndSync(page, context);

    await page.goto(`/products?q=${encodeURIComponent(name)}`);
    await expect(page.locator('[data-product-row]').filter({ hasText: name.toUpperCase() })).toContainText('Rp5.000');
});

// Tugas 69 (dulu BUG 5): "Perbaiki" mengirim ulang barang yang ditolak sebagai barang baru.
test('barang baru yang ditolak karena kode kembar bisa diperbaiki', async ({ page, context, browser }) => {
    const stamp = Date.now();
    await goOffline(page, context);
    await page.getByRole('button', { name: /^Barang/ }).click();
    await page.getByRole('button', { name: 'Tambah barang' }).click();
    await page.getByLabel('Nama').fill(`Kode HP ${stamp}`);
    await page.getByLabel('Satuan').selectOption('pcs');
    await page.getByLabel('Harga jual').fill('7000');
    await page.getByLabel('Kode').fill(`K${stamp}`);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await expect(page.getByRole('heading', { name: `KODE HP ${stamp}` })).toBeVisible();

    // Sementara itu, perangkat lain memakai kode yang sama.
    const other = await browser.newContext({ storageState: 'tests/e2e/.auth/owner.json' });
    const otherPage = await other.newPage();
    await otherPage.goto('/products/create');
    await otherPage.getByLabel('Nama').fill(`Kode Laptop ${stamp}`);
    await otherPage.getByLabel('Satuan').selectOption('pcs');
    await otherPage.getByLabel('Harga jual').fill('1000');
    await otherPage.getByLabel('Kode').fill(`K${stamp}`);
    await otherPage.getByRole('button', { name: 'Simpan', exact: true }).click();
    await otherPage.waitForURL(/\/products$/);
    await other.close();

    await goOnlineAndSync(page, context);
    await page.goto('/offline?view=problems');
    const card = page.locator('[data-problem]').filter({ hasText: 'Barang baru' });
    await expect(card).toContainText('Ditolak server');
    await card.getByRole('button', { name: 'Perbaiki' }).click();
    await page.getByLabel('Kode').fill(`K${stamp}B`);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await expect(page.getByRole('heading', { name: `KODE HP ${stamp}` })).toBeVisible();
    await page.locator('[data-sync-status]').click();
    await expect(page.locator('[data-sync-status="idle"]')).toContainText('Tersinkron');

    await page.goto('/offline?view=problems');
    await expect(page.getByText('Tidak ada yang perlu ditinjau.')).toBeVisible();
    await page.goto(`/products?q=${stamp}`);
    await expect(page.locator('[data-product-row]').filter({ hasText: `KODE HP ${stamp}` })).toContainText('Rp7.000');
});

// Tugas 70 (dulu BUG 4): server sudah menyimpan nota, tetapi jawabannya tidak sampai ke HP. Ubahan sesudahnya dulu hilang diam-diam.
test('nota yang diubah setelah jawaban server hilang di jalan tetap terkirim', async ({ page, context }) => {
    const name = `Hilang ${Date.now()}`;
    await page.goto('/offline');
    await expect(page.locator('[data-sync-status="idle"]')).toContainText('Tersinkron');
    let dropped = 0;
    await context.route('**/sync/push', async (route) => {
        await route.fetch();
        dropped++;
        await route.abort();
    });
    await saleWithNewProduct(page, name);
    expect(dropped).toBeGreaterThan(0);

    await page.getByRole('button', { name: 'Menu offline' }).click();
    await page.getByRole('button', { name: /^Transaksi di HP/ }).click();
    await page.locator('[data-local-transaction]').filter({ hasText: 'Nomor menyusul' }).first().click();
    await page.getByRole('button', { name: 'Ubah transaksi' }).click();
    await page.getByLabel('Jumlah').fill('3');
    await context.unroute('**/sync/push');
    await page.getByRole('button', { name: 'Simpan perubahan' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);

    await page.reload();
    await expect(page.getByText(name.toUpperCase())).toBeVisible();
    await expect(page.getByText('Rp15.000').first()).toBeVisible();
    await expect(page.locator('[data-problems-alert]')).toHaveCount(0);
});

// Tugas 70 (dulu BUG 3): hapusnya bentrok dengan ubahan dari HP yang sama, jadi drafnya tetap ada di server.
test('draf yang diubah lalu dihapus saat offline ikut terhapus di server', async ({ page, context }) => {
    const name = `Draf ${Date.now()}`;
    await page.goto('/transactions/create');
    await page.getByPlaceholder('Ketik nama barang').fill(name);
    await page.getByRole('button', { name: `+ Tambah "${name}" sebagai barang baru` }).click();
    await page.getByLabel('Harga jual').fill('5000');
    await page.getByRole('button', { name: 'Simpan draf' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
    const url = new URL(page.url()).pathname;
    const number = (await page.getByRole('heading', { level: 1 }).textContent()).trim();

    await goOffline(page, context);
    const openDraft = async () => {
        await page.getByRole('button', { name: /^Transaksi di HP/ }).click();
        await page.locator('[data-local-transaction]').filter({ hasText: number }).click();
    };
    await openDraft();
    await page.getByRole('button', { name: 'Ubah transaksi' }).click();
    await page.getByLabel('Jumlah').fill('2');
    await page.getByRole('button', { name: 'Simpan draf' }).click();
    await expect(page.getByText('Tersimpan di HP.')).toBeVisible();
    await page.getByRole('button', { name: 'Menu offline' }).click();
    await openDraft();
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Hapus draf' }).click();
    await goOnlineAndSync(page, context);

    expect((await page.request.get(url)).status()).toBe(404);
});

// Tugas 68 (dulu BUG 6): barcode di kolom Jumlah membuat server galat 500 dan menahan semua transaksi berikutnya.
test('barcode di kolom Jumlah ditolak di form dan transaksi berikutnya tetap terkirim', async ({ page }) => {
    const name = `Macet ${Date.now()}`;
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await page.getByLabel('Satuan').selectOption('pcs');
    await page.getByLabel('Harga jual').fill('9999999');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);

    const sell = async (quantity) => {
        await page.getByPlaceholder('Ketik nama barang').fill(name);
        await page.getByRole('button', { name: new RegExp(name, 'i') }).first().click();
        await page.getByLabel('Jumlah').fill(quantity);
        await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    };
    await page.goto('/transactions/create');
    await expect(page.locator('[data-sync-status="idle"]')).toBeVisible();
    await sell('8991234567890');
    await expect(page.getByText('Kolom jumlah tidak boleh lebih dari 999.999.')).toBeVisible();

    await page.getByLabel('Jumlah').fill('1');
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
});

test('BUG 7: transaksi terbaru yang belum terkirim tampil paling atas di Transaksi di HP', async ({ page, context }) => {
    test.fail();
    const name = `Urut ${Date.now()}`;
    await page.goto('/transactions/create');
    await page.getByPlaceholder('Ketik nama barang').fill(name);
    await page.getByRole('button', { name: `+ Tambah "${name}" sebagai barang baru` }).click();
    await page.getByLabel('Harga jual').fill('1000');
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);

    await goOffline(page, context);
    await saleWithNewProduct(page, `${name} B`);
    await page.getByRole('button', { name: 'Menu offline' }).click();
    await page.getByRole('button', { name: /^Transaksi di HP/ }).click();
    await expect(page.locator('[data-local-transaction]').first()).toContainText('Nomor menyusul');
});
