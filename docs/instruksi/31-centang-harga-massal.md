# Tugas 31: Centang Ubah Harga Massal Tidak Hilang Saat Mencari

Baca dulu: `00-aturan-umum.md`
Prasyarat: tugas 01 sampai 30 selesai. Tugas ini tidak memakai kode tugas 30, tetapi tetap dikerjakan sesudahnya agar urutan tugas terjaga.

## Tujuan

Di halaman "Ubah harga massal" (`/products/bulk-price`, tugas 19), pencarian sekarang berupa form `GET` dengan tombol "Cari". Setiap kali mencari, halaman dimuat ulang, dan semua centang barang yang sudah dibuat hilang. Pemilik tidak bisa memilih "gula", lalu mencari "kopi" dan menambah pilihan.

Setelah tugas ini, pencarian menyaring daftar langsung di browser, tanpa muat ulang. Centang tetap ada dan bisa terus bertambah dari beberapa pencarian.

| Hal | Aturan |
|---|---|
| Data | Controller memuat SEMUA barang yang bisa dipilih dan punya harga, urut nama (sama seperti sekarang tanpa `q`). Katalog di bawah 2.000 barang, jadi aman |
| Kolom cari | Tetap placeholder "Cari nama atau kode". Daftar tersaring saat mengetik. Tidak ada tombol "Cari" lagi |
| Letak kolom cari | Di luar form pratinjau, agar menekan Enter di kolom cari tidak mengirim form |
| Cara cocok | Setiap kata yang diketik (dipisah spasi) harus ada di nama atau kode barang, tanpa beda huruf besar/kecil. TIDAK tahan salah ketik dan TIDAK memakai `ProductSearchService` |
| Barang yang tidak cocok | Disembunyikan dengan kelas `d-none`, tetapi kotak centangnya tetap ada di form. Centangnya tidak berubah dan tetap ikut terkirim |
| Pilih semua | Hanya mencentang atau mengosongkan barang yang sedang tampil. Labelnya `Pilih semua (N)`, N = jumlah barang yang tampil. Tercentang jika semua yang tampil tercentang, setengah (`indeterminate`) jika sebagian |
| Penanda | Badge `N barang dipilih` (semua yang dicentang, termasuk yang tersembunyi) |
| Tampilkan hanya yang dipilih | Saklar (`form-switch`). Jika aktif, hanya barang yang dicentang yang tampil (tetap disaring kolom cari) |
| Tidak ada hasil | Teks "Tidak ada barang yang cocok." muncul di bawah daftar |
| `?q=` di alamat | Tetap diterima, tetapi hanya mengisi kolom cari. Penyaringan dijalankan JavaScript saat halaman dibuka |
| Belum ada barang berharga | Teks "Belum ada barang yang punya harga." dan tanpa kolom cari |
| Setelah galat validasi | Kembali ke halaman sebelumnya (beserta `?q=`), centang dari `old('product_ids')` tetap ada, seperti sekarang |

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 19, `BulkPriceController::create` | Menyaring dengan `LIKE` dari `?q=` | Selalu memuat semua barang. `?q=` hanya dikirim ke view sebagai `$q`. `LIKE` untuk nama barang hilang dari controller ini |
| 19, `products/bulk-price.blade.php` | Form `GET` dengan tombol "Cari" | Kolom cari `type="search"` tanpa form, penanda jumlah, saklar "Tampilkan hanya yang dipilih", teks tidak ada hasil |
| 19, `resources/js/check-all.js` | Mencentang semua kotak yang cocok | Melewati kotak di dalam elemen ber-kelas `d-none` |
| 28, `ProductSearchService` | Wajib untuk form transaksi dan daftar barang | Tidak dipakai di halaman ini. Penyaringan di browser hanya cocok sebagian. Ini keputusan pemilik, jangan diganti |
| 19, tes `test_create_page_search_filters_products` | Mengharapkan server menyaring | Diganti, karena server tidak lagi menyaring (lihat langkah 6) |
| 19, `tests/e2e/harga-massal.spec.js` | Menekan tombol "Cari" | Baris itu dihapus (lihat langkah 7) |

