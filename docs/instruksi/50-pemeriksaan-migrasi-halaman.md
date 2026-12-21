# Tugas 50: Pemeriksaan Akhir Tahap Migrasi Halaman

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, lalu `00b-aturan-react-offline.md`
Prasyarat: tugas 01 sampai 49 selesai.

## Tujuan

Menutup tahap migrasi halaman (tugas 43 sampai 49) seperti tugas 10 menutup tahap 1:

1. Memeriksa bahwa semua halaman sudah React, kecuali tiga halaman Livewire yang memang baru dipindah di tahap offline-first:

   | Halaman | Tetap Livewire sampai |
   |---|---|
   | `/transactions/create` (form transaksi) | tugas 55 |
   | `/transactions/{transaction}/edit` (ubah transaksi dan draf) | tugas 55 |
   | `/transactions/bulk` (input transaksi terlewat) | tugas 56 |

2. Menghapus skrip Blade yang tidak dipakai halaman mana pun lagi: `check-all.js`, `bulk-price-filter.js`, `chip-input.js`, `product-bulk.js`, beserta gaya chip di `resources/css/app.css`.
3. Memperbaiki satu kekurangan di navbar React: setelah memilih menu di HP, menu tertutup lagi.
4. Menambah tes yang membuka semua halaman React di lebar 375px.

Tidak ada perubahan perilaku lain.

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 13, 19, 21, 25, 31, 33, 42, `resources/js/app.js` | Memuat tujuh skrip | Hanya `bootstrap`, `rupiah.js`, `clear-default.js`, `live-clock.js` (dipakai form Livewire) |
| 44, navbar React | Menu tetap terbuka setelah memilih tautan | Menu tertutup setelah memilih tautan |
| 10, `halaman-hp.spec.js` | Memeriksa semua halaman | Tidak diubah. Tes baru `halaman-react.spec.js` menambah pemeriksaan judul tab, galat konsol, dan pindah halaman tanpa muat ulang |

Tidak ada tes lama yang diubah.

## Yang dibuat

- `tests/Feature/ReactPagesCheckTest.php`
- `tests/e2e/halaman-react.spec.js`

## Yang diubah

- `resources/js/app.js`
- `resources/css/app.css`
- `resources/js/layouts/app-layout.tsx`
- `app/Http/Controllers/BulkPriceController.php` (komentar saja)
- `README.md` di akar proyek

## Yang dihapus

- `resources/js/check-all.js`
- `resources/js/bulk-price-filter.js`
- `resources/js/chip-input.js`
- `resources/js/product-bulk.js`

## Langkah

### 1. Skrip Blade

Ganti seluruh isi `resources/js/app.js` dengan:

```js
// Halaman Blade yang tersisa (form transaksi dan input transaksi terlewat, Livewire) sampai tugas 59.
import 'bootstrap';
import './rupiah';
import './clear-default';
import './live-clock';
```

Hapus empat file di bagian "Yang dihapus".

Ganti seluruh isi `resources/css/app.css` dengan (gaya `.chip-box`, `.chip-text`, dan `.chip-close` dihapus):

```css
@import 'bootstrap/dist/css/bootstrap.min.css';

.sticky-actions {
    position: sticky;
    bottom: 0;
    z-index: 1020;
}
```

### 2. Navbar dan komentar

Di `app/Http/Controllers/BulkPriceController.php`, ganti:

```php
     * Semua barang yang punya harga dimuat sekaligus. Pencarian menyaring daftar di browser
     * (bulk-price-filter.js), jadi centang tidak hilang saat mencari. ?q= hanya mengisi kolom cari.
```

dengan:

```php
     * Semua barang yang punya harga dimuat sekaligus. Pencarian menyaring daftar di browser
     * (resources/js/pages/products/bulk-price.tsx), jadi centang tidak hilang saat mencari. ?q= hanya mengisi kolom cari.
```

Di `resources/js/layouts/app-layout.tsx`, ganti:

