# Tugas 34: Jenis Penjualan Eceran dan Grosir

Baca dulu: `00-aturan-umum.md`
Prasyarat: tugas 01 sampai 33 selesai. Tugas ini memakai tempat yang dikosongkan tugas 32 di form transaksi.

## Tujuan

Pemilik ingin tahu barang apa yang paling laku untuk penjualan eceran dan untuk penjualan grosir (laporannya dibuat di tugas 37). Untuk itu setiap nota harus punya jenis penjualan.

Setelah tugas ini, setiap transaksi punya jenis penjualan "Eceran" atau "Grosir". Setiap pelanggan punya jenis penjualan bawaan. Saat pelanggan dipilih di form, jenis penjualan nota otomatis mengikuti pelanggan itu, tetapi tetap bisa diganti manual untuk nota itu saja.

| Hal | Aturan |
|---|---|
| Enum baru `SaleType` | `Retail` (`retail`, label "Eceran") dan `Wholesale` (`wholesale`, label "Grosir") |
| Kolom baru | `customers.sale_type` dan `transactions.sale_type`, string 20, bawaan `retail`. Kolom di `transactions` diberi indeks. Data lama otomatis Eceran |
| Model | `Customer` dan `Transaction` punya cast `sale_type => SaleType::class` dan nilai awal `retail` (`protected $attributes`) |
| Halaman pelanggan | Form tambah/ubah punya pilihan "Jenis penjualan bawaan" (Eceran/Grosir). Jika tidak dikirim, disimpan Eceran. Detail pelanggan menampilkannya |
| `TransactionService` | Isian `sale_type` boleh kosong (`nullable`, enum). `create`: kosong berarti Eceran. `update`: kosong berarti jenis lama dipertahankan |
| Pelanggan baru dari form transaksi | Dibuat dengan jenis penjualan nota itu (`CustomerService::findOrCreate` mendapat parameter `$saleType`). Pelanggan lama yang ditemukan lewat nomor HP tidak diubah |
| Form transaksi | Pilihan "Jenis penjualan" di sebelah kiri "Status bayar" (masing-masing `col-6`). Bawaan Eceran. Memilih pelanggan mengisi jenis bawaan pelanggan. "Ganti" (hapus pelanggan) kembali ke Eceran. "+ Pelanggan baru" tidak mengubah pilihan |
| Mengubah transaksi/draf | Form memuat jenis penjualan asli nota, bukan jenis bawaan pelanggan |
| Input transaksi terlewat | Setiap nota (baris kepala) punya pilihan jenis penjualan di sebelah kiri status bayar. Mengikuti pelanggan seperti form transaksi. Nota baru bawaannya Eceran |
| Detail transaksi | Baris "Jenis penjualan" di atas "Status" |
| Daftar transaksi | Badge "Grosir" (`text-bg-info`) untuk nota grosir. Nota eceran tanpa badge |

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 05, pelanggan | Nama, HP, alamat, catatan | Ditambah jenis penjualan bawaan |
| 06, `TransactionService` | Tidak ada jenis penjualan | `sale_type` disimpan saat `create` dan `update` |
| 07, 29, `CustomerService::findOrCreate` | `($name, $phone, $address)` | Parameter keempat `SaleType $saleType = SaleType::Retail` |
| 30, input transaksi terlewat | Kepala nota: tanggal, pelanggan, status bayar | Ditambah jenis penjualan |

Tidak ada tes lama yang diubah. Tes lama yang tidak mengirim `sale_type` tetap lulus karena bawaannya Eceran.

Tes e2e dijalankan seperti di tugas 11. Lihat bagian "Tentang tes e2e" di `11-alur-tambah-barang-dan-pelanggan.md`.

## Yang dibuat

- `app/Enums/SaleType.php`
- `database/migrations/2026_12_08_000003_add_sale_type_to_customers_and_transactions.php`
- `tests/Feature/SaleTypeTest.php`
- `tests/e2e/jenis-penjualan.spec.js`

## Yang diubah

