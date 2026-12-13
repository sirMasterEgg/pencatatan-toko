# Tugas 40: Judul Aplikasi Selalu "Catatan Toko"

Baca dulu: `00-aturan-umum.md`
Prasyarat: tugas 01 sampai 39 selesai.

## Tujuan

Navbar dan judul tab browser memakai `config('app.name')`, yang dibaca dari `APP_NAME` di `.env`. Di server pemilik, `APP_NAME` berisi nama folder proyek, sehingga navbar menampilkan "pencatatan-toko".

Setelah tugas ini, navbar dan judul tab selalu menampilkan "Catatan Toko", apa pun isi `APP_NAME`.

| Hal | Aturan |
|---|---|
| Sumber nama | Kunci baru `config('shop.name')` di `config/shop.php`, berisi teks tetap `'Catatan Toko'`. Tidak dibaca dari `.env` |
| Navbar | Tulisan di kiri atas: "Catatan Toko" |
| Judul tab | Tetap "Nama halaman - Catatan Toko", contoh "Barang - Catatan Toko" dan "Masuk - Catatan Toko" |
| `config('app.name')` | Tetap dibaca dari `APP_NAME`. Bawaannya (jika `APP_NAME` kosong) diganti dari `'Laravel'` menjadi `'Catatan Toko'` |
| `.env` dan `APP_NAME` | Tidak perlu diubah. Jangan ubah `.env` atau `.env.example` |

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 01, layout | Navbar dan `<title>` memakai `config('app.name')` | Memakai `config('shop.name')` |
| 01, tes e2e `setup-proyek.spec.js` | Judul "Beranda - Catatan Toko" | Tidak berubah, tetap lulus |

Tidak ada tes lama yang diubah. `playwright.config.js` diberi `APP_NAME: 'pencatatan-toko'` agar tes e2e meniru server pemilik.

Tes e2e dijalankan seperti di tugas 11. Lihat bagian "Tentang tes e2e" di `11-alur-tambah-barang-dan-pelanggan.md`.

## Yang dibuat

- `tests/Feature/AppTitleTest.php`
- `tests/e2e/judul-aplikasi.spec.js`

## Yang diubah

- `config/shop.php`
- `config/app.php`
- `resources/views/layouts/app.blade.php`
- `playwright.config.js`
- `README.md` di akar proyek

## Langkah

### 1. Config

Di `config/shop.php`, ganti:

```php
return [
    'units' =>
```

dengan:

```php
return [
    // Nama aplikasi di navbar dan judul tab. Sengaja tidak dibaca dari APP_NAME di .env (tugas 40).
    'name' => 'Catatan Toko',

    'units' =>
```

Di `config/app.php`, ganti:

```php
    'name' => env('APP_NAME', 'Laravel'),
```

dengan:

```php
    'name' => env('APP_NAME', 'Catatan Toko'),
```

### 2. Layout

Di `resources/views/layouts/app.blade.php`, ganti:

```blade
    <title>@yield('title', 'Beranda') - {{ config('app.name') }}</title>
```

dengan:

```blade
    <title>@yield('title', 'Beranda') - {{ config('shop.name') }}</title>
```

Masih di file itu, ganti:

```blade
                <a class="navbar-brand" href="{{ url('/') }}">{{ config('app.name') }}</a>
```

dengan:

```blade
                <a class="navbar-brand" href="{{ url('/') }}">{{ config('shop.name') }}</a>
```

Setelah langkah ini, `config('app.name')` tidak boleh muncul lagi di folder `resources/views`.

### 3. Konfigurasi tes e2e

Di `playwright.config.js`, ganti:

```js
    APP_ENV: 'local',
};
```

dengan:

```js
    APP_ENV: 'local',
    // Meniru server yang APP_NAME-nya bukan "Catatan Toko": judul tetap "Catatan Toko" (tugas 40).
    APP_NAME: 'pencatatan-toko',
};
```

### 4. README proyek

Perbarui `README.md` di akar proyek: pada baris `Status`, ganti `Tugas 01 sampai 39` menjadi `Tugas 01 sampai 40`. Bagian lain README tidak diubah.

## Tes yang wajib ada

Buat `tests/Feature/AppTitleTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AppTitleTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // Meniru server yang APP_NAME di .env-nya diisi nama folder proyek.
        config(['app.name' => 'pencatatan-toko']);
    }

    public function test_navbar_shows_catatan_toko_regardless_of_app_name(): void
    {
        $this->actingAs(User::factory()->create())
            ->get('/')
            ->assertOk()
            ->assertSee('<a class="navbar-brand" href="'.url('/').'">Catatan Toko</a>', false)
            ->assertDontSee('pencatatan-toko');
    }

    public function test_browser_tab_title_uses_catatan_toko(): void
    {
        $this->get('/login')
            ->assertOk()
            ->assertSee('<title>Masuk - Catatan Toko</title>', false)
            ->assertDontSee('pencatatan-toko');
    }

    public function test_page_title_keeps_page_name_in_front(): void
    {
        $this->actingAs(User::factory()->create())
            ->get('/products')
            ->assertOk()
            ->assertSee('<title>Barang - Catatan Toko</title>', false);
    }

    public function test_app_name_default_is_catatan_toko(): void
    {
        $this->assertSame('Catatan Toko', config('shop.name'));
    }
}
```

Buat `tests/e2e/judul-aplikasi.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

// Tugas 40: server e2e memakai APP_NAME=pencatatan-toko (lihat playwright.config.js),
// tetapi navbar dan judul tab tetap "Catatan Toko".
test('navbar dan judul tab menampilkan Catatan Toko', async ({ page }) => {
    await page.goto('/products');

    await expect(page.locator('.navbar-brand')).toHaveText('Catatan Toko');
    await expect(page).toHaveTitle('Barang - Catatan Toko');
    await expect(page.getByText('pencatatan-toko')).toHaveCount(0);
});
```

## Kriteria selesai

- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua. Jumlah tes bertambah 4.
- [ ] `npm run test:e2e` lulus semua. Jumlah tes bertambah 1.
- [ ] Dengan `APP_NAME=pencatatan-toko` di `.env`, navbar menampilkan "Catatan Toko" dan judul tab "Beranda - Catatan Toko".
- [ ] `README.md` proyek sudah diperbarui.

Pada laporan selesai, tambahkan baris `Hasil npm run test:e2e: <jumlah lulus dan gagal, atau "tidak dijalankan" beserta alasannya>` di bawah `Hasil npm run build`.

## Jangan lakukan

- Jangan mengubah `.env`, `.env.example`, atau `APP_NAME`.
- Jangan menulis "Catatan Toko" langsung di view. Pakai `config('shop.name')`.
- Jangan mengubah judul halaman lain (`@section('title', ...)`).
- Jangan memasang paket apa pun.
- Jangan menghapus atau melemahkan tes.
