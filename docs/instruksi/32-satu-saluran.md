# Tugas 32: Satu Pintu Pemesanan (Hapus Saluran WhatsApp dan Telepon)

Baca dulu: `00-aturan-umum.md`
Prasyarat: tugas 01 sampai 31 selesai.

## Tujuan

Sekarang setiap transaksi punya pilihan "Saluran": Toko, WhatsApp, atau Telepon. Pemilik memutuskan semua pemesanan lewat satu pintu, jadi pilihan itu tidak berguna lagi dan hanya menambah satu kolom yang harus diisi.

Setelah tugas ini, pilihan saluran hilang dari semua layar. Kolom `transactions.channel` tetap ada di database dan selalu berisi `store`.

| Hal | Aturan |
|---|---|
| Enum `Channel` | Tinggal satu nilai: `Store` (`store`, label "Toko"). `Whatsapp` dan `Phone` dihapus |
| Data lama | Migrasi baru mengubah semua transaksi yang `channel`-nya bukan `store` menjadi `store`. Tidak bisa dikembalikan |
| Kolom `transactions.channel` | Tetap ada, tidak dihapus. `TransactionService::create` selalu mengisinya `Channel::Store` |
| Isian `channel` dari form | Tidak dibaca dan tidak divalidasi lagi. Jika masih dikirim (misalnya oleh tes lama), diabaikan |
| `TransactionService::update` | Tidak mengubah `channel` |
| Form transaksi | Pilihan "Saluran" dihapus. "Status bayar" menjadi selebar penuh (tugas 34 nanti mengisi tempat yang kosong) |
| Input transaksi terlewat | "Saluran bawaan" di atas tabel dan pilihan saluran per nota dihapus |
| Detail transaksi | Baris "Saluran" dihapus |
| Laporan harian | Kartu "Per saluran" dihapus. Kunci `by_channel` hilang dari hasil `DailyReportService::forDate` |

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 02, `app/Enums/Channel.php` | Tiga nilai | Satu nilai `Store` |
| 06, `TransactionService` | `channel` wajib diisi dan divalidasi | Tidak divalidasi, selalu `store` |
| 07, form transaksi | Ada pilihan "Saluran" | Tidak ada |
| 09, laporan harian | Kartu "Per saluran" dan kunci `by_channel` | Tidak ada |
| 30, input transaksi terlewat | "Saluran bawaan" dan saluran per nota | Tidak ada |
| Tes `DailyReportTest`, `TransactionFormTest`, `BulkTransactionTest` | Memeriksa saluran | Baris yang memeriksa saluran dihapus (langkah 9) |

Mengubah tiga tes lama itu adalah pengecualian yang diizinkan, karena saluran memang dihapus. Tes lain yang masih mengirim `'channel' => 'store'` atau `'channel' => 'whatsapp'` ke `TransactionService` JANGAN diubah: isian itu sekarang diabaikan dan tesnya tetap lulus.

Tes e2e dijalankan seperti di tugas 11. Lihat bagian "Tentang tes e2e" di `11-alur-tambah-barang-dan-pelanggan.md`.

## Yang dibuat

- `database/migrations/2026_12_08_000001_merge_channels_into_store.php`
- `tests/Feature/SingleChannelTest.php`
- `tests/e2e/satu-saluran.spec.js`

## Yang diubah

- `app/Enums/Channel.php`
- `app/Services/TransactionService.php`
- `app/Services/DailyReportService.php`
- `app/Livewire/TransactionForm.php`
- `app/Livewire/BulkTransactionForm.php`
- `resources/views/livewire/transaction-form.blade.php`
- `resources/views/livewire/bulk-transaction-form.blade.php`
- `resources/views/transactions/show.blade.php`
- `resources/views/reports/daily.blade.php`
- `tests/Feature/DailyReportTest.php`, `tests/Feature/TransactionFormTest.php`, `tests/Feature/BulkTransactionTest.php` (hanya baris yang disebut di langkah 9)
- `README.md` di akar proyek

