# Tugas 39: Draf Input Transaksi Terlewat

Baca dulu: `00-aturan-umum.md`
Prasyarat: tugas 01 sampai 38 selesai. Tugas ini memakai `BulkTransactionForm` dari tugas 30 dan helper baris kosong dari tugas 38.

## Tujuan

Mencatat banyak transaksi terlewat bisa makan waktu lama. Jika pemilik menutup halaman di tengah jalan, isian tabel hilang.

Setelah tugas ini, pemilik bisa menekan "Simpan draf". Isian tabel disimpan di database dan dimuat lagi otomatis saat halaman input transaksi terlewat dibuka.

| Hal | Aturan |
|---|---|
| Yang disimpan | Isian tabel apa adanya (nota, tanggal, pelanggan, jenis penjualan, status bayar, barang, jumlah, harga) dan pilihan "Status bayar bawaan". Hasil pencarian tidak disimpan |
| Jumlah draf | Hanya satu. "Simpan draf" menimpa draf lama |
| Cara menyimpan | Tombol "Simpan draf" di samping "Simpan semua". Tidak ada simpan otomatis |
| Tabel tanpa barang | "Simpan draf" ditolak dengan pesan "Belum ada barang untuk disimpan sebagai draf." |
| Saat halaman dibuka | Draf dimuat otomatis. Muncul kotak info "Draf tersimpan dd/mm/yyyy jj:mm. ..." dengan tombol "Buang draf" |
| Barang atau pelanggan berubah | Barang yang sudah tidak bisa dipilih (diarsipkan/dihapus) dikosongkan dan namanya dimasukkan ke kolom cari barang. Pelanggan yang sudah dihapus dikosongkan. Pemilik memilih ulang |
| "Simpan semua" berhasil semua | Draf dihapus |
| "Simpan semua" berhasil sebagian | Jika ada draf, draf diperbarui berisi nota yang belum tersimpan saja, agar nota yang sudah tersimpan tidak tersimpan dua kali saat draf dimuat lagi. Jika belum ada draf, tidak dibuat draf |
| "Buang draf" | Minta konfirmasi, lalu hapus draf dan kosongkan tabel |
| Bukan transaksi | Draf tidak membuat `Transaction`, tidak masuk laporan, dan tidak sama dengan transaksi berstatus `draft` (tugas 16) |

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 30, input transaksi terlewat | Isian hilang jika halaman ditutup | Bisa disimpan sebagai draf |
| 30, `mount()` | Membuat tabel kosong. Juga dipanggil ulang dari `removeRow` dan `save` untuk mengosongkan tabel | `mount()` memuat draf. Pengosongan tabel memakai method privat baru `startFresh()` agar draf tidak dimuat ulang di tengah jalan |
| 16, transaksi draf | Transaksi berstatus `draft` | Tidak berubah. Draf input terlewat adalah hal lain |
| 38, baris otomatis | Baris kosong di paling bawah | Baris kosong yang hanya ikut nota lain tidak disimpan di draf, lalu dipasang lagi saat draf dimuat |

Tidak ada tes lama yang diubah.

Tes e2e dijalankan seperti di tugas 11. Lihat bagian "Tentang tes e2e" di `11-alur-tambah-barang-dan-pelanggan.md`.

## Yang dibuat

- `database/migrations/2026_12_08_000005_create_bulk_transaction_drafts_table.php`
- `app/Models/BulkTransactionDraft.php`
- `tests/Feature/BulkTransactionDraftTest.php`
- `tests/e2e/draf-input-terlewat.spec.js`

## Yang diubah

- `app/Livewire/BulkTransactionForm.php`
- `resources/views/livewire/bulk-transaction-form.blade.php`
- `README.md` di akar proyek

## Langkah

### 1. Migrasi

