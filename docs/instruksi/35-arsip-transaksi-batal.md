# Tugas 35: Arsip Transaksi yang Dibatalkan

Baca dulu: `00-aturan-umum.md`
Prasyarat: tugas 01 sampai 34 selesai.

## Tujuan

Transaksi yang dibatalkan tidak boleh dihapus (aturan bisnis), jadi lama-lama daftar transaksi penuh dengan transaksi batal yang tidak perlu dilihat lagi.

Setelah tugas ini, transaksi yang dibatalkan bisa dipindah ke arsip. Transaksi di arsip tidak tampil di daftar transaksi, kecuali pemilik memilih status "Arsip". Arsip bisa dikeluarkan lagi.

| Hal | Aturan |
|---|---|
| Kolom baru | `transactions.archived_at` (dateTime, boleh kosong, diberi indeks). Kosong = tidak diarsipkan |
| Siapa yang bisa diarsipkan | Hanya transaksi `cancelled` yang belum diarsipkan. Selain itu ditolak dengan `ValidationException` pada kunci `status` |
| Keluarkan dari arsip | Hanya transaksi yang sedang diarsipkan. Statusnya tetap Dibatalkan |
| Rute baru | `POST /transactions/{transaction}/archive` (`transactions.archive`) dan `POST /transactions/{transaction}/unarchive` (`transactions.unarchive`) |
| Sesudah arsipkan | Kembali ke daftar transaksi dengan pesan "Transaksi <nomor> dipindah ke arsip." |
| Sesudah keluarkan | Kembali ke detail transaksi dengan pesan "Transaksi dikeluarkan dari arsip." |
| Daftar transaksi | Bawaan (semua status dan setiap status biasa) tidak menampilkan arsip. Pilihan status baru "Arsip" (`?status=archived`) hanya menampilkan arsip. Transaksi arsip diberi badge "Arsip" (`text-bg-dark`) |
| Detail transaksi dibatalkan | Tombol "Arsipkan" dengan keterangan kecil. Jika sudah diarsipkan: pesan "Diarsipkan pada <tanggal>..." dan tombol "Keluarkan dari arsip" |
| Laporan harian | `cancelled_count` ("N transaksi dibatalkan") tidak menghitung arsip |
| Detail pelanggan | Daftar transaksi pelanggan tidak menampilkan arsip |
| Data | Arsip hanya menyembunyikan. Tidak ada yang dihapus |

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 08, daftar transaksi | Semua transaksi tampil | Arsip disembunyikan kecuali status "Arsip" |
| 08, detail transaksi dibatalkan | Tidak ada tombol | Tombol "Arsipkan" / "Keluarkan dari arsip" |
| 09, laporan | Menghitung semua transaksi batal pada tanggal itu | Arsip tidak dihitung |
| 06, `TransactionService` | Batal, ubah status bayar | Ditambah `archive` dan `unarchive` |

Tidak ada tes lama yang diubah.

Tes e2e dijalankan seperti di tugas 11. Lihat bagian "Tentang tes e2e" di `11-alur-tambah-barang-dan-pelanggan.md`.

## Yang dibuat

- `database/migrations/2026_12_08_000004_add_archived_at_to_transactions_table.php`
- `tests/Feature/TransactionArchiveTest.php`
- `tests/e2e/arsip-transaksi.spec.js`

## Yang diubah

- `app/Models/Transaction.php`
- `app/Services/TransactionService.php`
- `app/Services/DailyReportService.php`
- `app/Http/Controllers/TransactionController.php`
- `app/Http/Controllers/CustomerController.php`
- `routes/web.php`
- `resources/views/transactions/index.blade.php`
- `resources/views/transactions/show.blade.php`
- `README.md` di akar proyek

## Langkah

### 1. Migrasi