## Langkah

### 1. Enum

Ganti seluruh isi `app/Enums/Channel.php` dengan:

```php
<?php

namespace App\Enums;

/**
 * Sejak tugas 32 semua pemesanan lewat satu pintu. Hanya ada satu saluran, "Toko".
 * Kolom transactions.channel tetap ada dan selalu berisi 'store'.
 */
enum Channel: string
{
    case Store = 'store';

    public function label(): string
    {
        return match ($this) {
            self::Store => 'Toko',
        };
    }
}
```

### 2. Migrasi

Buat `database/migrations/2026_12_08_000001_merge_channels_into_store.php`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Tugas 32: saluran WhatsApp dan Telepon dihapus. Transaksi lama dipindah ke saluran Toko.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::table('transactions')->where('channel', '!=', 'store')->update(['channel' => 'store']);
    }

    /**
     * Tidak bisa dikembalikan: saluran asli tidak disimpan.
     */
    public function down(): void
    {
        //
    }
};
```

Jangan mengubah migrasi `create_transactions_table`.

### 3. TransactionService

Di `app/Services/TransactionService.php`, di method `create`, ganti:

```php
                'customer_id' => $this->resolveCustomerId($data['customer'] ?? null),
                'channel' => $data['channel'],
                'input_source' => $inputSource,
```

dengan:

```php
                'customer_id' => $this->resolveCustomerId($data['customer'] ?? null),
                'channel' => Channel::Store,
                'input_source' => $inputSource,
```

Di method `update`, hapus baris ini (yang berada tepat di atas `'status' => $status,`):

```php
                'channel' => $data['channel'],
                'status' => $status,
```

sehingga menjadi:

```php
                'status' => $status,
```

Di method `validate`, hapus baris aturan ini:

```php
            'channel' => ['required', Rule::enum(Channel::class)],
```

`use App\Enums\Channel;` tetap ada karena masih dipakai di `create`.

### 4. DailyReportService

Di `app/Services/DailyReportService.php`:

- Hapus `use App\Enums\Channel;`.
- Hapus seluruh blok `$byChannel = collect(Channel::cases())->map(...)->all();` beserta baris kosong sesudahnya.
- Hapus baris `'by_channel' => $byChannel,` dari array yang dikembalikan.

### 5. Form transaksi

Di `app/Livewire/TransactionForm.php`, hapus lima hal ini:

- `use App\Enums\Channel;`
- properti `public string $channel = 'store';` beserta baris kosong sesudahnya
- di `fillFromTransaction`: `$this->channel = $transaction->channel->value;`
- di `persist`, dari array `$data`: `'channel' => $this->channel,`
- di `render`: `'channels' => Channel::cases(),`

Di `resources/views/livewire/transaction-form.blade.php`, ganti:

```blade
                <div class="row g-2">
                    <div class="col-6">
                        <label for="channel" class="form-label">Saluran</label>
                        <select id="channel" class="form-select" wire:model="channel">
                            @foreach ($channels as $option)
                                <option value="{{ $option->value }}">{{ $option->label() }}</option>
                            @endforeach
                        </select>
                    </div>
                    <div class="col-6">
                        <label for="paymentStatus" class="form-label">Status bayar</label>
```

dengan:

```blade
                <div class="row g-2">
                    <div class="col-12">
                        <label for="paymentStatus" class="form-label">Status bayar</label>
```

### 6. Input transaksi terlewat

Di `app/Livewire/BulkTransactionForm.php`:

Ganti komentar kelas:

```php
 * Baris pertama dari setiap nomor nota adalah "baris kepala": tanggal, pelanggan, saluran, dan
 * status bayar nota diambil dari baris itu. Baris lain dengan nomor nota yang sama ikut nota tersebut.
```

dengan:

```php
 * Baris pertama dari setiap nomor nota adalah "baris kepala": tanggal, pelanggan, dan status bayar
 * nota diambil dari baris itu. Baris lain dengan nomor nota yang sama ikut nota tersebut.
