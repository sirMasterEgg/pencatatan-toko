# Tugas 30: Input Transaksi Terlewat (Banyak Nota Sekali Simpan)

Baca dulu: `00-aturan-umum.md`
Prasyarat: tugas 01 sampai 29 selesai.

## Tujuan

Pemilik kadang lupa mencatat transaksi selama beberapa hari, lalu memindahkan banyak nota kertas sekaligus. Lewat form transaksi biasa, setiap nota harus dibuka, diisi, dan disimpan satu per satu, dan tanggalnya harus diubah manual setiap kali.

Tugas ini membuat halaman baru **"Input transaksi terlewat"** di `/transactions/bulk`. Semua nota yang terlewat diisi dalam satu tabel, lalu disimpan dengan **satu kali tekan** tombol "Simpan semua".

Aturan halaman:

| Hal | Aturan |
|---|---|
| Bentuk | Tabel per item: satu baris = satu barang |
| Kolom | Nota, Tanggal, Pelanggan (dengan Saluran dan Status bayar di bawahnya), Barang, Jumlah, Harga satuan. Subtotal tampil di bawah harga |
| Pengelompokan | Baris dengan nomor nota yang sama menjadi satu transaksi |
| Baris kepala | Baris PERTAMA (paling atas) dari setiap nomor nota. Hanya baris ini yang menampilkan Tanggal, Pelanggan, Saluran, dan Status bayar. Baris lain dari nota yang sama menampilkan "Ikut nota N" |
| Tanggal | Hanya tanggal (`type="date"`), bawaan baris pertama = kemarin. Disimpan jam 12:00, kecuali tanggal hari ini yang disimpan dengan jam sekarang. Tanggal masa depan ditolak |
| Pelanggan | Hanya pelanggan yang sudah ada (cari nama atau nomor HP). Kosong = pembeli umum. Tidak bisa membuat pelanggan baru di halaman ini |
| Barang | Hanya barang yang sudah ada, dicari lewat `ProductSearchService` (tahan salah ketik), hasil sama seperti form transaksi. Tidak bisa membuat barang baru di halaman ini |
| Harga bawaan | Harga pada TANGGAL NOTA: harga pelanggan yang berlaku pada tanggal itu, atau harga umum pada tanggal itu. Jika barang belum punya harga pada tanggal itu, dipakai harga pertamanya |
| Harga diubah | Hanya berlaku untuk nota itu. Riwayat harga (`product_prices`, `customer_prices`) TIDAK pernah bertambah dari halaman ini |
| Harga mengikuti | Saat tanggal, pelanggan, atau nomor nota berubah, harga baris yang belum diubah ikut berganti. Harga yang sudah diketik sendiri tidak diubah |
| Diskon dan catatan | Tidak ada. Diskon diketik sebagai harga satuan yang lebih rendah |
| Saluran dan status bayar | Di atas tabel ada "Saluran bawaan" dan "Status bayar bawaan". Setiap nota bisa diganti di baris kepalanya. Mengubah bawaan ikut mengubah nota yang masih memakai bawaan lama |
| Status bayar | Hanya "Lunas" dan "Belum bayar". Status "Sebagian" diatur lewat halaman detail transaksi setelah disimpan |
| Status transaksi | Semua tersimpan sebagai `confirmed` (masuk laporan pada tanggalnya). Tidak ada draf di halaman ini |
| Tombol | "+ Tambah barang" (baris baru di nota terakhir, data kepala disalin), "+ Nota baru" (nomor nota berikutnya, tanggal disalin dari nota terakhir, pelanggan kosong), "Hapus" per baris, "Simpan semua" |
| Batas | Maksimal 100 baris sekali simpan |
| Baris kosong | Baris tanpa barang dan tanpa ketikan diabaikan saat simpan |
| Saat simpan | Setiap nota disimpan sendiri-sendiri lewat `TransactionService::create` (masing-masing utuh dalam satu `DB::transaction`) |
| Jika ada yang salah | Nota yang benar tetap tersimpan. Nota yang salah (cukup satu barisnya salah) tidak disimpan sama sekali, tetap di layar dengan kolom bertanda merah, dan nota yang tersimpan hilang dari tabel. Muncul daftar nomor transaksi yang sudah tersimpan |
| Semua berhasil | Pindah ke daftar transaksi dengan pesan "N transaksi terlewat berhasil disimpan." |
| Tampilan | HP (di bawah 992px): tiap baris berupa kotak bertumpuk dengan label. Desktop (992px ke atas, `lg`): satu baris satu garis dengan kepala tabel |
| Tautan | Tombol "Input terlewat" di samping "Transaksi baru" pada halaman daftar transaksi |

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 00, Livewire | Hanya satu komponen: `TransactionForm` | Komponen kedua `BulkTransactionForm`, khusus halaman ini. Ini pengecualian resmi. Jangan membuat komponen lain |
| 02, kolom `transactions.input_source` | Disiapkan, selalu `form` | Transaksi dari halaman ini bernilai `bulk` |
| 06/15, `TransactionService::create($data, $status)` | Selalu `input_source` `form`, harga acuan item diambil waktu sekarang | Parameter ketiga `$inputSource` (bawaan `'form'`). Untuk `'bulk'`: `list_price` dan `customer_price` disalin dari harga pada tanggal transaksi, `price_mode` diabaikan, riwayat harga tidak bertambah. Perilaku `'form'` tidak berubah |
| 04, `ProductService` | Membuat barang dan harga | Tambah `priceAt()` untuk membaca harga umum pada waktu tertentu |
| 17, `CustomerPriceService::priceAt($customerId, $productId, $at)` | Sudah menerima waktu | Dipakai apa adanya, tidak diubah |
| 08, daftar transaksi | Satu tombol "Transaksi baru" | Tambah tombol "Input terlewat" |
| 25, tanggal berjalan | Form transaksi baru memakai `now()` | Tidak berlaku di halaman ini. Halaman ini memakai tanggal saja (jam 12:00, atau jam sekarang untuk hari ini) |

Tidak ada tabel, kolom, migrasi, paket, atau JavaScript baru. `rupiah.js` dan `clear-default.js` sudah memakai event delegation, jadi langsung berlaku untuk kolom baru yang memakai `data-rupiah` dan `data-clear-default`.

Tes e2e dijalankan seperti di tugas 11. Lihat bagian "Tentang tes e2e" di `11-alur-tambah-barang-dan-pelanggan.md`.

## Yang dibuat

- `app/Livewire/BulkTransactionForm.php`
- `resources/views/livewire/bulk-transaction-form.blade.php`
- `resources/views/transactions/bulk.blade.php`
- `tests/Feature/BulkTransactionTest.php`
- `tests/e2e/input-transaksi-terlewat.spec.js`

## Yang diubah

- `app/Services/ProductService.php` (method baru `priceAt`)
- `app/Services/TransactionService.php` (`create` dan `createItems`)
- `app/Http/Controllers/TransactionController.php` (method baru `bulk`)
- `routes/web.php` (satu rute)
- `resources/views/transactions/index.blade.php` (tombol "Input terlewat")
- `README.md` di akar proyek

## Langkah

### 1. ProductService::priceAt

Di `app/Services/ProductService.php`, tepat DI ATAS method `addPrice`, tambahkan:

```php
    /**
     * Harga jual umum yang berlaku pada waktu tertentu. Jika barang belum punya harga
     * pada waktu itu, dipakai harga pertamanya. Null jika barang tidak punya harga sama sekali.
     */
    public function priceAt(int $productId, CarbonInterface $at): ?int
    {
        $prices = ProductPrice::query()->where('product_id', $productId);

        return (clone $prices)->where('effective_from', '<=', $at)->orderByDesc('effective_from')->orderByDesc('id')->value('sell_price')
            ?? (clone $prices)->orderBy('effective_from')->orderBy('id')->value('sell_price');
    }
```