Buat `database/migrations/2026_12_08_000005_create_bulk_transaction_drafts_table.php` dengan isi persis ini:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Tugas 39: isian tabel input transaksi terlewat bisa disimpan sebagai draf untuk dilanjutkan nanti.
 * Hanya ada satu draf (satu baris). Isian disimpan apa adanya sebagai JSON.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bulk_transaction_drafts', function (Blueprint $table) {
            $table->id();
            $table->json('rows');
            $table->string('default_payment_status', 20)->default('paid');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bulk_transaction_drafts');
    }
};
```

### 2. Model

Buat `app/Models/BulkTransactionDraft.php` dengan isi persis ini:

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * Draf isian tabel input transaksi terlewat (tugas 39). Hanya ada satu draf.
 * Ini bukan transaksi: tidak masuk laporan dan tidak membuat Transaction.
 */
#[Fillable(['rows', 'default_payment_status'])]
class BulkTransactionDraft extends Model
{
    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'rows' => 'array',
        ];
    }

    public static function current(): ?self
    {
        return self::query()->latest('id')->first();
    }

    /**
     * Ganti draf lama (jika ada) dengan isian baru.
     */
    public static function replaceWith(array $rows, string $defaultPaymentStatus): self
    {
        self::query()->delete();

        return self::create(['rows' => $rows, 'default_payment_status' => $defaultPaymentStatus]);
    }

    public static function discard(): void
    {
        self::query()->delete();
    }
}
```

### 3. Komponen input transaksi terlewat

Di `app/Livewire/BulkTransactionForm.php`, ganti:

```php
use App\Enums\TransactionStatus;
use App\Models\Customer;
```

dengan:

```php
use App\Enums\TransactionStatus;
use App\Models\BulkTransactionDraft;
use App\Models\Customer;
```

Ganti method `mount`:

```php
    public array $saved = [];

    public function mount(): void
    {
        $this->rows = [$this->newRow(['nota' => '1', 'date' => now()->subDay()->format('Y-m-d')])];
    }
```

dengan:

```php
    public array $saved = [];

    /**
     * Waktu draf terakhir disimpan atau dimuat ("d/m/Y H:i"), atau null jika tidak ada draf (tugas 39).
     */
    public ?string $draftSavedAt = null;

    /**
     * Kolom baris yang disimpan di draf. Hasil cari dan key tidak disimpan.
     */
    private const DRAFT_FIELDS = [
        'nota', 'date', 'customer_id', 'customer_label', 'customer_search', 'sale_type', 'payment_status',
        'product_search', 'product_id', 'name', 'unit', 'quantity', 'unit_price', 'reference_price',
    ];

    public function mount(): void
    {
        $draft = BulkTransactionDraft::current();

        if ($draft === null) {
            $this->startFresh();

            return;
        }

        $this->loadDraft($draft);
    }

    /**
     * Tabel kosong: satu baris nota 1 bertanggal kemarin.
     */
    private function startFresh(): void
    {
        $this->rows = [$this->newRow(['nota' => '1', 'date' => now()->subDay()->format('Y-m-d')])];
    }

    /**
     * Muat isian dari draf. Barang yang sudah tidak bisa dipilih dan pelanggan yang sudah dihapus
     * dikosongkan, agar dipilih ulang.
     */
    private function loadDraft(BulkTransactionDraft $draft): void
    {
        $this->defaultPaymentStatus = in_array($draft->default_payment_status, [PaymentStatus::Paid->value, PaymentStatus::Unpaid->value], true)
            ? $draft->default_payment_status
            : PaymentStatus::Paid->value;

        $productIds = Product::selectable()->whereIn('id', array_filter(array_column($draft->rows, 'product_id')))->pluck('id')->all();
        $customerIds = Customer::query()->whereIn('id', array_filter(array_column($draft->rows, 'customer_id')))->pluck('id')->all();

        $this->rows = array_map(function (array $stored) use ($productIds, $customerIds) {
            $row = $this->newRow(array_intersect_key($stored, array_flip(self::DRAFT_FIELDS)));

            if ($row['product_id'] !== null && ! in_array($row['product_id'], $productIds, true)) {
                $row = array_merge($row, ['product_search' => $row['name'], 'product_id' => null, 'name' => '', 'unit' => '', 'unit_price' => '', 'reference_price' => null]);
            }

            if ($row['customer_id'] !== null && ! in_array($row['customer_id'], $customerIds, true)) {
                $row = array_merge($row, ['customer_id' => null, 'customer_label' => '']);
            }

            return $row;
        }, $draft->rows);

        if ($this->rows === []) {
            $this->startFresh();
        }

        $this->ensureTrailingRow();
        $this->draftSavedAt = $draft->updated_at->format('d/m/Y H:i');
    }

    /**
     * Isian yang disimpan di draf: semua baris kecuali baris kosong yang hanya ikut nota lain.
     */
    private function draftRows(): array
    {
        $rows = [];

        foreach ($this->rows as $i => $row) {
            if (! self::isBlankRow($row) || $this->isHeader($i)) {
                $rows[] = array_intersect_key($row, array_flip(self::DRAFT_FIELDS));
            }
        }

        return $rows;
    }

    public function saveDraft(): void
    {
        $this->resetErrorBag();

        if ($this->filledRowCount() === 0) {
            $this->addError('rows', 'Belum ada barang untuk disimpan sebagai draf.');

            return;
        }

        $draft = BulkTransactionDraft::replaceWith($this->draftRows(), $this->defaultPaymentStatus);
        $this->draftSavedAt = $draft->updated_at->format('d/m/Y H:i');
    }

    public function discardDraft(): void
    {
        BulkTransactionDraft::discard();
        $this->resetErrorBag();
        $this->saved = [];
        $this->draftSavedAt = null;
        $this->defaultPaymentStatus = PaymentStatus::Paid->value;
        $this->startFresh();
    }
```

