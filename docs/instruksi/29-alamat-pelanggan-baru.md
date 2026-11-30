# Tugas 29: Alamat Opsional untuk Pelanggan Baru di Form Transaksi

Baca dulu: `00-aturan-umum.md`
Prasyarat: tugas 01 sampai 28 selesai.

## Tujuan

Saat menekan "+ Pelanggan baru" di form transaksi, sekarang hanya ada kolom "Nama" dan "Nomor HP". Sejak tugas 24, pelanggan ditampilkan sebagai "NAMA - ALAMAT" agar dua pelanggan bernama sama bisa dibedakan, tetapi alamat baru bisa diisi lewat halaman pelanggan.

Setelah tugas ini, form pelanggan baru di form transaksi punya kolom ketiga:

| Hal | Aturan |
|---|---|
| Label | `Alamat (opsional)`. Kata "(opsional)" berwarna abu-abu (`text-muted`) |
| Letak | Di bawah "Nomor HP", di atas tombol "Batal" |
| Wajib | Tidak. Boleh kosong |
| Penyimpanan | Lewat `CustomerService::findOrCreate`, yang sudah merapikan alamat dengan `normalizeText` (huruf besar, `trim`, kosong menjadi `null`) sejak tugas 24 |
| Batas panjang | 255 karakter. Aturan validasi `customer.address` sudah ada di `TransactionService` |
| Tampilan saat mengetik | Huruf besar (`text-uppercase`, `autocapitalize="characters"`), sama seperti kolom Nama |
| Tombol "Batal" atau "Ganti" | Mengosongkan alamat juga |
| Nomor HP sudah terdaftar | Tetap seperti sekarang: `findOrCreate` memakai pelanggan lama dan TIDAK mengubah alamatnya |

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 07, form pelanggan baru di `TransactionForm` | Nama dan Nomor HP | Nama, Nomor HP, dan Alamat (opsional) |
| 07, `TransactionForm::persist` | Data pelanggan baru `name`, `phone` | Data pelanggan baru `name`, `phone`, `address` |
| 06/24, `TransactionService` dan `CustomerService::findOrCreate` | Sudah menerima `customer.address` | Tidak diubah |

Tidak ada rute, kolom, tabel, migrasi, paket, atau JavaScript baru. Kolom `customers.address` sudah ada sejak tugas 02.

Tes e2e dijalankan seperti di tugas 11. Lihat bagian "Tentang tes e2e" di `11-alur-tambah-barang-dan-pelanggan.md`.

## Yang dibuat

- `tests/e2e/alamat-pelanggan-baru.spec.js`

## Yang diubah

- `app/Livewire/TransactionForm.php` (properti baru, `clearCustomer`, `persist`)
- `resources/views/livewire/transaction-form.blade.php` (satu blok kolom baru)
- `tests/Feature/TransactionFormTest.php` (menambah lima tes)
- `README.md` di akar proyek

## Langkah

### 1. Properti baru

Di `app/Livewire/TransactionForm.php`, tepat di bawah:

```php
    public string $customerPhone = '';
```

tambahkan:

```php

    public string $customerAddress = '';
```

### 2. clearCustomer

Di method `clearCustomer`, tepat di bawah baris `$this->customerPhone = '';`, tambahkan:

```php
        $this->customerAddress = '';
```

### 3. persist

Di method `persist`, di dalam `match ($this->customerMode)`, ganti baris:

```php
            'new' => ['name' => $this->customerName, 'phone' => $this->customerPhone],
```

dengan:

```php
            'new' => ['name' => $this->customerName, 'phone' => $this->customerPhone, 'address' => $this->customerAddress],
```

Jangan merapikan alamat di komponen. Huruf besar dan `trim` sudah dikerjakan `CustomerService::normalizeText`.

### 4. View form transaksi

Di `resources/views/livewire/transaction-form.blade.php`, cari blok kolom Nomor HP pelanggan baru:

```blade
                    <div class="mb-2">
                        <label for="customerPhone" class="form-label">Nomor HP</label>
                        <input type="tel" id="customerPhone" class="form-control" wire:model="customerPhone">
                    </div>
```

Tepat di bawahnya (sebelum tombol "Batal"), tambahkan:

```blade
                    <div class="mb-2">
                        <label for="customerAddress" class="form-label">Alamat <span class="text-muted">(opsional)</span></label>
                        <input type="text" id="customerAddress" class="form-control text-uppercase @error('customer.address') is-invalid @enderror" autocapitalize="characters" wire:model="customerAddress">
                        @error('customer.address') <div class="invalid-feedback">{{ $message }}</div> @enderror
                    </div>
```

`wire:model` biasa (tanpa `.live`) sudah cukup, karena nilai baru dibutuhkan saat tombol simpan ditekan.

### 5. README proyek

Tugas ini menutup rangkaian tugas 27 sampai 29. Perbarui `README.md` di akar proyek:

- Pada baris `Status`, ganti `Tugas 01 sampai 26` menjadi `Tugas 01 sampai 29`.
- Di bagian "Fitur tahap 1", ganti butir:

  ```
  - **Cari barang per satuan**: di form transaksi, hasil cari barang dikelompokkan per satuan lalu urut nama
  ```

  dengan:

  ```
  - **Cari barang per satuan**: di form transaksi, hasil cari barang dikelompokkan per satuan lalu urut nama. Pencarian barang dan pelanggan jalan sejak huruf pertama, setelah berhenti mengetik sebentar
  - **Cari barang tahan salah ketik**: di form transaksi dan daftar barang, salah ketik kecil (`gual` untuk GULA) tetap menemukan barangnya. Barang yang hanya mirip tampil jika tidak ada yang cocok persis
  ```

