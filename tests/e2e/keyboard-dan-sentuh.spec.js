import { test, expect } from '@playwright/test';

// Tugas 67: keyboard HP dan ukuran sentuh.
// Browser uji tidak punya keyboard di layar, jadi keyboard ditiru dengan memperkecil tinggi layar
// selama kolom ketik aktif (seperti HP Android dengan interactive-widget=resizes-content).
const KEYBOARD = 330;

test('keyboard terbuka: menu bawah disembunyikan dan panel simpan diringkas', async ({ page }) => {
    const size = page.viewportSize();
    await page.goto('/transactions/create');
    // Sejak tugas 73 form transaksi di HP tampil layar penuh: menu bawah tidak tampil, juga saat keyboard tertutup.
    const bottom = page.getByRole('navigation', { name: 'Menu bawah' });
    await expect(bottom).toBeHidden();
    await expect(page.getByRole('button', { name: 'Simpan draf' })).toBeVisible();

    // Fokus ke kolom cari barang, lalu "keyboard" muncul.
    await page.getByPlaceholder('Ketik nama barang').focus();
    await page.setViewportSize({ width: size.width, height: size.height - KEYBOARD });
    await expect(page.locator('html')).toHaveAttribute('data-keyboard', 'open');
    await expect(bottom).toBeHidden();
    await expect(page.getByRole('button', { name: 'Simpan draf' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Simpan & transaksi baru' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Simpan transaksi' })).toBeInViewport();
    await expect(page.locator('[data-form-total]')).toBeInViewport();
    // Kolom yang diketik digeser ke dalam layar dan tidak tertutup panel simpan.
    await expect(page.getByPlaceholder('Ketik nama barang')).toBeInViewport();
    const input = await page.getByPlaceholder('Ketik nama barang').boundingBox();
    const panelTop = (
        await page
            .locator('[data-form-total]')
            .locator('xpath=ancestor::div[contains(@class,"sticky")][1]')
            .boundingBox()
    ).y;
    expect(input.y + input.height).toBeLessThanOrEqual(panelTop);
    // Panel ringkas: satu baris, tidak lebih tinggi dari 72px.
    const panel = page.locator('[data-form-total]').locator('xpath=ancestor::div[contains(@class,"sticky")][1]');
    expect((await panel.boundingBox()).height).toBeLessThanOrEqual(72);

    // Keyboard ditutup (tombol kembali Android) tetapi kolom masih aktif: semua tampil lagi.
    await page.setViewportSize(size);
    await expect(page.locator('html')).not.toHaveAttribute('data-keyboard', 'open');
    await expect(bottom).toBeHidden();
    await expect(page.getByRole('button', { name: 'Simpan draf' })).toBeVisible();

    // Kolom pilihan (select) tidak memunculkan keyboard ketik, jadi tidak dianggap keyboard.
    await page.getByLabel('Status bayar').focus();
    await page.setViewportSize({ width: size.width, height: size.height - KEYBOARD });
    await expect(page.locator('html')).not.toHaveAttribute('data-keyboard', 'open');
    await page.setViewportSize(size);
});

test('ukuran sentuh minimal 44px di HP, ukuran biasa di tablet', async ({ page }) => {
    const height = async (locator) => Math.round((await locator.boundingBox()).height);

    await page.goto('/products/create');
    expect(await height(page.getByLabel('Nama'))).toBeGreaterThanOrEqual(44);
    expect(await height(page.getByLabel('Satuan'))).toBeGreaterThanOrEqual(44);
    expect(await height(page.getByRole('button', { name: 'Simpan', exact: true }))).toBeGreaterThanOrEqual(44);

    await page.goto('/transactions');
    // Tombol kecil (size sm) di judul halaman.
    expect(await height(page.getByRole('link', { name: 'Input terlewat' }))).toBeGreaterThanOrEqual(44);
    // Menu bawah: setiap tujuan paling sedikit 48px tinggi dan lebar (Material 3).
    for (const label of ['Beranda', 'Transaksi', 'Barang', 'Pelanggan']) {
        const box = await page
            .getByRole('navigation', { name: 'Menu bawah' })
            .getByRole('link', { name: label, exact: true })
            .boundingBox();
        expect(box.height).toBeGreaterThanOrEqual(48);
        expect(box.width).toBeGreaterThanOrEqual(48);
    }

    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto('/products/create');
    expect(await height(page.getByLabel('Nama'))).toBe(36);
});