Di `removeRow`, ganti:

```php
        if ($this->rows === []) {
            $this->mount();
        }
```

dengan:

```php
        if ($this->rows === []) {
            $this->startFresh();
        }
```

Di `save`, ganti:

```php
            $this->mount();
            $this->addError('rows', 'Isi minimal satu barang.');
```

dengan:

```php
            $this->startFresh();
            $this->addError('rows', 'Isi minimal satu barang.');
```

Masih di `save`, ganti:

```php
        if ($failedKeys === []) {
            session()->flash('success', count($this->saved).' transaksi terlewat berhasil disimpan.');
```

dengan:

```php
        if ($failedKeys === []) {
            BulkTransactionDraft::discard();
            session()->flash('success', count($this->saved).' transaksi terlewat berhasil disimpan.');
```

Di akhir `save`, ganti:

```php
        $this->ensureTrailingRow();
        $this->addError('rows', 'Nota yang ditandai merah belum tersimpan. Perbaiki lalu tekan "Simpan semua" lagi.');
```

dengan:

```php
        $this->ensureTrailingRow();

        // Draf diperbarui berisi nota yang belum tersimpan saja, agar nota yang sudah tersimpan tidak tersimpan dua kali.
        if ($this->draftSavedAt !== null && $this->saved !== []) {
            $this->draftSavedAt = BulkTransactionDraft::replaceWith($this->draftRows(), $this->defaultPaymentStatus)->updated_at->format('d/m/Y H:i');
        }

        $this->addError('rows', 'Nota yang ditandai merah belum tersimpan. Perbaiki lalu tekan "Simpan semua" lagi.');
```

Setelah langkah ini, `$this->mount()` tidak boleh dipanggil lagi dari dalam komponen. Cek dengan mencari teks `$this->mount()` di file itu: hasilnya harus kosong.

### 4. View

Di `resources/views/livewire/bulk-transaction-form.blade.php`, ganti:

```blade
        @if (count($saved) > 0)
```

dengan:

```blade
        @if ($draftSavedAt !== null)
            <div class="alert alert-info d-flex flex-wrap justify-content-between align-items-center gap-2" data-draft-info>
                <span>Draf tersimpan {{ $draftSavedAt }}. Buka halaman ini lagi kapan saja untuk melanjutkan.</span>
                <button type="button" class="btn btn-outline-danger btn-sm" wire:click="discardDraft" wire:confirm="Buang draf? Semua isian tabel akan dikosongkan.">Buang draf</button>
            </div>
        @endif

        @if (count($saved) > 0)
```