```tsx
                                    <Link href={item.href} className="block py-1 text-primary-foreground/80 hover:text-primary-foreground">
```

dengan:

```tsx
                                    <Link
                                        href={item.href}
                                        className="block py-1 text-primary-foreground/80 hover:text-primary-foreground"
                                        onClick={() => setOpen(false)}
                                    >
```

### 3. README proyek

Perbarui `README.md` di akar proyek: pada baris `Status`, ganti `Tugas 01 sampai 49` menjadi `Tugas 01 sampai 50`.

## Tes yang wajib ada

Buat `tests/Feature/ReactPagesCheckTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\User;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

// Tugas 50: pemeriksaan akhir tahap migrasi halaman. Semua halaman GET sudah React,
// kecuali tiga halaman Livewire yang dipindah di tugas 55 dan 56.
class ReactPagesCheckTest extends TestCase
{
    use RefreshDatabase;

    public function test_every_page_except_transaction_forms_is_react(): void
    {
        $this->actingAs(User::factory()->create());
        $product = Product::factory()->create();
        ProductPrice::factory()->for($product)->create(['sell_price' => 1000, 'effective_from' => now()->subDay()]);
        $customer = Customer::factory()->create();
        $transaction = app(TransactionService::class)->create([
            'transacted_at' => now()->subHour()->format('Y-m-d H:i'),
            'payment_status' => 'unpaid',
            'customer' => null,
            'items' => [['product_id' => $product->id, 'quantity' => 1, 'unit_price' => 1000]],
        ]);

        $react = [
            '/', '/reports/daily', '/products', '/products/create', "/products/{$product->id}", "/products/{$product->id}/edit",
            '/products/bulk-price', '/customers', '/customers/create', "/customers/{$customer->id}", "/customers/{$customer->id}/edit",
            '/transactions', "/transactions/{$transaction->id}",
        ];

        foreach ($react as $url) {
            $this->get($url)->assertOk()->assertSee('data-page="app"', false);
        }

        foreach (['/transactions/create', '/transactions/bulk', "/transactions/{$transaction->id}/edit"] as $url) {
            $this->get($url)->assertOk()->assertDontSee('data-page="app"', false)->assertSee('wire:', false);
        }

        auth()->logout();
        $this->get('/login')->assertOk()->assertSee('data-page="app"', false);
    }

    public function test_unused_blade_scripts_are_removed(): void
    {
        foreach (['check-all.js', 'bulk-price-filter.js', 'chip-input.js', 'product-bulk.js'] as $file) {
            $this->assertFileDoesNotExist(resource_path("js/{$file}"));
        }

        $this->assertSame(['inertia.blade.php', 'layouts', 'livewire', 'transactions'], collect(scandir(resource_path('views')))
            ->reject(fn ($name) => str_starts_with($name, '.'))->values()->all());
    }
}
```

