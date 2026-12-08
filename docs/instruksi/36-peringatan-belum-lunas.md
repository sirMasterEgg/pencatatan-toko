# Tugas 36: Peringatan Transaksi Belum Lunas di Laporan

Baca dulu: `00-aturan-umum.md`
Prasyarat: tugas 01 sampai 35 selesai.

## Tujuan

Kartu "Belum lunas" di laporan harian hanya menghitung transaksi pada tanggal laporan. Piutang dari hari-hari sebelumnya tidak terlihat, sehingga mudah terlupa.

Setelah tugas ini, laporan harian dan beranda menampilkan peringatan berisi SEMUA transaksi yang belum lunas (Belum bayar atau Sebagian) dari tanggal berapa pun, beserta total piutangnya.

| Hal | Aturan |
|---|---|
| Transaksi yang masuk | Status `confirmed` dan status bayar `unpaid` atau `partial`, tanggal berapa pun. Draf, dibatalkan, dan lunas tidak masuk |
| Total piutang | Jumlah `total - paid_amount` dari semua transaksi itu |
| Urutan | Tanggal transaksi terlama lebih dulu, lalu `id` |
| Jumlah yang ditampilkan | Paling banyak 10. Jika lebih, ada tulisan "Menampilkan 10 terlama. Lihat semua:" dengan tautan ke daftar transaksi (`status=confirmed&payment_status=unpaid` dan `...=partial`) |
| Isi setiap baris | Tanggal (`d/m/Y`), nomor, pelanggan ("NAMA - ALAMAT" atau "Pembeli umum"), badge status bayar, "Kurang Rp..." |
| Letak | Di laporan harian dan beranda, tepat di bawah kartu ringkasan (`reports._summary`). Kotak `alert alert-warning` dengan atribut `data-outstanding` |
| Tidak ada piutang | Peringatan tidak tampil sama sekali |
| Kode | Method baru `DailyReportService::outstanding(int $limit = 10)`. View bersama `reports/_outstanding.blade.php` |
| Kartu "Belum lunas" | Tetap seperti sebelumnya (hanya tanggal laporan) |

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 09, laporan harian dan beranda | Piutang hanya untuk tanggal itu | Ditambah peringatan piutang semua tanggal |
| 26, piutang | `total - paid_amount` | Rumus sama, dipakai juga untuk peringatan |

Tidak ada tes lama yang diubah.

Tes e2e dijalankan seperti di tugas 11. Lihat bagian "Tentang tes e2e" di `11-alur-tambah-barang-dan-pelanggan.md`.

## Yang dibuat

- `resources/views/reports/_outstanding.blade.php`
- `tests/Feature/OutstandingWarningTest.php`
- `tests/e2e/peringatan-piutang.spec.js`

## Yang diubah

- `app/Services/DailyReportService.php`
- `app/Http/Controllers/DailyReportController.php`
- `app/Http/Controllers/DashboardController.php`
- `resources/views/reports/daily.blade.php`
- `resources/views/dashboard.blade.php`
- `README.md` di akar proyek

## Langkah

### 1. Layanan laporan

Di `app/Services/DailyReportService.php`, tambahkan method ini tepat di atas method `forDate`:

```php
    /**
     * Semua transaksi dikonfirmasi yang belum lunas (Belum bayar atau Sebagian) dari tanggal berapa pun,
     * untuk peringatan di laporan harian dan beranda (tugas 36).
     * 'transactions' berisi paling banyak $limit transaksi, yang terlama lebih dulu.
     *
     * @return array{count: int, total: int, transactions: \Illuminate\Support\Collection<int, Transaction>}
     */
    public function outstanding(int $limit = 10): array
    {
        $query = fn () => Transaction::query()
            ->where('status', TransactionStatus::Confirmed)
            ->whereIn('payment_status', [PaymentStatus::Unpaid, PaymentStatus::Partial]);

        return [
            'count' => $query()->count(),
            'total' => (int) $query()->sum('total') - (int) $query()->sum('paid_amount'),
            'transactions' => $query()->with('customer')->orderBy('transacted_at')->orderBy('id')->limit($limit)->get(),
        ];
    }
```

`use` yang dibutuhkan (`PaymentStatus`, `TransactionStatus`, `Transaction`) sudah ada di file itu.

### 2. Controller

Di `app/Http/Controllers/DailyReportController.php`, ganti:

```php
            'report' => $service->forDate($date),
```

dengan:

```php
            'report' => $service->forDate($date),
            'outstanding' => $service->outstanding(),
```

Di `app/Http/Controllers/DashboardController.php`, ganti:

```php
            'report' => $service->forDate(today()),
```

dengan:

```php
            'report' => $service->forDate(today()),
            'outstanding' => $service->outstanding(),
```

### 3. View peringatan

Buat `resources/views/reports/_outstanding.blade.php`:

```blade
{{-- Peringatan transaksi belum lunas dari semua tanggal (tugas 36). $outstanding dari DailyReportService::outstanding(). --}}
@if ($outstanding['count'] > 0)
    <div class="alert alert-warning" role="alert" data-outstanding>
        <div class="fw-semibold">{{ $outstanding['count'] }} transaksi belum lunas</div>
        <div class="small">Total piutang semua tanggal: <strong>{{ \App\Support\Format::rupiah($outstanding['total']) }}</strong></div>
        <ul class="list-unstyled small mb-0 mt-2">
            @foreach ($outstanding['transactions'] as $transaction)
                <li class="d-flex justify-content-between align-items-start gap-2 border-top border-warning-subtle py-1">
                    <a href="{{ route('transactions.show', $transaction) }}" class="link-dark">
                        {{ $transaction->transacted_at->format('d/m/Y') }} · {{ $transaction->number }}
                        <span class="d-block text-muted">{{ $transaction->customer?->displayName() ?? 'Pembeli umum' }}</span>
                    </a>
                    <span class="text-end text-nowrap">
                        @include('transactions._payment_badge', ['status' => $transaction->payment_status])
                        <span class="d-block fw-semibold">Kurang {{ \App\Support\Format::rupiah($transaction->remainingAmount()) }}</span>
                    </span>
                </li>
            @endforeach
        </ul>
        @if ($outstanding['count'] > $outstanding['transactions']->count())
            <div class="small border-top border-warning-subtle pt-1">
                Menampilkan {{ $outstanding['transactions']->count() }} terlama. Lihat semua:
                <a href="{{ route('transactions.index', ['status' => 'confirmed', 'payment_status' => 'unpaid']) }}">Belum bayar</a>
                ·
                <a href="{{ route('transactions.index', ['status' => 'confirmed', 'payment_status' => 'partial']) }}">Sebagian</a>
            </div>
        @endif
    </div>
@endif
```

Di `resources/views/reports/daily.blade.php` DAN di `resources/views/dashboard.blade.php`, ganti baris:

```blade
    @include('reports._summary')
```

dengan:

```blade
    @include('reports._summary')

    @include('reports._outstanding')
```

### 4. README proyek

Perbarui `README.md` di akar proyek:

- Pada baris `Status`, ganti `Tugas 01 sampai 35` menjadi `Tugas 01 sampai 36`.
- Di bagian "Fitur tahap 1", tepat di bawah butir **Beranda dan laporan harian**, tambahkan:

  ```
  - **Peringatan belum lunas**: laporan harian dan beranda menampilkan peringatan berisi semua transaksi yang belum bayar atau baru dibayar sebagian, dari tanggal berapa pun, beserta total piutangnya. Yang terlama tampil paling atas
  ```

Bagian lain README tidak diubah.

## Tes yang wajib ada

Buat `tests/Feature/OutstandingWarningTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Enums\TransactionStatus;
use App\Models\Customer;
use App\Models\Transaction;
use App\Models\User;
use App\Services\DailyReportService;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OutstandingWarningTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    private function make(int $daysAgo, string $paymentStatus, int $price = 10000, array $extra = []): Transaction
    {
        return app(TransactionService::class)->create(array_merge([
            'transacted_at' => now()->subDays($daysAgo)->subHour()->format('Y-m-d H:i'),
            'payment_status' => $paymentStatus,
            'customer' => null,
            'items' => [['new_product' => ['name' => 'Barang '.uniqid(), 'unit' => 'pcs'], 'quantity' => 1, 'unit_price' => $price]],
        ], $extra));
    }

    public function test_outstanding_counts_all_dates_oldest_first(): void
    {
        $recent = $this->make(1, 'unpaid', 10000);
        $old = $this->make(30, 'partial', 50000, ['paid_amount' => 20000]);
        $this->make(2, 'paid', 70000);
        $cancelled = $this->make(3, 'unpaid', 90000);
        app(TransactionService::class)->cancel($cancelled);
        $this->make(4, 'unpaid', 80000);
        app(TransactionService::class)->create([
            'transacted_at' => now()->subDay()->format('Y-m-d H:i'),
            'payment_status' => 'unpaid',
            'customer' => null,
            'items' => [['new_product' => ['name' => 'Draf', 'unit' => 'pcs'], 'quantity' => 1, 'unit_price' => 5000]],
        ], TransactionStatus::Draft);

        $result = app(DailyReportService::class)->outstanding();

        // 10.000 + (50.000 - 20.000) + 80.000. Lunas, dibatalkan, dan draf tidak dihitung.
        $this->assertSame(3, $result['count']);
        $this->assertSame(120000, $result['total']);
        $this->assertSame($old->id, $result['transactions']->first()->id);
        $this->assertSame($recent->id, $result['transactions']->last()->id);
    }

    public function test_outstanding_limit(): void
    {
        foreach (range(1, 4) as $day) {
            $this->make($day, 'unpaid');
        }

        $result = app(DailyReportService::class)->outstanding(2);

        $this->assertSame(4, $result['count']);
        $this->assertCount(2, $result['transactions']);
    }

    public function test_report_page_shows_warning_from_other_dates(): void
    {
        $customer = Customer::factory()->create(['name' => 'BU SARI', 'address' => null]);
        $old = $this->make(10, 'partial', 50000, ['paid_amount' => 15000, 'customer' => ['id' => $customer->id]]);

        $this->get('/reports/daily')
            ->assertOk()
            ->assertSee('1 transaksi belum lunas')
            ->assertSee('Total piutang semua tanggal: <strong>Rp35.000</strong>', false)
            ->assertSee($old->number)
            ->assertSee('BU SARI')
            ->assertSee('Kurang Rp35.000')
            ->assertSee(route('transactions.show', $old));
    }

    public function test_dashboard_shows_warning_too(): void
    {
        $old = $this->make(5, 'unpaid', 12000);

        $this->get('/')->assertOk()->assertSee('1 transaksi belum lunas')->assertSee($old->number);
    }

    public function test_no_warning_when_everything_is_paid(): void
    {
        $this->make(1, 'paid');

        $this->get('/reports/daily')->assertOk()->assertDontSee('data-outstanding', false);
        $this->get('/')->assertOk()->assertDontSee('data-outstanding', false);
    }

    public function test_links_to_full_list_when_more_than_ten(): void
    {
        foreach (range(1, 11) as $day) {
            $this->make($day, 'unpaid');
        }

        $this->get('/reports/daily')
            ->assertOk()
            ->assertSee('11 transaksi belum lunas')
            ->assertSee('Menampilkan 10 terlama.')
            ->assertSee(e(route('transactions.index', ['status' => 'confirmed', 'payment_status' => 'unpaid'])), false);
    }
}
```