`use Carbon\CarbonInterface;` dan `use App\Models\ProductPrice;` sudah ada di file itu. Jangan menambah `use` ganda.

### 2. TransactionService

Di `app/Services/TransactionService.php` ada empat perubahan. Jangan mengubah bagian lain, termasuk method `update`.

**2a.** Ganti awal method `create`:

```php
    public function create(array $data, TransactionStatus $status = TransactionStatus::Confirmed): Transaction
    {
```

dengan:

```php
    /**
     * $inputSource 'form' (form transaksi) atau 'bulk' (input transaksi terlewat, sejak tugas 30).
     * Untuk 'bulk', harga acuan item diambil pada tanggal transaksi dan riwayat harga tidak pernah bertambah.
     */
    public function create(array $data, TransactionStatus $status = TransactionStatus::Confirmed, string $inputSource = 'form'): Transaction
    {
```

**2b.** Di dalam `create`, ganti:

```php
        return DB::transaction(function () use ($data, $status) {
```

dengan:

```php
        return DB::transaction(function () use ($data, $status, $inputSource) {
```

lalu ganti baris:

```php
                'input_source' => 'form',
```

dengan:

```php
                'input_source' => $inputSource,
```

**2c.** Masih di dalam `create` (BUKAN di `update`), ganti baris:

```php
            $total = $this->createItems($transaction, $data['items']);
```

dengan:

```php
            $total = $this->createItems($transaction, $data['items'], atTransactionTime: $inputSource === 'bulk');
```

Baris yang sama juga ada di `update`. Yang di `update` jangan diubah.

**2d.** Ganti komentar dan awal method `createItems`:

```php
    /**
     * Membuat semua item untuk transaksi dan mengembalikan totalnya.
     */
    private function createItems(Transaction $transaction, array $items): int
    {
```

dengan:

```php
    /**
     * Membuat semua item untuk transaksi dan mengembalikan totalnya.
     *
     * $atTransactionTime true (input transaksi terlewat): list_price dan customer_price disalin
     * dari harga yang berlaku pada tanggal transaksi, price_mode diabaikan, dan riwayat harga tidak bertambah.
     */
    private function createItems(Transaction $transaction, array $items, bool $atTransactionTime = false): int
    {
```

Lalu di dalam `foreach` pada method yang sama, ganti tiga baris pertama blok barang lama:

```php
            if (! empty($item['product_id'])) {
                $product = Product::with('currentPrice')->findOrFail($item['product_id']);
                $this->assertSelectable($product, $index);
```

dengan:

```php
            if (! empty($item['product_id']) && $atTransactionTime) {
                $product = Product::findOrFail($item['product_id']);
                $this->assertSelectable($product, $index);
                $listPrice = $this->products->priceAt($product->id, $transaction->transacted_at);
                $customerPrice = $transaction->customer_id === null
                    ? null
                    : $this->customerPrices->priceAt($transaction->customer_id, $product->id, $transaction->transacted_at);
            } elseif (! empty($item['product_id'])) {
                $product = Product::with('currentPrice')->findOrFail($item['product_id']);
                $this->assertSelectable($product, $index);
```

Baris sesudahnya (`$customerPrice = $this->customerPriceFor(...)` dan `$listPrice = $this->applyExistingProduct(...)`) tetap seperti semula dan sekarang menjadi isi cabang `elseif`. Cabang `else` (barang baru) juga tetap.

Hasilnya: form transaksi biasa berperilaku sama seperti sebelumnya. Hanya transaksi `bulk` yang mengambil harga acuan pada tanggal transaksi dan tidak pernah memanggil `applyExistingProduct` (yang bisa menambah riwayat harga).

### 3. Rute

Di `routes/web.php`, tepat di bawah baris rute `transactions.create`, tambahkan:

```php
    Route::get('/transactions/bulk', [TransactionController::class, 'bulk'])->name('transactions.bulk');
```

Rute ini WAJIB di atas `/transactions/{transaction}`, agar `bulk` tidak dianggap id transaksi.

### 4. Controller

Di `app/Http/Controllers/TransactionController.php`, tepat di bawah method `create`, tambahkan:

```php

    public function bulk(): View
    {
        return view('transactions.bulk');
    }
```

### 5. Halaman

Buat `resources/views/transactions/bulk.blade.php` dengan isi persis ini:

```blade
@extends('layouts.app')

@section('title', 'Input transaksi terlewat')

@section('content')
    <h1 class="h4 mb-3">Input transaksi terlewat</h1>
    <livewire:bulk-transaction-form />
@endsection
```

### 6. Komponen Livewire

Jalankan:

```bash
php artisan make:livewire BulkTransactionForm --class
```

WAJIB dengan `--class`. Hasilnya `app/Livewire/BulkTransactionForm.php` dan `resources/views/livewire/bulk-transaction-form.blade.php`. Jika yang terbentuk file berawalan emoji petir, hapus file itu dan ulangi dengan `--class`.

Ganti seluruh isi `app/Livewire/BulkTransactionForm.php` dengan:

```php
<?php

namespace App\Livewire;

use App\Enums\Channel;
use App\Enums\PaymentStatus;
use App\Enums\TransactionStatus;
use App\Models\Customer;
use App\Models\Product;
use App\Services\CustomerPriceService;
use App\Services\ProductSearchService;
use App\Services\ProductService;
use App\Services\TransactionService;
use App\Support\Format;
use App\Support\Parse;
use App\Support\Phone;
use Carbon\Carbon;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Livewire\Component;

/**
 * Input transaksi terlewat: banyak baris barang, dikelompokkan per nomor nota, disimpan sekali tekan.
 *
 * Baris pertama dari setiap nomor nota adalah "baris kepala": tanggal, pelanggan, saluran, dan
 * status bayar nota diambil dari baris itu. Baris lain dengan nomor nota yang sama ikut nota tersebut.
 */
class BulkTransactionForm extends Component
{
    public const MAX_ROWS = 100;

    public string $defaultChannel = 'store';

    public string $defaultPaymentStatus = 'paid';

    public array $rows = [];

    /**
     * Transaksi yang sudah tersimpan pada simpan terakhir, ditampilkan saat masih ada nota yang gagal.
     *
     * @var list<array{id: int, number: string}>
     */
    public array $saved = [];

    public function mount(): void
    {
        $this->rows = [$this->newRow(['nota' => '1', 'date' => now()->subDay()->format('Y-m-d')])];
    }

    private function newRow(array $values = []): array
    {
        return array_merge([
            'key' => (string) Str::uuid(),
            'nota' => '1',
            'date' => '',
            'customer_id' => null,
            'customer_label' => '',
            'customer_search' => '',
            'customer_results' => [],
            'channel' => $this->defaultChannel,
            'payment_status' => $this->defaultPaymentStatus,
            'product_search' => '',
            'product_results' => [],
            'product_id' => null,
            'name' => '',
            'unit' => '',
            'quantity' => '1',
            'unit_price' => '',
            'reference_price' => null,
        ], $values);
    }

    /**
     * Data kepala nota (tanggal, pelanggan, saluran, status bayar) dari satu baris.
     */
    private function headerValues(array $row): array
    {
        return [
            'date' => $row['date'],
            'customer_id' => $row['customer_id'],
            'customer_label' => $row['customer_label'],
            'channel' => $row['channel'],
            'payment_status' => $row['payment_status'],
        ];
    }

    /**
     * "1", " 01 " menjadi "1". Isian yang bukan angka bulat lebih dari 0 menjadi null.
     */
    private static function notaKey(mixed $value): ?string
    {
        $text = trim((string) $value);

        return ctype_digit($text) && (int) $text > 0 ? (string) (int) $text : null;
    }

    /**
     * [nomor nota => index baris kepala]. Baris dengan nomor nota tidak sah menjadi kepala bagi dirinya sendiri.
     */
    private function headerIndexes(): array
    {
        $headers = [];

        foreach ($this->rows as $i => $row) {
            $key = self::notaKey($row['nota']) ?? 'baris-'.$row['key'];
            $headers[$key] ??= $i;
        }

        return $headers;
    }

    private function headerIndexFor(int $index): int
    {
        $key = self::notaKey($this->rows[$index]['nota']) ?? 'baris-'.$this->rows[$index]['key'];

        return $this->headerIndexes()[$key];
    }

    private function isHeader(int $index): bool
    {
        return $this->headerIndexFor($index) === $index;
    }

    public function addRow(): void
    {
        if (count($this->rows) >= self::MAX_ROWS) {
            return;
        }

        $last = $this->rows[array_key_last($this->rows)];
        $header = $this->rows[$this->headerIndexFor(array_key_last($this->rows))];

        $this->rows[] = $this->newRow(array_merge($this->headerValues($header), ['nota' => $last['nota']]));
        $this->refreshPrices();
    }

    public function addNota(): void
    {
        if (count($this->rows) >= self::MAX_ROWS) {
            return;
        }

        $numbers = array_filter(array_map(fn (array $row) => self::notaKey($row['nota']), $this->rows));
        $next = $numbers === [] ? 1 : max(array_map('intval', $numbers)) + 1;
        $header = $this->rows[$this->headerIndexFor(array_key_last($this->rows))];

        $this->rows[] = $this->newRow(['nota' => (string) $next, 'date' => $header['date']]);
    }

    public function removeRow(int $index): void
    {
        if (! isset($this->rows[$index])) {
            return;
        }

        $this->handOverHeader($index);
        unset($this->rows[$index]);
        $this->rows = array_values($this->rows);

        if ($this->rows === []) {
            $this->mount();
        }

        $this->refreshPrices();
    }

    /**
     * Jika baris ini kepala nota, data kepalanya diberikan ke baris berikutnya dengan nomor nota yang sama.
     */
    private function handOverHeader(int $index): void
    {
        if (! $this->isHeader($index)) {
            return;
        }

        $key = self::notaKey($this->rows[$index]['nota']);

        foreach ($this->rows as $i => $row) {
            if ($i > $index && $key !== null && self::notaKey($row['nota']) === $key) {
                $this->rows[$i] = array_merge($row, $this->headerValues($this->rows[$index]));

                return;
            }
        }
    }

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
    {
        foreach ($this->rows as $i => $row) {
            if ($row['payment_status'] === $this->defaultPaymentStatus) {
                $this->rows[$i]['payment_status'] = $value;
            }
        }
    }

    public function updating($property, $value): void
    {
        if (preg_match('/^rows\.(\d+)\.nota$/', $property, $m) && isset($this->rows[(int) $m[1]])) {
            $this->handOverHeader((int) $m[1]);
        }
    }

    public function updated($property, $value): void
    {
        if (! preg_match('/^rows\.(\d+)\.(\w+)$/', $property, $m) || ! isset($this->rows[(int) $m[1]])) {
            return;
        }

        $index = (int) $m[1];
        $term = trim((string) $value);

        match ($m[2]) {
            'product_search' => $this->rows[$index]['product_results'] = $term === '' ? [] : $this->searchProducts($term),
            'customer_search' => $this->rows[$index]['customer_results'] = $term === '' ? [] : $this->searchCustomers($term),
            'date', 'nota' => $this->refreshPrices(),
            default => null,
        };
    }

    /**
     * Sama seperti form transaksi: maksimal 20 barang menurut ProductSearchService,
     * dikelompokkan per satuan lalu urut nama.
     */
    private function searchProducts(string $term): array
    {
        $unitOrder = array_flip(config('shop.units'));
        $ids = array_slice(app(ProductSearchService::class)->matchingIds(Product::selectable(), $term), 0, 20);

        return Product::query()
            ->with('currentPrice')
            ->whereIn('id', $ids)
            ->get()
            ->sortBy([
                fn (Product $a, Product $b) => ($unitOrder[$a->unit] ?? PHP_INT_MAX) <=> ($unitOrder[$b->unit] ?? PHP_INT_MAX),
                fn (Product $a, Product $b) => strcmp($a->name, $b->name),
            ])
            ->values()
            ->map(fn (Product $p) => [
                'id' => $p->id,
                'name' => $p->name,
                'unit' => $p->unit,
                'price' => $p->currentPrice?->sell_price,
            ])
            ->all();
    }

    private function searchCustomers(string $term): array
    {
        $normalized = Phone::normalize($term);

        return Customer::query()
            ->where(function ($query) use ($term, $normalized) {
                $query->where('name', 'like', '%'.$term.'%');
                if ($normalized !== null) {
                    $query->orWhere('phone', 'like', '%'.$normalized.'%');
                }
            })
            ->orderBy('name')
            ->limit(8)
            ->get()
            ->map(fn (Customer $c) => ['id' => $c->id, 'label' => $c->displayName(), 'phone' => $c->phone])
            ->all();
    }

    public function selectProduct(int $index, int $productId): void
    {
        $product = Product::selectable()->find($productId);

        if (! $product || ! isset($this->rows[$index])) {
            return;
        }

        $this->rows[$index] = array_merge($this->rows[$index], [
            'product_id' => $product->id,
            'name' => $product->name,
            'unit' => $product->unit,
            'unit_price' => '',
            'reference_price' => null,
            'product_search' => '',
            'product_results' => [],
        ]);

        $this->refreshPrices();
    }

    public function clearProduct(int $index): void
    {
        if (! isset($this->rows[$index])) {
            return;
        }

        $this->rows[$index] = array_merge($this->rows[$index], [
            'product_id' => null,
            'name' => '',
            'unit' => '',
            'unit_price' => '',
            'reference_price' => null,
        ]);
    }

    public function selectCustomer(int $index, int $customerId): void
    {
        $customer = Customer::find($customerId);

        if (! $customer || ! isset($this->rows[$index])) {
            return;
        }

        $this->rows[$index] = array_merge($this->rows[$index], [
            'customer_id' => $customer->id,
            'customer_label' => $customer->displayName(),
            'customer_search' => '',
            'customer_results' => [],
        ]);

        $this->refreshPrices();
    }

    public function clearCustomer(int $index): void
    {
        if (! isset($this->rows[$index])) {
            return;
        }

        $this->rows[$index] = array_merge($this->rows[$index], [
            'customer_id' => null,
            'customer_label' => '',
            'customer_search' => '',
            'customer_results' => [],
        ]);

        $this->refreshPrices();
    }

    /**
     * Tanggal "Y-m-d" menjadi waktu transaksi: hari ini memakai jam sekarang, tanggal lain jam 12:00.
     * Null jika tanggal kosong atau tidak sah.
     */
    private static function transactedAtFor(string $date): ?Carbon
    {
        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) !== 1) {
            return null;
        }

        try {
            $day = Carbon::createFromFormat('!Y-m-d', $date);
        } catch (\Throwable) {
            return null;
        }

        if ($day->format('Y-m-d') !== $date) {
            return null;
        }

        return $day->isToday() ? now() : $day->setTime(12, 0);
    }

    /**
     * Harga acuan barang untuk satu baris: harga pelanggan pada tanggal nota, atau harga umum pada tanggal nota.
     */
    private function referencePrice(int $productId, array $header): ?int
    {
        $at = self::transactedAtFor($header['date']) ?? now();

        if ($header['customer_id'] !== null) {
            $customerPrice = app(CustomerPriceService::class)->priceAt($header['customer_id'], $productId, $at);

            if ($customerPrice !== null) {
                return $customerPrice;
            }
        }

        return app(ProductService::class)->priceAt($productId, $at);
    }

    /**
     * Baris yang harganya kosong atau belum diubah mengikuti harga acuan terbaru.
     * Dipanggil setiap kali barang, tanggal, pelanggan, atau nomor nota berubah.
     */
    private function refreshPrices(): void
    {
        foreach ($this->rows as $i => $row) {
            if ($row['product_id'] === null) {
                continue;
            }

            $reference = $this->referencePrice($row['product_id'], $this->rows[$this->headerIndexFor($i)]);

            if (trim((string) $row['unit_price']) === '' || Parse::rupiah($row['unit_price']) === $row['reference_price']) {
                $this->rows[$i]['unit_price'] = Format::thousands($reference);
            }

            $this->rows[$i]['reference_price'] = $reference;
        }
    }

    public function rowSubtotal(array $row): int
    {
        $quantity = Parse::quantity($row['quantity'] ?? null);
        $unitPrice = Parse::rupiah($row['unit_price'] ?? null);

        if (! is_numeric($quantity) || ! is_int($unitPrice)) {
            return 0;
        }

        return TransactionService::calculateSubtotal($quantity, $unitPrice);
    }

    public function total(): int
    {
        return array_sum(array_map(fn (array $row) => $this->rowSubtotal($row), $this->rows));
    }

    public function notaCount(): int
    {
        return count($this->headerIndexes());
    }

    public function save(TransactionService $service)
    {
        $this->resetErrorBag();
        $this->saved = [];

        $this->rows = array_values(array_filter(
            $this->rows,
            fn (array $row) => $row['product_id'] !== null || trim($row['product_search']) !== '',
        ));

        if ($this->rows === []) {
            $this->mount();
            $this->addError('rows', 'Isi minimal satu barang.');

            return;
        }

        $groups = [];
        foreach ($this->rows as $i => $row) {
            $key = self::notaKey($row['nota']) ?? 'baris-'.$row['key'];
            $groups[$key][] = $i;
        }

        $errors = [];
        $failedKeys = [];

        foreach ($groups as $indexes) {
            $groupErrors = $this->saveNota($service, $indexes);

            if ($groupErrors !== []) {
                $errors += $groupErrors;
                foreach ($indexes as $i) {
                    $failedKeys[] = $this->rows[$i]['key'];
                }
            }
        }

        if ($failedKeys === []) {
            session()->flash('success', count($this->saved).' transaksi terlewat berhasil disimpan.');

            return $this->redirect(route('transactions.index'));
        }

        $this->rows = array_values(array_filter($this->rows, fn (array $row) => in_array($row['key'], $failedKeys, true)));

        foreach ($this->rows as $i => $row) {
            foreach ($errors[$row['key']] ?? [] as $field => $message) {
                $this->addError("rows.$i.$field", $message);
            }
        }

        $this->addError('rows', 'Nota yang ditandai merah belum tersimpan. Perbaiki lalu tekan "Simpan semua" lagi.');
    }

    /**
     * Simpan satu nota lewat TransactionService. Mengembalikan galat [key baris => [kolom => pesan]],
     * atau array kosong jika berhasil.
     */
    private function saveNota(TransactionService $service, array $indexes): array
    {
        $header = $this->rows[$indexes[0]];
        $headerKey = $header['key'];
        $errors = [];

        if (self::notaKey($header['nota']) === null) {
            $errors[$headerKey]['nota'] = 'Nomor nota harus angka 1 atau lebih.';
        }

        $transactedAt = self::transactedAtFor($header['date']);
        if ($transactedAt === null) {
            $errors[$headerKey]['date'] = 'Isi tanggal transaksi.';
        }

        foreach ($indexes as $i) {
            if ($this->rows[$i]['product_id'] === null) {
                $errors[$this->rows[$i]['key']]['product_search'] = 'Pilih barang dari daftar.';
            }
        }

        if ($errors !== []) {
            return $errors;
        }

        $data = [
            'transacted_at' => $transactedAt->format('Y-m-d H:i:s'),
            'channel' => $header['channel'],
            'payment_status' => $header['payment_status'],
            'paid_amount' => null,
            'note' => null,
            'customer' => $header['customer_id'] !== null ? ['id' => $header['customer_id']] : null,
            'items' => array_map(fn (int $i) => [
                'product_id' => $this->rows[$i]['product_id'],
                'quantity' => $this->rows[$i]['quantity'],
                'unit_price' => Parse::rupiah($this->rows[$i]['unit_price']),
                'discount' => 0,
            ], $indexes),
        ];

        try {
            $transaction = $service->create($data, TransactionStatus::Confirmed, 'bulk');
        } catch (ValidationException $e) {
            foreach ($e->errors() as $field => $messages) {
                [$rowKey, $column] = $this->errorTarget($field, $indexes);
                $errors[$rowKey][$column] ??= $messages[0];
            }

            return $errors;
        }

        $this->saved[] = ['id' => $transaction->id, 'number' => $transaction->number];

        return [];
    }

    /**
     * Galat dari TransactionService ("items.0.quantity", "transacted_at", ...) menjadi [key baris, kolom].
     */
    private function errorTarget(string $field, array $indexes): array
    {
        $headerKey = $this->rows[$indexes[0]]['key'];

        if (preg_match('/^items\.(\d+)\.(\w+)/', $field, $m) && isset($indexes[(int) $m[1]])) {
            $column = match ($m[2]) {
                'quantity' => 'quantity',
                'product_id' => 'product_search',
                default => 'unit_price',
            };

            return [$this->rows[$indexes[(int) $m[1]]]['key'], $column];
        }

        return match (true) {
            $field === 'transacted_at' => [$headerKey, 'date'],
            str_starts_with($field, 'customer') => [$headerKey, 'customer_search'],
            $field === 'channel' => [$headerKey, 'channel'],
            $field === 'payment_status' => [$headerKey, 'payment_status'],
            default => [$headerKey, 'nota'],
        };
    }

    public function render()
    {
        return view('livewire.bulk-transaction-form', [
            'headers' => array_flip($this->headerIndexes()),
            'decimalUnits' => config('shop.decimal_units'),
            'channels' => Channel::cases(),
            'paymentStatuses' => [PaymentStatus::Paid, PaymentStatus::Unpaid],
        ]);
    }
}
```

