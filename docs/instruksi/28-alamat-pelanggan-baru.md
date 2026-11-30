# Tugas 28: Alamat Opsional untuk Pelanggan Baru di Form Transaksi

Baca dulu: `00-aturan-umum.md`
Prasyarat: tugas 01 sampai 27 selesai.

## Tujuan

Saat membuat pelanggan baru di form transaksi ("+ Pelanggan baru"), sekarang hanya ada kolom Nama dan Nomor HP. Alamat harus diisi belakangan di halaman pelanggan. Padahal sejak tugas 24, pelanggan ditampilkan sebagai "NAMA - ALAMAT", jadi alamat penting untuk membedakan pelanggan dengan nama sama.

Setelah tugas ini, di bawah Nomor HP ada kolom "Alamat (opsional)":

| Hal | Aturan |
|---|---|
| Wajib? | Tidak. Boleh kosong |
| Disimpan sebagai | Huruf besar, lewat `CustomerService::normalizeText` (tugas 24). Kosong disimpan `null` |
| Panjang | Maksimal 255 karakter. Aturan validasi `customer.address` sudah ada di `TransactionService` sejak tugas 06 |
| Tombol "Batal" | Mengosongkan alamat bersama nama dan nomor HP |
| Nomor HP sudah terdaftar | Pelanggan lama dipakai dan alamatnya TIDAK diubah, sama seperti nama (aturan `findOrCreate` dari tugas 05) |

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 07, pelanggan baru di form | Nama dan Nomor HP | Ditambah Alamat (opsional) |
| 07, data `customer` untuk mode `new` | `['name' => ..., 'phone' => ...]` | Ditambah `'address' => ...` |
| 06, `resolveCustomerId` | Sudah meneruskan `address` ke `findOrCreate` | Tidak berubah |

`TransactionService` dan `CustomerService` tidak diubah. Tidak ada rute, kolom, tabel, paket, atau JavaScript baru.

Tes e2e dijalankan seperti di tugas 11. Lihat bagian "Tentang tes e2e" di `11-alur-tambah-barang-dan-pelanggan.md`.

## Yang dibuat

- `tests/Feature/NewCustomerAddressTest.php`
- `tests/e2e/alamat-pelanggan-baru.spec.js`

## Yang diubah

- `app/Livewire/TransactionForm.php`
- `resources/views/livewire/transaction-form.blade.php`
- `README.md` di akar proyek (langkah 3)

## Langkah

### 1. Komponen TransactionForm

Tambahkan properti ini tepat di bawah `public string $customerPhone = '';`:

```php
public string $customerAddress = '';
```

Di `clearCustomer`, tambahkan satu baris tepat di bawah `$this->customerPhone = '';`:

```php
$this->customerAddress = '';
```

Di `persist`, ubah cabang `'new'` di `match ($this->customerMode)` menjadi:

```php
'new' => ['name' => $this->customerName, 'phone' => $this->customerPhone, 'address' => $this->customerAddress !== '' ? $this->customerAddress : null],
```

### 2. View form transaksi

Di `resources/views/livewire/transaction-form.blade.php`, di bagian pelanggan baru, tepat di bawah `</div>` penutup kolom Nomor HP (`id="customerPhone"`) dan di atas tombol "Batal", tambahkan:

```blade
<div class="mb-2">
    <label for="customerAddress" class="form-label">Alamat <span class="text-muted small">(opsional)</span></label>
    <input type="text" id="customerAddress" class="form-control text-uppercase @error('customer.address') is-invalid @enderror" autocapitalize="characters" wire:model="customerAddress">
    @error('customer.address') <div class="invalid-feedback">{{ $message }}</div> @enderror
</div>
```

`text-uppercase` dan `autocapitalize="characters"` mengikuti kolom Nama pelanggan dari tugas 24.

### 3. README proyek

Tugas ini menutup rangkaian tugas 27 dan 28. Di `README.md` akar proyek:

- Pada baris `Status`, ganti `Tugas 01 sampai 26` menjadi `Tugas 01 sampai 28`.
- Di bagian "Fitur tahap 1", tambahkan dua butir ini di paling bawah:

  ```
  - **Cari barang full-text**: urutan kata bebas, cukup awal kata, hasil paling cocok di atas, dan tetap ketemu walau salah ketik 1-2 huruf ("Mungkin maksud Anda")
  - **Alamat pelanggan baru**: saat membuat pelanggan baru di form transaksi, alamat bisa langsung diisi (opsional)
  ```

- Di bagian "Tech stack", ganti baris `- SQLite (bisa diganti MySQL lewat `.env`)` dengan `- MySQL di produksi (indeks FULLTEXT untuk pencarian barang), SQLite untuk lokal dan tes (FTS5)`.

Bagian lain README tidak diubah.

## Tes yang wajib ada

