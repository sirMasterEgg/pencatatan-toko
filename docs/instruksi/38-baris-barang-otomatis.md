# Tugas 38: Baris Barang Otomatis (Tanpa Tombol "+ Tambah barang")

Baca dulu: `00-aturan-umum.md`
Prasyarat: tugas 01 sampai 37 selesai. Tugas ini mengubah form transaksi (tugas 07, 16, 20) dan input transaksi terlewat (tugas 30).

## Tujuan

Pemilik harus menekan "+ Tambah barang" setiap kali mau menambah barang. Di HP ini menambah satu langkah untuk setiap barang.

Setelah tugas ini, tombol "+ Tambah barang" hilang. Di bawah baris terakhir selalu ada satu baris barang kosong. Begitu pemilik mengetik nama barang di baris kosong itu, baris kosong baru muncul di bawahnya.

| Hal | Aturan |
|---|---|
| Berlaku di | Form transaksi (`TransactionForm`: transaksi baru, ubah draf, salin) dan input transaksi terlewat (`BulkTransactionForm`) |
| Baris kosong | Form transaksi: `mode` = `search` dan kolom cari kosong. Input terlewat: `product_id` null dan `product_search` kosong |
| Kapan baris baru muncul | Saat mengetik barang (isi tidak kosong), memilih barang dari daftar, menekan "+ Buat barang baru", dan menghapus baris |
| Jumlah baris kosong | Selalu tepat satu di paling bawah. Tidak menumpuk walau pemilik mengetik berkali-kali |
| Saat simpan | Baris kosong diabaikan, sama seperti sebelumnya. Jika simpan ditolak, baris kosong dipasang lagi di paling bawah sehingga nomor baris pada pesan galat tidak bergeser |
| Input terlewat | Baris kosong baru ikut nota baris di atasnya (seperti "+ Tambah barang" dulu). Batas `MAX_ROWS` (100) tetap berlaku |
| "+ Nota baru" | Tetap ada. Baris kosong paling bawah yang hanya ikut nota sebelumnya diganti oleh baris nota baru, jadi tidak ada baris kosong yatim |
| Teks ringkasan input terlewat | "N nota, M baris" hanya menghitung baris yang berisi barang |
| Method `addRow` | Tetap ada di kedua komponen (tidak punya tombol lagi). Tes lama masih memanggilnya |

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 07, form transaksi | Tombol "+ Tambah barang" | Dihapus. Baris kosong muncul sendiri |
| 07, `removeRow` | Jika semua baris dihapus, sisakan satu baris kosong | Selalu sisakan satu baris kosong di paling bawah |
| 16, simpan sebagai draf | Baris kosong dibuang | Tetap dibuang, lalu baris kosong dipasang lagi jika simpan ditolak |
| 30, input transaksi terlewat | Tombol "+ Tambah barang" dan "+ Nota baru" | Hanya "+ Nota baru" |
| 30, ringkasan | `count($rows)` baris, jumlah nota dari baris kepala | Hanya baris terisi yang dihitung |

Tes lama yang diubah (diizinkan, karena perilakunya memang berubah):

- `tests/Feature/BulkTransactionTest.php`: tiga tes, lihat langkah 5.
- `tests/e2e/input-transaksi-terlewat.spec.js` dan `tests/e2e/jumlah-kosong-saat-fokus.spec.js`: tidak lagi menekan "+ Tambah barang", lihat langkah 6.

Tes e2e dijalankan seperti di tugas 11. Lihat bagian "Tentang tes e2e" di `11-alur-tambah-barang-dan-pelanggan.md`.

## Yang dibuat

- `tests/Feature/AutoRowTest.php`
- `tests/e2e/baris-otomatis.spec.js`

## Yang diubah

- `app/Livewire/TransactionForm.php`
- `app/Livewire/BulkTransactionForm.php`
- `resources/views/livewire/transaction-form.blade.php`
- `resources/views/livewire/bulk-transaction-form.blade.php`
- `tests/Feature/BulkTransactionTest.php`
- `tests/e2e/input-transaksi-terlewat.spec.js`
- `tests/e2e/jumlah-kosong-saat-fokus.spec.js`
- `README.md` di akar proyek

## Langkah

### 1. Form transaksi: helper baris kosong

Di `app/Livewire/TransactionForm.php`, ganti:

```php
    public function addRow(): void
    {
        $this->items[] = $this->emptyRow();
    }
```

dengan:

```php
    /**
     * Tidak punya tombol lagi sejak tugas 38 (baris baru muncul sendiri). Tetap ada untuk tes lama.
     */
    public function addRow(): void
    {
        $this->items[] = $this->emptyRow();
    }

    /**
     * Baris kosong (mode cari, belum diketik) yang selalu ada di paling bawah (tugas 38).
     */
    private static function isBlankRow(array $row): bool
    {
        return $row['mode'] === 'search' && trim((string) $row['search']) === '';
    }

    /**
     * Pastikan baris terakhir adalah baris kosong. Jika tidak, tambahkan satu di bawahnya.
     */
    private function ensureTrailingRow(): void
    {
        $last = end($this->items);

        if ($last === false || ! self::isBlankRow($last)) {
            $this->items[] = $this->emptyRow();
        }
    }
```

### 2. Form transaksi: memanggil helper

Masih di `app/Livewire/TransactionForm.php`.

Di akhir `fillFromTransaction`, ganti:

```php
            ->all();

        if (count($this->items) === 0) {
            $this->items = [$this->emptyRow()];
        }
    }
```

dengan:

```php
            ->all();

        $this->ensureTrailingRow();
    }
```

Di `removeRow`, ganti:

```php
        $this->items = array_values($this->items);

        if (count($this->items) === 0) {
            $this->items = [$this->emptyRow()];
        }
```

dengan:

```php
        $this->items = array_values($this->items);

        $this->ensureTrailingRow();
```

Di `updated`, ganti:

```php
            $this->items[$index]['results'] = $value === '' ? [] : $this->searchProducts($value);

            return;
```

dengan:

```php
            $this->items[$index]['results'] = $value === '' ? [] : $this->searchProducts($value);

            // Mengetik di baris mana pun (termasuk baris paling bawah) memunculkan baris kosong baru di bawah.
            if ($value !== '') {
                $this->ensureTrailingRow();
            }

            return;
```

Di akhir `selectProduct`, ganti:

```php
            'price_mode' => 'this_only',
            'search' => '',
            'results' => [],
        ]);
    }
```

dengan:

```php
            'price_mode' => 'this_only',
            'search' => '',
            'results' => [],
        ]);

        $this->ensureTrailingRow();
    }
```

Di akhir `startNewProduct`, ganti:

```php
            'unit_price' => null,
            'cost_price' => null,
        ]);
    }
```

dengan:

```php
            'unit_price' => null,
            'cost_price' => null,
        ]);

        $this->ensureTrailingRow();
    }
```

Di `persist`, ganti:

```php
        $this->items = array_values(array_filter(
            $this->items,
            fn (array $row) => ! ($row['mode'] === 'search' && trim($row['search']) === ''),
        ));
```

dengan:

```php
        $this->items = array_values(array_filter($this->items, fn (array $row) => ! self::isBlankRow($row)));
```

Masih di `persist`, ganti:

```php
        if ($pending) {
            return;
        }
```

dengan:

```php
        if ($pending) {
            $this->ensureTrailingRow();

            return;
        }
```

Masih di `persist`, tepat sebelum memanggil service, ganti:

```php
            'items' => $items,
        ];

        if ($this->transactionId !== null) {
```

dengan:

```php
            'items' => $items,
        ];

        // Jika simpan ditolak (galat validasi), form tetap punya baris kosong di bawah.
        // Baris kosong ditaruh paling akhir, jadi nomor baris pada pesan galat tidak bergeser.
        $this->ensureTrailingRow();

        if ($this->transactionId !== null) {
```

Cabang `if (count($this->items) === 0)` di `persist` yang memasang satu baris kosong dan galat "Pilih atau buat barang terlebih dahulu." tidak diubah.

### 3. View form transaksi

Di `resources/views/livewire/transaction-form.blade.php`, ganti:

```blade
        <button type="button" class="btn btn-outline-primary mb-2" wire:click="addRow">+ Tambah barang</button>
```

dengan:

```blade
        <p class="small text-muted mb-2">Baris barang baru muncul sendiri di bawah setelah Anda mengetik.</p>
```

### 4. Input transaksi terlewat

Di `app/Livewire/BulkTransactionForm.php`, ganti:

```php
    public function addRow(): void
    {
        if (count($this->rows) >= self::MAX_ROWS) {
```

dengan:

```php
    /**
     * Baris yang barangnya belum dipilih dan belum diketik.
     */
    private static function isBlankRow(array $row): bool
    {
        return $row['product_id'] === null && trim((string) $row['product_search']) === '';
    }

    /**
     * Pastikan baris terakhir adalah baris kosong yang ikut nota baris sebelumnya (tugas 38).
     * Tidak menambah baris jika sudah MAX_ROWS.
     */
    private function ensureTrailingRow(): void
    {
        if (! self::isBlankRow($this->rows[array_key_last($this->rows)])) {
            $this->addRow();
        }
    }

    /**
     * Tidak punya tombol lagi sejak tugas 38 (baris baru muncul sendiri). Tetap ada untuk tes lama.
     */
    public function addRow(): void
    {
        if (count($this->rows) >= self::MAX_ROWS) {
```

Di `addNota`, ganti:

```php
        $numbers = array_filter(array_map(fn (array $row) => self::notaKey($row['nota']), $this->rows));
```

dengan:

```php
        // Baris kosong di paling bawah yang hanya ikut nota sebelumnya diganti oleh baris nota baru.
        $lastIndex = array_key_last($this->rows);
        if (count($this->rows) > 1 && self::isBlankRow($this->rows[$lastIndex]) && ! $this->isHeader($lastIndex)) {
            unset($this->rows[$lastIndex]);
            $this->rows = array_values($this->rows);
        }

        $numbers = array_filter(array_map(fn (array $row) => self::notaKey($row['nota']), $this->rows));
```

Di `removeRow`, ganti:

```php
        if ($this->rows === []) {
            $this->mount();
        }

        $this->refreshPrices();
    }
```

dengan:

```php
        if ($this->rows === []) {
            $this->mount();
        }

        $this->ensureTrailingRow();
        $this->refreshPrices();
    }
```

Di `updated`, ganti:

```php
        $term = trim((string) $value);

        match ($m[2]) {
```

dengan:

```php
        $term = trim((string) $value);

        if ($m[2] === 'product_search' && $term !== '') {
            // Mengetik barang memunculkan baris kosong baru di bawah (tugas 38).
            $this->ensureTrailingRow();
        }

        match ($m[2]) {
```

Di akhir `selectProduct`, ganti:

```php
            'product_search' => '',
            'product_results' => [],
        ]);

        $this->refreshPrices();
    }
```

dengan:

```php
            'product_search' => '',
            'product_results' => [],
        ]);

        $this->ensureTrailingRow();
        $this->refreshPrices();
    }
```

Ganti method `notaCount`:

```php
    public function notaCount(): int
    {
        return count($this->headerIndexes());
    }
```

dengan:

```php
    /**
     * Jumlah nota yang punya minimal satu barang. Baris kosong di bawah tidak dihitung.
     */
    public function notaCount(): int
    {
        $keys = [];

        foreach ($this->rows as $row) {
            if (! self::isBlankRow($row)) {
                $keys[self::notaKey($row['nota']) ?? 'baris-'.$row['key']] = true;
            }
        }

        return count($keys);
    }

    /**
     * Jumlah baris yang sudah berisi barang (tugas 38).
     */
    public function filledRowCount(): int
    {
        return count(array_filter($this->rows, fn (array $row) => ! self::isBlankRow($row)));
    }
```

Di `save`, ganti:

```php
        $this->rows = array_values(array_filter(
            $this->rows,
            fn (array $row) => $row['product_id'] !== null || trim($row['product_search']) !== '',
        ));
```

dengan:

```php
        $this->rows = array_values(array_filter($this->rows, fn (array $row) => ! self::isBlankRow($row)));
```

Di akhir `save`, ganti:

```php
        $this->addError('rows', 'Nota yang ditandai merah belum tersimpan. Perbaiki lalu tekan "Simpan semua" lagi.');
```

dengan:

```php
        $this->ensureTrailingRow();
        $this->addError('rows', 'Nota yang ditandai merah belum tersimpan. Perbaiki lalu tekan "Simpan semua" lagi.');
```

Di `resources/views/livewire/bulk-transaction-form.blade.php`, hapus baris tombol ini:

```blade
            <button type="button" class="btn btn-outline-primary" wire:click="addRow" @disabled(count($rows) >= \App\Livewire\BulkTransactionForm::MAX_ROWS)>+ Tambah barang</button>
```

Tombol "+ Nota baru" di sebelahnya tetap ada.

Masih di view yang sama, ganti:

```blade
                <span>{{ $this->notaCount() }} nota, {{ count($rows) }} baris</span>
```

dengan:

```blade
                <span>{{ $this->notaCount() }} nota, {{ $this->filledRowCount() }} baris</span>
```

### 5. Tes lama input transaksi terlewat

Di `tests/Feature/BulkTransactionTest.php`, tes `test_add_row_copies_header_and_add_nota_increments_number`: baris 1 harus diisi dulu agar tidak dibuang oleh `addNota`. Ganti:

```php
            ->assertSet('rows.1.customer_id', $sari->id)
            ->call('addNota')
```

dengan:

```php
            ->assertSet('rows.1.customer_id', $sari->id)
            ->call('selectProduct', 1, $this->gula->id)
            ->call('addNota')
```

Tes `test_valid_notas_are_saved_and_invalid_nota_stays`: setelah simpan sebagian ada satu baris kosong di bawah. Ganti:

```php
            ->assertCount('rows', 1)
            ->assertSet('rows.0.product_id', $this->beras->id)
```

dengan:

```php
            ->assertCount('rows', 2)
            ->assertSet('rows.0.product_id', $this->beras->id)
            ->assertSet('rows.1.product_id', null)
```

Tes `test_one_wrong_row_rejects_its_whole_nota`, ganti:

```php
            ->assertHasErrors(['rows.1.product_search'])
            ->assertCount('rows', 2);
```

dengan:

```php
            ->assertHasErrors(['rows.1.product_search'])
            ->assertCount('rows', 3);
```

### 6. Tes e2e lama

Di `tests/e2e/input-transaksi-terlewat.spec.js`, ganti:

```js
    await page.getByRole('button', { name: '+ Tambah barang' }).click();
    await expect(page.getByText('Ikut nota 1')).toBeVisible();
```

dengan:

```js
    // Tugas 38: baris kedua muncul sendiri setelah barang baris pertama diketik.
    await expect(page.getByText('Ikut nota 1')).toBeVisible();
```

Masih di file itu, ganti:

```js
    await page.getByRole('button', { name: '+ Nota baru' }).click();
    await page.getByLabel('Barang baris 2').fill('tidak dipilih');
```

dengan:

```js
    await page.getByRole('button', { name: '+ Nota baru' }).click();
    // Tugas 38: baris 2 sudah ada sebelum "+ Nota baru", jadi tunggu sampai baris itu menjadi nota 2.
    await expect(page.getByLabel('Nota baris 2')).toHaveValue('2');
    await page.getByLabel('Barang baris 2').fill('tidak dipilih');
```

Di `tests/e2e/jumlah-kosong-saat-fokus.spec.js`, ganti:

```js
    // Baris kedua: difokus lalu ditinggal kosong, kembali ke 1 dan 0.
    await page.getByRole('button', { name: '+ Tambah barang' }).click();
```

dengan:

```js
    // Baris kedua (sudah muncul sendiri sejak tugas 38): difokus lalu ditinggal kosong, kembali ke 1 dan 0.
```

Masih di file itu, ganti:

```js
    // Setelah form digambar ulang, kolom yang sudah pernah difokus tidak dikosongkan lagi.
    await page.getByRole('button', { name: '+ Tambah barang' }).click();
```

dengan:

```js
    // Setelah form digambar ulang, kolom yang sudah pernah difokus tidak dikosongkan lagi.
    // Tugas 38: tombol "+ Tambah barang" sudah tidak ada, jadi form digambar ulang lewat Status bayar.
    await page.getByLabel('Status bayar').selectOption('unpaid');
    await page.getByLabel('Status bayar').selectOption('paid');
```

### 7. README proyek

Perbarui `README.md` di akar proyek:

- Pada baris `Status`, ganti `Tugas 01 sampai 37` menjadi `Tugas 01 sampai 38`.
- Tepat di bawah butir **Input transaksi terlewat**, tambahkan butir:

```markdown
- **Baris barang otomatis**: di form transaksi dan input transaksi terlewat tidak ada tombol "+ Tambah barang". Begitu barang diketik, baris kosong baru muncul sendiri di bawahnya. Baris kosong paling bawah diabaikan saat simpan
```

Bagian lain README tidak diubah.

## Tes yang wajib ada