```

Hapus hal-hal ini:

- `use App\Enums\Channel;`
- properti `public string $defaultChannel = 'store';` beserta baris kosong sesudahnya
- di `newRow`: `'channel' => $this->defaultChannel,`
- di `headerValues`: `'channel' => $row['channel'],`
- di `saveNota`, dari array `$data`: `'channel' => $header['channel'],`
- di `errorTarget`: `$field === 'channel' => [$headerKey, 'channel'],`
- di `render`: `'channels' => Channel::cases(),`

Di komentar `headerValues`, ganti `(tanggal, pelanggan, saluran, status bayar)` menjadi `(tanggal, pelanggan, status bayar)`.

Ganti:

```php
    /**
     * Bawaan saluran dan status bayar ikut mengubah nota yang masih memakai bawaan lama.
     */
    public function updatingDefaultChannel($value): void
    {
        foreach ($this->rows as $i => $row) {
            if ($row['channel'] === $this->defaultChannel) {
                $this->rows[$i]['channel'] = $value;
            }
        }
    }

    public function updatingDefaultPaymentStatus($value): void
```

dengan:

```php
    /**
     * Bawaan status bayar ikut mengubah nota yang masih memakai bawaan lama.
     */
    public function updatingDefaultPaymentStatus($value): void
```

Di `resources/views/livewire/bulk-transaction-form.blade.php`, ganti:

```blade
                <p class="small text-muted mb-2">Satu baris untuk satu barang. Baris dengan nomor nota yang sama menjadi satu transaksi. Tanggal, pelanggan, saluran, dan status bayar diisi di baris pertama nota.</p>
                <div class="row g-2">
                    <div class="col-6 col-lg-3">
                        <label for="defaultChannel" class="form-label small mb-0">Saluran bawaan</label>
                        <select id="defaultChannel" class="form-select form-select-sm" wire:model.live="defaultChannel">
                            @foreach ($channels as $option)
                                <option value="{{ $option->value }}">{{ $option->label() }}</option>
                            @endforeach
                        </select>
                    </div>
                    <div class="col-6 col-lg-3">
```

dengan:

```blade
                <p class="small text-muted mb-2">Satu baris untuk satu barang. Baris dengan nomor nota yang sama menjadi satu transaksi. Tanggal, pelanggan, dan status bayar diisi di baris pertama nota.</p>
                <div class="row g-2">
                    <div class="col-6 col-lg-3">
```

Lalu ganti:

```blade
                            <div class="row g-1 mt-1">
                                <div class="col-6">
                                    <select class="form-select form-select-sm @error("rows.$i.channel") is-invalid @enderror" aria-label="Saluran baris {{ $n }}" wire:model="rows.{{ $i }}.channel">
                                        @foreach ($channels as $option)
                                            <option value="{{ $option->value }}">{{ $option->label() }}</option>
                                        @endforeach
                                    </select>
                                </div>
                                <div class="col-6">
                                    <select
```

dengan:

```blade
                            <div class="row g-1 mt-1">
                                <div class="col-12">
                                    <select
```

Sisa baris `<select ... aria-label="Status bayar baris {{ $n }}" ...>` tidak berubah.

### 7. Detail transaksi

Di `resources/views/transactions/show.blade.php`, hapus baris:

```blade
                <dt class="col-5">Saluran</dt><dd class="col-7">{{ $transaction->channel->label() }}</dd>
```

### 8. Laporan harian

Di `resources/views/reports/daily.blade.php`, hapus seluruh kartu "Per saluran" beserta baris kosong sesudahnya:

```blade
    <div class="card mb-3">
        <div class="card-body">
            <h2 class="h6">Per saluran</h2>
            <ul class="list-group list-group-flush">
                @foreach ($report['by_channel'] as $row)
                    <li class="list-group-item d-flex justify-content-between px-0">
                        <span>{{ $row['channel']->label() }} <small class="text-muted">({{ $row['count'] }} transaksi)</small></span>
                        <span>{{ \App\Support\Format::rupiah($row['revenue']) }}</span>
                    </li>
                @endforeach
            </ul>
        </div>
    </div>
