# Tugas 27: Cari Barang dan Pelanggan Tanpa Minimal 2 Huruf

Baca dulu: `00-aturan-umum.md`
Prasyarat: tugas 01 sampai 26 selesai.

## Tujuan

Di form transaksi, kolom "Cari barang" dan "Cari pelanggan" sudah memakai debounce 300 ms (`wire:model.live.debounce.300ms`), artinya pencarian baru dikirim ke server setelah pengguna berhenti mengetik 300 ms. Tetapi pencarian juga baru jalan jika isian minimal 2 huruf. Mengetik satu huruf tidak menampilkan apa-apa, dan tombol "+ Tambah ... sebagai barang baru" serta "+ Pelanggan baru" belum muncul.

Setelah tugas ini, debounce menjadi satu-satunya pengendali kapan pencarian jalan:

| Hal | Aturan lama | Aturan baru |
|---|---|---|
| Kapan cari barang jalan | Isian (setelah `trim`) minimal 2 huruf | Isian (setelah `trim`) tidak kosong |
| Kapan cari pelanggan jalan | Isian (setelah `trim`) minimal 2 huruf | Isian (setelah `trim`) tidak kosong |
| Tombol "+ Tambah "..." sebagai barang baru" | Tampil jika minimal 2 huruf | Tampil jika isian tidak kosong |
| Tombol "+ Pelanggan baru" | Tampil jika minimal 2 huruf | Tampil jika isian tidak kosong |
| Isian kosong atau hanya spasi | Hasil kosong | Tetap: hasil kosong, tombol tidak tampil |
| Debounce | 300 ms | Tetap 300 ms. Jangan diubah |

Cara mencari (LIKE) belum berubah di tugas ini. Pencarian barang tahan salah ketik dibuat di tugas 28.

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 07, `TransactionForm::updated` | `mb_strlen($value) < 2 ? [] : ...` | `$value === '' ? [] : ...` |
| 07, view form transaksi | `@if (mb_strlen(trim(...)) >= 2)` | `@if (trim(...) !== '')` |

Tidak ada rute, kolom, tabel, paket, atau JavaScript baru. Halaman daftar barang (`/products`) tidak diubah di tugas ini; kolom cari di sana tetap memakai tombol "Cari".

Tes e2e dijalankan seperti di tugas 11. Lihat bagian "Tentang tes e2e" di `11-alur-tambah-barang-dan-pelanggan.md`.

## Yang dibuat

- `tests/e2e/cari-tanpa-minimal-huruf.spec.js`

## Yang diubah

- `app/Livewire/TransactionForm.php` (hanya method `updated`)
- `resources/views/livewire/transaction-form.blade.php` (dua baris `@if`)
- `tests/Feature/TransactionFormTest.php` (menambah empat tes)

## Langkah

### 1. TransactionForm::updated

Di `app/Livewire/TransactionForm.php`, method `updated`, ganti baris:

```php
            $this->items[$index]['results'] = mb_strlen($value) < 2 ? [] : $this->searchProducts($value);
```

dengan:

```php
            $this->items[$index]['results'] = $value === '' ? [] : $this->searchProducts($value);
```

Lalu ganti baris:

```php
            $this->customerResults = mb_strlen($value) < 2 ? [] : $this->searchCustomers($value);
```

dengan:

```php
            $this->customerResults = $value === '' ? [] : $this->searchCustomers($value);
```

`$value` di kedua tempat sudah di-`trim` oleh baris di atasnya. Jangan menghapus `trim`.

### 2. View form transaksi

Di `resources/views/livewire/transaction-form.blade.php`, ganti:

```blade
                    @if (mb_strlen(trim($customerSearch)) >= 2)
```

dengan:

```blade
                    @if (trim($customerSearch) !== '')
```

Lalu ganti:

```blade
                        @if (mb_strlen(trim($row['search'])) >= 2)
```

dengan:

```blade
                        @if (trim($row['search']) !== '')
```

Jangan mengubah atribut `wire:model.live.debounce.300ms` di kedua kolom cari.

## Tes yang wajib ada