Buat `database/migrations/2026_12_08_000004_add_archived_at_to_transactions_table.php`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Tugas 35: transaksi dibatalkan bisa dipindah ke arsip agar tidak tampil di daftar transaksi.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dateTime('archived_at')->nullable()->index();
        });
    }

    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dropIndex(['archived_at']);
            $table->dropColumn('archived_at');
        });
    }
};
```

### 2. Model

Di `app/Models/Transaction.php`, ganti:

```php
'cancelled_at', 'cancel_reason', 'sale_type'])]
```

dengan:

```php
'cancelled_at', 'cancel_reason', 'sale_type', 'archived_at'])]
```

Ganti:

```php
            'cancelled_at' => 'datetime',
```

dengan:

```php
            'cancelled_at' => 'datetime',
            'archived_at' => 'datetime',
```

Ganti:

```php
    public function scopeConfirmed(Builder $query): void
```

dengan:

```php
    /**
     * Transaksi dibatalkan yang dipindah ke arsip (tugas 35).
     */
    public function isArchived(): bool
    {
        return $this->archived_at !== null;
    }

    public function scopeNotArchived(Builder $query): void
    {
        $query->whereNull('archived_at');
    }

    public function scopeConfirmed(Builder $query): void
```

### 3. TransactionService

Di `app/Services/TransactionService.php`, tambahkan dua method ini tepat di atas method `updatePaymentStatus`:

```php
    /**
     * Pindahkan transaksi dibatalkan ke arsip. Hanya transaksi dibatalkan yang belum diarsipkan (tugas 35).
     */
    public function archive(Transaction $transaction): Transaction
    {
        if ($transaction->status !== TransactionStatus::Cancelled) {
            throw ValidationException::withMessages(['status' => 'Hanya transaksi yang dibatalkan yang bisa diarsipkan.']);
        }

        if ($transaction->isArchived()) {
            throw ValidationException::withMessages(['status' => 'Transaksi ini sudah ada di arsip.']);
        }

        $transaction->update(['archived_at' => now()]);

        return $transaction;
    }

    public function unarchive(Transaction $transaction): Transaction
    {
        if (! $transaction->isArchived()) {
            throw ValidationException::withMessages(['status' => 'Transaksi ini tidak ada di arsip.']);
        }

        $transaction->update(['archived_at' => null]);

        return $transaction;
    }
```

### 4. Rute dan controller

Di `routes/web.php`, ganti:

```php
    Route::post('/transactions/{transaction}/cancel', [TransactionController::class, 'cancel'])->name('transactions.cancel');
```

dengan:

```php
    Route::post('/transactions/{transaction}/cancel', [TransactionController::class, 'cancel'])->name('transactions.cancel');
    Route::post('/transactions/{transaction}/archive', [TransactionController::class, 'archive'])->name('transactions.archive');
    Route::post('/transactions/{transaction}/unarchive', [TransactionController::class, 'unarchive'])->name('transactions.unarchive');
```

Di `app/Http/Controllers/TransactionController.php`, method `index`, ganti:

```php
        if ($status = TransactionStatus::tryFrom((string) $request->query('status', ''))) {
            $query->where('status', $status);
        }
```

dengan:

```php
        // Transaksi di arsip hanya tampil jika memilih status "Arsip" (tugas 35).
        if ($request->query('status') === 'archived') {
            $query->whereNotNull('archived_at');
        } else {
            $query->notArchived();

            if ($status = TransactionStatus::tryFrom((string) $request->query('status', ''))) {
                $query->where('status', $status);
            }
        }
```

Tambahkan dua method ini tepat di atas method `updatePaymentStatus` di controller yang sama:

```php
    public function archive(Transaction $transaction, TransactionService $service): RedirectResponse
    {
        $service->archive($transaction);

        return redirect()->route('transactions.index')->with('success', 'Transaksi '.$transaction->number.' dipindah ke arsip.');
    }

    public function unarchive(Transaction $transaction, TransactionService $service): RedirectResponse
    {
        $service->unarchive($transaction);

        return redirect()->route('transactions.show', $transaction)->with('success', 'Transaksi dikeluarkan dari arsip.');
    }
```

Di `app/Http/Controllers/CustomerController.php`, method `show`, ganti:

```php
            'transactions' => $customer->transactions()->latest('transacted_at')
