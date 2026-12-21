# Tugas 81: Simpan Transaksi Langsung ke Server (Rute dan Data Form)

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, lalu `00f-aturan-tanpa-offline.md`
Prasyarat: tugas 01 sampai 80 selesai.

## Tujuan

Langkah pertama menghapus fitur offline. Tugas ini hanya **menambah** di sisi server: rute untuk menyimpan transaksi, input transaksi terlewat, dan drafnya, ditambah data barang dan pelanggan untuk form. Form di layar belum berubah dan masih menyimpan ke HP dulu. Form baru dipindah di tugas 83 dan 84.

| Rute baru | Isi |
|---|---|
| `POST /transactions` | Simpan transaksi atau draf baru |
| `PUT /transactions/{transaction}` | Simpan ubahan transaksi atau draf |
| `POST /transactions/bulk` | Simpan banyak nota dari input transaksi terlewat |
| `PUT /transactions/bulk/draft` | "Simpan draf" input transaksi terlewat |
| `DELETE /transactions/bulk/draft` | "Buang draf" input transaksi terlewat |

Aturan yang dibuat di sini:

| Aturan | Isi |
|---|---|
| Waktu | `transacted_at` kosong berarti tanggal berjalan: dipakai waktu server saat simpan. Waktu yang diisi manual dikirim sebagai `YYYY-MM-DDTHH:mm` |
| Cegah simpan ganda | Setiap form membawa `uuid`. Jika transaksi dengan `uuid` itu sudah ada, server membuka transaksi itu dan tidak membuat yang baru |
| Cegah saling timpa | Form ubah membawa `version`. Jika sudah berbeda dengan di database, ubahan ditolak dengan galat di kunci `status` |
| Input transaksi terlewat | Setiap nota disimpan sendiri-sendiri (aturan bisnis 18). Nota yang salah dilaporkan lewat session `bulk_result`, nota lain tetap tersimpan |
| Draf input transaksi terlewat | Kembali disimpan di tabel `bulk_transaction_drafts` seperti tugas 39. Hanya ada satu draf |
| Data form | `FormCatalogService` mengirim barang yang bisa dipilih, harga, pelanggan, dan harga pelanggan bersama halaman, agar pencarian tidak perlu bertanya ke server setiap mengetik |

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 51, rute simpan | Transaksi dari form hanya lewat `/sync/push` | Ada rute biasa. `/sync/push` tetap ada sampai tugas 85 |
| 51, `version` | Diperiksa di `SyncService` | `TransactionService::update()` punya parameter keempat `$version` |
| 39, draf | `BulkTransactionDraft::replaceWith()` menerima baris apa adanya | Baris dirapikan dulu dengan `BulkTransactionDraft::cleanRow()` |

### Tes lama yang diubah atau dihapus

Tidak ada.

## Yang dibuat

- `app/Http/Controllers/BulkTransactionController.php`
- `app/Services/FormCatalogService.php`
- `tests/Feature/BulkTransactionStoreTest.php`
- `tests/Feature/FormCatalogTest.php`
- `tests/Feature/TransactionStoreTest.php`

## Yang diubah

- `app/Http/Controllers/TransactionController.php`
- `app/Models/BulkTransactionDraft.php`
- `app/Services/TransactionService.php`
- `routes/web.php`

## Langkah

Kerjakan berurutan. Setiap potongan "Ganti ... menjadi ..." harus cocok persis dan hanya ada di satu tempat. Jika tidak cocok, berhenti dan laporkan.

### 1. Data untuk form

Kelas baru. Harga dikirim urut dari yang terbaru, dan harga terjadwal (belum berlaku) tidak dikirim.

Buat `app/Services/FormCatalogService.php` dengan isi persis ini:

```php
<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\CustomerPrice;
use App\Models\Product;
use App\Models\ProductPrice;
use Carbon\Carbon;

/**
 * Daftar barang, harga, dan pelanggan yang dimuat bersama form transaksi dan input transaksi terlewat (tugas 81).
 * Pencarian dan harga acuan dihitung di browser dari data ini (resources/js/lib/catalog.ts), tanpa permintaan ke server
 * setiap kali mengetik.
 */
class FormCatalogService
{
    /**
     * $withHistory false (form transaksi): hanya harga yang berlaku sekarang.
     * $withHistory true (input transaksi terlewat): semua harga sampai sekarang, karena harga acuan mengikuti tanggal nota.
     * Harga selalu urut dari yang terbaru. Harga terjadwal tidak dikirim.
     *
     * @return array{products: list<array<string, mixed>>, customers: list<array<string, mixed>>, customer_prices: list<array<string, mixed>>}
     */
    public function build(bool $withHistory = false): array
    {
        return [
            'products' => $this->products($withHistory),
            'customers' => $this->customers(),
            'customer_prices' => $this->customerPrices($withHistory),
        ];
    }

    /**
     * Barang yang bisa dipilih di transaksi (Aktif atau Perlu dirapikan), urut nama.
     *
     * @return list<array<string, mixed>>
     */
    private function products(bool $withHistory): array
    {
        $prices = [];

        foreach (ProductPrice::query()
            ->whereIn('product_id', Product::selectable()->select('id'))
            ->where('effective_from', '<=', now())
            ->orderByDesc('effective_from')
            ->orderByDesc('id')
            ->toBase()
            ->get(['product_id', 'sell_price', 'effective_from']) as $row) {
            if ($withHistory || ! isset($prices[$row->product_id])) {
                $prices[$row->product_id][] = [
                    'sell_price' => (int) $row->sell_price,
                    'effective_from' => Carbon::parse($row->effective_from)->toIso8601String(),
                ];
            }
        }

        $result = [];

        foreach (Product::selectable()->orderBy('name')->orderBy('id')->toBase()->get(['id', 'name', 'unit']) as $row) {
            $result[] = [
                'id' => (int) $row->id,
                'name' => $row->name,
                'unit' => $row->unit,
                'prices' => $prices[$row->id] ?? [],
            ];
        }

        return $result;
    }

    /**
     * Semua pelanggan, urut nama.
     *
     * @return list<array<string, mixed>>
     */
    private function customers(): array
    {
        $result = [];

        foreach (Customer::query()->orderBy('name')->orderBy('id')->toBase()->get(['id', 'name', 'phone', 'address', 'sale_type']) as $row) {
            $result[] = [
                'id' => (int) $row->id,
                'name' => $row->name,
                'phone' => $row->phone,
                'address' => $row->address,
                'sale_type' => $row->sale_type,
            ];
        }

        return $result;
    }

    /**
     * Harga pelanggan. sell_price null berarti harga khusus dihentikan sejak waktu itu (hanya dikirim dengan riwayat).
     *
     * @return list<array<string, mixed>>
     */
    private function customerPrices(bool $withHistory): array
    {
        $result = [];
        $seen = [];

        foreach (CustomerPrice::query()
            ->where('effective_from', '<=', now())
            ->orderByDesc('effective_from')
            ->orderByDesc('id')
            ->toBase()
            ->get(['customer_id', 'product_id', 'sell_price', 'effective_from']) as $row) {
            $key = $row->customer_id.':'.$row->product_id;

            if (! $withHistory && (isset($seen[$key]) || $row->sell_price === null)) {
                $seen[$key] = true;

                continue;
            }

            $seen[$key] = true;
            $result[] = [
                'customer_id' => (int) $row->customer_id,
                'product_id' => (int) $row->product_id,
                'sell_price' => $row->sell_price === null ? null : (int) $row->sell_price,
                'effective_from' => Carbon::parse($row->effective_from)->toIso8601String(),
            ];
        }

        return $result;
    }
}
```

### 2. Pemeriksaan versi di `TransactionService`

Versi dinaikkan sendiri di `update()`, karena mengganti barang saja (total sama) tidak mengubah kolom lain di tabel `transactions`.

`app/Services/TransactionService.php`:

Ganti (1 dari 2):

```php
    public function update(Transaction $transaction, array $data, TransactionStatus $status): Transaction
    {
        if (! $transaction->isEditable()) {
```

menjadi:

```php
    /**
     * $version: nomor versi transaksi saat form dibuka (tugas 81). Jika sudah berbeda, transaksi ini disimpan dari tempat lain
     * sesudahnya dan perubahan ini ditolak. null: tanpa pemeriksaan versi.
     */
    public function update(Transaction $transaction, array $data, TransactionStatus $status, ?int $version = null): Transaction
    {
        if ($version !== null && $version !== (int) $transaction->getAttribute('version')) {
            throw ValidationException::withMessages(['status' => 'Transaksi ini sudah diubah di perangkat lain atau sudah tersimpan sebelumnya. Muat ulang halaman untuk melihat isi terbaru.']);
        }

        if (! $transaction->isEditable()) {
```

Ganti (2 dari 2):

```php
            $transaction->items()->delete();
            $saleType = isset($data['sale_type']) ? SaleType::from($data['sale_type']) : $transaction->sale_type;
```

menjadi:

```php
            $transaction->items()->delete();
            // Versi selalu naik, juga jika yang berubah hanya barangnya (tugas 81).
            $transaction->setAttribute('version', (int) $transaction->getAttribute('version') + 1);
            $saleType = isset($data['sale_type']) ? SaleType::from($data['sale_type']) : $transaction->sale_type;
```

### 3. Bentuk baris draf

`app/Models/BulkTransactionDraft.php`:

Ganti (1 dari 2):

```php
use Illuminate\Database\Eloquent\Model;
```

menjadi:

```php
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;
```

Ganti (2 dari 2):

```php
    }
}
```

menjadi:

```php
    }

    /**
     * Satu baris draf dengan bentuk tetap, sama dengan tipe BulkRow di resources/js/lib/bulk-form.ts (tugas 81).
     * Kolom yang tidak dikenal dibuang, kolom yang tidak ada diisi bawaan.
     *
     * @param  array<string, mixed>  $row
     * @return array<string, mixed>
     */
    public static function cleanRow(array $row): array
    {
        $text = fn (string $key, string $default = ''): string => is_scalar($row[$key] ?? null) ? mb_substr((string) $row[$key], 0, 255) : $default;
        $number = fn (string $key): ?int => is_numeric($row[$key] ?? null) ? (int) $row[$key] : null;

        return [
            // key menjadi uuid nota jika baris ini kepala nota, jadi harus selalu uuid yang sah.
            'key' => Str::isUuid($row['key'] ?? null) ? $row['key'] : (string) Str::uuid(),
            'nota' => $text('nota', '1'),
            'date' => $text('date'),
            'customer_id' => $number('customer_id'),
            'customer_label' => $text('customer_label'),
            'customer_search' => $text('customer_search'),
            'sale_type' => ($row['sale_type'] ?? null) === 'wholesale' ? 'wholesale' : 'retail',
            'payment_status' => ($row['payment_status'] ?? null) === 'unpaid' ? 'unpaid' : 'paid',
            'product_search' => $text('product_search'),
            'product_id' => $number('product_id'),
            'name' => $text('name'),
            'unit' => $text('unit'),
            'quantity' => $text('quantity', '1'),
            'unit_price' => $text('unit_price'),
            'reference_price' => $number('reference_price'),
        ];
    }
}
```

### 4. Controller

`app/Http/Controllers/TransactionController.php`:

Ganti:

```php
        return Inertia::render('transactions/create');
```

menjadi:

```php
        return Inertia::render('transactions/create');
    }

    /**
     * Simpan transaksi atau draf baru (tugas 81). uuid dibuat browser saat form dibuka: jika internet putus setelah server
     * menyimpan, kiriman ulang membuka transaksi yang sudah ada, bukan membuat yang kedua.
     */
    public function store(Request $request, TransactionService $service): RedirectResponse
    {
        $input = $request->validate([
            'uuid' => ['required', 'uuid'],
            ...self::formRules(),
        ]);

        $existing = Transaction::query()->where('uuid', $input['uuid'])->first();

        if ($existing) {
            return redirect()->route('transactions.show', $existing)
                ->with('success', "Transaksi {$existing->number} sudah tersimpan dari kiriman sebelumnya. Periksa isinya.");
        }

        $status = TransactionStatus::from($input['status']);
        $transaction = $service->create(['uuid' => $input['uuid'], ...self::formData($request)], $status);

        return self::afterSave($request, $transaction, $status === TransactionStatus::Draft
            ? "Draf {$transaction->number} berhasil disimpan."
            : "Transaksi {$transaction->number} berhasil disimpan.");
    }

    /**
     * Simpan ubahan transaksi atau draf (tugas 81). version: nomor versi saat form dibuka.
     */
    public function update(Request $request, Transaction $transaction, TransactionService $service): RedirectResponse
    {
        $input = $request->validate([
            'version' => ['required', 'integer'],
            ...self::formRules(),
        ]);

        $status = TransactionStatus::from($input['status']);
        $wasConfirmed = $transaction->getAttribute('status') === TransactionStatus::Confirmed;
        $transaction = $service->update($transaction, self::formData($request), $status, (int) $input['version']);

        return self::afterSave($request, $transaction, match (true) {
            $status === TransactionStatus::Draft => "Draf {$transaction->number} berhasil disimpan.",
            $wasConfirmed => "Transaksi {$transaction->number} berhasil diperbarui.",
            default => "Transaksi {$transaction->number} berhasil disimpan.",
        });
    }

    /**
     * Bentuk kiriman form. Isinya (jumlah, harga, pelanggan, barang) divalidasi TransactionService.
     *
     * @return array<string, array<int, mixed>>
     */
    private static function formRules(): array
    {
        return [
            'status' => ['required', Rule::in([TransactionStatus::Draft->value, TransactionStatus::Confirmed->value])],
            'start_new' => ['boolean'],
            'items' => ['required', 'array', 'min:1'],
            'items.*' => ['array'],
        ];
    }

    /**
     * Isian untuk TransactionService. transacted_at kosong berarti tanggal berjalan (aturan bisnis 17): dipakai waktu server.
     *
     * @return array<string, mixed>
     */
    private static function formData(Request $request): array
    {
        return [
            ...$request->only(['sale_type', 'payment_status', 'paid_amount', 'note', 'customer', 'items']),
            'transacted_at' => $request->input('transacted_at') ?? now()->format('Y-m-d H:i:s'),
        ];
    }

    /**
     * Setelah simpan: ke detail transaksi, atau ke form kosong untuk "Simpan & transaksi baru" (tugas 20).
     */
    private static function afterSave(Request $request, Transaction $transaction, string $message): RedirectResponse
    {
        if ($request->boolean('start_new')) {
            return redirect()->route('transactions.create')
                ->with('success', $message)
                ->with('saved_transaction', ['id' => $transaction->id, 'number' => $transaction->number]);
        }

        return redirect()->route('transactions.show', $transaction)->with('success', $message);
```

Buat `app/Http/Controllers/BulkTransactionController.php` dengan isi persis ini:

```php
<?php

namespace App\Http\Controllers;

use App\Enums\TransactionStatus;
use App\Models\BulkTransactionDraft;
use App\Models\Transaction;
use App\Services\TransactionService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Simpan input transaksi terlewat langsung ke server (tugas 81).
 */
class BulkTransactionController extends Controller
{
    /** Paling banyak baris di tabel. Sama dengan MAX_ROWS di resources/js/lib/bulk-form.ts. */
    public const MAX_ROWS = 100;

    /**
     * Setiap nota disimpan sendiri-sendiri (aturan bisnis 18): nota yang salah tidak membatalkan nota lain.
     * uuid setiap nota berasal dari browser, jadi kiriman ulang tidak membuat nota ganda.
     * complete true: tidak ada nota yang tertahan di browser, jadi draf boleh dihapus jika semuanya tersimpan.
     */
    public function store(Request $request, TransactionService $service): RedirectResponse
    {
        $input = $request->validate([
            'complete' => ['required', 'boolean'],
            'notas' => ['required', 'array', 'min:1', 'max:'.self::MAX_ROWS],
            'notas.*' => ['array'],
            'notas.*.uuid' => ['required', 'uuid', 'distinct'],
            'notas.*.items' => ['required', 'array', 'min:1'],
            'notas.*.items.*' => ['array'],
        ]);

        $saved = [];
        $failed = [];

        foreach (array_keys($input['notas']) as $index) {
            $nota = $request->input("notas.{$index}");

            try {
                $transaction = Transaction::query()->where('uuid', $nota['uuid'])->first()
                    ?? $service->create([
                        'uuid' => $nota['uuid'],
                        'transacted_at' => $nota['transacted_at'] ?? now()->format('Y-m-d H:i:s'),
                        'sale_type' => $nota['sale_type'] ?? null,
                        'payment_status' => $nota['payment_status'] ?? null,
                        'customer' => $nota['customer'] ?? null,
                        'items' => $nota['items'],
                    ], TransactionStatus::Confirmed, 'bulk');

                $saved[] = ['uuid' => $nota['uuid'], 'id' => $transaction->id, 'number' => $transaction->number];
            } catch (ValidationException $e) {
                $failed[$nota['uuid']] = array_map(fn (array $messages) => $messages[0], $e->errors());
            }
        }

        if ($failed === [] && $request->boolean('complete')) {
            BulkTransactionDraft::discard();

            return redirect()->route('transactions.index')->with('success', count($saved).' transaksi terlewat berhasil disimpan.');
        }

        return redirect()->route('transactions.bulk')->with('bulk_result', ['saved' => $saved, 'failed' => $failed]);
    }

    /**
     * "Simpan draf": mengganti draf lama (hanya ada satu draf, tugas 39).
     */
    public function storeDraft(Request $request): RedirectResponse
    {
        $input = $request->validate([
            'default_payment_status' => ['required', Rule::in(['paid', 'unpaid'])],
            'rows' => ['required', 'array', 'min:1', 'max:'.self::MAX_ROWS],
            'rows.*' => ['array'],
        ]);

        BulkTransactionDraft::replaceWith(
            array_values(array_map(BulkTransactionDraft::cleanRow(...), $input['rows'])),
            $input['default_payment_status'],
        );

        return redirect()->route('transactions.bulk');
    }

    /**
     * "Buang draf".
     */
    public function destroyDraft(): RedirectResponse
    {
        BulkTransactionDraft::discard();

        return redirect()->route('transactions.bulk');
    }
}
```

### 5. Rute

Rute `/transactions/bulk` harus tetap di atas `/transactions/{transaction}`.

`routes/web.php`:

Ganti (1 dari 2):

```php
use App\Http\Controllers\BulkPriceLogController;
```

menjadi:

```php
use App\Http\Controllers\BulkPriceLogController;
use App\Http\Controllers\BulkTransactionController;
```

Ganti (2 dari 2):

```php
    Route::get('/transactions/bulk', [TransactionController::class, 'bulk'])->name('transactions.bulk');
    Route::get('/transactions/{transaction}', [TransactionController::class, 'show'])->name('transactions.show');
```

menjadi:

```php
    Route::post('/transactions', [TransactionController::class, 'store'])->name('transactions.store');
    Route::get('/transactions/bulk', [TransactionController::class, 'bulk'])->name('transactions.bulk');
    Route::post('/transactions/bulk', [BulkTransactionController::class, 'store'])->name('transactions.bulk.store');
    Route::put('/transactions/bulk/draft', [BulkTransactionController::class, 'storeDraft'])->name('transactions.bulk.draft.store');
    Route::delete('/transactions/bulk/draft', [BulkTransactionController::class, 'destroyDraft'])->name('transactions.bulk.draft.destroy');
    Route::get('/transactions/{transaction}', [TransactionController::class, 'show'])->name('transactions.show');
    Route::put('/transactions/{transaction}', [TransactionController::class, 'update'])->name('transactions.update');
```

### 6. Tes