- `app/Models/Customer.php`, `app/Models/Transaction.php`
- `app/Services/CustomerService.php`, `app/Services/TransactionService.php`
- `app/Http/Controllers/CustomerController.php`
- `app/Livewire/TransactionForm.php`, `app/Livewire/BulkTransactionForm.php`
- `resources/views/customers/_form.blade.php`, `resources/views/customers/show.blade.php`
- `resources/views/livewire/transaction-form.blade.php`, `resources/views/livewire/bulk-transaction-form.blade.php`
- `resources/views/transactions/show.blade.php`, `resources/views/transactions/index.blade.php`
- `README.md` di akar proyek

## Langkah

### 1. Enum dan migrasi

Buat `app/Enums/SaleType.php`:

```php
<?php

namespace App\Enums;

/**
 * Jenis penjualan per nota (tugas 34). Pelanggan punya jenis bawaan yang mengisi pilihan di form.
 */
enum SaleType: string
{
    case Retail = 'retail';
    case Wholesale = 'wholesale';

    public function label(): string
    {
        return match ($this) {
            self::Retail => 'Eceran',
            self::Wholesale => 'Grosir',
        };
    }
}
```

Buat `database/migrations/2026_12_08_000003_add_sale_type_to_customers_and_transactions.php`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Tugas 34: jenis penjualan Eceran/Grosir. Pelanggan dan transaksi lama menjadi Eceran.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('customers', function (Blueprint $table) {
            $table->string('sale_type', 20)->default('retail');
        });

        Schema::table('transactions', function (Blueprint $table) {
            $table->string('sale_type', 20)->default('retail')->index();
        });
    }

    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dropIndex(['sale_type']);
            $table->dropColumn('sale_type');
        });

        Schema::table('customers', function (Blueprint $table) {
            $table->dropColumn('sale_type');
        });
    }
};
```

### 2. Model

Ganti seluruh isi `app/Models/Customer.php` dengan:

```php
<?php

namespace App\Models;

use App\Enums\SaleType;
use Database\Factories\CustomerFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['name', 'phone', 'address', 'note', 'sale_type'])]
class Customer extends Model
{
    /** @use HasFactory<CustomerFactory> */
    use HasFactory;

    /**
     * Pelanggan baru bawaannya Eceran (tugas 34).
     */
    protected $attributes = [
        'sale_type' => 'retail',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'sale_type' => SaleType::class,
        ];
    }

    /**
     * Tampilan pelanggan di layar: "NAMA - ALAMAT", atau "NAMA" jika alamat kosong.
     */
    public function displayName(): string
    {
        return $this->address ? $this->name.' - '.$this->address : $this->name;
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class);
    }

    public function prices(): HasMany
    {
        return $this->hasMany(CustomerPrice::class);
    }
}
```

Ganti seluruh isi `app/Models/Transaction.php` dengan:

```php
<?php

namespace App\Models;

use App\Enums\Channel;
use App\Enums\PaymentStatus;
use App\Enums\SaleType;
use App\Enums\TransactionStatus;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['number', 'transacted_at', 'customer_id', 'channel', 'input_source', 'status', 'payment_status', 'total', 'paid_amount', 'note', 'cancelled_at', 'cancel_reason', 'sale_type'])]
class Transaction extends Model
{
    /**
     * Transaksi bawaannya Eceran (tugas 34).
     */
    protected $attributes = [
        'sale_type' => 'retail',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'transacted_at' => 'datetime',
            'cancelled_at' => 'datetime',
            'status' => TransactionStatus::class,
            'payment_status' => PaymentStatus::class,
            'channel' => Channel::class,
            'sale_type' => SaleType::class,
            'total' => 'integer',
            'paid_amount' => 'integer',
        ];
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(TransactionItem::class);
    }

    /**
     * Isi transaksi boleh diubah jika masih draf, atau sudah dikonfirmasi tetapi belum dibayar sama sekali.
     */
    public function isEditable(): bool
    {
        return $this->status === TransactionStatus::Draft
            || ($this->status === TransactionStatus::Confirmed && $this->payment_status === PaymentStatus::Unpaid);
    }

    /**
     * Sisa yang belum dibayar.
     */
    public function remainingAmount(): int
    {
        return max(0, $this->total - $this->paid_amount);
    }

    public function scopeConfirmed(Builder $query): void
    {
        $query->where('status', TransactionStatus::Confirmed);
    }
}
```

Yang berubah di `Transaction`: `use App\Enums\SaleType;`, properti `$attributes`, `'sale_type'` di akhir `#[Fillable]`, dan cast `sale_type`.