Tambahkan empat tes ini di akhir kelas `tests/Feature/TransactionFormTest.php`:

```php
    public function test_one_letter_product_search_shows_results(): void
    {
        $this->miInstan();

        Livewire::test(TransactionForm::class)
            ->set('items.0.search', 'm')
            ->assertSet('items.0.results.0.name', 'Mi Instan')
            ->assertSee('sebagai barang baru');
    }

    public function test_blank_product_search_clears_results(): void
    {
        $this->miInstan();

        Livewire::test(TransactionForm::class)
            ->set('items.0.search', 'mi')
            ->set('items.0.search', '   ')
            ->assertSet('items.0.results', [])
            ->assertDontSee('sebagai barang baru');
    }

    public function test_one_letter_customer_search_shows_results(): void
    {
        Customer::factory()->create(['name' => 'SARI', 'phone' => null, 'address' => null]);

        Livewire::test(TransactionForm::class)
            ->set('customerSearch', 's')
            ->assertSet('customerResults.0.label', 'SARI')
            ->assertSee('+ Pelanggan baru');
    }

    public function test_search_inputs_use_debounce(): void
    {
        Livewire::test(TransactionForm::class)
            ->assertSeeHtml('wire:model.live.debounce.300ms="items.0.search"')
            ->assertSeeHtml('wire:model.live.debounce.300ms="customerSearch"');
    }
```

Catatan: factory barang tidak mengubah nama menjadi huruf besar, jadi nama dari `miInstan()` tetap `Mi Instan`. Ini benar, jangan diubah.

Buat `tests/e2e/cari-tanpa-minimal-huruf.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

test('form transaksi: cari barang dan pelanggan langsung jalan dari huruf pertama', async ({ page }) => {
    const suffix = Date.now();
    const name = `Wafer ${suffix}`;

    await page.goto('/transactions/create');
    await page.getByPlaceholder('Ketik nama barang').fill(name);
    await page.getByRole('button', { name: `+ Tambah "${name}" sebagai barang baru` }).click();
    await page.getByLabel('Harga jual').fill('2000');
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);

    await page.goto('/transactions/create');
    await page.getByPlaceholder('Ketik nama barang').fill('w');
    await expect(page.getByRole('button', { name: '+ Tambah "w" sebagai barang baru' })).toBeVisible();
    await expect(page.locator('.list-group').first().getByRole('button').first()).toBeVisible();

    await page.getByPlaceholder(/Cari nama atau nomor HP/).fill('b');
    await expect(page.getByRole('button', { name: '+ Pelanggan baru' })).toBeVisible();
});
```

Tes lama tidak perlu diubah dan harus tetap lulus.

## Kriteria selesai

- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua. Jumlah tes bertambah 4.
- [ ] `npm run test:e2e` lulus semua. Jumlah tes bertambah 1.
- [ ] Di browser HP: mengetik satu huruf di kolom cari barang, lalu berhenti sebentar, langsung menampilkan hasil dan tombol "+ Tambah ... sebagai barang baru".
- [ ] Mengetik satu huruf di kolom cari pelanggan menampilkan hasil dan tombol "+ Pelanggan baru".
- [ ] Mengosongkan kolom cari menghilangkan hasil dan tombol.
- [ ] Mengetik cepat tidak membuat hasil berkedip di setiap huruf (debounce tetap jalan).

Pada laporan selesai, tambahkan baris `Hasil npm run test:e2e: <jumlah lulus dan gagal, atau "tidak dijalankan" beserta alasannya>` di bawah `Hasil npm run build`.

## Jangan lakukan

- Jangan mengubah nilai debounce (300 ms) atau mengganti `wire:model.live.debounce.300ms` dengan modifier lain.
- Jangan menambah JavaScript sendiri untuk debounce. Livewire sudah mengurusnya.
- Jangan mengubah cara mencari (`searchProducts`, `searchCustomers`) di tugas ini.
- Jangan mengubah halaman daftar barang atau daftar pelanggan.
- Jangan menghapus atau melemahkan tes agar lulus.
