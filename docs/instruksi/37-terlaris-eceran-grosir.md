# Tugas 37: Barang Terlaris Eceran dan Grosir di Laporan

Baca dulu: `00-aturan-umum.md`
Prasyarat: tugas 01 sampai 36 selesai. Tugas ini memakai kolom `transactions.sale_type` dari tugas 34.

## Tujuan

Laporan harian punya satu daftar "Barang terlaris" yang mencampur penjualan eceran dan grosir. Barang grosir yang dijual dalam jumlah besar menutupi barang eceran yang laku.

Setelah tugas ini, laporan harian menampilkan dua daftar: "Barang terlaris eceran" dan "Barang terlaris grosir".

| Hal | Aturan |
|---|---|
| Pemisah | Jenis penjualan nota (`transactions.sale_type`, tugas 34). Bukan satuan atau jumlah |
| Isi daftar | Sama seperti daftar lama: paling banyak 10 barang dengan omzet terbesar, kolom Barang, Jumlah (dengan satuan), Omzet. Hanya transaksi `confirmed` pada tanggal laporan |
| Kunci baru di `forDate` | `top_products_retail` dan `top_products_wholesale` |
| Kunci lama `top_products` | Tetap ada (gabungan semua jenis), tidak ditampilkan lagi di halaman |
| Kode | Query terlaris dipindah ke method privat `topProducts($start, $end, ?SaleType $saleType = null)` di `DailyReportService` |
| Tampilan | Dua kartu. Di HP bertumpuk (`col-12`), di layar lebar berdampingan (`col-md-6`). Kartu tanpa penjualan berisi "Belum ada penjualan." |

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 09, laporan harian | Satu kartu "Barang terlaris" | Dua kartu: eceran dan grosir |
| 09, `DailyReportService::forDate` | Kunci `top_products` | Tetap ada, ditambah `top_products_retail` dan `top_products_wholesale` |
| 34, jenis penjualan | Disimpan per nota | Dipakai untuk memisahkan terlaris |

Tidak ada tes lama yang diubah. Tes `DailyReportTest` yang memeriksa `top_products` tetap lulus.

Tes e2e dijalankan seperti di tugas 11. Lihat bagian "Tentang tes e2e" di `11-alur-tambah-barang-dan-pelanggan.md`.

## Yang dibuat

- `tests/Feature/TopProductsBySaleTypeTest.php`
- `tests/e2e/terlaris-eceran-grosir.spec.js`

## Yang diubah

- `app/Services/DailyReportService.php`
- `resources/views/reports/daily.blade.php`
- `README.md` di akar proyek

## Langkah

### 1. Layanan laporan

Di `app/Services/DailyReportService.php`, ganti:

```php
use App\Enums\ProductStatus;
```

dengan:

```php
use App\Enums\ProductStatus;
use App\Enums\SaleType;
```

Di method `forDate`, hapus seluruh blok `$topProducts = TransactionItem::query() ... ->all();` beserta baris kosong sesudahnya. Blok yang dihapus persis ini:

```php
        $topProducts = TransactionItem::query()
            ->join('transactions', 'transactions.id', '=', 'transaction_items.transaction_id')
            ->join('products', 'products.id', '=', 'transaction_items.product_id')
            ->where('transactions.status', TransactionStatus::Confirmed->value)
            ->whereBetween('transactions.transacted_at', [$start, $end])
            ->groupBy('transaction_items.product_id', 'products.name', 'products.unit')
            ->orderByDesc('revenue')
            ->limit(10)
            ->get([
                'transaction_items.product_id',
                'products.name',
                'products.unit',
                DB::raw('SUM(transaction_items.quantity) as quantity'),
                DB::raw('SUM(transaction_items.subtotal) as revenue'),
            ])
            ->map(fn ($row) => [
                'product_id' => $row->product_id,
                'name' => $row->name,
                'unit' => $row->unit,
                'quantity' => (float) $row->quantity,
                'revenue' => (int) $row->revenue,
            ])
            ->all();
```

Di array yang dikembalikan `forDate`, ganti:

```php
            'top_products' => $topProducts,
```

dengan:

```php
            'top_products' => $this->topProducts($start, $end),
            'top_products_retail' => $this->topProducts($start, $end, SaleType::Retail),
            'top_products_wholesale' => $this->topProducts($start, $end, SaleType::Wholesale),
```

Tambahkan method ini tepat di atas method `forDate`:

```php
    /**
     * Paling banyak 10 barang dengan omzet terbesar dari transaksi dikonfirmasi pada rentang waktu itu.
     * $saleType null: semua nota. Eceran atau Grosir: hanya nota dengan jenis penjualan itu (tugas 37).
     */
    private function topProducts(CarbonInterface $start, CarbonInterface $end, ?SaleType $saleType = null): array
    {
        return TransactionItem::query()
            ->join('transactions', 'transactions.id', '=', 'transaction_items.transaction_id')
            ->join('products', 'products.id', '=', 'transaction_items.product_id')
            ->where('transactions.status', TransactionStatus::Confirmed->value)
            ->whereBetween('transactions.transacted_at', [$start, $end])
            ->when($saleType, fn ($query) => $query->where('transactions.sale_type', $saleType->value))
            ->groupBy('transaction_items.product_id', 'products.name', 'products.unit')
            ->orderByDesc('revenue')
            ->limit(10)
            ->get([
                'transaction_items.product_id',
                'products.name',
                'products.unit',
                DB::raw('SUM(transaction_items.quantity) as quantity'),
                DB::raw('SUM(transaction_items.subtotal) as revenue'),
            ])
            ->map(fn ($row) => [
                'product_id' => $row->product_id,
                'name' => $row->name,
                'unit' => $row->unit,
                'quantity' => (float) $row->quantity,
                'revenue' => (int) $row->revenue,
            ])
            ->all();
    }
```

### 2. View laporan

Di `resources/views/reports/daily.blade.php`, ganti kartu "Barang terlaris" ini:

```blade
    <div class="card mb-3">
        <div class="card-body">
            <h2 class="h6">Barang terlaris</h2>
            @if (empty($report['top_products']))
                <p class="text-muted mb-0">Belum ada penjualan.</p>
            @else
                <div class="table-responsive">
                    <table class="table table-sm mb-0">
                        <thead><tr><th>Barang</th><th>Jumlah</th><th class="text-end">Omzet</th></tr></thead>
                        <tbody>
                            @foreach ($report['top_products'] as $row)
                                <tr>
                                    <td>{{ $row['name'] }}</td>
                                    <td>{{ \App\Support\Format::quantity($row['quantity']) }} {{ $row['unit'] }}</td>
                                    <td class="text-end">{{ \App\Support\Format::rupiah($row['revenue']) }}</td>
                                </tr>
                            @endforeach
                        </tbody>
                    </table>
                </div>
            @endif
        </div>
    </div>
```

dengan:

```blade
    {{-- Barang terlaris dipisah per jenis penjualan (tugas 37). --}}
    <div class="row g-3 mb-3">
        @foreach (['Barang terlaris eceran' => $report['top_products_retail'], 'Barang terlaris grosir' => $report['top_products_wholesale']] as $title => $rows)
            <div class="col-12 col-md-6">
                <div class="card h-100">
                    <div class="card-body">
                        <h2 class="h6">{{ $title }}</h2>
                        @if (empty($rows))
                            <p class="text-muted mb-0">Belum ada penjualan.</p>
                        @else
                            <div class="table-responsive">
                                <table class="table table-sm mb-0">
                                    <thead><tr><th>Barang</th><th>Jumlah</th><th class="text-end">Omzet</th></tr></thead>
                                    <tbody>
                                        @foreach ($rows as $row)
                                            <tr>
                                                <td>{{ $row['name'] }}</td>
                                                <td>{{ \App\Support\Format::quantity($row['quantity']) }} {{ $row['unit'] }}</td>
                                                <td class="text-end">{{ \App\Support\Format::rupiah($row['revenue']) }}</td>
                                            </tr>
                                        @endforeach
                                    </tbody>
                                </table>
                            </div>
                        @endif
                    </div>
                </div>
            </div>
        @endforeach
    </div>
```

### 3. README proyek

Perbarui `README.md` di akar proyek:

- Pada baris `Status`, ganti `Tugas 01 sampai 36` menjadi `Tugas 01 sampai 37`.
- Di butir **Beranda dan laporan harian**, ganti `dan barang terlaris.` menjadi `dan barang terlaris (dipisah eceran dan grosir).`

Bagian lain README tidak diubah.

## Tes yang wajib ada