```

### 9. Tes lama

Di `tests/Feature/DailyReportTest.php`, method `test_report_numbers_for_date`, ganti:

```php
        $channels = collect($r['by_channel'])->keyBy(fn ($row) => $row['channel']->value);
        $this->assertSame([1, 230000], [$channels['store']['count'], $channels['store']['revenue']]);
        $this->assertSame([1, 136000], [$channels['whatsapp']['count'], $channels['whatsapp']['revenue']]);
        $this->assertSame([0, 0], [$channels['phone']['count'], $channels['phone']['revenue']]);
```

dengan:

```php
        $this->assertArrayNotHasKey('by_channel', $r);
```

Di `tests/Feature/TransactionFormTest.php`, method `test_edit_mode_loads_transaction_into_form`, hapus baris:

```php
            ->assertSet('channel', 'whatsapp')
```

Di `tests/Feature/BulkTransactionTest.php`, method `test_new_form_has_one_row_dated_yesterday`, hapus baris:

```php
            ->assertSet('rows.0.channel', 'store')
```

Di file yang sama, method `test_changing_default_payment_status_updates_untouched_notas`, ganti:

```php
            ->assertSet('rows.0.payment_status', 'unpaid')
            ->set('defaultChannel', 'whatsapp')
            ->assertSet('rows.0.channel', 'whatsapp')
            ->assertSet('rows.1.channel', 'whatsapp')
            ->call('addNota')
            ->assertSet('rows.2.payment_status', 'unpaid')
            ->assertSet('rows.2.channel', 'whatsapp');
```

dengan:

```php
            ->assertSet('rows.0.payment_status', 'unpaid')
            ->call('addNota')
            ->assertSet('rows.2.payment_status', 'unpaid');
```

Jangan mengubah baris lain di ketiga file itu.

### 10. README proyek

Perbarui `README.md` di akar proyek:

- Pada baris `Status`, ganti `Tugas 01 sampai 31` menjadi `Tugas 01 sampai 32`.
- Di bagian "Fitur tahap 1", ganti butir:

  ```
  - **Beranda dan laporan harian**: omzet, jumlah transaksi, rata-rata nota, piutang, rekap per saluran, dan barang terlaris. Hanya transaksi yang dikonfirmasi yang dihitung
  ```

  dengan dua butir ini:

  ```
  - **Satu pintu pemesanan**: semua transaksi tercatat lewat satu saluran (Toko). Pilihan saluran WhatsApp dan Telepon sudah dihapus, dan transaksi lama ikut dipindah ke Toko
  - **Beranda dan laporan harian**: omzet, jumlah transaksi, rata-rata nota, piutang, dan barang terlaris. Hanya transaksi yang dikonfirmasi yang dihitung
  ```

Bagian lain README tidak diubah.

## Tes yang wajib ada

Buat `tests/Feature/SingleChannelTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Enums\Channel;
use App\Livewire\BulkTransactionForm;
use App\Livewire\TransactionForm;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\Transaction;
use App\Models\User;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;
use Tests\TestCase;

class SingleChannelTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    private function make(array $extra = []): Transaction
    {
        $product = Product::factory()->create(['name' => 'GULA '.uniqid(), 'unit' => 'kg']);
        ProductPrice::factory()->for($product)->create(['sell_price' => 18000, 'effective_from' => now()->subDay()]);

        return app(TransactionService::class)->create(array_merge([
            'transacted_at' => now()->subHour()->format('Y-m-d H:i'),
            'payment_status' => 'unpaid',
            'customer' => null,
            'items' => [['product_id' => $product->id, 'quantity' => 1, 'unit_price' => 18000]],
        ], $extra));
    }

    public function test_channel_enum_has_only_store(): void
    {
        $this->assertSame([Channel::Store], Channel::cases());
        $this->assertSame('Toko', Channel::Store->label());
    }

    public function test_service_saves_store_without_channel_and_ignores_old_values(): void
    {
        $this->assertSame(Channel::Store, $this->make()->channel);
        $this->assertSame(Channel::Store, $this->make(['channel' => 'whatsapp'])->channel);
    }

    public function test_update_keeps_store(): void
    {
        $transaction = $this->make();
        $item = $transaction->items->first();

        $updated = app(TransactionService::class)->update($transaction, [
            'transacted_at' => $transaction->transacted_at->format('Y-m-d H:i'),
            'channel' => 'phone',
            'payment_status' => 'unpaid',
            'customer' => null,
            'items' => [['product_id' => $item->product_id, 'quantity' => 2, 'unit_price' => 18000]],
        ], $transaction->status);

        $this->assertSame('store', DB::table('transactions')->where('id', $updated->id)->value('channel'));
    }

    public function test_migration_moves_old_channels_to_store(): void
    {
        $transaction = $this->make();
        DB::table('transactions')->where('id', $transaction->id)->update(['channel' => 'whatsapp']);

        $migration = require database_path('migrations/2026_12_08_000001_merge_channels_into_store.php');
        $migration->up();

        $this->assertSame('store', DB::table('transactions')->where('id', $transaction->id)->value('channel'));
    }

    public function test_pages_do_not_show_channel(): void
    {
        $transaction = $this->make();

        Livewire::test(TransactionForm::class)->assertDontSee('Saluran');
        Livewire::test(BulkTransactionForm::class)->assertDontSee('Saluran');
        $this->get('/transactions/'.$transaction->id)->assertOk()->assertDontSee('Saluran');
        $this->get('/reports/daily')->assertOk()->assertDontSee('Per saluran');
    }
}
```

Buat `tests/e2e/satu-saluran.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

test('satu saluran: tidak ada pilihan saluran di form, detail, dan laporan', async ({ page }) => {
    const name = `Satu Pintu ${Date.now()}`;

    await page.goto('/transactions/create');
    await expect(page.getByLabel('Status bayar')).toBeVisible();
    await expect(page.getByText('Saluran')).toHaveCount(0);

    await page.getByPlaceholder('Ketik nama barang').fill(name);
    await page.getByRole('button', { name: `+ Tambah "${name}" sebagai barang baru` }).click();
    await page.getByLabel('Harga jual').fill('5000');
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
    await expect(page.getByText('Saluran')).toHaveCount(0);

    await page.goto('/transactions/bulk');
    await expect(page.getByText('Saluran')).toHaveCount(0);

    await page.goto('/reports/daily');
    await expect(page.getByText('Per saluran')).toHaveCount(0);
});
```

## Kriteria selesai

- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua. Jumlah tes bertambah 5.
- [ ] `npm run test:e2e` lulus semua. Jumlah tes bertambah 1.
- [ ] `grep -rn "whatsapp\|Whatsapp\|Telepon" app resources` tidak menemukan apa pun.
- [ ] Form transaksi, input transaksi terlewat, detail transaksi, dan laporan harian tidak menampilkan kata "Saluran".
- [ ] Transaksi lama yang tercatat WhatsApp atau Telepon sudah menjadi Toko setelah `php artisan migrate`.
- [ ] `README.md` proyek sudah diperbarui.

Pada laporan selesai, tambahkan baris `Hasil npm run test:e2e: <jumlah lulus dan gagal, atau "tidak dijalankan" beserta alasannya>` di bawah `Hasil npm run build`.

## Jangan lakukan

- Jangan menghapus kolom `transactions.channel` dan jangan mengubah migrasi lama.
- Jangan menghapus enum `Channel` atau cast `channel` di model `Transaction`.
- Jangan mengubah tes lain yang masih mengirim `'channel' => ...` ke `TransactionService`.
- Jangan menambah pilihan pengganti (misalnya "Sumber pesanan").
- Jangan memasang paket apa pun.
- Jangan menghapus atau melemahkan tes selain perubahan di langkah 9.