Catatan untuk kode di atas:

- Komponen tidak membuat `Transaction` sendiri. Setiap nota dikirim ke `TransactionService::create($data, TransactionStatus::Confirmed, 'bulk')`.
- `ValidationException` dari satu nota ditangkap, lalu galatnya dipindahkan ke baris yang tepat (`errorTarget`). Nota berikutnya tetap diproses.
- Method pembantu yang tidak dipanggil dari view sengaja `private`, karena method `public` di komponen Livewire bisa dipanggil dari browser.

### 7. View komponen

Ganti seluruh isi `resources/views/livewire/bulk-transaction-form.blade.php` dengan:

```blade
<div>
    <form wire:submit="save">
        <div class="card mb-3">
            <div class="card-body">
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
                        <label for="defaultPaymentStatus" class="form-label small mb-0">Status bayar bawaan</label>
                        <select id="defaultPaymentStatus" class="form-select form-select-sm" wire:model.live="defaultPaymentStatus">
                            @foreach ($paymentStatuses as $option)
                                <option value="{{ $option->value }}">{{ $option->label() }}</option>
                            @endforeach
                        </select>
                    </div>
                </div>
            </div>
        </div>

        @if (count($saved) > 0)
            <div class="alert alert-success">
                {{ count($saved) }} transaksi tersimpan:
                @foreach ($saved as $t)
                    <a href="{{ route('transactions.show', $t['id']) }}" wire:key="saved-{{ $t['id'] }}">{{ $t['number'] }}</a>@if (! $loop->last), @endif
                @endforeach
            </div>
        @endif
        @error('rows') <div class="alert alert-danger">{{ $message }}</div> @enderror

        <div class="row g-2 d-none d-lg-flex small fw-semibold text-muted px-2 mb-1">
            <div class="col-lg-1">Nota</div>
            <div class="col-lg-2">Tanggal</div>
            <div class="col-lg-3">Pelanggan</div>
            <div class="col-lg-3">Barang</div>
            <div class="col-lg-1">Jumlah</div>
            <div class="col-lg-2">Harga satuan</div>
        </div>

        @foreach ($rows as $i => $row)
            @php($n = $i + 1)
            <div class="border rounded bg-white p-2 mb-2" wire:key="bulk-row-{{ $i }}-{{ $row['key'] }}">
                <div class="row g-2 align-items-start">
                    <div class="col-4 col-lg-1">
                        <label class="form-label small mb-0 d-lg-none">Nota</label>
                        <input type="text" class="form-control @error("rows.$i.nota") is-invalid @enderror" aria-label="Nota baris {{ $n }}" inputmode="numeric" autocomplete="off" wire:model.live.blur="rows.{{ $i }}.nota">
                        @error("rows.$i.nota") <div class="invalid-feedback">{{ $message }}</div> @enderror
                        <button type="button" class="btn btn-link btn-sm text-danger px-0" wire:click="removeRow({{ $i }})">Hapus</button>
                    </div>

                    @if (isset($headers[$i]))
                        <div class="col-8 col-lg-2">
                            <label class="form-label small mb-0 d-lg-none">Tanggal</label>
                            <input type="date" class="form-control @error("rows.$i.date") is-invalid @enderror" aria-label="Tanggal baris {{ $n }}" max="{{ now()->format('Y-m-d') }}" wire:model.live="rows.{{ $i }}.date">
                            @error("rows.$i.date") <div class="invalid-feedback">{{ $message }}</div> @enderror
                        </div>
                        <div class="col-12 col-lg-3">
                            <label class="form-label small mb-0 d-lg-none">Pelanggan</label>
                            @if ($row['customer_id'] !== null)
                                <div class="d-flex justify-content-between align-items-center gap-2">
                                    <span class="small">{{ $row['customer_label'] }}</span>
                                    <button type="button" class="btn btn-outline-secondary btn-sm" wire:click="clearCustomer({{ $i }})">Ganti</button>
                                </div>
                            @else
                                <input type="text" class="form-control @error("rows.$i.customer_search") is-invalid @enderror" aria-label="Pelanggan baris {{ $n }}" placeholder="Pembeli umum" autocomplete="off" wire:model.live.debounce.300ms="rows.{{ $i }}.customer_search">
                                @error("rows.$i.customer_search") <div class="invalid-feedback">{{ $message }}</div> @enderror
                                @if (count($row['customer_results']) > 0)
                                    <div class="list-group mt-1">
                                        @foreach ($row['customer_results'] as $c)
                                            <button type="button" class="list-group-item list-group-item-action small" wire:key="bulk-cust-{{ $row['key'] }}-{{ $c['id'] }}" wire:click="selectCustomer({{ $i }}, {{ $c['id'] }})">
                                                {{ $c['label'] }}@if ($c['phone']) <span class="text-muted">({{ $c['phone'] }})</span>@endif
                                            </button>
                                        @endforeach
                                    </div>
                                @endif
                            @endif
                            <div class="row g-1 mt-1">
                                <div class="col-6">
                                    <select class="form-select form-select-sm @error("rows.$i.channel") is-invalid @enderror" aria-label="Saluran baris {{ $n }}" wire:model="rows.{{ $i }}.channel">
                                        @foreach ($channels as $option)
                                            <option value="{{ $option->value }}">{{ $option->label() }}</option>
                                        @endforeach
                                    </select>
                                </div>
                                <div class="col-6">
                                    <select class="form-select form-select-sm @error("rows.$i.payment_status") is-invalid @enderror" aria-label="Status bayar baris {{ $n }}" wire:model="rows.{{ $i }}.payment_status">
                                        @foreach ($paymentStatuses as $option)
                                            <option value="{{ $option->value }}">{{ $option->label() }}</option>
                                        @endforeach
                                    </select>
                                </div>
                            </div>
                        </div>
                    @else
                        <div class="col-8 col-lg-5">
                            <div class="form-control-plaintext small text-muted">Ikut nota {{ $row['nota'] }}</div>
                        </div>
                    @endif

                    <div class="col-12 col-lg-3">
                        <label class="form-label small mb-0 d-lg-none">Barang</label>
                        @if ($row['product_id'] !== null)
                            <div class="d-flex justify-content-between align-items-center gap-2">
                                <span class="small fw-semibold">{{ $row['name'] }} <span class="text-muted fw-normal">({{ $row['unit'] }})</span></span>
                                <button type="button" class="btn btn-outline-secondary btn-sm" wire:click="clearProduct({{ $i }})">Ganti</button>
                            </div>
                        @else
                            <input type="text" class="form-control @error("rows.$i.product_search") is-invalid @enderror" aria-label="Barang baris {{ $n }}" placeholder="Ketik nama barang" autocomplete="off" wire:model.live.debounce.300ms="rows.{{ $i }}.product_search">
                            @error("rows.$i.product_search") <div class="invalid-feedback">{{ $message }}</div> @enderror
                            @if (count($row['product_results']) > 0)
                                @include('livewire._product-results', ['results' => $row['product_results'], 'i' => $i, 'keyPrefix' => 'bulk-res-'.$row['key']])
                            @endif
                        @endif
                    </div>

                    <div class="col-4 col-lg-1">
                        <label class="form-label small mb-0 d-lg-none">Jumlah</label>
                        <input type="text" class="form-control @error("rows.$i.quantity") is-invalid @enderror" aria-label="Jumlah baris {{ $n }}"
                               inputmode="{{ in_array($row['unit'], $decimalUnits, true) ? 'decimal' : 'numeric' }}" autocomplete="off" data-clear-default="1" wire:model.live.blur="rows.{{ $i }}.quantity">
                        @error("rows.$i.quantity") <div class="invalid-feedback">{{ $message }}</div> @enderror
                    </div>

                    <div class="col-8 col-lg-2">
                        <label class="form-label small mb-0 d-lg-none">Harga satuan</label>
                        <input type="text" class="form-control @error("rows.$i.unit_price") is-invalid @enderror" aria-label="Harga baris {{ $n }}" inputmode="numeric" autocomplete="off" data-rupiah wire:model.live.blur="rows.{{ $i }}.unit_price">
                        @error("rows.$i.unit_price") <div class="invalid-feedback">{{ $message }}</div> @enderror
                        <div class="form-text">Subtotal: {{ \App\Support\Format::rupiah($this->rowSubtotal($row)) }}</div>
                    </div>
                </div>
            </div>
        @endforeach

        <div class="d-flex flex-wrap gap-2 mb-3">
            <button type="button" class="btn btn-outline-primary" wire:click="addRow" @disabled(count($rows) >= \App\Livewire\BulkTransactionForm::MAX_ROWS)>+ Tambah barang</button>
            <button type="button" class="btn btn-outline-primary" wire:click="addNota" @disabled(count($rows) >= \App\Livewire\BulkTransactionForm::MAX_ROWS)>+ Nota baru</button>
        </div>
        @if (count($rows) >= \App\Livewire\BulkTransactionForm::MAX_ROWS)
            <p class="small text-muted">Maksimal {{ \App\Livewire\BulkTransactionForm::MAX_ROWS }} baris sekali simpan.</p>
        @endif

        <div class="sticky-actions bg-white border-top p-3">
            <div class="d-flex justify-content-between align-items-center mb-2">
                <span>{{ $this->notaCount() }} nota, {{ count($rows) }} baris</span>
                <strong>{{ \App\Support\Format::rupiah($this->total()) }}</strong>
            </div>
            <button type="submit" class="btn btn-primary w-100" wire:loading.attr="disabled">Simpan semua</button>
        </div>
    </form>
</div>
```