Buat `tests/Feature/TopProductsBySaleTypeTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\User;
use App\Services\DailyReportService;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TopProductsBySaleTypeTest extends TestCase
{
    use RefreshDatabase;

    private Product $gula;

    private Product $beras;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());

        $this->gula = Product::factory()->create(['name' => 'GULA', 'unit' => 'kg']);
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 18000, 'effective_from' => now()->subDays(5)]);
        $this->beras = Product::factory()->create(['name' => 'BERAS', 'unit' => 'sak']);
        ProductPrice::factory()->for($this->beras)->create(['sell_price' => 300000, 'effective_from' => now()->subDays(5)]);
    }

    private function sell(string $saleType, Product $product, int|string $quantity, int $price, string $status = 'confirmed'): void
    {
        $transaction = app(TransactionService::class)->create([
            'transacted_at' => now()->subDay()->setTime(10, 0)->format('Y-m-d H:i'),
            'sale_type' => $saleType,
            'payment_status' => 'paid',
            'customer' => null,
            'items' => [['product_id' => $product->id, 'quantity' => $quantity, 'unit_price' => $price]],
        ]);

        if ($status === 'cancelled') {
            app(TransactionService::class)->cancel($transaction);
        }
    }

    private function seedSales(): void
    {
        $this->sell('retail', $this->gula, 2, 18000);
        $this->sell('retail', $this->gula, '1,5', 18000);
        $this->sell('retail', $this->beras, 1, 300000);
        $this->sell('wholesale', $this->beras, 10, 280000);
        $this->sell('wholesale', $this->gula, 50, 17000);
        $this->sell('wholesale', $this->gula, 99, 17000, 'cancelled');
    }

    public function test_top_products_are_split_by_sale_type(): void
    {
        $this->seedSales();

        $report = app(DailyReportService::class)->forDate(now()->subDay());

        $retail = $report['top_products_retail'];
        $this->assertSame(['BERAS', 'GULA'], array_column($retail, 'name'));
        $this->assertSame(3.5, $retail[1]['quantity']);
        $this->assertSame(63000, $retail[1]['revenue']);

        $wholesale = $report['top_products_wholesale'];
        $this->assertSame(['BERAS', 'GULA'], array_column($wholesale, 'name'));
        $this->assertSame(10.0, $wholesale[0]['quantity']);
        $this->assertSame(2800000, $wholesale[0]['revenue']);
        $this->assertSame(50.0, $wholesale[1]['quantity'], 'Transaksi dibatalkan tidak dihitung.');

        // Gabungan tetap ada untuk yang membutuhkannya.
        $this->assertSame(['BERAS', 'GULA'], array_column($report['top_products'], 'name'));
        $this->assertSame(3100000, $report['top_products'][0]['revenue']);
    }

    public function test_report_page_shows_two_cards(): void
    {
        $this->seedSales();

        $this->get('/reports/daily?date='.now()->subDay()->format('Y-m-d'))
            ->assertOk()
            ->assertSeeInOrder(['Barang terlaris eceran', 'BERAS', '1 sak', 'GULA', '3,5 kg', 'Barang terlaris grosir', 'BERAS', '10 sak', 'Rp2.800.000', 'GULA', '50 kg']);
    }

    public function test_empty_cards_say_no_sales(): void
    {
        $this->sell('retail', $this->gula, 1, 18000);

        $this->get('/reports/daily?date='.now()->subDay()->format('Y-m-d'))
            ->assertOk()
            ->assertSeeInOrder(['Barang terlaris eceran', 'GULA', 'Barang terlaris grosir', 'Belum ada penjualan.']);
    }
}
```

Nama method pengisi data sengaja `seedSales`, bukan `seed`. `seed()` sudah dipakai kelas `TestCase` Laravel dan akan galat jika ditimpa dengan `private`.

Buat `tests/e2e/terlaris-eceran-grosir.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

async function sell(page, product, saleType, price) {
    await page.goto('/transactions/create');
    await page.getByLabel('Jenis penjualan').selectOption(saleType);
    await page.getByPlaceholder('Ketik nama barang').fill(product);
    await page.getByRole('button', { name: `+ Tambah "${product}" sebagai barang baru` }).click();
    await page.getByLabel('Harga jual').fill(price);
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
}

test('laporan: barang terlaris dipisah eceran dan grosir', async ({ page }) => {
    const suffix = Date.now();
    const eceran = `Eceran Laku ${suffix}`;
    const grosir = `Grosir Laku ${suffix}`;

    await sell(page, eceran, 'retail', '9999000');
    await sell(page, grosir, 'wholesale', '9999000');

    await page.goto('/reports/daily');
    const retailCard = page.locator('.card', { has: page.getByRole('heading', { name: 'Barang terlaris eceran' }) });
    const wholesaleCard = page.locator('.card', { has: page.getByRole('heading', { name: 'Barang terlaris grosir' }) });

    await expect(retailCard.getByText(eceran.toUpperCase())).toBeVisible();
    await expect(retailCard.getByText(grosir.toUpperCase())).toHaveCount(0);
    await expect(wholesaleCard.getByText(grosir.toUpperCase())).toBeVisible();
    await expect(wholesaleCard.getByText(eceran.toUpperCase())).toHaveCount(0);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
});
```

## Kriteria selesai

- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua. Jumlah tes bertambah 3.
- [ ] `npm run test:e2e` lulus semua. Jumlah tes bertambah 1.
- [ ] Laporan harian menampilkan kartu "Barang terlaris eceran" dan "Barang terlaris grosir".
- [ ] Barang dari nota grosir hanya muncul di kartu grosir, dan sebaliknya.
- [ ] Transaksi dibatalkan dan draf tidak dihitung.
- [ ] Rapi di lebar 375px (kartu bertumpuk) dan berdampingan di desktop.
- [ ] `README.md` proyek sudah diperbarui.

Pada laporan selesai, tambahkan baris `Hasil npm run test:e2e: <jumlah lulus dan gagal, atau "tidak dijalankan" beserta alasannya>` di bawah `Hasil npm run build`.

## Jangan lakukan

- Jangan memisahkan eceran/grosir menurut satuan, jumlah, atau kategori barang.
- Jangan menghapus kunci `top_products` dari hasil `forDate`.
- Jangan menambah grafik atau pustaka grafik.
- Jangan menulis SQL khusus satu database.
- Jangan memasang paket apa pun.
- Jangan menghapus atau melemahkan tes.