Buat `tests/Feature/NewCustomerAddressTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Livewire\TransactionForm;
use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use Tests\TestCase;

class NewCustomerAddressTest extends TestCase
{
    use RefreshDatabase;

    private Product $gula;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());

        $this->gula = Product::factory()->create(['name' => 'GULA', 'unit' => 'kg']);
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 18000, 'effective_from' => now()->subDay()]);
    }

    private function formWithNewCustomer(): \Livewire\Features\SupportTesting\Testable
    {
        return Livewire::test(TransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->set('customerSearch', 'bu ani')
            ->call('startNewCustomer');
    }

    public function test_new_customer_form_has_optional_address_field(): void
    {
        $this->formWithNewCustomer()
            ->assertSee('Alamat')
            ->assertSee('(opsional)')
            ->assertSeeHtml('id="customerAddress"');
    }

    public function test_new_customer_is_saved_with_uppercase_address(): void
    {
        $this->formWithNewCustomer()
            ->set('customerAddress', 'jl. kenanga 5')
            ->call('save')
            ->assertHasNoErrors();

        $customer = Customer::firstOrFail();
        $this->assertSame('BU ANI', $customer->name);
        $this->assertSame('JL. KENANGA 5', $customer->address);
    }

    public function test_address_may_be_empty(): void
    {
        $this->formWithNewCustomer()->call('save')->assertHasNoErrors();

        $this->assertNull(Customer::firstOrFail()->address);
    }

    public function test_address_longer_than_255_characters_is_rejected(): void
    {
        $this->formWithNewCustomer()
            ->set('customerAddress', str_repeat('a', 256))
            ->call('save')
            ->assertHasErrors('customer.address');

        $this->assertSame(0, Customer::count());
    }

    public function test_cancel_new_customer_clears_address(): void
    {
        $this->formWithNewCustomer()
            ->set('customerAddress', 'jl. kenanga 5')
            ->call('clearCustomer')
            ->assertSet('customerAddress', '');
    }

    public function test_existing_customer_found_by_phone_keeps_old_address(): void
    {
        Customer::factory()->create(['name' => 'BU ANI', 'phone' => '6281200001234', 'address' => 'JL. LAMA 1']);

        $this->formWithNewCustomer()
            ->set('customerPhone', '0812-0000-1234')
            ->set('customerAddress', 'jl. baru 2')
            ->call('save')
            ->assertHasNoErrors();

        $this->assertSame(1, Customer::count());
        $this->assertSame('JL. LAMA 1', Customer::firstOrFail()->address);
    }
}
```

Buat `tests/e2e/alamat-pelanggan-baru.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

test('form transaksi: pelanggan baru dengan alamat opsional', async ({ page }) => {
    const suffix = Date.now();
    const product = `Alamat Barang ${suffix}`;
    const customer = `Bu Alamat ${suffix}`;

    await page.goto('/transactions/create');
    await page.getByPlaceholder('Ketik nama barang').fill(product);
    await page.getByRole('button', { name: `+ Tambah "${product}" sebagai barang baru` }).click();
    await page.getByLabel('Harga jual').fill('5000');

    await page.getByPlaceholder(/Cari nama atau nomor HP/).fill(customer);
    await page.getByRole('button', { name: '+ Pelanggan baru' }).click();
    await expect(page.locator('#customerName')).toHaveValue(customer);
    await page.getByLabel('Alamat').fill('jl. melati 7');

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
    await expect(page.getByRole('link', { name: `BU ALAMAT ${suffix} - JL. MELATI 7` })).toBeVisible();
});
```

Catatan: tes e2e memakai `page.locator('#customerName')`, bukan `getByLabel('Nama')`. Form transaksi bisa punya dua kolom berlabel "Nama" (pelanggan baru dan barang baru).

Tes lama tidak perlu diubah dan harus tetap lulus.

## Kriteria selesai

- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua. Jumlah tes bertambah 6.
- [ ] `npm run test:e2e` lulus semua. Jumlah tes bertambah 1.
- [ ] Di browser HP: "+ Pelanggan baru" menampilkan kolom "Alamat (opsional)". Alamat yang diketik tampil huruf besar.
- [ ] Setelah disimpan, detail transaksi menampilkan pelanggan sebagai "NAMA - ALAMAT".
- [ ] Menyimpan tanpa alamat tetap berhasil.
- [ ] Form rapi di lebar 375px.
- [ ] `README.md` proyek sudah diperbarui.

Pada laporan selesai, tambahkan baris `Hasil npm run test:e2e: <jumlah lulus dan gagal, atau "tidak dijalankan" beserta alasannya>` di bawah `Hasil npm run build`.

## Jangan lakukan

- Jangan membuat alamat wajib.
- Jangan mengubah alamat pelanggan lama yang ditemukan lewat nomor HP.
- Jangan mengubah `TransactionService` atau `CustomerService`.
- Jangan menghapus atau melemahkan tes agar lulus.