```

dengan:

```php
            'transactions' => $customer->transactions()->notArchived()->latest('transacted_at')
```

Sisa baris itu (`->latest('id')->limit(20)->get(),`) tidak berubah.

### 5. Laporan

Di `app/Services/DailyReportService.php`, pada hitungan `$cancelledCount`, ganti:

```php
            ->where('status', TransactionStatus::Cancelled)
```

dengan:

```php
            ->where('status', TransactionStatus::Cancelled)
            ->whereNull('archived_at')
```

### 6. View

Di `resources/views/transactions/index.blade.php`, ganti:

```blade
                        <option value="{{ $status->value }}" @selected(request('status') === $status->value)>{{ $status->label() }}</option>
                    @endforeach
                </select>
```

dengan:

```blade
                        <option value="{{ $status->value }}" @selected(request('status') === $status->value)>{{ $status->label() }}</option>
                    @endforeach
                    <option value="archived" @selected(request('status') === 'archived')>Arsip</option>
                </select>
```

Lalu ganti:

```blade
                        @if ($cancelled)
                            <span class="badge text-bg-danger">{{ $transaction->status->label() }}</span>
```

dengan:

```blade
                        @if ($transaction->isArchived())
                            <span class="badge text-bg-dark">Arsip</span>
                        @endif
                        @if ($cancelled)
                            <span class="badge text-bg-danger">{{ $transaction->status->label() }}</span>
```

Di `resources/views/transactions/show.blade.php`, ganti:

```blade
    @if ($cancelled)
        <div class="alert alert-danger">
            Dibatalkan pada {{ $transaction->cancelled_at->format('d/m/Y H:i') }}@if ($transaction->cancel_reason): {{ $transaction->cancel_reason }}@endif
        </div>
    @endif
```

dengan:

```blade
    @if ($cancelled)
        <div class="alert alert-danger">
            Dibatalkan pada {{ $transaction->cancelled_at->format('d/m/Y H:i') }}@if ($transaction->cancel_reason): {{ $transaction->cancel_reason }}@endif
        </div>
    @endif

    @if ($transaction->isArchived())
        <div class="alert alert-secondary">Diarsipkan pada {{ $transaction->archived_at->format('d/m/Y H:i') }}. Transaksi ini tidak tampil di daftar transaksi.</div>
    @endif
```

Di file yang sama, ganti baris pembuka blok draf:

```blade
    @if ($draft)
        <form method="POST" action="{{ route('transactions.destroy', $transaction) }}"
```

dengan:

```blade
    @if ($cancelled)
        @if ($transaction->isArchived())
            <form method="POST" action="{{ route('transactions.unarchive', $transaction) }}">
                @csrf
                <button type="submit" class="btn btn-outline-secondary w-100">Keluarkan dari arsip</button>
            </form>
        @else
            <form method="POST" action="{{ route('transactions.archive', $transaction) }}">
                @csrf
                <button type="submit" class="btn btn-outline-secondary w-100">Arsipkan</button>
            </form>
            <p class="small text-muted mt-2">Transaksi yang diarsipkan tidak tampil di daftar transaksi. Lihat lagi lewat status "Arsip".</p>
        @endif
    @endif

    @if ($draft)
        <form method="POST" action="{{ route('transactions.destroy', $transaction) }}"