Catatan untuk view di atas:

- `wire:key` baris memakai index DAN key unik (`bulk-row-{{ $i }}-{{ $row['key'] }}`). Ini disengaja. Jika hanya memakai key unik, setelah baris di atasnya tersimpan atau dihapus, isian di baris yang bergeser tampil kosong walaupun datanya masih ada di server. Jangan "merapikannya" menjadi key unik saja.
- Hasil cari barang memakai partial lama `livewire._product-results`. Partial itu memanggil `selectProduct(index, id)`, yang nama dan urutan parameternya sama di komponen ini. Jangan mengubah partial itu.
- Label di HP memakai `d-lg-none`. Setiap kolom punya `aria-label` ("Barang baris 1", "Harga baris 2", dan seterusnya) karena label di desktop disembunyikan. Tes e2e memakai `aria-label` itu.

### 8. Tombol di daftar transaksi

Di `resources/views/transactions/index.blade.php`, ganti baris:

```blade
        <a href="{{ route('transactions.create') }}" class="btn btn-primary btn-sm">Transaksi baru</a>
```

dengan:

```blade
        <div class="d-flex gap-2">
            <a href="{{ route('transactions.bulk') }}" class="btn btn-outline-primary btn-sm">Input terlewat</a>
            <a href="{{ route('transactions.create') }}" class="btn btn-primary btn-sm">Transaksi baru</a>
        </div>
```