Mengubah dua tes lama itu adalah pengecualian yang diizinkan dari larangan mengubah tes, karena tombol "Cari" dan penyaringan di server memang dihapus. Jangan mengubah tes lain.

Tidak ada rute, tabel, kolom, migrasi, atau paket baru. Halaman pratinjau dan simpan (`preview`, `store`, `BulkPriceService`) tidak berubah.

Tes e2e dijalankan seperti di tugas 11. Lihat bagian "Tentang tes e2e" di `11-alur-tambah-barang-dan-pelanggan.md`.

## Yang dibuat

- `resources/js/bulk-price-filter.js`
- `tests/e2e/harga-massal-centang.spec.js`

## Yang diubah

- `app/Http/Controllers/BulkPriceController.php` (hanya method `create`)
- `resources/views/products/bulk-price.blade.php`
- `resources/js/check-all.js`
- `resources/js/app.js`
- `tests/Feature/BulkPriceTest.php` (mengganti satu tes, menambah tiga tes)
- `tests/e2e/harga-massal.spec.js` (menghapus satu baris)
- `README.md` di akar proyek

## Langkah

### 1. Controller

Di `app/Http/Controllers/BulkPriceController.php`, ganti seluruh method `create` dengan:

```php
    /**
     * Semua barang yang punya harga dimuat sekaligus. Pencarian menyaring daftar di browser
     * (bulk-price-filter.js), jadi centang tidak hilang saat mencari. ?q= hanya mengisi kolom cari.
     */
    public function create(Request $request): View
    {
        return view('products.bulk-price', [
            'products' => Product::selectable()->with('currentPrice')->has('currentPrice')->orderBy('name')->get(),
            'q' => trim((string) $request->query('q', '')),
        ]);
    }
```

Jangan mengubah method lain. `use` yang sudah ada tidak perlu diubah.

### 2. View halaman pilih barang

Ganti seluruh isi `resources/views/products/bulk-price.blade.php` dengan:

```blade
@extends('layouts.app')

@section('title', 'Ubah harga massal')

@section('content')
    <h1 class="h4 mb-3">Ubah harga massal</h1>

    @if ($errors->has('product_ids'))
        <div class="alert alert-danger">
            @foreach ($errors->get('product_ids') as $message)
                <div>{{ $message }}</div>
            @endforeach
        </div>
    @endif

    @if ($products->isEmpty())
        <p class="text-muted">Belum ada barang yang punya harga.</p>
    @else
        {{-- Di luar form: Enter di kolom cari tidak mengirim form pratinjau. --}}
        <input type="search" id="bulk-price-filter" value="{{ $q }}" class="form-control mb-3" placeholder="Cari nama atau kode" aria-label="Cari" autocomplete="off" data-filter-list="#bulk-price-list">

        <form method="POST" action="{{ route('products.bulk-price.preview') }}">
            @csrf
            <div class="card mb-3">
                <div class="card-body">
                    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                        <div class="form-check mb-0">
                            <input class="form-check-input" type="checkbox" id="check-all" data-check-all="input[name='product_ids[]']">
                            <label class="form-check-label fw-semibold" for="check-all">Pilih semua (<span data-visible-count>{{ $products->count() }}</span>)</label>
                        </div>
                        <span class="badge text-bg-primary" data-selected-count>0 barang dipilih</span>
                    </div>
                    <div class="form-check form-switch mb-2">
                        <input class="form-check-input" type="checkbox" role="switch" id="only-selected" data-only-selected>
                        <label class="form-check-label" for="only-selected">Tampilkan hanya yang dipilih</label>
                    </div>
                    <div class="list-group" id="bulk-price-list">
                        @foreach ($products as $product)
                            <label class="list-group-item d-flex gap-2 align-items-start" data-filter-text="{{ mb_strtolower(trim($product->name.' '.$product->code)) }}">
                                <input class="form-check-input mt-1" type="checkbox" name="product_ids[]" value="{{ $product->id }}" @checked(in_array($product->id, array_map('intval', old('product_ids', [])), true))>
                                <span class="flex-fill">
                                    <span class="fw-semibold">{{ $product->name }}</span>
                                    <small class="text-muted">({{ $product->unit }})</small>
                                </span>
                                <span>{{ \App\Support\Format::rupiah($product->currentPrice->sell_price) }}</span>
                            </label>
                        @endforeach
                    </div>
                    <p class="text-muted mb-0 mt-2 d-none" data-filter-empty>Tidak ada barang yang cocok.</p>
                </div>
            </div>

            <div class="card mb-3">
                <div class="card-body">
                    <div class="mb-2">
                        <label for="direction" class="form-label">Arah perubahan</label>
                        <select id="direction" name="direction" class="form-select @error('direction') is-invalid @enderror">
                            <option value="up" @selected(old('direction', 'up') === 'up')>Naik</option>
                            <option value="down" @selected(old('direction') === 'down')>Turun</option>
                        </select>
                        @error('direction')<div class="invalid-feedback">{{ $message }}</div>@enderror
                    </div>
                    <div class="mb-2">
                        <label for="sell_amount" class="form-label">Perubahan harga jual</label>
                        <input type="text" id="sell_amount" name="sell_amount" value="{{ \App\Support\Format::thousands(old('sell_amount')) }}" inputmode="numeric" autocomplete="off" data-rupiah class="form-control @error('sell_amount') is-invalid @enderror" required>
                        @error('sell_amount')<div class="invalid-feedback">{{ $message }}</div>@enderror
                    </div>
                    <div class="mb-2">
                        <label for="cost_amount" class="form-label">Perubahan harga modal</label>
                        <input type="text" id="cost_amount" name="cost_amount" value="{{ \App\Support\Format::thousands(old('cost_amount')) }}" inputmode="numeric" autocomplete="off" data-rupiah class="form-control @error('cost_amount') is-invalid @enderror">
                        @error('cost_amount')<div class="invalid-feedback">{{ $message }}</div>@enderror
                        <div class="form-text">Kosongkan jika harga modal tetap.</div>
                    </div>
                    <div class="mb-2">
                        <label for="effective_from" class="form-label">Berlaku mulai</label>
                        <input type="datetime-local" id="effective_from" name="effective_from" value="{{ old('effective_from', now()->format('Y-m-d\TH:i')) }}" class="form-control @error('effective_from') is-invalid @enderror" required>
                        @error('effective_from')<div class="invalid-feedback">{{ $message }}</div>@enderror
                    </div>
                    <div class="form-check mb-3">
                        <input type="hidden" name="include_customer_prices" value="0">
                        <input class="form-check-input" type="checkbox" id="include_customer_prices" name="include_customer_prices" value="1" @checked(old('include_customer_prices', '1') === '1')>
                        <label class="form-check-label" for="include_customer_prices">Ubah juga harga pelanggan</label>
                    </div>
                    <button type="submit" class="btn btn-primary w-100">Lihat pratinjau</button>
                </div>
            </div>
        </form>
    @endif
@endsection
```

Bagian form harga (arah, perubahan harga jual dan modal, berlaku mulai, harga pelanggan) sama persis dengan sebelumnya. Yang berubah hanya bagian atas: kolom cari, kartu daftar barang, dan pesan saat belum ada barang.

Catatan:

- Barang disembunyikan dengan kelas `d-none`, BUKAN atribut `hidden`. Baris barang punya kelas `d-flex` yang memakai `!important`, sehingga atribut `hidden` tidak berpengaruh.
- `data-filter-text` berisi nama dan kode barang dalam huruf kecil. JavaScript mencocokkan kata dengan teks ini.

### 3. JavaScript penyaring

Buat `resources/js/bulk-price-filter.js` dengan isi persis ini:

```js
// Halaman ubah harga massal (tugas 31): kolom cari bertanda data-filter-list="<selektor daftar>"
// menyaring barang di browser tanpa muat ulang, jadi centang yang sudah dibuat tidak hilang.
// - Barang tampil jika setiap kata yang diketik ada di data-filter-text (nama dan kode, huruf kecil).
// - "Tampilkan hanya yang dipilih" (data-only-selected) menyembunyikan barang yang tidak dicentang.
// - Barang disembunyikan dengan kelas d-none. "Pilih semua" (check-all.js) melewati barang tersembunyi.
const words = (text) => text.toLowerCase().split(/\s+/).filter(Boolean);

function refresh(input) {
    const list = document.querySelector(input.dataset.filterList);

    if (!list) {
        return;
    }

    const terms = words(input.value);
    const onlySelected = document.querySelector('[data-only-selected]')?.checked ?? false;
    const visibleBoxes = [];
    let selected = 0;

    list.querySelectorAll('[data-filter-text]').forEach((item) => {
        const box = item.querySelector('input[type="checkbox"]');
        const show = terms.every((term) => item.dataset.filterText.includes(term)) && (!onlySelected || box.checked);

        item.classList.toggle('d-none', !show);

        if (show) {
            visibleBoxes.push(box);
        }

        if (box.checked) {
            selected++;
        }
    });

    const checkedVisible = visibleBoxes.filter((box) => box.checked).length;
    const checkAll = document.querySelector('[data-check-all]');

    if (checkAll) {
        checkAll.checked = visibleBoxes.length > 0 && checkedVisible === visibleBoxes.length;
        checkAll.indeterminate = checkedVisible > 0 && checkedVisible < visibleBoxes.length;
    }

    document.querySelectorAll('[data-visible-count]').forEach((el) => {
        el.textContent = visibleBoxes.length;
    });
    document.querySelectorAll('[data-selected-count]').forEach((el) => {
        el.textContent = `${selected} barang dipilih`;
    });
    document.querySelectorAll('[data-filter-empty]').forEach((el) => {
        el.classList.toggle('d-none', visibleBoxes.length > 0);
    });
}

const refreshAll = () => document.querySelectorAll('[data-filter-list]').forEach(refresh);

document.addEventListener('input', (event) => {
    if (event.target instanceof HTMLInputElement && event.target.matches('[data-filter-list]')) {
        refresh(event.target);
    }
});

// Dipasang setelah check-all.js (lihat app.js), jadi "Pilih semua" sudah mengubah kotak sebelum dihitung.
document.addEventListener('change', (event) => {
    if (event.target instanceof HTMLInputElement && event.target.type === 'checkbox') {
        refreshAll();
    }
});

// Saat halaman dibuka (termasuk ?q= dan centang dari old()) dan saat kembali lewat tombol Back.
document.addEventListener('DOMContentLoaded', refreshAll);
window.addEventListener('pageshow', refreshAll);
```

### 4. Pilih semua hanya yang tampil

Ganti seluruh isi `resources/js/check-all.js` dengan:

```js
// Kotak centang bertanda data-check-all="<selektor>" mencentang atau mengosongkan semua kotak yang cocok.
// Kotak di dalam elemen yang disembunyikan dengan kelas d-none tidak diubah (sejak tugas 31).
document.addEventListener('change', (event) => {
    const source = event.target;

    if (!(source instanceof HTMLInputElement) || !source.matches('[data-check-all]')) {
        return;
    }

    document.querySelectorAll(source.dataset.checkAll).forEach((box) => {
        if (box.closest('.d-none') === null) {
            box.checked = source.checked;
        }
    });
});
```

### 5. Daftarkan JavaScript

Ganti seluruh isi `resources/js/app.js` dengan:

```js
import 'bootstrap';
import './rupiah';
import './check-all';
import './bulk-price-filter';
import './clear-default';
import './live-clock';
```

Urutan import penting: `bulk-price-filter` WAJIB sesudah `check-all`, agar saat "Pilih semua" ditekan, kotak sudah berubah sebelum jumlahnya dihitung.

### 6. Tes PHPUnit

Di `tests/Feature/BulkPriceTest.php`, ganti seluruh method `test_create_page_search_filters_products` dengan empat method ini:

```php
    public function test_create_page_loads_all_products_and_prefills_search(): void
    {
        $this->product('GULA PASIR', 18000);
        $this->product('KOPI', 2000);

        // Sejak tugas 31, pencarian menyaring di browser. ?q= hanya mengisi kolom cari.
        $this->get('/products/bulk-price?q=gula')
            ->assertOk()
            ->assertSee('GULA PASIR')
            ->assertSee('KOPI')
            ->assertSee('value="gula"', false)
            ->assertSee('data-filter-list="#bulk-price-list"', false)
            ->assertDontSee('>Cari</button>', false);
    }

    public function test_create_page_has_filter_text_selected_count_and_only_selected_switch(): void
    {
        $gula = $this->product('GULA PASIR', 18000);
        $gula->update(['code' => 'GP-01']);

        $this->get('/products/bulk-price')
            ->assertOk()
            ->assertSee('data-filter-text="gula pasir gp-01"', false)
            ->assertSee('data-selected-count', false)
            ->assertSee('Tampilkan hanya yang dipilih')
            ->assertSee('Tidak ada barang yang cocok.');
    }

    public function test_create_page_without_priced_products_shows_message(): void
    {
        Product::factory()->create(['name' => 'TANPA HARGA']);

        $this->get('/products/bulk-price')
            ->assertOk()
            ->assertSee('Belum ada barang yang punya harga.')
            ->assertDontSee('data-filter-list', false);
    }

    public function test_checked_products_survive_validation_error(): void
    {
        $gula = $this->product('GULA PASIR', 18000);
        $kopi = $this->product('KOPI', 2000);

        $this->from('/products/bulk-price?q=kopi')
            ->post('/products/bulk-price/preview', $this->form([$gula->id, $kopi->id], ['sell_amount' => '']))
            ->assertRedirect('/products/bulk-price?q=kopi');

        $this->get('/products/bulk-price?q=kopi')
            ->assertSee('value="'.$gula->id.'" checked', false)
            ->assertSee('value="'.$kopi->id.'" checked', false);
    }
```

### 7. Tes e2e lama

Di `tests/e2e/harga-massal.spec.js`, ganti dua baris ini:

```js
    await page.getByPlaceholder('Cari nama atau kode').fill(String(suffix));
    await page.getByRole('button', { name: 'Cari' }).click();
```

dengan:

```js
    // Tugas 31: daftar langsung tersaring saat mengetik, tanpa tombol Cari.
    await page.getByPlaceholder('Cari nama atau kode').fill(String(suffix));
```

Baris lain di file itu tidak diubah. Tes kedua di file itu (`?q=` lalu galat di bawah Rp0) tetap lulus tanpa perubahan.

### 8. README proyek

Perbarui `README.md` di akar proyek:

- Pada baris `Status`, ganti `Tugas 01 sampai 30` menjadi `Tugas 01 sampai 31`.
- Di bagian "Fitur tahap 1", ganti butir:

  ```
  - **Ubah harga massal**: pilih banyak barang, naikkan atau turunkan harganya sekian rupiah, lihat pratinjau, lalu simpan. Bisa dijadwalkan dan bisa ikut mengubah harga pelanggan
  ```

  dengan:

  ```
  - **Ubah harga massal**: pilih banyak barang, naikkan atau turunkan harganya sekian rupiah, lihat pratinjau, lalu simpan. Bisa dijadwalkan dan bisa ikut mengubah harga pelanggan. Pencarian menyaring daftar tanpa muat ulang, jadi barang bisa dipilih dari beberapa pencarian sekaligus
  ```

Bagian lain README tidak diubah.

## Tes yang wajib ada