```

Sisa baris `<form ... onsubmit=...>` dan blok di bawahnya tidak berubah.

### 7. README proyek

Perbarui `README.md` di akar proyek:

- Pada baris `Status`, ganti `Tugas 01 sampai 34` menjadi `Tugas 01 sampai 35`.
- Di bagian "Fitur tahap 1", tepat di bawah butir **Daftar dan detail transaksi**, tambahkan:

  ```
  - **Arsip transaksi dibatalkan**: transaksi yang dibatalkan bisa dipindah ke arsip agar tidak tampil di daftar transaksi. Arsip dilihat lewat status "Arsip" dan transaksinya bisa dikeluarkan lagi
  ```

- Di tabel "Rute", baris `Transaksi`, tambahkan `` `POST /transactions/{id}/archive`, `POST /transactions/{id}/unarchive`, `` tepat sebelum `` `POST /transactions/{id}/payment-status` ``.

Bagian lain README tidak diubah.

## Tes yang wajib ada

Buat `tests/Feature/TransactionArchiveTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Transaction;
use App\Models\User;
use App\Services\DailyReportService;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class TransactionArchiveTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    private function make(array $extra = []): Transaction
    {
        return app(TransactionService::class)->create(array_merge([
            'transacted_at' => now()->subHour()->format('Y-m-d H:i'),
            'payment_status' => 'paid',
            'customer' => null,
            'items' => [['new_product' => ['name' => 'Gula '.uniqid(), 'unit' => 'kg'], 'quantity' => 1, 'unit_price' => 18000]],
        ], $extra));
    }

    private function cancelled(array $extra = []): Transaction
    {
        return app(TransactionService::class)->cancel($this->make($extra), 'Salah catat');
    }

    public function test_archive_and_unarchive_in_service(): void
    {
        $service = app(TransactionService::class);
        $transaction = $this->cancelled();

        $service->archive($transaction);
        $this->assertTrue($transaction->fresh()->isArchived());

        $service->unarchive($transaction);
        $this->assertFalse($transaction->fresh()->isArchived());
    }

    public function test_only_cancelled_transactions_can_be_archived(): void
    {
        $this->expectException(ValidationException::class);
        app(TransactionService::class)->archive($this->make());
    }

    public function test_archiving_twice_or_unarchiving_non_archived_is_rejected(): void
    {
        $service = app(TransactionService::class);
        $transaction = $service->archive($this->cancelled());

        try {
            $service->archive($transaction);
            $this->fail('Arsip dua kali harus ditolak.');
        } catch (ValidationException) {
        }

        $this->expectException(ValidationException::class);
        $service->unarchive($this->cancelled());
    }

    public function test_archive_route_hides_transaction_from_list(): void
    {
        $archived = $this->cancelled();
        $visible = $this->cancelled();

        $this->post('/transactions/'.$archived->id.'/archive')
            ->assertRedirect('/transactions')
            ->assertSessionHas('success', 'Transaksi '.$archived->number.' dipindah ke arsip.');

        // Pesan sukses masih memuat nomor transaksi, jadi yang diperiksa tautannya.
        $this->get('/transactions')->assertOk()
            ->assertDontSee(route('transactions.show', $archived).'"', false)
            ->assertSee(route('transactions.show', $visible).'"', false);
        $this->get('/transactions?status=cancelled')->assertOk()
            ->assertDontSee(route('transactions.show', $archived).'"', false)
            ->assertSee(route('transactions.show', $visible).'"', false);
        $this->get('/transactions?status=archived')->assertOk()->assertSee($archived->number)->assertDontSee($visible->number)
            ->assertSee('<option value="archived" selected>Arsip</option>', false);
    }

    public function test_detail_shows_archive_and_unarchive_buttons(): void
    {
        $transaction = $this->cancelled();
        $this->get('/transactions/'.$transaction->id)->assertOk()->assertSee('Arsipkan')->assertDontSee('Keluarkan dari arsip');

        $this->post('/transactions/'.$transaction->id.'/archive');
        $this->get('/transactions/'.$transaction->id)->assertOk()->assertSee('Diarsipkan pada')->assertSee('Keluarkan dari arsip');

        $this->post('/transactions/'.$transaction->id.'/unarchive')
            ->assertRedirect('/transactions/'.$transaction->id)
            ->assertSessionHas('success', 'Transaksi dikeluarkan dari arsip.');
        $this->get('/transactions')->assertSee($transaction->number);
    }

    public function test_confirmed_transaction_has_no_archive_button_and_route_rejects(): void
    {
        $transaction = $this->make();

        $this->get('/transactions/'.$transaction->id)->assertOk()->assertDontSee('Arsipkan');
        $this->post('/transactions/'.$transaction->id.'/archive')->assertSessionHasErrors('status');
        $this->assertFalse($transaction->fresh()->isArchived());
    }

    public function test_archived_transactions_are_not_counted_or_listed_elsewhere(): void
    {
        $customer = Customer::factory()->create();
        $archived = $this->cancelled(['customer' => ['id' => $customer->id]]);
        $this->cancelled();
        app(TransactionService::class)->archive($archived);

        $this->assertSame(1, app(DailyReportService::class)->forDate(today())['cancelled_count']);
        $this->get('/customers/'.$customer->id)->assertOk()->assertDontSee($archived->number);
    }

    public function test_guest_cannot_archive(): void
    {
        $transaction = $this->cancelled();
        auth()->logout();

        $this->post('/transactions/'.$transaction->id.'/archive')->assertRedirect('/login');
    }
}
```

Buat `tests/e2e/arsip-transaksi.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

