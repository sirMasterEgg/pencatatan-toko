import { expect, test } from '@playwright/test';
import { chooseOption, overflowingElements } from './helpers.js';

// Multi-user: pemilik membuat kasir, lalu kasir hanya melihat menu dan tombol yang boleh dipakainya.
test('kasir yang dibuat pemilik masuk dengan username dan aksesnya terbatas', async ({ page, browser, baseURL }) => {
    const username = `budi${Date.now()}`;

    await page.goto('/users/create');
    await page.getByLabel('Nama', { exact: true }).fill('Budi Kasir');
    await page.getByLabel('Username').fill(username);
    await page.getByLabel('Kata sandi awal').fill('kasir-12345');
    await page.locator('#user_group_id').click();
    await page.getByRole('option', { name: 'Kasir' }).click();
    await expect(page.locator('[data-permission="reports.view"]')).toHaveAttribute('data-active', 'false');

    // Hak akses khusus untuk satu orang.
    await chooseOption(page.getByRole('combobox', { name: 'Input transaksi terlewat' }), 'allow');
    await expect(page.locator('[data-permission="transactions.bulk"]')).toHaveAttribute('data-active', 'true');
    expect(await overflowingElements(page)).toEqual([]);
    await page.getByRole('button', { name: 'Simpan' }).click();
    await expect(page).toHaveURL(/\/users$/);
    await expect(page.locator('[data-user-row]', { hasText: username })).toContainText('Akses khusus');

    const context = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
    const cashier = await context.newPage();
    await cashier.goto('/login');
    await cashier.getByLabel('Username atau email').fill(username);
    await cashier.getByLabel('Kata sandi').fill('kasir-12345');
    await cashier.getByRole('button', { name: 'Masuk' }).click();
    await cashier.waitForURL('/');
    await expect(cashier.getByText('Omzet')).toHaveCount(0);

    await cashier.getByRole('button', { name: 'Buka menu' }).click();
    const menu = cashier.getByRole('navigation', { name: 'Menu samping' });
    await expect(menu.getByRole('link', { name: 'Transaksi', exact: true })).toBeVisible();
    await expect(menu.getByRole('link', { name: 'Input transaksi terlewat' })).toBeVisible();
    for (const name of ['Laporan', 'Pengaturan', 'Pengguna', 'Ubah harga massal']) {
        await expect(menu.getByRole('link', { name, exact: true })).toHaveCount(0);
    }

    await cashier.goto('/products');
    await expect(cashier.getByRole('heading', { name: 'Barang', level: 1 })).toBeVisible();
    await expect(cashier.getByRole('link', { name: 'Tambah barang' })).toHaveCount(0);

    await cashier.goto('/reports/daily');
    await expect(cashier.getByRole('heading', { name: 'Anda tidak punya akses ke halaman ini' })).toBeVisible();
    await context.close();
});

test('grup baru: mencentang hak akses ikut mencentang syaratnya', async ({ page }) => {
    const name = `Gudang ${Date.now()}`;

    await page.goto('/groups/create');
    await page.getByLabel('Nama grup').fill(name);
    await page.getByLabel('Kelola barang dan harga').click();
    await expect(page.getByLabel('Lihat barang dan harga jual')).toBeChecked();
    expect(await overflowingElements(page)).toEqual([]);
    await page.getByRole('button', { name: 'Simpan' }).click();
    await expect(page.locator('[data-group-row]', { hasText: name })).toContainText('2 dari 11 hak akses');
});

test('akun saya: ubah profil', async ({ page }) => {
    await page.goto('/account');
    await page.getByLabel('Nama', { exact: true }).fill('Pemilik Baru');
    await page.getByRole('button', { name: 'Simpan profil' }).click();
    await expect(page.getByText('Profil berhasil disimpan.')).toBeVisible();
    expect(await overflowingElements(page)).toEqual([]);
    // Nama di menu ikut berubah.
    await page.getByRole('button', { name: 'Buka menu' }).click();
    await expect(page.getByRole('link', { name: 'Pemilik Baru' })).toBeVisible();
});