- Di bagian yang sama, tambahkan butir ini di paling bawah:

  ```
  - **Alamat pelanggan baru**: pelanggan baru dari form transaksi bisa langsung diberi alamat (opsional)
  ```

Bagian lain README tidak diubah.

## Tes yang wajib ada

Tambahkan lima tes ini di akhir kelas `tests/Feature/TransactionFormTest.php`:

```php
    public function test_new_customer_form_shows_optional_address(): void
    {
        Livewire::test(TransactionForm::class)
            ->set('customerSearch', 'Bu Sari')
            ->call('startNewCustomer')
            ->assertSee('Alamat')
            ->assertSee('(opsional)')
            ->assertSeeHtml('wire:model="customerAddress"');
    }

    public function test_new_customer_address_is_saved_uppercase(): void
    {
        $mi = $this->miInstan();

        Livewire::test(TransactionForm::class)
            ->call('selectProduct', 0, $mi->id)
            ->set('customerSearch', 'Bu Sari')
            ->call('startNewCustomer')
            ->set('customerAddress', '  Jl. Melati 5 ')
            ->call('save')
            ->assertHasNoErrors();

        $customer = Customer::firstOrFail();
        $this->assertSame('BU SARI', $customer->name);
        $this->assertSame('JL. MELATI 5', $customer->address);
        $this->assertSame($customer->id, Transaction::firstOrFail()->customer_id);
    }

    public function test_new_customer_without_address_saves_null(): void
    {
        $mi = $this->miInstan();

        Livewire::test(TransactionForm::class)
            ->call('selectProduct', 0, $mi->id)
            ->set('customerSearch', 'Bu Sari')
            ->call('startNewCustomer')
            ->call('save')
            ->assertHasNoErrors();

        $this->assertNull(Customer::firstOrFail()->address);
    }

    public function test_new_customer_address_too_long_is_rejected(): void
    {
        $mi = $this->miInstan();

        Livewire::test(TransactionForm::class)
            ->call('selectProduct', 0, $mi->id)
            ->set('customerSearch', 'Bu Sari')
            ->call('startNewCustomer')
            ->set('customerAddress', str_repeat('A', 256))
            ->call('save')
            ->assertHasErrors('customer.address');

        $this->assertSame(0, Customer::count());
        $this->assertSame(0, Transaction::count());
    }

    public function test_cancel_new_customer_clears_address(): void
    {
        Livewire::test(TransactionForm::class)
            ->set('customerSearch', 'Bu Sari')
            ->call('startNewCustomer')
            ->set('customerAddress', 'Jl. Melati 5')
            ->call('clearCustomer')
            ->assertSet('customerAddress', '');
    }
```

Buat `tests/e2e/alamat-pelanggan-baru.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

test('form transaksi: pelanggan baru dengan alamat opsional', async ({ page }) => {
    const suffix = Date.now();
    const item = `Roti ${suffix}`;

    await page.goto('/transactions/create');
    await page.getByPlaceholder('Ketik nama barang').fill(item);
    await page.getByRole('button', { name: `+ Tambah "${item}" sebagai barang baru` }).click();
    await page.getByLabel('Harga jual').fill('5000');

    await page.getByPlaceholder(/Cari nama atau nomor HP/).fill(`Bu Lina ${suffix}`);
    await page.getByRole('button', { name: '+ Pelanggan baru' }).click();
    await expect(page.getByLabel('Alamat (opsional)')).toBeVisible();
    await page.getByLabel('Alamat (opsional)').fill('jl. mawar 7');

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
    await expect(page.getByText(`BU LINA ${suffix} - JL. MAWAR 7`)).toBeVisible();
});
```

Tes lama tidak perlu diubah dan harus tetap lulus.

## Kriteria selesai

- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua. Jumlah tes bertambah 5.
- [ ] `npm run test:e2e` lulus semua. Jumlah tes bertambah 1.
- [ ] Di browser HP: menekan "+ Pelanggan baru" menampilkan kolom "Alamat (opsional)" di bawah "Nomor HP".
- [ ] Menyimpan transaksi dengan alamat terisi menampilkan pelanggan sebagai "NAMA - ALAMAT" huruf besar di detail transaksi.
- [ ] Menyimpan tanpa alamat tetap berhasil.
- [ ] Menekan "Batal" lalu "+ Pelanggan baru" lagi menampilkan kolom alamat kosong.
- [ ] Form rapi di lebar 375px.
- [ ] `README.md` proyek sudah diperbarui.

Pada laporan selesai, tambahkan baris `Hasil npm run test:e2e: <jumlah lulus dan gagal, atau "tidak dijalankan" beserta alasannya>` di bawah `Hasil npm run build`.

## Jangan lakukan

- Jangan membuat alamat wajib diisi.
- Jangan mengubah `TransactionService`, `CustomerService`, atau aturan validasinya.
- Jangan mengubah alamat pelanggan lama saat nomor HP yang diketik sudah terdaftar.
- Jangan menambah kolom alamat ke pelanggan yang dipilih dari hasil cari. Alamat pelanggan lama diubah di halaman pelanggan.
- Jangan menghapus atau melemahkan tes agar lulus.
