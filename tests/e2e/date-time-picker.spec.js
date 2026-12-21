import { test, expect } from '@playwright/test';
import { dateTimeField, overflowingElements, pickDate } from './helpers.js';

// Kolom tanggal dan waktu bawaan browser diganti date picker dan time picker (pola resmi shadcn),
// agar rupanya sama di Safari, Chrome, dan Firefox.
test.describe('date picker dan time picker', () => {
    test.use({ viewport: { width: 320, height: 568 } });

    test('form transaksi: tanggal dan jam dipilih lewat kalender dan combobox, tetap muat di HP 320px', async ({
        page,
    }) => {
        await page.goto('/transactions/create');
        await expect(page.locator('input[type="date"], input[type="time"], input[type="datetime-local"]')).toHaveCount(
            0,
        );

        const field = dateTimeField(page, 'Tanggal');
        await page.getByLabel('Tanggal', { exact: true }).click();
        await expect(page.locator('[data-slot="calendar"]')).toBeVisible();
        expect(await overflowingElements(page)).toEqual([]);
        await page.keyboard.press('Escape');

        await field.getByRole('combobox', { name: 'Jam' }).click();
        expect(await overflowingElements(page)).toEqual([]);
        await page.getByRole('option', { name: '07', exact: true }).click();
        await field.getByRole('combobox', { name: 'Menit' }).click();
        await page.getByRole('option', { name: '45', exact: true }).click();

        await expect(field).toHaveAttribute('data-value', /T07:45$/);
        await expect(page.getByRole('button', { name: 'Pakai waktu sekarang' })).toBeVisible();
    });

    test('saringan transaksi: tanggal Dari bisa dipilih lalu dikosongkan', async ({ page }) => {
        await page.goto('/transactions');
        const from = page.getByLabel('Dari', { exact: true });
        await expect(from).toHaveText(/Pilih tanggal/);

        await pickDate(page, from, '2024-02-29');
        await expect(from).toHaveAttribute('data-value', '2024-02-29');
        await expect(from).toHaveText(/29\/02\/2024/);
        await page.getByRole('button', { name: 'Terapkan' }).click();
        await expect(page).toHaveURL(/from=2024-02-29/);

        await page.getByLabel('Dari', { exact: true }).click();
        await page.getByRole('button', { name: 'Kosongkan' }).click();
        await expect(page.getByLabel('Dari', { exact: true })).toHaveAttribute('data-value', '');
    });
});