### 9. README proyek

Perbarui `README.md` di akar proyek:

- Pada baris `Status`, ganti `Tugas 01 sampai 29` menjadi `Tugas 01 sampai 30`.
- Di bagian "Fitur tahap 1", tepat di bawah butir `- **Alamat pelanggan baru**: ...`, tambahkan:

  ```
  - **Input transaksi terlewat**: banyak transaksi yang terlewat dicatat sekaligus dalam satu tabel (satu baris satu barang, dikelompokkan per nomor nota), lalu disimpan sekali tekan. Harga otomatis memakai harga pada tanggal transaksi. Nota yang salah tetap di layar untuk diperbaiki, nota lain langsung tersimpan
  ```

- Di bagian "Struktur proyek", ganti `app/Livewire/          TransactionForm` menjadi `app/Livewire/          TransactionForm, BulkTransactionForm`.
- Di bagian "Rute", baris `Transaksi`, tambahkan `` `GET /transactions/bulk`, `` tepat setelah `` `GET /transactions/create`, ``.

Bagian lain README tidak diubah.

## Tes yang wajib ada

Buat `tests/Feature/BulkTransactionTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Enums\PaymentStatus;
use App\Enums\TransactionStatus;
use App\Livewire\BulkTransactionForm;
use App\Models\Customer;
use App\Models\CustomerPrice;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\Transaction;
use App\Models\User;
use App\Services\CustomerPriceService;
use App\Services\ProductService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use Tests\TestCase;

class BulkTransactionTest extends TestCase
{
    use RefreshDatabase;

    private Product $gula;

    private Product $beras;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow(Carbon::parse('2026-12-05 09:30:00'));
        $this->actingAs(User::factory()->create());

        // Harga gula: 15.000 sejak 30 hari lalu, naik menjadi 18.000 sejak 2 hari lalu.
        $this->gula = Product::factory()->create(['name' => 'GULA PASIR', 'unit' => 'kg']);
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 15000, 'effective_from' => now()->subDays(30)]);
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 18000, 'effective_from' => now()->subDays(2)]);

        $this->beras = Product::factory()->create(['name' => 'BERAS', 'unit' => 'karung']);
        ProductPrice::factory()->for($this->beras)->create(['sell_price' => 250000, 'effective_from' => now()->subDays(30)]);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_guest_is_redirected_to_login(): void
    {
        auth()->logout();
        $this->get('/transactions/bulk')->assertRedirect('/login');
    }

    public function test_page_contains_component_and_index_links_to_it(): void
    {
        $this->get('/transactions/bulk')->assertOk()->assertSee('Input transaksi terlewat')->assertSeeLivewire(BulkTransactionForm::class);
        $this->get('/transactions')->assertOk()->assertSee(route('transactions.bulk'));
    }

    public function test_new_form_has_one_row_dated_yesterday(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->assertCount('rows', 1)
            ->assertSet('rows.0.nota', '1')
            ->assertSet('rows.0.date', '2026-12-04')
            ->assertSet('rows.0.channel', 'store')
            ->assertSet('rows.0.payment_status', 'paid');
    }

    public function test_product_search_uses_typo_tolerant_search(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->set('rows.0.product_search', 'gual')
            ->assertSet('rows.0.product_results.0.id', $this->gula->id);
    }

    public function test_selecting_product_fills_price_on_that_date(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->set('rows.0.date', '2026-11-25')
            ->call('selectProduct', 0, $this->gula->id)
            ->assertSet('rows.0.unit_price', '15.000')
            ->set('rows.0.date', '2026-12-04')
            ->assertSet('rows.0.unit_price', '18.000');
    }

    public function test_typed_price_is_kept_when_date_changes(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->set('rows.0.unit_price', '17.000')
            ->set('rows.0.date', '2026-11-25')
            ->assertSet('rows.0.unit_price', '17.000');
    }

    public function test_customer_price_on_that_date_is_used(): void
    {
        $sari = Customer::factory()->create(['name' => 'BU SARI']);
        app(CustomerPriceService::class)->set($sari->id, $this->gula->id, 14000, effectiveFrom: now()->subDays(20));

        Livewire::test(BulkTransactionForm::class)
            ->set('rows.0.date', '2026-11-25')
            ->call('selectProduct', 0, $this->gula->id)
            ->assertSet('rows.0.unit_price', '15.000')
            ->call('selectCustomer', 0, $sari->id)
            ->assertSet('rows.0.unit_price', '14.000')
            ->call('clearCustomer', 0)
            ->assertSet('rows.0.unit_price', '15.000');
    }

    public function test_save_one_row_creates_confirmed_bulk_transaction(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->set('rows.0.date', '2026-11-25')
            ->call('selectProduct', 0, $this->gula->id)
            ->set('rows.0.quantity', '2')
            ->call('save')
            ->assertHasNoErrors()
            ->assertRedirect(route('transactions.index'));

        $transaction = Transaction::with('items')->sole();
        $this->assertSame(TransactionStatus::Confirmed, $transaction->status);
        $this->assertSame('bulk', $transaction->input_source);
        $this->assertSame('2026-11-25 12:00', $transaction->transacted_at->format('Y-m-d H:i'));
        $this->assertSame('TRX-20261125-001', $transaction->number);
        $this->assertSame(30000, $transaction->total);
        $this->assertSame(30000, $transaction->paid_amount);
        $this->assertSame(15000, $transaction->items[0]->unit_price);
        $this->assertSame(15000, $transaction->items[0]->list_price);
        $this->assertSame('1 transaksi terlewat berhasil disimpan.', session('success'));
    }

    public function test_rows_with_same_nota_become_one_transaction(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->call('addRow')
            ->call('selectProduct', 1, $this->beras->id)
            ->call('addNota')
            ->call('selectProduct', 2, $this->beras->id)
            ->call('save')
            ->assertHasNoErrors();

        $this->assertSame(2, Transaction::count());
        $first = Transaction::orderBy('id')->first();
        $this->assertSame(2, $first->items()->count());
        $this->assertSame(18000 + 250000, $first->total);
        $this->assertSame(1, Transaction::orderByDesc('id')->first()->items()->count());
    }

    public function test_add_row_copies_header_and_add_nota_increments_number(): void
    {
        $sari = Customer::factory()->create(['name' => 'BU SARI']);

        Livewire::test(BulkTransactionForm::class)
            ->set('rows.0.date', '2026-11-25')
            ->call('selectCustomer', 0, $sari->id)
            ->set('rows.0.payment_status', 'unpaid')
            ->call('addRow')
            ->assertSet('rows.1.nota', '1')
            ->assertSet('rows.1.customer_id', $sari->id)
            ->call('addNota')
            ->assertSet('rows.2.nota', '2')
            ->assertSet('rows.2.date', '2026-11-25')
            ->assertSet('rows.2.customer_id', null)
            ->assertSet('rows.2.payment_status', 'paid');
    }

    public function test_follower_rows_use_header_values(): void
    {
        $sari = Customer::factory()->create(['name' => 'BU SARI']);

        Livewire::test(BulkTransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->call('addNota')
            ->call('selectProduct', 1, $this->beras->id)
            ->set('rows.1.nota', '1')
            ->call('selectCustomer', 0, $sari->id)
            ->set('rows.0.payment_status', 'unpaid')
            ->set('rows.0.date', '2026-11-20')
            ->call('save')
            ->assertHasNoErrors();

        $transaction = Transaction::sole();
        $this->assertSame($sari->id, $transaction->customer_id);
        $this->assertSame(PaymentStatus::Unpaid, $transaction->payment_status);
        $this->assertSame(0, $transaction->paid_amount);
        $this->assertSame('2026-11-20', $transaction->transacted_at->format('Y-m-d'));
        $this->assertSame(2, $transaction->items()->count());
    }

    public function test_removing_header_row_hands_header_to_next_row(): void
    {
        $sari = Customer::factory()->create(['name' => 'BU SARI']);

        Livewire::test(BulkTransactionForm::class)
            ->call('addRow')
            ->set('rows.0.date', '2026-11-20')
            ->call('selectCustomer', 0, $sari->id)
            ->call('removeRow', 0)
            ->assertCount('rows', 1)
            ->assertSet('rows.0.date', '2026-11-20')
            ->assertSet('rows.0.customer_id', $sari->id);
    }

    public function test_bulk_save_does_not_add_price_history(): void
    {
        $sari = Customer::factory()->create(['name' => 'BU SARI']);

        Livewire::test(BulkTransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->call('selectCustomer', 0, $sari->id)
            ->set('rows.0.unit_price', '16.500')
            ->call('save')
            ->assertHasNoErrors();

        $this->assertSame(3, ProductPrice::count());
        $this->assertSame(0, CustomerPrice::count());
        $item = Transaction::sole()->items()->sole();
        $this->assertSame(16500, $item->unit_price);
        $this->assertSame(18000, $item->list_price);
        $this->assertNull($item->customer_price);
    }

    public function test_customer_price_copy_is_taken_on_transaction_date(): void
    {
        $sari = Customer::factory()->create(['name' => 'BU SARI']);
        app(CustomerPriceService::class)->set($sari->id, $this->gula->id, 14000, effectiveFrom: now()->subDays(20));
        app(CustomerPriceService::class)->set($sari->id, $this->gula->id, 17000, effectiveFrom: now()->subDay());

        Livewire::test(BulkTransactionForm::class)
            ->set('rows.0.date', '2026-11-25')
            ->call('selectCustomer', 0, $sari->id)
            ->call('selectProduct', 0, $this->gula->id)
            ->call('save')
            ->assertHasNoErrors();

        $item = Transaction::sole()->items()->sole();
        $this->assertSame(14000, $item->unit_price);
        $this->assertSame(14000, $item->customer_price);
        $this->assertSame(15000, $item->list_price);
    }

    public function test_today_uses_current_time(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->set('rows.0.date', '2026-12-05')
            ->call('selectProduct', 0, $this->gula->id)
            ->call('save')
            ->assertHasNoErrors();

        $this->assertSame('2026-12-05 09:30', Transaction::sole()->transacted_at->format('Y-m-d H:i'));
    }

    public function test_valid_notas_are_saved_and_invalid_nota_stays(): void
    {
        $component = Livewire::test(BulkTransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->call('addNota')
            ->call('selectProduct', 1, $this->beras->id)
            ->set('rows.1.quantity', '1,5')
            ->call('save')
            ->assertHasErrors(['rows.0.quantity', 'rows'])
            ->assertNoRedirect()
            ->assertCount('rows', 1)
            ->assertSet('rows.0.product_id', $this->beras->id)
            ->assertCount('saved', 1)
            ->assertSee('1 transaksi tersimpan');

        $this->assertSame(1, Transaction::count());
        $this->assertSame(1, Transaction::sole()->items()->count());

        $component->set('rows.0.quantity', '2')
            ->call('save')
            ->assertHasNoErrors()
            ->assertRedirect(route('transactions.index'));

        $this->assertSame(2, Transaction::count());
    }

    public function test_one_wrong_row_rejects_its_whole_nota(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->call('addRow')
            ->set('rows.1.product_search', 'barang tidak ada')
            ->call('save')
            ->assertHasErrors(['rows.1.product_search'])
            ->assertCount('rows', 2);

        $this->assertSame(0, Transaction::count());
    }

    public function test_future_date_is_rejected(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->set('rows.0.date', '2026-12-06')
            ->call('selectProduct', 0, $this->gula->id)
            ->call('save')
            ->assertHasErrors(['rows.0.date']);

        $this->assertSame(0, Transaction::count());
    }

    public function test_empty_date_and_invalid_nota_are_rejected(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->set('rows.0.date', '')
            ->call('selectProduct', 0, $this->gula->id)
            ->call('addNota')
            ->call('selectProduct', 1, $this->beras->id)
            ->set('rows.1.nota', 'a')
            ->call('save')
            ->assertHasErrors(['rows.0.date', 'rows.1.nota']);

        $this->assertSame(0, Transaction::count());
    }

    public function test_empty_price_is_rejected(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->set('rows.0.unit_price', '')
            ->call('save')
            ->assertHasErrors(['rows.0.unit_price']);

        $this->assertSame(0, Transaction::count());
    }

    public function test_empty_form_shows_error(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->call('save')
            ->assertHasErrors(['rows'])
            ->assertCount('rows', 1);

        $this->assertSame(0, Transaction::count());
    }

    public function test_empty_rows_are_ignored(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->call('addRow')
            ->call('save')
            ->assertHasNoErrors();

        $this->assertSame(1, Transaction::sole()->items()->count());
    }

    public function test_changing_default_payment_status_updates_untouched_notas(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->call('addNota')
            ->set('rows.1.payment_status', 'unpaid')
            ->set('defaultPaymentStatus', 'unpaid')
            ->assertSet('rows.0.payment_status', 'unpaid')
            ->set('defaultChannel', 'whatsapp')
            ->assertSet('rows.0.channel', 'whatsapp')
            ->assertSet('rows.1.channel', 'whatsapp')
            ->call('addNota')
            ->assertSet('rows.2.payment_status', 'unpaid')
            ->assertSet('rows.2.channel', 'whatsapp');
    }

    public function test_row_limit(): void
    {
        $component = Livewire::test(BulkTransactionForm::class);

        for ($i = 1; $i < BulkTransactionForm::MAX_ROWS + 5; $i++) {
            $component->call('addRow');
        }

        $component->assertCount('rows', BulkTransactionForm::MAX_ROWS);
    }

    public function test_product_price_at_falls_back_to_first_price(): void
    {
        $service = app(ProductService::class);

        $this->assertSame(15000, $service->priceAt($this->gula->id, now()->subDays(10)));
        $this->assertSame(18000, $service->priceAt($this->gula->id, now()));
        $this->assertSame(15000, $service->priceAt($this->gula->id, now()->subDays(100)));
        $this->assertNull($service->priceAt(Product::factory()->create()->id, now()));
    }
}
```