Buat `tests/Feature/FormCatalogTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Enums\ProductStatus;
use App\Models\Customer;
use App\Models\CustomerPrice;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Services\CustomerPriceService;
use App\Services\FormCatalogService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

/** Tugas 81: data barang, harga, dan pelanggan yang dimuat bersama form transaksi. */
class FormCatalogTest extends TestCase
{
    use RefreshDatabase;

    private Product $gula;

    private Customer $sari;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(Carbon::parse('2026-12-05 09:30:00'));

        $this->gula = Product::factory()->create(['name' => 'GULA', 'unit' => 'kg', 'status' => ProductStatus::NeedsReview]);
        foreach ([[15000, -30], [18000, -2], [20000, 5]] as [$price, $days]) {
            ProductPrice::factory()->for($this->gula)->create(['sell_price' => $price, 'effective_from' => now()->addDays($days)]);
        }
        Product::factory()->create(['name' => 'BARANG LAMA', 'status' => ProductStatus::Inactive]);
        Product::factory()->create(['name' => 'TANPA HARGA', 'unit' => 'pcs']);

        $this->sari = Customer::factory()->create(['name' => 'BU SARI', 'phone' => '62812', 'address' => 'JL. MAWAR', 'sale_type' => 'wholesale']);
        $service = app(CustomerPriceService::class);
        $service->set($this->sari->id, $this->gula->id, 14000, effectiveFrom: now()->subDays(20));
        $service->set($this->sari->id, $this->gula->id, 17000, effectiveFrom: now()->subDay());
    }

    public function test_current_prices_only(): void
    {
        $this->assertSame([
            'products' => [
                ['id' => $this->gula->id, 'name' => 'GULA', 'unit' => 'kg', 'prices' => [
                    ['sell_price' => 18000, 'effective_from' => '2026-12-03T09:30:00+07:00'],
                ]],
                ['id' => Product::where('name', 'TANPA HARGA')->value('id'), 'name' => 'TANPA HARGA', 'unit' => 'pcs', 'prices' => []],
            ],
            'customers' => [
                ['id' => $this->sari->id, 'name' => 'BU SARI', 'phone' => '62812', 'address' => 'JL. MAWAR', 'sale_type' => 'wholesale'],
            ],
            'customer_prices' => [
                ['customer_id' => $this->sari->id, 'product_id' => $this->gula->id, 'sell_price' => 17000, 'effective_from' => '2026-12-04T09:30:00+07:00'],
            ],
        ], app(FormCatalogService::class)->build());
    }

    public function test_history_is_newest_first_without_scheduled_prices(): void
    {
        $catalog = app(FormCatalogService::class)->build(withHistory: true);

        $this->assertSame([18000, 15000], array_column($catalog['products'][0]['prices'], 'sell_price'));
        $this->assertSame([17000, 14000], array_column($catalog['customer_prices'], 'sell_price'));
    }

    public function test_stopped_customer_price(): void
    {
        app(CustomerPriceService::class)->stop($this->sari->id, $this->gula->id);

        // Tanpa riwayat: harga khusus yang dihentikan tidak dikirim, dan harga lamanya tidak muncul lagi.
        $this->assertSame([], app(FormCatalogService::class)->build()['customer_prices']);
        $this->assertSame([null, 17000, 14000], array_column(app(FormCatalogService::class)->build(withHistory: true)['customer_prices'], 'sell_price'));
        $this->assertSame(3, CustomerPrice::count());
    }
}
```