Buat `tests/e2e/peringatan-piutang.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

test('peringatan belum lunas tampil di laporan dan beranda dari tanggal berapa pun', async ({ page }) => {
    const name = `Piutang ${Date.now()}`;

    // Transaksi belum bayar tiga hari lalu.
    await page.goto('/transactions/create');
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
    const pad = (n) => String(n).padStart(2, '0');
    const local = `${threeDaysAgo.getFullYear()}-${pad(threeDaysAgo.getMonth() + 1)}-${pad(threeDaysAgo.getDate())}T10:00`;
    await page.getByLabel('Tanggal').fill(local);
    await page.getByLabel('Status bayar').selectOption('unpaid');
    await page.getByPlaceholder('Ketik nama barang').fill(name);
    await page.getByRole('button', { name: `+ Tambah "${name}" sebagai barang baru` }).click();
    await page.getByLabel('Harga jual').fill('7500');
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
    const number = (await page.getByRole('heading', { level: 1 }).textContent()).trim();

    // Laporan hari ini tetap memperingatkan transaksi itu.
    await page.goto('/reports/daily');
    const warning = page.locator('[data-outstanding]');
    await expect(warning).toBeVisible();
    await expect(warning).toContainText('transaksi belum lunas');
    await expect(warning.getByRole('link', { name: new RegExp(number) })).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    await page.goto('/');
    await expect(page.locator('[data-outstanding]').getByRole('link', { name: new RegExp(number) })).toBeVisible();

    // Setelah lunas, transaksi itu hilang dari peringatan.
    await page.locator('[data-outstanding]').getByRole('link', { name: new RegExp(number) }).click();
    await page.getByLabel('Status bayar', { exact: true }).selectOption('paid');
    await page.getByRole('button', { name: 'Simpan status bayar' }).click();
    await page.goto('/reports/daily');
    await expect(page.getByRole('link', { name: new RegExp(number) })).toHaveCount(0);
});
```

## Kriteria selesai

- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua. Jumlah tes bertambah 6.
- [ ] `npm run test:e2e` lulus semua. Jumlah tes bertambah 1.
- [ ] Transaksi belum bayar dari beberapa hari lalu tampil di peringatan laporan hari ini dan di beranda.
- [ ] Setelah status bayarnya diubah ke Lunas, transaksi itu hilang dari peringatan.
- [ ] Tidak ada peringatan jika semua transaksi sudah lunas.
- [ ] Rapi di lebar 375px.
- [ ] `README.md` proyek sudah diperbarui.

Pada laporan selesai, tambahkan baris `Hasil npm run test:e2e: <jumlah lulus dan gagal, atau "tidak dijalankan" beserta alasannya>` di bawah `Hasil npm run build`.

## Jangan lakukan

- Jangan mengubah kartu "Belum lunas" di `reports/_summary.blade.php`.
- Jangan menambah filter baru di daftar transaksi. Tautan "Lihat semua" memakai filter yang sudah ada.
- Jangan mengirim notifikasi (email, WhatsApp, push). Peringatan hanya tampil di halaman.
- Jangan menulis SQL khusus satu database atau memakai `whereDate`.
- Jangan memasang paket apa pun.
- Jangan menghapus atau melemahkan tes.