Masih di view yang sama, ganti:

```blade
            <button type="submit" class="btn btn-primary w-100" wire:loading.attr="disabled">Simpan semua</button>
```

dengan:

```blade
            <div class="d-flex gap-2">
                <button type="button" class="btn btn-outline-secondary flex-fill" wire:click="saveDraft" wire:loading.attr="disabled">Simpan draf</button>
                <button type="submit" class="btn btn-primary flex-fill" wire:loading.attr="disabled">Simpan semua</button>
            </div>
```

### 5. README proyek

Perbarui `README.md` di akar proyek:

- Pada baris `Status`, ganti `Tugas 01 sampai 38` menjadi `Tugas 01 sampai 39`.
- Tepat di bawah butir **Input transaksi terlewat**, tambahkan butir:

```markdown
- **Draf input transaksi terlewat**: isian tabel input transaksi terlewat bisa disimpan sebagai draf ("Simpan draf") dan otomatis dimuat lagi saat halaman dibuka. Hanya ada satu draf. Draf terhapus setelah semua nota tersimpan, atau lewat "Buang draf"
```

Bagian lain README tidak diubah.

## Tes yang wajib ada

Buat `tests/Feature/BulkTransactionDraftTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Enums\ProductStatus;
use App\Livewire\BulkTransactionForm;
use App\Models\BulkTransactionDraft;
use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\Transaction;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use Tests\TestCase;

class BulkTransactionDraftTest extends TestCase
{
    use RefreshDatabase;

    private Product $gula;

    private Product $kopi;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow(Carbon::parse('2026-12-05 09:30:00'));
        $this->actingAs(User::factory()->create());

        $this->gula = Product::factory()->create(['name' => 'GULA', 'unit' => 'kg']);
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 18000, 'effective_from' => now()->subDays(30)]);
        $this->kopi = Product::factory()->create(['name' => 'KOPI', 'unit' => 'pcs']);
        ProductPrice::factory()->for($this->kopi)->create(['sell_price' => 2000, 'effective_from' => now()->subDays(30)]);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_save_draft_stores_rows_and_reopening_loads_them(): void
    {
        $sari = Customer::factory()->create(['name' => 'BU SARI', 'address' => null, 'sale_type' => 'wholesale']);

        Livewire::test(BulkTransactionForm::class)
            ->set('defaultPaymentStatus', 'unpaid')
            ->set('rows.0.date', '2026-11-30')
            ->call('selectCustomer', 0, $sari->id)
            ->call('selectProduct', 0, $this->gula->id)
            ->set('rows.0.quantity', '2,5')
            ->set('rows.0.unit_price', '17.500')
            ->set('rows.1.product_search', 'kop')
            ->call('saveDraft')
            ->assertHasNoErrors()
            ->assertSet('draftSavedAt', '05/12/2026 09:30')
            ->assertSee('Draf tersimpan 05/12/2026 09:30');

        $this->assertSame(1, BulkTransactionDraft::count());
        $this->assertSame(0, Transaction::count(), 'Draf tidak membuat transaksi.');

        Livewire::test(BulkTransactionForm::class)
            ->assertSet('draftSavedAt', '05/12/2026 09:30')
            ->assertSet('defaultPaymentStatus', 'unpaid')
            ->assertSet('rows.0.date', '2026-11-30')
            ->assertSet('rows.0.customer_id', $sari->id)
            ->assertSet('rows.0.customer_label', 'BU SARI')
            ->assertSet('rows.0.sale_type', 'wholesale')
            ->assertSet('rows.0.payment_status', 'unpaid')
            ->assertSet('rows.0.product_id', $this->gula->id)
            ->assertSet('rows.0.quantity', '2,5')
            ->assertSet('rows.0.unit_price', '17.500')
            ->assertSet('rows.1.product_search', 'kop')
            ->assertSet('rows.2.product_search', '')
            ->assertCount('rows', 3);
    }

    public function test_saving_draft_again_replaces_the_old_one(): void
    {
        $component = Livewire::test(BulkTransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->call('saveDraft');

        $component->call('selectProduct', 1, $this->kopi->id)->call('saveDraft');

        $this->assertSame(1, BulkTransactionDraft::count());
        $this->assertCount(2, BulkTransactionDraft::sole()->rows, 'Baris kosong paling bawah tidak ikut disimpan.');
    }

    public function test_empty_table_cannot_be_saved_as_draft(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->call('saveDraft')
            ->assertHasErrors(['rows' => 'Belum ada barang untuk disimpan sebagai draf.']);

        $this->assertSame(0, BulkTransactionDraft::count());
    }

    public function test_discard_draft_empties_table(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->call('saveDraft')
            ->call('discardDraft')
            ->assertSet('draftSavedAt', null)
            ->assertCount('rows', 1)
            ->assertSet('rows.0.product_id', null)
            ->assertSet('rows.0.date', '2026-12-04')
            ->assertDontSee('Buang draf');

        $this->assertSame(0, BulkTransactionDraft::count());
    }

    public function test_successful_save_deletes_draft(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->call('saveDraft')
            ->call('save')
            ->assertHasNoErrors()
            ->assertRedirect(route('transactions.index'));

        $this->assertSame(1, Transaction::count());
        $this->assertSame(0, BulkTransactionDraft::count());
    }

    public function test_partial_save_keeps_only_failed_notas_in_draft(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->call('addNota')
            ->call('selectProduct', 1, $this->kopi->id)
            ->set('rows.1.quantity', '1,5')
            ->call('saveDraft')
            ->call('save')
            ->assertHasErrors('rows.0.quantity');

        $this->assertSame(1, Transaction::count());
        $rows = BulkTransactionDraft::sole()->rows;
        $this->assertCount(1, $rows);
        $this->assertSame($this->kopi->id, $rows[0]['product_id']);
    }

    public function test_failed_save_without_draft_does_not_create_draft(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->call('selectProduct', 0, $this->kopi->id)
            ->call('addNota')
            ->call('selectProduct', 1, $this->kopi->id)
            ->set('rows.1.quantity', '1,5')
            ->call('save')
            ->assertHasErrors('rows.0.quantity');

        $this->assertSame(0, BulkTransactionDraft::count());
    }

    public function test_draft_with_inactive_product_or_deleted_customer_asks_to_choose_again(): void
    {
        $sari = Customer::factory()->create(['name' => 'BU SARI']);

        Livewire::test(BulkTransactionForm::class)
            ->call('selectCustomer', 0, $sari->id)
            ->call('selectProduct', 0, $this->gula->id)
            ->call('saveDraft');

        $this->gula->update(['status' => ProductStatus::Inactive]);
        $sari->delete();

        Livewire::test(BulkTransactionForm::class)
            ->assertSet('rows.0.product_id', null)
            ->assertSet('rows.0.product_search', 'GULA')
            ->assertSet('rows.0.customer_id', null);
    }

    public function test_page_shows_draft_buttons(): void
    {
        $this->get('/transactions/bulk')->assertOk()->assertSee('Simpan draf')->assertDontSee('Buang draf');

        BulkTransactionDraft::replaceWith([['nota' => '1', 'date' => '2026-12-01', 'product_id' => $this->gula->id, 'name' => 'GULA', 'unit' => 'kg', 'quantity' => '1', 'unit_price' => '18.000']], 'paid');

        $this->get('/transactions/bulk')->assertOk()->assertSee('Draf tersimpan')->assertSee('Buang draf')->assertSee('GULA');
    }
}
```