Buat `tests/Feature/TransactionStoreTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Enums\PaymentStatus;
use App\Enums\ProductStatus;
use App\Enums\TransactionStatus;
use App\Models\Customer;
use App\Models\Product;
use App\Models\Transaction;
use App\Models\User;
use App\Services\ProductService;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

/** Tugas 81: form transaksi disimpan langsung ke server lewat POST /transactions dan PUT /transactions/{transaction}. */
class TransactionStoreTest extends TestCase
{
    use RefreshDatabase;

    private Product $gula;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(today()->setTime(14, 0));
        $this->actingAs(User::factory()->create());
        $this->gula = app(ProductService::class)->create('GULA', 'kg', 18000, effectiveFrom: now()->subDay());
    }

    private function payload(array $extra = [], array $item = []): array
    {
        return [
            'uuid' => (string) Str::uuid(),
            'status' => 'confirmed',
            'transacted_at' => null,
            'sale_type' => 'retail',
            'payment_status' => 'paid',
            'paid_amount' => null,
            'note' => null,
            'customer' => null,
            'items' => [['product_id' => $this->gula->id, 'quantity' => '2', 'unit_price' => 18000, 'discount' => 0, 'price_mode' => 'this_only', ...$item]],
            ...$extra,
        ];
    }

    public function test_store_with_new_product_and_new_customer(): void
    {
        $payload = $this->payload([
            'customer' => ['name' => 'Bu Sari', 'phone' => '0812-0000-1234', 'address' => 'Jl. Mawar'],
            'sale_type' => 'wholesale',
            'items' => [
                ['product_id' => $this->gula->id, 'quantity' => '1.5', 'unit_price' => 18000, 'discount' => 0, 'price_mode' => 'this_only'],
                ['new_product' => ['name' => 'Kopi', 'unit' => 'pak', 'cost_price' => 1500], 'quantity' => '1', 'unit_price' => 2000, 'discount' => 0],
            ],
        ]);

        $response = $this->post('/transactions', $payload);

        $transaction = Transaction::sole();
        $response->assertRedirect("/transactions/{$transaction->id}")
            ->assertSessionHas('success', "Transaksi {$transaction->number} berhasil disimpan.");
        $this->assertSame($payload['uuid'], $transaction->uuid);
        $this->assertSame('form', $transaction->input_source);
        $this->assertSame(29000, $transaction->total);
        $this->assertSame('6281200001234', Customer::sole()->phone);
        $this->assertSame('wholesale', Customer::sole()->sale_type->value);
        $this->assertSame(ProductStatus::NeedsReview, Product::where('name', 'KOPI')->sole()->status);
    }

    public function test_empty_time_uses_server_time_and_manual_time_is_kept(): void
    {
        $this->post('/transactions', $this->payload());
        $this->post('/transactions', $this->payload(['transacted_at' => '2026-01-15T08:30']));

        $this->assertSame(
            [now()->format('Y-m-d H:i'), '2026-01-15 08:30'],
            Transaction::orderBy('id')->get()->map(fn (Transaction $t) => $t->transacted_at->format('Y-m-d H:i'))->all(),
        );
    }

    public function test_store_draft(): void
    {
        $this->post('/transactions', $this->payload(['status' => 'draft']));

        $transaction = Transaction::sole();
        $this->assertSame(TransactionStatus::Draft, $transaction->status);
        $this->assertSame("Draf {$transaction->number} berhasil disimpan.", session('success'));
    }

    public function test_save_and_new_returns_to_empty_form_with_link(): void
    {
        $this->post('/transactions', $this->payload(['start_new' => true]))
            ->assertRedirect('/transactions/create')
            ->assertSessionHas('saved_transaction', ['id' => Transaction::sole()->id, 'number' => Transaction::sole()->number]);
    }

    public function test_same_uuid_is_saved_once(): void
    {
        $payload = $this->payload();
        $this->post('/transactions', $payload);
        $transaction = Transaction::sole();

        // Kiriman ulang setelah internet putus: membuka transaksi yang sudah ada, juga untuk "Simpan & transaksi baru".
        $this->post('/transactions', [...$payload, 'start_new' => true])
            ->assertRedirect("/transactions/{$transaction->id}")
            ->assertSessionHas('success', "Transaksi {$transaction->number} sudah tersimpan dari kiriman sebelumnya. Periksa isinya.");

        $this->assertSame(1, Transaction::count());
    }

    public function test_errors_use_form_row_keys_and_nothing_is_saved(): void
    {
        $this->post('/transactions', $this->payload(item: ['discount' => 36001]))
            ->assertSessionHasErrors(['items.0.discount' => 'Diskon melebihi nilai baris.']);
        $this->post('/transactions', $this->payload(item: ['quantity' => '8991234567890']))
            ->assertSessionHasErrors(['items.0.quantity' => 'Kolom jumlah tidak boleh lebih dari 999.999.']);
        $this->post('/transactions', $this->payload(item: ['unit_price' => 1000000000]))
            ->assertSessionHasErrors(['items.0.unit_price' => 'Kolom harga satuan tidak boleh lebih dari Rp999.999.999.']);
        $this->post('/transactions', $this->payload(['transacted_at' => now()->addHour()->format('Y-m-d\TH:i')]))
            ->assertSessionHasErrors(['transacted_at' => 'Tanggal transaksi tidak boleh di masa depan.']);
        $this->post('/transactions', $this->payload(['items' => []]))->assertSessionHasErrors('items');
        $this->post('/transactions', $this->payload(['status' => 'cancelled']))->assertSessionHasErrors('status');
        $this->post('/transactions', $this->payload(['uuid' => 'bukan-uuid']))->assertSessionHasErrors('uuid');

        $this->assertSame(0, Transaction::count());
    }

    public function test_largest_allowed_sale_is_saved_exactly(): void
    {
        $this->post('/transactions', $this->payload(item: ['quantity' => '999999', 'unit_price' => 999999999]));

        $this->assertSame(999999 * 999999999, Transaction::sole()->total);
    }

    private function unpaid(): Transaction
    {
        return app(TransactionService::class)->create([
            'transacted_at' => now()->subHour()->format('Y-m-d H:i'),
            'payment_status' => 'unpaid',
            'items' => [['product_id' => $this->gula->id, 'quantity' => 1, 'unit_price' => 18000]],
        ])->fresh();
    }

    public function test_update_with_current_version(): void
    {
        $transaction = $this->unpaid();

        $this->put("/transactions/{$transaction->id}", $this->payload(['version' => $transaction->version, 'payment_status' => 'unpaid', 'note' => 'ubah']))
            ->assertRedirect("/transactions/{$transaction->id}")
            ->assertSessionHas('success', "Transaksi {$transaction->number} berhasil diperbarui.");

        $this->assertSame(36000, $transaction->fresh()->total);
        $this->assertSame('ubah', $transaction->fresh()->note);
        $this->assertSame($transaction->uuid, $transaction->fresh()->uuid);
        $this->assertGreaterThan($transaction->version, $transaction->fresh()->version);
    }

    public function test_version_rises_even_if_only_the_items_change(): void
    {
        $transaction = $this->unpaid();
        $teh = app(ProductService::class)->create('TEH', 'pcs', 18000);

        // Barang diganti dengan barang lain berharga sama: total, tanggal, dan kolom lain tidak berubah.
        $this->put("/transactions/{$transaction->id}", $this->payload([
            'version' => $transaction->version,
            'transacted_at' => $transaction->transacted_at->format('Y-m-d\TH:i'),
            'payment_status' => 'unpaid',
        ], ['product_id' => $teh->id, 'quantity' => '1']))->assertSessionHasNoErrors();

        $this->assertGreaterThan($transaction->version, $transaction->fresh()->version);
    }

    public function test_update_with_old_version_is_rejected(): void
    {
        $transaction = $this->unpaid();
        $first = $this->payload(['version' => $transaction->version, 'payment_status' => 'unpaid', 'note' => 'HP']);
        $second = $this->payload(['version' => $transaction->version, 'payment_status' => 'unpaid', 'note' => 'laptop']);

        $this->put("/transactions/{$transaction->id}", $first)->assertSessionHasNoErrors();
        $this->put("/transactions/{$transaction->id}", $second)->assertSessionHasErrors([
            'status' => 'Transaksi ini sudah diubah di perangkat lain atau sudah tersimpan sebelumnya. Muat ulang halaman untuk melihat isi terbaru.',
        ]);

        $this->assertSame('HP', $transaction->fresh()->note);
    }

    public function test_paid_transaction_cannot_be_updated(): void
    {
        $transaction = $this->unpaid();
        app(TransactionService::class)->updatePaymentStatus($transaction, PaymentStatus::Paid);

        $this->put("/transactions/{$transaction->id}", $this->payload(['version' => $transaction->fresh()->version]))
            ->assertSessionHasErrors(['status' => 'Transaksi ini tidak bisa diubah karena sudah dibayar atau dibatalkan.']);

        $this->assertSame(18000, $transaction->fresh()->total);
    }

    public function test_draft_becomes_transaction_and_opens_empty_form(): void
    {
        $this->post('/transactions', $this->payload(['status' => 'draft']));
        $draft = Transaction::sole();

        $this->put("/transactions/{$draft->id}", $this->payload(['version' => $draft->version, 'start_new' => true]))
            ->assertRedirect('/transactions/create')
            ->assertSessionHas('success', "Transaksi {$draft->number} berhasil disimpan.");

        $this->assertSame(TransactionStatus::Confirmed, $draft->fresh()->status);
    }

    public function test_guest_cannot_save(): void
    {
        auth()->logout();

        $this->post('/transactions', $this->payload())->assertRedirect('/login');

        $this->assertSame(0, Transaction::count());
    }
}
```