`protected $attributes` wajib ada. Tanpa itu, model yang baru dibuat tanpa `sale_type` berisi `null` sampai dimuat ulang dari database, dan `$customer->sale_type->value` akan galat.

### 3. CustomerService

Ganti seluruh isi `app/Services/CustomerService.php` dengan:

```php
<?php

namespace App\Services;

use App\Enums\SaleType;
use App\Models\Customer;
use App\Support\Phone;

class CustomerService
{
    /**
     * Nama dan alamat pelanggan disimpan huruf besar. Teks kosong menjadi null.
     */
    public static function normalizeText(?string $value): ?string
    {
        $value = trim((string) $value);

        return $value === '' ? null : mb_strtoupper($value);
    }

    /**
     * Pelanggan baru diberi jenis penjualan bawaan $saleType (sejak tugas 34: jenis nota tempat ia dibuat).
     * Pelanggan lama yang ditemukan lewat nomor HP tidak diubah.
     */
    public function findOrCreate(string $name, ?string $phone = null, ?string $address = null, SaleType $saleType = SaleType::Retail): Customer
    {
        $normalized = Phone::normalize($phone);

        if ($normalized !== null) {
            $existing = Customer::where('phone', $normalized)->first();

            if ($existing) {
                return $existing;
            }
        }

        return Customer::create([
            'name' => self::normalizeText($name),
            'phone' => $normalized,
            'address' => self::normalizeText($address),
            'sale_type' => $saleType,
        ]);
    }
}
```

### 4. TransactionService

Di `app/Services/TransactionService.php`, ganti:

```php
use App\Enums\ProductStatus;
use App\Enums\TransactionStatus;
```

dengan:

```php
use App\Enums\ProductStatus;
use App\Enums\SaleType;
use App\Enums\TransactionStatus;
```

Di method `create`, ganti:

```php
            $transaction = Transaction::create([
                'number' => $this->generateNumber($transactedAt),
                'transacted_at' => $transactedAt,
                'customer_id' => $this->resolveCustomerId($data['customer'] ?? null),
```

dengan:

```php
            $saleType = SaleType::from($data['sale_type'] ?? SaleType::Retail->value);

            $transaction = Transaction::create([
                'number' => $this->generateNumber($transactedAt),
                'transacted_at' => $transactedAt,
                'customer_id' => $this->resolveCustomerId($data['customer'] ?? null, $saleType),
                'sale_type' => $saleType,
```

Di method `update`, ganti:

```php
            $transaction->items()->delete();

            $transaction->update([
                'transacted_at' => Carbon::parse($data['transacted_at']),
                'customer_id' => $this->resolveCustomerId($data['customer'] ?? null),
```

dengan:

```php
            $transaction->items()->delete();
            $saleType = isset($data['sale_type']) ? SaleType::from($data['sale_type']) : $transaction->sale_type;

            $transaction->update([
                'transacted_at' => Carbon::parse($data['transacted_at']),
                'customer_id' => $this->resolveCustomerId($data['customer'] ?? null, $saleType),
                'sale_type' => $saleType,
```

Ganti tanda tangan method `resolveCustomerId`:

```php
    private function resolveCustomerId(?array $customer): ?int
```

dengan:

```php
    private function resolveCustomerId(?array $customer, SaleType $saleType = SaleType::Retail): ?int
```

Di method yang sama, ganti:

```php
            $customer['address'] ?? null,
        )->id;
```

dengan:

```php
            $customer['address'] ?? null,
            $saleType,
        )->id;
```

Di method `validate`, ganti:

```php
            'payment_status' => ['required', Rule::enum(PaymentStatus::class)],
            'paid_amount' => ['nullable', 'integer', 'min:0'],
```

dengan:

```php
            'payment_status' => ['required', Rule::enum(PaymentStatus::class)],
            'sale_type' => ['nullable', Rule::enum(SaleType::class)],
            'paid_amount' => ['nullable', 'integer', 'min:0'],
```