Buat `tests/e2e/halaman-react.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

// Tugas 50: semua halaman React (tugas 43 sampai 49) di lebar 375px:
// judul tab "<halaman> - Catatan Toko", tanpa gulir mendatar, tanpa galat konsol,
// dan pindah antarhalaman lewat menu tanpa memuat ulang browser.
test('semua halaman React rapi di 375px tanpa galat', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(`${page.url()} ${m.text()}`));

    const suffix = Date.now();

    // Data uji: satu barang, satu pelanggan, satu transaksi.
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(`Barang Cek ${suffix}`);
    await page.getByLabel('Satuan').selectOption('pcs');
    await page.getByLabel('Harga jual').fill('5000');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
    await page.goto(`/products?q=${encodeURIComponent(`Barang Cek ${suffix}`)}`);
    await page.getByRole('link', { name: new RegExp(`BARANG CEK ${suffix}`) }).click();
    await page.waitForURL(/\/products\/\d+$/);
    const productUrl = new URL(page.url()).pathname;

    await page.goto('/customers/create');
    await page.getByLabel('Nama').fill(`Pelanggan Cek ${suffix}`);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/customers$/);
    await page.goto(`/customers?q=${suffix}`);
    await page.getByRole('link', { name: new RegExp(`PELANGGAN CEK ${suffix}`) }).click();
    await page.waitForURL(/\/customers\/\d+$/);
    const customerUrl = new URL(page.url()).pathname;

    await page.goto('/transactions/create');
    await page.getByPlaceholder('Ketik nama barang').fill(`Barang Cek ${suffix}`);
    await page.getByRole('button', { name: new RegExp(`Barang Cek ${suffix}`, 'i') }).first().click();
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
    const transactionUrl = new URL(page.url()).pathname;

    const pages = [
        ['/', 'Beranda'],
        ['/reports/daily', 'Laporan harian'],
        ['/products', 'Barang'],
        ['/products/create', 'Tambah Barang'],
        [productUrl, `BARANG CEK ${suffix}`],
        [`${productUrl}/edit`, 'Ubah Barang'],
        ['/products/bulk-price', 'Ubah harga massal'],
        ['/customers', 'Pelanggan'],
        ['/customers/create', 'Tambah Pelanggan'],
        [customerUrl, `PELANGGAN CEK ${suffix}`],
        [`${customerUrl}/edit`, 'Ubah Pelanggan'],
        ['/transactions', 'Transaksi'],
        [transactionUrl, null],
    ];

    for (const [url, title] of pages) {
        await page.goto(url);
        await expect(page.locator('#app nav.navbar')).toBeVisible();
        if (title) {
            await expect(page).toHaveTitle(`${title} - Catatan Toko`);
        }
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
        expect(overflow, `gulir mendatar di ${url}`).toBe(false);
    }

    // Pindah lewat menu antarhalaman React tidak memuat ulang browser (penanda di window tetap ada).
    await page.goto('/');
    await page.evaluate(() => {
        window.__tetap = true;
    });
    for (const [label, path] of [['Barang', /\/products$/], ['Pelanggan', /\/customers$/], ['Transaksi', /\/transactions$/], ['Laporan', /\/reports\/daily$/]]) {
        await page.getByRole('button', { name: 'Buka menu' }).click();
        await page.getByRole('link', { name: label, exact: true }).click();
        await expect(page).toHaveURL(path);
        // Menu tertutup lagi setelah dipilih.
        await expect(page.locator('#mainNav')).not.toHaveClass(/\bshow\b/);
    }
    expect(await page.evaluate(() => window.__tetap)).toBe(true);

    expect(errors).toEqual([]);
});
```

## Pemeriksaan manual

Buka aplikasi di HP atau mode HP browser (lebar 375px), lalu periksa:

- [ ] Semua menu bisa dibuka dan tertutup lagi setelah dipilih.
- [ ] Beranda, laporan, barang, ubah harga massal, pelanggan, dan transaksi tampil rapi tanpa geser ke samping.
- [ ] Form transaksi baru (Livewire) masih berjalan dan setelah simpan membuka detail transaksi.
- [ ] Input transaksi terlewat (Livewire) masih berjalan.

## Kriteria selesai

- [ ] `npm run typecheck` berhasil.
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua: 421 tes (bertambah 2).
- [ ] `npm run test:e2e` lulus semua: 60 tes (bertambah 1).
- [ ] Empat skrip di bagian "Yang dihapus" sudah tidak ada.
- [ ] `README.md` proyek sudah diperbarui.

Pada laporan selesai, tulis hasil pemeriksaan manual apa adanya. Jika tidak diperiksa di browser, tulis "tidak diperiksa".

## Jangan lakukan

- Jangan menghapus `rupiah.js`, `clear-default.js`, `live-clock.js`, Bootstrap, atau Livewire. Masih dipakai sampai tugas 59.
- Jangan mengubah halaman React lain.
- Jangan menghapus atau melemahkan tes.