Buat `tests/e2e/draf-input-terlewat.spec.js` dengan isi persis ini:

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

test('input transaksi terlewat: simpan draf, lanjutkan, lalu simpan semua', async ({ page }) => {
    const suffix = Date.now();
    const susu = `Susu Draf ${suffix}`;
    await createProduct(page, susu, '6000');

    await page.goto('/transactions/bulk');
    await page.getByLabel('Barang baris 1').fill(`susu draf ${suffix}`);
    await page.getByRole('button', { name: new RegExp(susu, 'i') }).click();
    await page.getByLabel('Jumlah baris 1').fill('3');
    await page.getByLabel('Jumlah baris 1').blur();
    await expect(page.getByText('Rp18.000').first()).toBeVisible();

    await page.getByRole('button', { name: 'Simpan draf' }).click();
    await expect(page.getByText(/Draf tersimpan/)).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    // Buka lagi: isian kembali.
    await page.goto('/transactions');
    await page.goto('/transactions/bulk');
    await expect(page.getByText(/Draf tersimpan/)).toBeVisible();
    await expect(page.getByText(susu.toUpperCase())).toBeVisible();
    await expect(page.getByLabel('Jumlah baris 1')).toHaveValue('3');

    await page.getByRole('button', { name: 'Simpan semua' }).click();
    await page.waitForURL(/\/transactions$/);
    await expect(page.getByText('1 transaksi terlewat berhasil disimpan.')).toBeVisible();

    // Setelah tersimpan, draf hilang.
    await page.goto('/transactions/bulk');
    await expect(page.getByText(/Draf tersimpan/)).toHaveCount(0);
    await expect(page.getByLabel('Barang baris 1')).toHaveValue('');
});