Empat tes PHPUnit di langkah 6, dan buat `tests/e2e/harga-massal-centang.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

async function newProduct(page, name, price) {
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await page.getByLabel('Satuan').selectOption('pcs');
    await page.getByLabel('Harga jual').fill(price);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
}

test('harga massal: centang tetap ada dan bertambah saat mencari', async ({ page }) => {
    const suffix = Date.now();
    await newProduct(page, `Centang Satu ${suffix}`, '1000');
    await newProduct(page, `Centang Dua ${suffix}`, '2000');
    await newProduct(page, `Lain Tiga ${suffix}`, '3000');

    await page.goto('/products/bulk-price');
    const search = page.getByPlaceholder('Cari nama atau kode');
    const satu = page.getByLabel(new RegExp(`Centang Satu ${suffix}`, 'i'));
    const dua = page.getByLabel(new RegExp(`Centang Dua ${suffix}`, 'i'));
    const tiga = page.getByLabel(new RegExp(`Lain Tiga ${suffix}`, 'i'));
    const selectedCount = page.locator('[data-selected-count]');

    // Cari pertama, centang satu barang.
    await search.fill(`satu ${suffix}`);
    await expect(dua).toBeHidden();
    await satu.check();
    await expect(selectedCount).toHaveText('1 barang dipilih');

    // Cari kedua: barang pertama tersembunyi tetapi tetap tercentang, centang bertambah.
    await search.fill(`dua ${suffix}`);
    await expect(satu).toBeHidden();
    await expect(satu).toBeChecked();
    await dua.check();
    await expect(selectedCount).toHaveText('2 barang dipilih');

    // "Pilih semua" hanya mengenai barang yang tampil.
    await search.fill(`lain ${suffix}`);
    await page.getByLabel(/Pilih semua \(1\)/).check();
    await expect(tiga).toBeChecked();
    await expect(selectedCount).toHaveText('3 barang dipilih');
    await page.getByLabel(/Pilih semua \(1\)/).uncheck();
    await expect(tiga).not.toBeChecked();
    await expect(satu).toBeChecked();
    await expect(selectedCount).toHaveText('2 barang dipilih');

    // Pencarian tanpa hasil.
    await search.fill(`tidak ada ${suffix}`);
    await expect(page.getByText('Tidak ada barang yang cocok.')).toBeVisible();

    // Hanya yang dipilih.
    await search.fill('');
    await page.getByLabel('Tampilkan hanya yang dipilih').check();
    await expect(satu).toBeVisible();
    await expect(dua).toBeVisible();
    await expect(tiga).toBeHidden();
    await page.getByLabel('Tampilkan hanya yang dipilih').uncheck();
    await expect(tiga).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    // Kedua barang terpilih ikut ke pratinjau.
    await page.getByLabel('Perubahan harga jual').fill('500');
    await page.getByRole('button', { name: 'Lihat pratinjau' }).click();
    await expect(page.getByRole('heading', { name: 'Pratinjau perubahan harga' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Simpan perubahan harga (2 barang)' })).toBeVisible();
    await expect(page.getByText(`CENTANG SATU ${suffix}`)).toBeVisible();
    await expect(page.getByText(`CENTANG DUA ${suffix}`)).toBeVisible();
    await expect(page.getByText(`LAIN TIGA ${suffix}`)).toHaveCount(0);
});
```

## Kriteria selesai

- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua. Jumlah tes bertambah 3 (satu tes diganti, tiga tes baru).
- [ ] `npm run test:e2e` lulus semua. Jumlah tes bertambah 1.
- [ ] Di halaman "Ubah harga massal" tidak ada tombol "Cari". Mengetik di kolom cari langsung menyaring daftar.
- [ ] Centang barang, cari barang lain, centang lagi: badge menunjukkan jumlah gabungan, dan pratinjau memuat semua barang yang dicentang.
- [ ] "Pilih semua" saat mencari hanya mengubah barang yang tampil.
- [ ] "Tampilkan hanya yang dipilih" hanya menampilkan barang yang dicentang.
- [ ] Menekan Enter di kolom cari tidak membuka pratinjau.
- [ ] Membuka `/products/bulk-price?q=gula` mengisi kolom cari dan langsung menyaring.
- [ ] Rapi di lebar 375px.
- [ ] `README.md` proyek sudah diperbarui.

Pada laporan selesai, tambahkan baris `Hasil npm run test:e2e: <jumlah lulus dan gagal, atau "tidak dijalankan" beserta alasannya>` di bawah `Hasil npm run build`.

## Jangan lakukan

- Jangan memakai Livewire untuk halaman ini dan jangan membuat komponen Livewire baru.
- Jangan memakai `ProductSearchService`, `LIKE`, atau permintaan ke server saat mencari. Penyaringan hanya di browser.
- Jangan membuat rute JSON atau API untuk pencarian.
- Jangan menyimpan pilihan di `localStorage`, cookie, atau session.
- Jangan memakai atribut `hidden` untuk menyembunyikan barang (lihat catatan langkah 2).
- Jangan mengubah halaman pratinjau, `BulkPriceService`, atau method `preview` dan `store`.
- Jangan memasang paket apa pun.
- Jangan menghapus atau melemahkan tes selain dua perubahan yang diminta di langkah 6 dan 7.