### 5. Halaman pelanggan

Di `app/Http/Controllers/CustomerController.php`, ganti:

```php
use App\Enums\TransactionStatus;
use App\Models\Customer;
```

dengan:

```php
use App\Enums\SaleType;
use App\Enums\TransactionStatus;
use App\Models\Customer;
```

Di method `validated`, ganti:

```php
            'note' => ['nullable', 'string', 'max:255'],
        ], [
```

dengan:

```php
            'note' => ['nullable', 'string', 'max:255'],
            'sale_type' => ['nullable', Rule::enum(SaleType::class)],
        ], [
```

dan ganti:

```php
        $data['address'] = CustomerService::normalizeText($data['address'] ?? null);
```

dengan:

```php
        $data['address'] = CustomerService::normalizeText($data['address'] ?? null);
        $data['sale_type'] = $data['sale_type'] ?? SaleType::Retail->value;
```

Di `resources/views/customers/_form.blade.php`, ganti:

```blade
<div class="mb-3">
    <label for="note" class="form-label">Catatan</label>
```

dengan:

```blade
<div class="mb-3">
    <label for="sale_type" class="form-label">Jenis penjualan bawaan</label>
    <select id="sale_type" name="sale_type" class="form-select @error('sale_type') is-invalid @enderror">
        @foreach (\App\Enums\SaleType::cases() as $type)
            <option value="{{ $type->value }}" @selected(old('sale_type', isset($customer) ? $customer->sale_type->value : 'retail') === $type->value)>{{ $type->label() }}</option>
        @endforeach
    </select>
    @error('sale_type')<div class="invalid-feedback">{{ $message }}</div>@enderror
    <div class="form-text">Otomatis dipilih di form transaksi saat pelanggan ini dipilih. Tetap bisa diganti per nota.</div>
</div>
<div class="mb-3">
    <label for="note" class="form-label">Catatan</label>
```

Di `resources/views/customers/show.blade.php`, ganti:

```blade
                <dt class="col-5">Catatan</dt><dd class="col-7">{{ $customer->note ?: '-' }}</dd>
```

dengan:

```blade
                <dt class="col-5">Jenis penjualan bawaan</dt><dd class="col-7">{{ $customer->sale_type->label() }}</dd>
                <dt class="col-5">Catatan</dt><dd class="col-7">{{ $customer->note ?: '-' }}</dd>
```

### 6. Form transaksi

Di `app/Livewire/TransactionForm.php`:

Ganti:

```php
use App\Enums\PaymentStatus;
use App\Enums\TransactionStatus;
```

dengan:

```php
use App\Enums\PaymentStatus;
use App\Enums\SaleType;
use App\Enums\TransactionStatus;
```

Ganti:

```php
    public string $paymentStatus = 'paid';
```

dengan:

```php
    /**
     * Eceran atau Grosir. Mengikuti jenis bawaan pelanggan saat pelanggan dipilih (tugas 34).
     */
    public string $saleType = 'retail';

    public string $paymentStatus = 'paid';
```

Di `fillFromTransaction`, ganti:

```php
        if ($transaction->customer) {
            $this->selectCustomer($transaction->customer->id);
        }
```

dengan:

```php
        if ($transaction->customer) {
            $this->selectCustomer($transaction->customer->id);
        }

        // Setelah selectCustomer, agar jenis penjualan asli nota tidak tertimpa jenis bawaan pelanggan.
        $this->saleType = $transaction->sale_type->value;
```

Di `selectCustomer`, ganti:

```php
        $this->customerSearch = '';
        $this->customerResults = [];
        $this->refreshCustomerPrices();
    }

    public function startNewCustomer(): void
```

dengan:

```php
        $this->customerSearch = '';
        $this->customerResults = [];
        $this->saleType = $customer->sale_type->value;
        $this->refreshCustomerPrices();
    }

    public function startNewCustomer(): void
```

Di `clearCustomer`, ganti:

```php
        $this->customerAddress = '';
        $this->refreshCustomerPrices();
```

dengan:

```php
        $this->customerAddress = '';
        $this->saleType = SaleType::Retail->value;
        $this->refreshCustomerPrices();
```