Buat `tests/Feature/AutoRowTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Livewire\BulkTransactionForm;
use App\Livewire\TransactionForm;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\Transaction;
use App\Models\User;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use Tests\TestCase;

class AutoRowTest extends TestCase
{
    use RefreshDatabase;

    private Product $gula;

    private Product $kopi;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
        $this->gula = Product::factory()->create(['name' => 'GULA', 'unit' => 'kg']);
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 18000, 'effective_from' => now()->subDays(5)]);
        $this->kopi = Product::factory()->create(['name' => 'KOPI', 'unit' => 'pcs']);
        ProductPrice::factory()->for($this->kopi)->create(['sell_price' => 2000, 'effective_from' => now()->subDays(5)]);
    }

    public function test_form_has_no_add_row_button(): void
    {
        Livewire::test(TransactionForm::class)->assertDontSee('+ Tambah barang')->assertCount('items', 1);
        Livewire::test(BulkTransactionForm::class)->assertDontSee('+ Tambah barang')->assertSee('+ Nota baru');
    }

    public function test_typing_in_last_row_adds_blank_row_below(): void
    {
        Livewire::test(TransactionForm::class)
            ->set('items.0.search', 'gu')
            ->assertCount('items', 2)
            ->assertSet('items.1.mode', 'search')
            ->assertSet('items.1.search', '')
            ->set('items.0.search', 'gula')
            ->assertCount('items', 2, 'Mengetik lagi di baris yang sama tidak menambah baris.')
            ->call('selectProduct', 0, $this->gula->id)
            ->assertCount('items', 2)
            ->set('items.1.search', 'Teh baru')
            ->call('startNewProduct', 1)
            ->assertCount('items', 3)
            ->assertSet('items.2.mode', 'search');
    }

    public function test_clearing_search_does_not_add_row(): void
    {
        Livewire::test(TransactionForm::class)
            ->set('items.0.search', '')
            ->assertCount('items', 1);
    }

    public function test_removing_rows_keeps_one_blank_row_at_bottom(): void
    {
        Livewire::test(TransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->assertCount('items', 2)
            ->call('removeRow', 1)
            ->assertCount('items', 2)
            ->assertSet('items.1.mode', 'search')
            ->call('removeRow', 0)
            ->assertCount('items', 1)
            ->assertSet('items.0.mode', 'search');
    }

    public function test_blank_bottom_row_is_ignored_on_save(): void
    {
        Livewire::test(TransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->call('selectProduct', 1, $this->kopi->id)
            ->assertCount('items', 3)
            ->call('save')
            ->assertHasNoErrors();

        $this->assertSame(2, Transaction::sole()->items()->count());
    }

    public function test_blank_row_stays_after_validation_error(): void
    {
        Livewire::test(TransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->set('items.0.quantity', '0')
            ->call('save')
            ->assertHasErrors('items.0.quantity')
            ->assertCount('items', 2)
            ->assertSet('items.1.mode', 'search');
    }

    public function test_edit_form_has_blank_row_at_bottom(): void
    {
        $transaction = app(TransactionService::class)->create([
            'transacted_at' => now()->subHour()->format('Y-m-d H:i'),
            'payment_status' => 'unpaid',
            'customer' => null,
            'items' => [['product_id' => $this->gula->id, 'quantity' => 1, 'unit_price' => 18000]],
        ]);

        Livewire::test(TransactionForm::class, ['transaction' => $transaction])
            ->assertCount('items', 2)
            ->assertSet('items.0.product_id', $this->gula->id)
            ->assertSet('items.1.mode', 'search');
    }

    public function test_bulk_typing_adds_follower_row_of_same_nota(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->set('rows.0.product_search', 'gula')
            ->assertCount('rows', 2)
            ->assertSet('rows.1.nota', '1')
            ->assertSet('rows.1.product_search', '')
            ->call('selectProduct', 0, $this->gula->id)
            ->assertCount('rows', 2)
            ->call('selectProduct', 1, $this->kopi->id)
            ->assertCount('rows', 3)
            ->assertSee('1 nota, 2 baris');
    }

    public function test_bulk_new_nota_replaces_blank_follower_row(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->assertCount('rows', 2)
            ->call('addNota')
            ->assertCount('rows', 2)
            ->assertSet('rows.1.nota', '2')
            ->call('selectProduct', 1, $this->kopi->id)
            ->assertCount('rows', 3)
            ->assertSet('rows.2.nota', '2')
            ->call('save')
            ->assertHasNoErrors();

        $this->assertSame(2, Transaction::count());
    }

    public function test_bulk_rows_never_exceed_limit(): void
    {
        $component = Livewire::test(BulkTransactionForm::class);

        for ($i = 1; $i < BulkTransactionForm::MAX_ROWS; $i++) {
            $component->call('addRow');
        }

        $component->call('selectProduct', BulkTransactionForm::MAX_ROWS - 1, $this->gula->id)
            ->assertCount('rows', BulkTransactionForm::MAX_ROWS);
    }
}
```