Buat `tests/Feature/BulkTransactionStoreTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Models\BulkTransactionDraft;
use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Tests\TestCase;

/** Tugas 81: input transaksi terlewat dan drafnya disimpan langsung ke server. */
class BulkTransactionStoreTest extends TestCase
{
    use RefreshDatabase;

    private Product $gula;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(Carbon::parse('2026-12-05 09:30:00'));
        $this->actingAs(User::factory()->create());

        $this->gula = Product::factory()->create(['name' => 'GULA PASIR', 'unit' => 'kg']);
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 15000, 'effective_from' => now()->subDays(30)]);
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 18000, 'effective_from' => now()->subDays(2)]);
    }

    private function nota(array $extra = [], array $item = []): array
    {
        return [
            'uuid' => (string) Str::uuid(),
            'transacted_at' => '2026-12-01T12:00',
            'sale_type' => 'retail',
            'payment_status' => 'paid',
            'customer' => null,
            'items' => [['product_id' => $this->gula->id, 'quantity' => '2', 'unit_price' => 14000, 'discount' => 0, ...$item]],
            ...$extra,
        ];
    }

    public function test_all_saved_with_prices_on_that_date_and_draft_removed(): void
    {
        $customer = Customer::factory()->create();
        BulkTransactionDraft::replaceWith([BulkTransactionDraft::cleanRow([])], 'paid');

        $this->post('/transactions/bulk', ['complete' => true, 'notas' => [
            $this->nota(),
            $this->nota(['transacted_at' => null, 'customer' => ['id' => $customer->id], 'payment_status' => 'unpaid', 'sale_type' => 'wholesale']),
        ]])->assertRedirect('/transactions')->assertSessionHas('success', '2 transaksi terlewat berhasil disimpan.');

        [$first, $second] = Transaction::with('items')->orderBy('id')->get()->all();
        $this->assertSame('bulk', $first->input_source);
        $this->assertSame('2026-12-01 12:00', $first->transacted_at->format('Y-m-d H:i'));
        $this->assertSame(15000, $first->items->first()->list_price);
        $this->assertSame(28000, $first->total);
        // transacted_at kosong: nota hari ini memakai waktu server.
        $this->assertSame('2026-12-05 09:30', $second->transacted_at->format('Y-m-d H:i'));
        $this->assertSame($customer->id, $second->customer_id);
        $this->assertSame(0, $second->paid_amount);
        $this->assertSame(2, $this->gula->prices()->count());
        $this->assertNull(BulkTransactionDraft::current());
    }

    public function test_wrong_nota_is_reported_and_others_are_saved(): void
    {
        BulkTransactionDraft::replaceWith([BulkTransactionDraft::cleanRow([])], 'paid');
        $good = $this->nota();
        $bad = $this->nota(item: ['quantity' => '0']);

        $this->post('/transactions/bulk', ['complete' => true, 'notas' => [$bad, $good]])->assertRedirect('/transactions/bulk');

        $transaction = Transaction::sole();
        $this->assertSame([
            'saved' => [['uuid' => $good['uuid'], 'id' => $transaction->id, 'number' => $transaction->number]],
            'failed' => [$bad['uuid'] => ['items.0.quantity' => 'Kolom jumlah harus lebih dari 0.']],
        ], session('bulk_result'));
        $this->assertNotNull(BulkTransactionDraft::current());
    }

    public function test_incomplete_send_stays_on_the_page_and_keeps_the_draft(): void
    {
        BulkTransactionDraft::replaceWith([BulkTransactionDraft::cleanRow([])], 'paid');

        // complete false: ada nota yang sudah ditolak di browser dan masih di layar.
        $this->post('/transactions/bulk', ['complete' => false, 'notas' => [$this->nota()]])
            ->assertRedirect('/transactions/bulk')
            ->assertSessionHas('bulk_result', fn (array $result) => count($result['saved']) === 1 && $result['failed'] === []);

        $this->assertNotNull(BulkTransactionDraft::current());
    }

    public function test_same_nota_is_saved_once(): void
    {
        $nota = $this->nota();

        $this->post('/transactions/bulk', ['complete' => true, 'notas' => [$nota]]);
        $this->post('/transactions/bulk', ['complete' => true, 'notas' => [$nota, $this->nota()]])
            ->assertSessionHas('success', '2 transaksi terlewat berhasil disimpan.');

        $this->assertSame(2, Transaction::count());
    }

    public function test_request_shape_is_validated(): void
    {
        $this->post('/transactions/bulk', ['complete' => true, 'notas' => []])->assertSessionHasErrors('notas');
        $this->post('/transactions/bulk', ['complete' => true, 'notas' => [$this->nota(['uuid' => 'x'])]])->assertSessionHasErrors('notas.0.uuid');
        $this->post('/transactions/bulk', ['complete' => true, 'notas' => array_map(fn () => $this->nota(), range(1, 101))])->assertSessionHasErrors('notas');

        $this->assertSame(0, Transaction::count());
    }

    public function test_draft_is_replaced_cleaned_and_discarded(): void
    {
        $key = (string) Str::uuid();
        BulkTransactionDraft::replaceWith([BulkTransactionDraft::cleanRow([])], 'paid');

        $this->put('/transactions/bulk/draft', ['default_payment_status' => 'unpaid', 'rows' => [[
            'key' => $key, 'nota' => '1', 'date' => '2026-12-01', 'product_id' => $this->gula->id, 'name' => 'GULA PASIR', 'unit' => 'kg',
            'quantity' => '3', 'unit_price' => '15.000', 'reference_price' => 15000, 'sale_type' => 'wholesale', 'payment_status' => 'unpaid', 'lain' => 'dibuang',
        ]]])->assertRedirect('/transactions/bulk');

        $this->assertSame(1, BulkTransactionDraft::count());
        $draft = BulkTransactionDraft::current();
        $this->assertSame('unpaid', $draft->default_payment_status);
        // Urutan kolom tidak dijamin database (MySQL), jadi dibandingkan tanpa melihat urutan.
        $this->assertEqualsCanonicalizing([
            'key' => $key, 'nota' => '1', 'date' => '2026-12-01', 'customer_id' => null, 'customer_label' => '', 'customer_search' => '',
            'sale_type' => 'wholesale', 'payment_status' => 'unpaid', 'product_search' => '', 'product_id' => $this->gula->id,
            'name' => 'GULA PASIR', 'unit' => 'kg', 'quantity' => '3', 'unit_price' => '15.000', 'reference_price' => 15000,
        ], $draft->rows[0]);

        $this->delete('/transactions/bulk/draft')->assertRedirect('/transactions/bulk');
        $this->assertNull(BulkTransactionDraft::current());
        $this->assertSame(0, Transaction::count());
    }

    public function test_draft_shape_is_validated(): void
    {
        $this->put('/transactions/bulk/draft', ['default_payment_status' => 'paid', 'rows' => []])->assertSessionHasErrors('rows');
        $this->put('/transactions/bulk/draft', ['default_payment_status' => 'partial', 'rows' => [[]]])->assertSessionHasErrors('default_payment_status');

        $this->assertNull(BulkTransactionDraft::current());
    }
}
```

## Kriteria selesai

- [ ] Lima rute baru tampil di `php artisan route:list --path=transactions`.
- [ ] Mengirim `uuid` yang sama dua kali hanya membuat satu transaksi.
- [ ] Ubahan dengan `version` lama ditolak dan data di server tidak berubah.
- [ ] `composer lint:check` dan `composer types:check` lulus.
- [ ] `npm run check` tanpa galat (23 peringatan, semuanya peringatan lama).
- [ ] `npm run typecheck` lulus.
- [ ] `npm run test:unit` lulus (138 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus (427 tes).
- [ ] `npm run test:e2e` lulus (106 tes termasuk `setup`).

## Jangan lakukan

- Jangan mengubah form React di tugas ini. Form masih memakai database lokal sampai tugas 83 dan 84.
- Jangan menghapus `SyncService`, `/sync/pull`, atau `/sync/push`. Itu tugas 85.
- Jangan membuat rute JSON. Semua rute baru menjawab dengan redirect, seperti form lain.
- Jangan membungkus semua nota di `POST /transactions/bulk` dalam satu `DB::transaction`.
