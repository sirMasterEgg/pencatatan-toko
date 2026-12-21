# Tugas 59: Bersih-Bersih (Copot Livewire, Bootstrap, dan Sisa Masa Campuran)

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, lalu `00b-aturan-react-offline.md`
Prasyarat: tugas 01 sampai 58 selesai.

## Tujuan

Semua halaman sudah React sejak tugas 56. Tugas ini membuang semua yang tidak dipakai lagi:

| Dibuang | Alasan |
|---|---|
| Paket `livewire/livewire` dan `config/livewire.php` | Tidak ada komponen Livewire lagi (tugas 55, 56) |
| Paket npm `bootstrap` dan `@popperjs/core` | Tidak ada halaman Bootstrap lagi |
| `resources/views/layouts/app.blade.php`, `resources/css/app.css` | Tata letak dan gaya halaman Blade |
| `resources/js/app.js`, `rupiah.js`, `clear-default.js`, `live-clock.js` | Skrip halaman Blade. Padanannya ada di React (tugas 43, 55) |
| `app/Http/Middleware/FullReloadForBladePages.php` dan `resources/js/pages/full-reload.tsx` | Hanya untuk masa campuran Blade dan React (tugas 43) |
| `Paginator::useBootstrapFive()` di `AppServiceProvider` | Paginasi kini lewat `Props::paginated()` dan komponen `Pagination` |

Tabel `bulk_transaction_drafts` dan model `BulkTransactionDraft` **tetap ada**: halaman input transaksi terlewat masih membaca draf lama dari sana (tugas 56).

README proyek diperbarui untuk stack baru.

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 00, bagian 4 | Bootstrap, Livewire | Tidak dipakai lagi. Stack lengkap di `00b-aturan-react-offline.md` |
| 01, Bootstrap dan pagination | `useBootstrapFive()` | Dihapus |
| 43, middleware masa campuran | `FullReloadForBladePages` | Dihapus |

### Tes lama yang diubah

- `tests/Feature/InertiaSetupTest.php`: method `test_inertia_visit_to_blade_page_becomes_full_reload` dan `test_normal_visit_to_blade_page_is_unchanged` dihapus (middleware-nya dihapus), juga baris `use Illuminate\Support\Facades\Route;`.
- `tests/Feature/ReactPagesCheckTest.php`: daftar skrip yang harus sudah dihapus ditambah, daftar view menjadi hanya `inertia.blade.php`.

## Yang dibuat

- `tests/Feature/CleanupTest.php`

## Yang diubah

- `composer.json`, `composer.lock`, `package.json`, `package-lock.json` (lewat perintah di langkah 1)
- `app/Providers/AppServiceProvider.php`
- `bootstrap/app.php`
- `vite.config.js`
- `tests/Feature/InertiaSetupTest.php`, `tests/Feature/ReactPagesCheckTest.php`
- `README.md` di akar proyek

## Yang dihapus

- `config/livewire.php`
- `resources/views/layouts/app.blade.php` (folder `resources/views/layouts` ikut hilang)
- `resources/css/app.css`
- `resources/js/app.js`, `resources/js/rupiah.js`, `resources/js/clear-default.js`, `resources/js/live-clock.js`
- `app/Http/Middleware/FullReloadForBladePages.php`
- `resources/js/pages/full-reload.tsx`

## Langkah

### 1. Copot paket

```bash
composer remove livewire/livewire
```

```bash
npm uninstall bootstrap @popperjs/core
```

Lalu hapus semua file di bagian "Yang dihapus".

### 2. Kode

Di `app/Providers/AppServiceProvider.php`, ganti isi method `boot`:

```php
        \Illuminate\Pagination\Paginator::useBootstrapFive();
```

dengan:

```php
        //
```

Di `bootstrap/app.php`, ganti:

```php
        $middleware->web(append: [
            \App\Http\Middleware\FullReloadForBladePages::class,
            \App\Http\Middleware\HandleInertiaRequests::class,
        ]);
```