Buat `tests/e2e/baris-otomatis.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

async function createProduct(page, name, price) {
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await page.getByLabel('Satuan').selectOption('pcs');
    await page.getByLabel('Harga jual').fill(price);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
}

test('form transaksi: baris barang baru muncul sendiri, tanpa tombol tambah barang', async ({ page }) => {
    const suffix = Date.now();
    const kopi = `Kopi Otomatis ${suffix}`;
    const teh = `Teh Otomatis ${suffix}`;
    await createProduct(page, kopi, '3000');
    await createProduct(page, teh, '2000');

    await page.goto('/transactions/create');
    await expect(page.getByRole('button', { name: '+ Tambah barang' })).toHaveCount(0);
    const search = page.getByPlaceholder('Ketik nama barang');
    await expect(search).toHaveCount(1);

    // Mengetik di baris pertama memunculkan baris kosong kedua.
    await search.first().fill(`kopi otomatis ${suffix}`);
    await expect(search).toHaveCount(2);
    await page.getByRole('button', { name: new RegExp(`^${kopi}`, 'i') }).click();
    await expect(search).toHaveCount(1);

    await search.fill(`teh otomatis ${suffix}`);
    await page.getByRole('button', { name: new RegExp(`^${teh}`, 'i') }).click();
    await expect(search).toHaveCount(1);
    await expect(page.getByText('Rp5.000').first()).toBeVisible();

    // Baris kosong di bawah diabaikan saat simpan.
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
    await expect(page.getByText(kopi.toUpperCase())).toBeVisible();
    await expect(page.getByText(teh.toUpperCase())).toBeVisible();
});

test('input transaksi terlewat: baris barang baru muncul sendiri', async ({ page }) => {
    const suffix = Date.now();
    const roti = `Roti Otomatis ${suffix}`;
    await createProduct(page, roti, '4000');

    await page.goto('/transactions/bulk');
    await expect(page.getByRole('button', { name: '+ Tambah barang' })).toHaveCount(0);

    await page.getByLabel('Barang baris 1').fill(`roti otomatis ${suffix}`);
    await expect(page.getByLabel('Barang baris 2')).toBeVisible();
    await page.getByRole('button', { name: new RegExp(roti, 'i') }).click();
    await expect(page.getByText('Ikut nota 1')).toBeVisible();
    await expect(page.getByText('1 nota, 1 baris')).toBeVisible();

    // Nota baru menggantikan baris kosong di bawah.
    await page.getByRole('button', { name: '+ Nota baru' }).click();
    await expect(page.getByLabel('Nota baris 2')).toHaveValue('2');
    await expect(page.getByText('Ikut nota 1')).toHaveCount(0);

    await page.getByRole('button', { name: 'Simpan semua' }).click();
    await page.waitForURL(/\/transactions$/);
    await expect(page.getByText('1 transaksi terlewat berhasil disimpan.')).toBeVisible();
});
```

## Kriteria selesai

- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua. Jumlah tes bertambah 10.
- [ ] `npm run test:e2e` lulus semua. Jumlah tes bertambah 2.
- [ ] Tidak ada tombol "+ Tambah barang" di form transaksi maupun input transaksi terlewat.
- [ ] Mengetik barang di baris paling bawah memunculkan satu baris kosong baru. Mengetik lagi tidak menambah baris kedua.
- [ ] Simpan tetap berhasil dengan baris kosong di bawah, dan baris kosong tidak ikut tersimpan.
- [ ] "+ Nota baru" tidak meninggalkan baris kosong yatim.
- [ ] Rapi di lebar 375px.
- [ ] `README.md` proyek sudah diperbarui.

Pada laporan selesai, tambahkan baris `Hasil npm run test:e2e: <jumlah lulus dan gagal, atau "tidak dijalankan" beserta alasannya>` di bawah `Hasil npm run build`.

## Jangan lakukan

- Jangan menghapus method `addRow`. Tes lama masih memanggilnya.
- Jangan menambah baris memakai JavaScript di browser. Semuanya lewat Livewire.
- Jangan menyimpan baris kosong ke database.
- Jangan menghapus tombol "+ Nota baru".
- Jangan mengubah tes lama selain yang disebut di langkah 5 dan 6.
- Jangan memasang paket apa pun.