Di `persist`, ganti:

```php
            'payment_status' => $this->paymentStatus,
            'paid_amount' => $this->paymentStatus === PaymentStatus::Partial->value ? Parse::rupiah($this->paidAmount) : null,
```

dengan:

```php
            'sale_type' => $this->saleType,
            'payment_status' => $this->paymentStatus,
            'paid_amount' => $this->paymentStatus === PaymentStatus::Partial->value ? Parse::rupiah($this->paidAmount) : null,
```

Di `render`, ganti:

```php
            'paymentStatuses' => PaymentStatus::cases(),
        ]);
```

dengan:

```php
            'paymentStatuses' => PaymentStatus::cases(),
            'saleTypes' => SaleType::cases(),
        ]);
```

Di `resources/views/livewire/transaction-form.blade.php`, ganti:

```blade
                <div class="row g-2">
                    <div class="col-12">
                        <label for="paymentStatus" class="form-label">Status bayar</label>
```

dengan:

```blade
                <div class="row g-2">
                    <div class="col-6">
                        <label for="saleType" class="form-label">Jenis penjualan</label>
                        <select id="saleType" class="form-select @error('sale_type') is-invalid @enderror" wire:model="saleType">
                            @foreach ($saleTypes as $option)
                                <option value="{{ $option->value }}">{{ $option->label() }}</option>
                            @endforeach
                        </select>
                        @error('sale_type') <div class="invalid-feedback">{{ $message }}</div> @enderror
                    </div>
                    <div class="col-6">
                        <label for="paymentStatus" class="form-label">Status bayar</label>
```

### 7. Input transaksi terlewat

Di `app/Livewire/BulkTransactionForm.php`:

Ganti komentar kelas:

```php
 * Baris pertama dari setiap nomor nota adalah "baris kepala": tanggal, pelanggan, dan status bayar
 * nota diambil dari baris itu.
```

dengan:

```php
 * Baris pertama dari setiap nomor nota adalah "baris kepala": tanggal, pelanggan, jenis penjualan, dan
 * status bayar nota diambil dari baris itu.
```

Ganti:

```php
use App\Enums\PaymentStatus;
use App\Enums\TransactionStatus;
```

dengan:

```php
use App\Enums\PaymentStatus;
use App\Enums\SaleType;
use App\Enums\TransactionStatus;
```

Di `newRow`, ganti:

```php
            'customer_results' => [],
            'payment_status' => $this->defaultPaymentStatus,
```

dengan:

```php
            'customer_results' => [],
            'sale_type' => SaleType::Retail->value,
            'payment_status' => $this->defaultPaymentStatus,
```

Di `headerValues`, ganti komentar `(tanggal, pelanggan, status bayar)` menjadi `(tanggal, pelanggan, jenis penjualan, status bayar)`, lalu ganti:

```php
            'customer_label' => $row['customer_label'],
            'payment_status' => $row['payment_status'],
```

dengan:

```php
            'customer_label' => $row['customer_label'],
            'sale_type' => $row['sale_type'],
            'payment_status' => $row['payment_status'],
```

Di `selectCustomer`, ganti:

```php
            'customer_label' => $customer->displayName(),
            'customer_search' => '',
            'customer_results' => [],
        ]);
```

dengan:

```php
            'customer_label' => $customer->displayName(),
            'customer_search' => '',
            'customer_results' => [],
            'sale_type' => $customer->sale_type->value,
        ]);
```

Di `clearCustomer`, ganti:

```php
            'customer_label' => '',
            'customer_search' => '',
            'customer_results' => [],
        ]);
```

dengan:

```php
            'customer_label' => '',
            'customer_search' => '',
            'customer_results' => [],
            'sale_type' => SaleType::Retail->value,
        ]);
```

Di `saveNota`, ganti:

```php
            'transacted_at' => $transactedAt->format('Y-m-d H:i:s'),
```

dengan:

```php
            'transacted_at' => $transactedAt->format('Y-m-d H:i:s'),
            'sale_type' => $header['sale_type'],
```

Di `errorTarget`, ganti:

```php
            $field === 'payment_status' => [$headerKey, 'payment_status'],
```