Tes memakai `Carbon::setTestNow('2026-12-05 09:30:00')`, jadi "kemarin" selalu `2026-12-04`. Jangan menggantinya dengan tanggal sekarang.

Buat `tests/e2e/input-transaksi-terlewat.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

const noOverflow = async (page) => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
};

async function createProduct(page, name, price) {
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await page.getByLabel('Satuan').selectOption('pcs');
    await page.getByLabel('Harga jual').fill(price);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
}

async function pickProduct(page, row, search, name) {
    await page.getByLabel(`Barang baris ${row}`).fill(search);
    await page.getByRole('button', { name: new RegExp(name, 'i') }).click();
    await expect(page.getByLabel(`Barang baris ${row}`)).toHaveCount(0);
}

test('input transaksi terlewat: beberapa nota sekali simpan', async ({ page }) => {
    const suffix = Date.now();
    const kopi = `Kopi Terlewat ${suffix}`;
    const teh = `Teh Terlewat ${suffix}`;
    const customer = `Bu Tini ${suffix}`;

    await createProduct(page, kopi, '3000');
    await createProduct(page, teh, '2500');
    await page.goto('/customers/create');
    await page.getByLabel('Nama').fill(customer);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/customers$/);

    await page.goto('/transactions');
    await page.getByRole('link', { name: 'Input terlewat' }).click();
    await page.waitForURL(/\/transactions\/bulk$/);
    await expect(page.getByRole('heading', { name: 'Input transaksi terlewat' })).toBeVisible();

    // Nota 1: dua barang, pembeli umum.
    await pickProduct(page, 1, `kopi terlewat ${suffix}`, kopi);
    await expect(page.getByLabel('Harga baris 1')).toHaveValue('3.000');
    await page.getByLabel('Jumlah baris 1').fill('2');
    await page.getByLabel('Jumlah baris 1').blur();
    await page.getByRole('button', { name: '+ Tambah barang' }).click();
    await expect(page.getByText('Ikut nota 1')).toBeVisible();
    await pickProduct(page, 2, `teh terlewat ${suffix}`, teh);

    // Nota 2: pelanggan, belum bayar, harga diubah.
    await page.getByRole('button', { name: '+ Nota baru' }).click();
    await expect(page.getByLabel('Nota baris 3')).toHaveValue('2');
    await page.getByLabel('Pelanggan baris 3').fill(customer);
    await page.getByRole('button', { name: new RegExp(customer, 'i') }).click();
    await page.getByLabel('Status bayar baris 3').selectOption('unpaid');
    await pickProduct(page, 3, `kopi terlewat ${suffix}`, kopi);
    await page.getByLabel('Harga baris 3').fill('2800');
    await page.getByLabel('Harga baris 3').blur();

    await expect(page.getByText('2 nota, 3 baris')).toBeVisible();
    await expect(page.getByText('Rp11.300')).toBeVisible();
    await noOverflow(page);

    // Tampilan desktop: kepala tabel terlihat dan tetap tanpa gulir mendatar.
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(page.getByText('Harga satuan').first()).toBeVisible();
    await noOverflow(page);
    await page.setViewportSize({ width: 375, height: 800 });
    await noOverflow(page);

    await page.getByRole('button', { name: 'Simpan semua' }).click();
    await page.waitForURL(/\/transactions$/);
    await expect(page.getByText('2 transaksi terlewat berhasil disimpan.')).toBeVisible();
    await expect(page.getByText(customer.toUpperCase())).toBeVisible();
});

test('input transaksi terlewat: nota yang salah tetap di layar, nota lain tersimpan', async ({ page }) => {
    const suffix = Date.now();
    const roti = `Roti Terlewat ${suffix}`;

    await createProduct(page, roti, '5000');
    await page.goto('/transactions/bulk');

    await pickProduct(page, 1, `roti terlewat ${suffix}`, roti);
    await page.getByRole('button', { name: '+ Nota baru' }).click();
    await page.getByLabel('Barang baris 2').fill('tidak dipilih');

    await page.getByRole('button', { name: 'Simpan semua' }).click();
    await expect(page.getByText('1 transaksi tersimpan')).toBeVisible();
    await expect(page.getByText('Pilih barang dari daftar.')).toBeVisible();
    await expect(page.getByLabel('Barang baris 1')).toHaveValue('tidak dipilih');
    await noOverflow(page);
});
```