test('arsip: transaksi dibatalkan diarsipkan, tersembunyi, lalu dikeluarkan lagi', async ({ page }) => {
    const name = `Arsip ${Date.now()}`;

    await page.goto('/transactions/create');
    await page.getByPlaceholder('Ketik nama barang').fill(name);
    await page.getByRole('button', { name: `+ Tambah "${name}" sebagai barang baru` }).click();
    await page.getByLabel('Harga jual').fill('4000');
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
    const url = page.url();
    const number = (await page.getByRole('heading', { level: 1 }).textContent()).trim();

    // Transaksi aktif tidak punya tombol Arsipkan.
    await expect(page.getByRole('button', { name: 'Arsipkan' })).toHaveCount(0);

    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Batalkan transaksi' }).click();
    await expect(page.getByText('Transaksi dibatalkan.')).toBeVisible();

    await page.getByRole('button', { name: 'Arsipkan' }).click();
    await page.waitForURL(/\/transactions$/);
    await expect(page.getByText(`Transaksi ${number} dipindah ke arsip.`)).toBeVisible();
    await expect(page.getByRole('link', { name: new RegExp(number) })).toHaveCount(0);

    await page.getByLabel('Status', { exact: true }).selectOption('archived');
    await page.getByRole('button', { name: 'Terapkan' }).click();
    await expect(page.getByRole('link', { name: new RegExp(number) })).toBeVisible();

    await page.goto(url);
    await expect(page.getByText(/Diarsipkan pada/)).toBeVisible();
    await page.getByRole('button', { name: 'Keluarkan dari arsip' }).click();
    await expect(page.getByText('Transaksi dikeluarkan dari arsip.')).toBeVisible();

    await page.goto('/transactions');
    await expect(page.getByRole('link', { name: new RegExp(number) })).toBeVisible();
});
```

## Kriteria selesai

- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua. Jumlah tes bertambah 8.
- [ ] `npm run test:e2e` lulus semua. Jumlah tes bertambah 1.
- [ ] `php artisan route:list` menampilkan `transactions.archive` dan `transactions.unarchive`.
- [ ] Transaksi dikonfirmasi atau draf tidak punya tombol "Arsipkan".
- [ ] Setelah diarsipkan, transaksi hilang dari daftar transaksi dan muncul saat memilih status "Arsip".
- [ ] "Keluarkan dari arsip" mengembalikannya ke daftar.
- [ ] `README.md` proyek sudah diperbarui.

Pada laporan selesai, tambahkan baris `Hasil npm run test:e2e: <jumlah lulus dan gagal, atau "tidak dijalankan" beserta alasannya>` di bawah `Hasil npm run build`.

## Jangan lakukan

- Jangan menghapus transaksi saat diarsipkan, dan jangan memakai `SoftDeletes`.
- Jangan menambah nilai baru ke enum `TransactionStatus`. Arsip adalah kolom tersendiri.
- Jangan mengizinkan arsip untuk transaksi selain yang dibatalkan.
- Jangan mengarsipkan otomatis saat transaksi dibatalkan.
- Jangan memasang paket apa pun.
- Jangan menghapus atau melemahkan tes.