dengan:

```php
            $field === 'payment_status' => [$headerKey, 'payment_status'],
            $field === 'sale_type' => [$headerKey, 'sale_type'],
```

Di `render`, ganti:

```php
            'paymentStatuses' => [PaymentStatus::Paid, PaymentStatus::Unpaid],
```

dengan:

```php
            'paymentStatuses' => [PaymentStatus::Paid, PaymentStatus::Unpaid],
            'saleTypes' => SaleType::cases(),
```

Di `resources/views/livewire/bulk-transaction-form.blade.php`, di paragraf petunjuk, ganti teks `Tanggal, pelanggan, dan status bayar diisi di baris pertama nota.` menjadi `Tanggal, pelanggan, jenis penjualan, dan status bayar diisi di baris pertama nota.`

Lalu ganti:

```blade
                            <div class="row g-1 mt-1">
                                <div class="col-12">
                                    <select
```

dengan:

```blade
                            <div class="row g-1 mt-1">
                                <div class="col-6">
                                    <select class="form-select form-select-sm @error("rows.$i.sale_type") is-invalid @enderror" aria-label="Jenis penjualan baris {{ $n }}" wire:model="rows.{{ $i }}.sale_type">
                                        @foreach ($saleTypes as $option)
                                            <option value="{{ $option->value }}">{{ $option->label() }}</option>
                                        @endforeach
                                    </select>
                                </div>
                                <div class="col-6">
                                    <select
```

### 8. Detail dan daftar transaksi

Di `resources/views/transactions/show.blade.php`, ganti:

```blade
                <dt class="col-5">Status</dt><dd class="col-7">{{ $transaction->status->label() }}</dd>
```

dengan:

```blade
                <dt class="col-5">Jenis penjualan</dt><dd class="col-7">{{ $transaction->sale_type->label() }}</dd>
                <dt class="col-5">Status</dt><dd class="col-7">{{ $transaction->status->label() }}</dd>
```

Di `resources/views/transactions/index.blade.php`, ganti:

```blade
                        @include('transactions._payment_badge', ['status' => $transaction->payment_status])
```

dengan:

```blade
                        @if ($transaction->sale_type === \App\Enums\SaleType::Wholesale)
                            <span class="badge text-bg-info">{{ $transaction->sale_type->label() }}</span>
                        @endif
                        @include('transactions._payment_badge', ['status' => $transaction->payment_status])
```

### 9. README proyek

Perbarui `README.md` di akar proyek:

- Pada baris `Status`, ganti `Tugas 01 sampai 33` menjadi `Tugas 01 sampai 34`.
- Di bagian "Fitur tahap 1", tepat di atas butir **Satu pintu pemesanan**, tambahkan:

  ```
  - **Eceran dan grosir**: setiap nota punya jenis penjualan Eceran atau Grosir. Pelanggan punya jenis bawaan yang otomatis terpilih saat pelanggan dipilih di form transaksi atau input transaksi terlewat, dan tetap bisa diganti per nota. Pembeli umum bawaannya Eceran
  ```

Bagian lain README tidak diubah.

## Tes yang wajib ada