dengan:

```php
        $middleware->web(append: [
            \App\Http\Middleware\HandleInertiaRequests::class,
        ]);
```

Di `vite.config.js`, ganti:

```js
            // app.css + app.js: halaman Blade lama (Bootstrap). tailwind.css + app.tsx: halaman React (sejak tugas 43).
            // offline.html: cangkang halaman offline (sejak tugas 52).
            input: ['resources/css/app.css', 'resources/js/app.js', 'resources/css/tailwind.css', 'resources/js/app.tsx', 'resources/offline.html'],
```

dengan:

```js
            // tailwind.css + app.tsx: semua halaman React. offline.html: cangkang halaman offline (tugas 52).
            input: ['resources/css/tailwind.css', 'resources/js/app.tsx', 'resources/offline.html'],
```

### 3. README proyek

Di `README.md`, ganti:

```md
Status: **tahap 1 selesai** (Tugas 01 sampai 58 di `docs/instruksi/`).
```

dengan:

```md
Status: **tahap 1, migrasi ke React, dan offline-first selesai** (Tugas 01 sampai 59 di `docs/instruksi/`).
```

Masih di file itu, ganti:

```md
- Blade dan Bootstrap 5.3 (lewat npm dan Vite, tanpa Sass dan tanpa CDN)
- Livewire 4 gaya class-based, hanya untuk form transaksi
- SQLite (bisa diganti MySQL lewat `.env`)
- PHPUnit untuk tes unit dan feature, Playwright untuk tes e2e
```

dengan:

```md
- Inertia 3 + React 19 + TypeScript, Tailwind CSS v4 dan komponen shadcn/ui (lewat npm dan Vite, tanpa CDN)
- PWA (bisa dipasang di HP) dengan service worker dari `vite-plugin-pwa`
- Database lokal di browser (IndexedDB lewat Dexie) untuk bekerja offline, disinkronkan lewat `/sync/pull` dan `/sync/push`
- SQLite di server (bisa diganti MySQL lewat `.env`)
- PHPUnit untuk tes unit dan feature, Vitest untuk tes TypeScript, Playwright untuk tes e2e
```

Masih di file itu, ganti:

````md
```bash
php artisan test              # PHPUnit: tes unit dan feature
```
````

dengan:

````md
```bash
php artisan test              # PHPUnit: tes unit dan feature
npm run test:unit             # Vitest: tes TypeScript (database lokal, sinkron, form)
npm run typecheck             # pemeriksaan TypeScript
```

Beberapa tes PHPUnit lama membuat transaksi "1 jam lalu" lalu memeriksa laporan "hari ini". Tes itu gagal jika dijalankan antara pukul 00.00 dan 01.00 WIB. Jalankan ulang di luar jam itu.
````

Masih di file itu, ganti:

```md
- **Transaksi baru**: form Livewire untuk mencari barang, membuat barang baru beserta harganya, memilih atau membuat pelanggan, lalu menyimpan semuanya sekaligus dalam satu transaksi database. Barang dari form berstatus "Perlu dirapikan"
```

dengan:

```md
- **Transaksi baru**: form untuk mencari barang, membuat barang baru beserta harganya, memilih atau membuat pelanggan, lalu menyimpan semuanya sekaligus. Form menyimpan ke HP dulu lalu mengirimnya ke server, jadi tetap bisa dipakai tanpa internet. Barang dari form berstatus "Perlu dirapikan"
```

Masih di file itu, ganti:

```md
- **Peringatan belum lunas**: laporan harian dan beranda menampilkan peringatan berisi semua transaksi yang belum bayar atau baru dibayar sebagian, dari tanggal berapa pun, beserta total piutangnya. Yang terlama tampil paling atas
```

dengan:

```md
- **Peringatan belum lunas**: laporan harian dan beranda menampilkan peringatan berisi semua transaksi yang belum bayar atau baru dibayar sebagian, dari tanggal berapa pun, beserta total piutangnya. Yang terlama tampil paling atas
- **PWA dan mode offline**: aplikasi bisa dipasang di layar utama HP. Tanpa internet, "mode offline" tetap bisa mencatat transaksi, input transaksi terlewat, barang, pelanggan, dan harga. Semua tersimpan di HP dan dikirim otomatis saat online. Status sinkron tampil di navbar
- **Beberapa perangkat**: data disinkronkan antara HP dan laptop. Jika data yang sama diubah di dua perangkat saat offline, yang pertama sinkron yang dipakai, dan perubahan lainnya masuk daftar "Perlu ditinjau"
```

Masih di file itu, ganti:

```md
- Mode offline, PWA
- API JSON
```

dengan:

```md
- API JSON selain dua rute sinkronisasi
- Ubah status bayar, batal, arsip, laporan, ubah harga massal, dan aksi massal barang saat offline
```

Masih di file itu, ganti:

```md
app/Enums/             ProductStatus, TransactionStatus, PaymentStatus, Channel
app/Http/Controllers/  satu controller per bagian (Auth/LoginController, Product, Customer, Transaction, laporan, beranda)
app/Livewire/          TransactionForm, BulkTransactionForm
app/Models/            Product, ProductPrice, Customer, Transaction, TransactionItem, User
app/Services/          ProductService, CustomerService, TransactionService, DailyReportService
app/Support/           Format (uang dan jumlah), Phone (normalisasi nomor HP)
config/shop.php        daftar satuan dan data akun pemilik
resources/views/       layouts, auth, products, customers, transactions, reports, livewire
tests/Feature/         tes PHPUnit per bagian, termasuk FullFlowTest
tests/Unit/            tes Format dan Phone
tests/e2e/             tes Playwright
```

dengan:

```md
app/Enums/             ProductStatus, TransactionStatus, PaymentStatus, Channel, SaleType
app/Http/Controllers/  satu controller per bagian, ditambah SyncController (sinkronisasi)
app/Models/            Product, ProductPrice, Tag, Customer, CustomerPrice, Transaction, TransactionItem, User, Sync*
app/Services/          ProductService, CustomerService, TransactionService, DailyReportService, SyncService, dan lainnya
app/Support/           Format, Parse, Phone, Props (data untuk halaman React)
config/shop.php        nama aplikasi, daftar satuan, dan data akun pemilik
resources/views/       inertia.blade.php (satu-satunya view Blade)
resources/js/pages/    halaman React (Inertia)
resources/js/lib/      database lokal, sinkron, form transaksi, pencarian
resources/offline.html cangkang halaman offline untuk service worker
public/manifest.webmanifest, public/icons/   PWA
tests/Feature/         tes PHPUnit per bagian, termasuk FullFlowTest
tests/Unit/            tes Format dan Phone
tests/js/              tes Vitest untuk TypeScript
tests/e2e/             tes Playwright
```

Masih di file itu, ganti:

```md
| Laporan | `GET /reports/daily` |
```

dengan:

```md
| Laporan | `GET /reports/daily` |
| Offline dan sinkron | `GET /offline`, `GET /sync/pull`, `POST /sync/push` |
```

Masih di file itu, ganti:

```md
Aturan lengkap dan kamus istilah ada di `docs/instruksi/00-aturan-umum.md` dan `docs/instruksi/CLAUDE.md`.
```

dengan:

```md
Aturan lengkap dan kamus istilah ada di `docs/instruksi/00-aturan-umum.md`, `docs/instruksi/00b-aturan-react-offline.md`, dan `docs/instruksi/CLAUDE.md`.
```

## Tes yang wajib ada

### Tes lama yang diubah

Hapus dua method dari `tests/Feature/InertiaSetupTest.php` yang disebut di atas, lalu:

Di `tests/Feature/InertiaSetupTest.php`, ganti:

```php
use Illuminate\Support\Facades\Route;
```

dengan:

```php

```

Masih di file itu, ganti:

```php
// Tugas 43: Inertia + React terpasang berdampingan dengan halaman Blade.
```

dengan:

```php
// Tugas 43: Inertia + React. Sejak tugas 59 semua halaman React; tes halaman Blade campuran dihapus.
```

Di `tests/Feature/ReactPagesCheckTest.php`, ganti:

```php
        foreach (['check-all.js', 'bulk-price-filter.js', 'chip-input.js', 'product-bulk.js'] as $file) {
```

dengan:

```php
        // Sejak tugas 59 semua skrip Blade dihapus.
        foreach (['check-all.js', 'bulk-price-filter.js', 'chip-input.js', 'product-bulk.js', 'app.js', 'rupiah.js', 'clear-default.js', 'live-clock.js'] as $file) {
```

Masih di file itu, ganti:

```php
        // Sejak tugas 56 view Livewire dan transaksi Blade sudah dihapus. layouts/app.blade.php dihapus di tugas 59.
        $this->assertSame(['inertia.blade.php', 'layouts'], collect(scandir(resource_path('views')))
```

dengan:

```php
        // Sejak tugas 59 hanya tersisa view pembungkus halaman React.
        $this->assertSame(['inertia.blade.php'], collect(scandir(resource_path('views')))
```

### Tes baru

Buat `tests/Feature/CleanupTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use Tests\TestCase;

// Tugas 59: Livewire, Bootstrap, Blade lama, dan middleware masa campuran sudah dicopot.
class CleanupTest extends TestCase
{
    public function test_livewire_and_bootstrap_packages_are_removed(): void
    {
        $composer = json_decode(file_get_contents(base_path('composer.json')), true);
        $npm = json_decode(file_get_contents(base_path('package.json')), true);

        $this->assertArrayNotHasKey('livewire/livewire', $composer['require']);
        $this->assertArrayNotHasKey('bootstrap', $npm['dependencies']);
        $this->assertArrayNotHasKey('@popperjs/core', $npm['dependencies']);
        $this->assertFileDoesNotExist(config_path('livewire.php'));
    }

    public function test_old_layout_styles_and_middleware_are_removed(): void
    {
        $this->assertFileDoesNotExist(resource_path('views/layouts/app.blade.php'));
        $this->assertFileDoesNotExist(resource_path('css/app.css'));
        $this->assertFileDoesNotExist(app_path('Http/Middleware/FullReloadForBladePages.php'));
        $this->assertFileDoesNotExist(resource_path('js/pages/full-reload.tsx'));
        $this->assertStringNotContainsString('FullReloadForBladePages', file_get_contents(base_path('bootstrap/app.php')));
        $this->assertStringNotContainsString('useBootstrapFive', file_get_contents(app_path('Providers/AppServiceProvider.php')));
    }

    public function test_react_files_do_not_use_bootstrap_classes(): void
    {
        $files = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator(resource_path('js')));

        foreach ($files as $file) {
            if ($file->isFile() && str_ends_with($file->getFilename(), '.tsx')) {
                $this->assertDoesNotMatchRegularExpression('/className="[^"]*\b(btn-primary|form-control|list-group|d-flex|col-\d)\b/', file_get_contents($file->getPathname()), $file->getPathname());
            }
        }
    }
}
```

## Kriteria selesai

- [ ] `composer show livewire/livewire` menjawab paket tidak ditemukan.
- [ ] `npm run typecheck` dan `npm run test:unit` (73 tes) lulus.
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua: 350 tes (berkurang 2, bertambah 3).
- [ ] `npm run test:e2e` lulus semua: 69 tes.
- [ ] `resources/views` hanya berisi `inertia.blade.php`.
- [ ] `README.md` proyek sudah diperbarui.

## Jangan lakukan

- Jangan menghapus tabel `bulk_transaction_drafts` atau model `BulkTransactionDraft`.
- Jangan menghapus `resources/offline.html`.
- Jangan menghapus atau melemahkan tes selain yang disebut di atas.
