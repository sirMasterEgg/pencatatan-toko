import { test, expect } from '@playwright/test';

// Tugas 67: keyboard HP. Sejak tugas 97 tidak ada menu bawah lagi, dan ukuran sentuh 44px dihapus di tugas 96.
// Browser uji tidak punya keyboard di layar, jadi keyboard ditiru dengan memperkecil tinggi layar
// selama kolom ketik aktif (seperti HP Android dengan interactive-widget=resizes-content).
const KEYBOARD = 330;

test('keyboard terbuka: panel simpan diringkas', async ({ page }) => {
    const size = page.viewportSize();
    await page.goto('/transactions/create');
    await expect(page.getByRole('button', { name: 'Simpan draf' })).toBeVisible();

    // Fokus ke kolom cari barang, lalu "keyboard" muncul.
    await page.getByPlaceholder('Ketik nama barang').focus();
    await page.setViewportSize({ width: size.width, height: size.height - KEYBOARD });
    await expect(page.locator('html')).toHaveAttribute('data-keyboard', 'open');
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
    await expect(page.getByRole('button', { name: 'Simpan draf' })).toBeVisible();

    // Kolom pilihan (select) tidak memunculkan keyboard ketik, jadi tidak dianggap keyboard.
    await page.getByLabel('Status bayar').focus();
    await page.setViewportSize({ width: size.width, height: size.height - KEYBOARD });
    await expect(page.locator('html')).not.toHaveAttribute('data-keyboard', 'open');
    await page.setViewportSize(size);
});