Buat `tests/Feature/SaleTypeTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Enums\SaleType;
use App\Livewire\BulkTransactionForm;
use App\Livewire\TransactionForm;
use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\Transaction;
use App\Models\User;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use Tests\TestCase;

class SaleTypeTest extends TestCase
{
    use RefreshDatabase;

    private Product $gula;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
        $this->gula = Product::factory()->create(['name' => 'GULA', 'unit' => 'kg']);
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 18000, 'effective_from' => now()->subDays(5)]);
    }

    private function data(array $extra = []): array
    {
        return array_merge([
            'transacted_at' => now()->subHour()->format('Y-m-d H:i'),
            'payment_status' => 'unpaid',
            'customer' => null,
            'items' => [['product_id' => $this->gula->id, 'quantity' => 1, 'unit_price' => 18000]],
        ], $extra);
    }

    public function test_enum_labels(): void
    {
        $this->assertSame('Eceran', SaleType::Retail->label());
        $this->assertSame('Grosir', SaleType::Wholesale->label());
    }

    public function test_defaults_to_retail(): void
    {
        $this->assertSame(SaleType::Retail, Customer::factory()->create()->sale_type);
        $this->assertSame(SaleType::Retail, app(TransactionService::class)->create($this->data())->sale_type);
    }

    public function test_service_saves_and_updates_sale_type(): void
    {
        $service = app(TransactionService::class);
        $transaction = $service->create($this->data(['sale_type' => 'wholesale']));
        $this->assertSame(SaleType::Wholesale, $transaction->fresh()->sale_type);

        $service->update($transaction, $this->data(), $transaction->status);
        $this->assertSame(SaleType::Wholesale, $transaction->fresh()->sale_type, 'Tanpa sale_type, jenis lama dipertahankan.');

        $service->update($transaction, $this->data(['sale_type' => 'retail']), $transaction->status);
        $this->assertSame(SaleType::Retail, $transaction->fresh()->sale_type);
    }

    public function test_invalid_sale_type_is_rejected(): void
    {
        $this->expectException(\Illuminate\Validation\ValidationException::class);
        app(TransactionService::class)->create($this->data(['sale_type' => 'grosir']));
    }

    public function test_new_customer_from_transaction_gets_nota_sale_type(): void
    {
        app(TransactionService::class)->create($this->data([
            'sale_type' => 'wholesale',
            'customer' => ['name' => 'Toko Maju', 'phone' => '0812-1111-2222'],
        ]));

        $this->assertSame(SaleType::Wholesale, Customer::sole()->sale_type);
    }

    public function test_customer_form_sets_default_sale_type(): void
    {
        $this->post('/customers', ['name' => 'Toko Maju', 'sale_type' => 'wholesale'])->assertSessionHasNoErrors();
        $customer = Customer::sole();
        $this->assertSame(SaleType::Wholesale, $customer->sale_type);

        $this->get('/customers/'.$customer->id)->assertOk()->assertSeeInOrder(['Jenis penjualan bawaan', 'Grosir']);
        $this->get('/customers/'.$customer->id.'/edit')->assertOk()->assertSee('<option value="wholesale" selected>Grosir</option>', false);

        $this->put('/customers/'.$customer->id, ['name' => 'Toko Maju'])->assertSessionHasNoErrors();
        $this->assertSame(SaleType::Retail, $customer->fresh()->sale_type);

        $this->post('/customers', ['name' => 'Salah', 'sale_type' => 'grosir'])->assertSessionHasErrors('sale_type');
    }

    public function test_transaction_form_follows_customer_and_can_be_changed(): void
    {
        $grosir = Customer::factory()->create(['name' => 'TOKO MAJU', 'sale_type' => 'wholesale']);

        Livewire::test(TransactionForm::class)
            ->assertSet('saleType', 'retail')
            ->assertSee('Jenis penjualan')
            ->call('selectCustomer', $grosir->id)
            ->assertSet('saleType', 'wholesale')
            ->call('clearCustomer')
            ->assertSet('saleType', 'retail')
            ->call('selectCustomer', $grosir->id)
            ->set('saleType', 'retail')
            ->call('selectProduct', 0, $this->gula->id)
            ->call('save')
            ->assertHasNoErrors();

        $this->assertSame(SaleType::Retail, Transaction::sole()->sale_type);
    }

    public function test_edit_form_keeps_transaction_sale_type(): void
    {
        $grosir = Customer::factory()->create(['sale_type' => 'wholesale']);
        $transaction = app(TransactionService::class)->create($this->data(['sale_type' => 'retail', 'customer' => ['id' => $grosir->id]]));

        Livewire::test(TransactionForm::class, ['transaction' => $transaction])
            ->assertSet('saleType', 'retail');
    }

    public function test_bulk_form_follows_customer_per_nota(): void
    {
        $grosir = Customer::factory()->create(['sale_type' => 'wholesale']);

        Livewire::test(BulkTransactionForm::class)
            ->assertSet('rows.0.sale_type', 'retail')
            ->call('selectCustomer', 0, $grosir->id)
            ->assertSet('rows.0.sale_type', 'wholesale')
            ->call('selectProduct', 0, $this->gula->id)
            ->call('addNota')
            ->assertSet('rows.1.sale_type', 'retail')
            ->set('rows.1.sale_type', 'wholesale')
            ->call('selectProduct', 1, $this->gula->id)
            ->call('save')
            ->assertHasNoErrors();

        $this->assertSame(['wholesale', 'wholesale'], Transaction::orderBy('id')->get()->map(fn ($t) => $t->sale_type->value)->all());
    }

    public function test_detail_and_list_show_sale_type(): void
    {
        $transaction = app(TransactionService::class)->create($this->data(['sale_type' => 'wholesale']));

        $this->get('/transactions/'.$transaction->id)->assertOk()->assertSeeInOrder(['Jenis penjualan', 'Grosir']);
        $this->get('/transactions')->assertOk()->assertSee('badge text-bg-info">Grosir', false);
    }
}
```