test('input transaksi terlewat: buang draf mengosongkan tabel', async ({ page }) => {
    const suffix = Date.now();
    const teh = `Teh Draf ${suffix}`;
    await createProduct(page, teh, '3000');

    await page.goto('/transactions/bulk');
    await page.getByLabel('Barang baris 1').fill(`teh draf ${suffix}`);
    await page.getByRole('button', { name: new RegExp(teh, 'i') }).click();
    await page.getByRole('button', { name: 'Simpan draf' }).click();
    await expect(page.getByText(/Draf tersimpan/)).toBeVisible();

    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Buang draf' }).click();
    await expect(page.getByText(/Draf tersimpan/)).toHaveCount(0);
    await expect(page.getByLabel('Barang baris 1')).toHaveValue('');

    await page.reload();
    await expect(page.getByText(/Draf tersimpan/)).toHaveCount(0);
});
```

## Kriteria selesai

- [ ] `php artisan migrate` berhasil, dan `php artisan migrate:rollback --step=1` lalu `php artisan migrate` juga berhasil.
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua. Jumlah tes bertambah 9.
- [ ] `npm run test:e2e` lulus semua. Jumlah tes bertambah 2.
- [ ] "Simpan draf" lalu buka ulang halaman: isian tabel kembali, dengan kotak info "Draf tersimpan".
- [ ] "Simpan semua" yang berhasil semua menghapus draf.
- [ ] "Buang draf" menghapus draf dan mengosongkan tabel.
- [ ] Draf tidak muncul di daftar transaksi maupun laporan.
- [ ] Rapi di lebar 375px (dua tombol berdampingan di bagian bawah).
- [ ] `README.md` proyek sudah diperbarui.

Pada laporan selesai, tambahkan baris `Hasil npm run test:e2e: <jumlah lulus dan gagal, atau "tidak dijalankan" beserta alasannya>` di bawah `Hasil npm run build`.

## Jangan lakukan

- Jangan menyimpan draf ke tabel `transactions` atau memakai status `draft` dari tugas 16.
- Jangan menyimpan draf di `localStorage`, sesi, atau cookie. Draf disimpan di database.
- Jangan menyimpan draf otomatis setiap kali mengetik.
- Jangan membuat lebih dari satu draf.
- Jangan memanggil `$this->mount()` dari dalam komponen untuk mengosongkan tabel. Pakai `startFresh()`.
- Jangan memasang paket apa pun.
- Jangan menghapus atau melemahkan tes.