Tes lama tidak perlu diubah dan harus tetap lulus.

## Kriteria selesai

- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua. Jumlah tes bertambah 25.
- [ ] `npm run test:e2e` lulus semua. Jumlah tes bertambah 2.
- [ ] `php artisan route:list --path=transactions` menampilkan `transactions.bulk` di atas `transactions.show`.
- [ ] Di daftar transaksi ada tombol "Input terlewat" yang membuka `/transactions/bulk`.
- [ ] Memilih barang mengisi harga pada tanggal nota. Mengganti tanggal ke sebelum harga naik mengganti harganya ke harga lama.
- [ ] Baris dengan nomor nota sama tersimpan sebagai satu transaksi. "+ Nota baru" membuat transaksi terpisah.
- [ ] Nota dengan satu baris salah tidak tersimpan dan tetap di layar dengan tanda merah. Nota lain tersimpan dan nomornya tampil.
- [ ] Menyimpan dari halaman ini tidak menambah baris di `product_prices` maupun `customer_prices`.
- [ ] Transaksi tersimpan berstatus Dikonfirmasi, `input_source` `bulk`, dan muncul di laporan harian pada tanggalnya.
- [ ] Rapi di lebar 375px (kotak bertumpuk) dan di desktop 1280px (satu baris satu garis dengan kepala tabel), tanpa gulir mendatar.
- [ ] Form transaksi biasa tetap berjalan seperti sebelumnya.
- [ ] `README.md` proyek sudah diperbarui.

Pada laporan selesai, tambahkan baris `Hasil npm run test:e2e: <jumlah lulus dan gagal, atau "tidak dijalankan" beserta alasannya>` di bawah `Hasil npm run build`.

## Jangan lakukan

- Jangan membuat barang baru atau pelanggan baru dari halaman ini.
- Jangan menambah riwayat harga dari halaman ini, dan jangan menambah pilihan "Jadikan harga baru" atau "Jadikan harga pelanggan".
- Jangan menambah status "Sebagian", draf, diskon, atau catatan di halaman ini.
- Jangan membuat `Transaction` atau `TransactionItem` langsung di komponen. Semua lewat `TransactionService::create`.
- Jangan membungkus semua nota dalam satu `DB::transaction`. Setiap nota berdiri sendiri, agar nota yang benar tetap tersimpan.
- Jangan mengubah perilaku `TransactionService::update` atau form transaksi biasa.
- Jangan mengubah `_product-results.blade.php`, `rupiah.js`, atau `clear-default.js`.
- Jangan membuat komponen Livewire lain selain `BulkTransactionForm`.
- Jangan memasang paket apa pun, termasuk pustaka tabel atau spreadsheet.
- Jangan menghapus atau melemahkan tes agar lulus.