Buat `tests/e2e/jenis-penjualan.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

test('jenis penjualan: mengikuti setelan pelanggan, bisa diganti per nota', async ({ page }) => {
    const suffix = Date.now();
    const customer = `Toko Grosir ${suffix}`;
    const product = `Beras Grosir ${suffix}`;

    await page.goto('/customers/create');
    await page.getByLabel('Nama').fill(customer);
    await page.getByLabel('Jenis penjualan bawaan').selectOption('wholesale');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/customers$/);

    await page.goto('/transactions/create');
    await expect(page.getByLabel('Jenis penjualan')).toHaveValue('retail');

    await page.getByPlaceholder(/Cari nama atau nomor HP/).fill(customer);
    await page.getByRole('button', { name: new RegExp(customer, 'i') }).click();
    await expect(page.getByLabel('Jenis penjualan')).toHaveValue('wholesale');

    await page.getByPlaceholder('Ketik nama barang').fill(product);
    await page.getByRole('button', { name: `+ Tambah "${product}" sebagai barang baru` }).click();
    await page.getByLabel('Harga jual').fill('250000');

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
    await expect(page.getByText('Grosir', { exact: true })).toBeVisible();

    // Pelanggan diganti ke pembeli umum: kembali ke Eceran.
    await page.goto('/transactions/create');
    await page.getByPlaceholder(/Cari nama atau nomor HP/).fill(customer);
    await page.getByRole('button', { name: new RegExp(customer, 'i') }).click();
    await page.getByRole('button', { name: 'Ganti' }).click();
    await expect(page.getByLabel('Jenis penjualan')).toHaveValue('retail');
});
```

## Kriteria selesai

- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua. Jumlah tes bertambah 10.
- [ ] `npm run test:e2e` lulus semua. Jumlah tes bertambah 1.
- [ ] Pelanggan bisa diatur Eceran atau Grosir di halaman pelanggan.
- [ ] Di form transaksi, memilih pelanggan grosir mengubah "Jenis penjualan" menjadi Grosir, dan masih bisa diganti ke Eceran sebelum disimpan.
- [ ] Mengubah transaksi lama memuat jenis penjualan nota itu, bukan bawaan pelanggan.
- [ ] Di input transaksi terlewat, setiap nota punya pilihan jenis penjualan yang mengikuti pelanggan.
- [ ] Detail transaksi menampilkan jenis penjualan, dan daftar transaksi memberi badge "Grosir".
- [ ] Rapi di lebar 375px.
- [ ] `README.md` proyek sudah diperbarui.

Pada laporan selesai, tambahkan baris `Hasil npm run test:e2e: <jumlah lulus dan gagal, atau "tidak dijalankan" beserta alasannya>` di bawah `Hasil npm run build`.

## Jangan lakukan

- Jangan menentukan eceran/grosir dari satuan, jumlah, atau kategori barang. Jenis penjualan dipilih per nota.
- Jangan membuat harga terpisah untuk eceran dan grosir. Harga tetap mengikuti aturan lama (harga khusus nota, harga pelanggan, harga umum).
- Jangan mengubah jenis bawaan pelanggan lama dari form transaksi.
- Jangan menambah laporan di tugas ini. Laporan terlaris per jenis dibuat di tugas 37.
- Jangan memasang paket apa pun.
- Jangan menghapus atau melemahkan tes.
