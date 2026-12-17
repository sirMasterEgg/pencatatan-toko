# Tugas 51: Sinkronisasi di Server (uuid, version, /sync/pull, /sync/push)

Baca dulu: `00-aturan-umum.md`, lalu `00b-aturan-react-offline.md`
Prasyarat: tugas 01 sampai 50 selesai.

## Tujuan

Tugas pertama tahap offline-first. Tugas ini hanya mengubah server: belum ada perubahan di layar. Perangkat (HP, laptop) nantinya menyimpan salinan data di database lokal (tugas 53), mencatat perubahan saat offline, lalu mengirimnya ke server saat online. Tugas ini menyiapkan dua titik sinkronisasi dan semua kolom yang dibutuhkan.

| Bagian | Isi |
|---|---|
| `uuid` | Kunci baru di `products`, `customers`, `transactions`. Data baru dari perangkat sudah punya uuid sebelum punya id. Data lama diberi uuid oleh migrasi |
| `version` | Angka di tiga tabel yang sama, naik setiap kali baris berubah. Dipakai untuk konflik: perubahan dari perangkat ditolak jika versinya sudah ketinggalan |
| `GET /sync/pull` | Data yang berubah sejak `since` (cursor dari pull sebelumnya). Tanpa `since`: sinkron pertama (semua barang, harga, pelanggan, harga pelanggan, dan transaksi 90 hari terakhir + semua belum lunas + semua draf, tanpa arsip) |
| `POST /sync/push` | Daftar operasi dari perangkat, diproses berurutan. Hasil per operasi: `applied`, `conflict`, atau `rejected` |
| Operasi yang didukung | `transaction.create`, `transaction.update`, `transaction.delete_draft`, `product.create`, `product.update`, `product.add_price`, `customer.create`, `customer.update`, `customer_price.set`, `customer_price.stop` |

### Aturan sinkronisasi

1. Semua data dirujuk dengan uuid. Server mencari id-nya sendiri.
2. Operasi yang sama (id operasi sama) hanya diproses sekali. Kiriman ulang mendapat jawaban lama dari tabel `sync_operations`.
3. Setiap operasi berdiri sendiri, di dalam `DB::transaction` sendiri. Yang ditolak tidak membatalkan operasi lain.
4. Konflik (yang pertama sinkron menang): `transaction.update`, `transaction.delete_draft`, `product.update`, dan `customer.update` membawa `base_version`. Jika berbeda dengan `version` di server, atau transaksi sudah tidak bisa diubah (`isEditable()` palsu), hasilnya `conflict` beserta data server saat ini. Data server tidak berubah.
5. Barang baru dengan nama dan satuan yang sudah ada, atau pelanggan baru dengan nomor HP yang sudah dipakai, tidak membuat data kembar. Server memakai data lama, mencatat pasangan uuid di `sync_aliases`, dan mengembalikannya di `aliases`. Operasi berikutnya yang memakai uuid perangkat tetap menemukan data lama.
6. Harga dari perangkat (`product.create`, `product.add_price`, `customer_price.set`, `customer_price.stop`) berlaku sejak `effective_from` dari perangkat, walaupun waktunya sudah lewat saat sinkron. Waktu transaksi (`transacted_at`) juga dari perangkat.
7. Nomor transaksi tetap dibuat server (`TransactionService`). Perangkat memakai nomor sementara sampai sinkron.
8. Penulisan data tetap lewat service yang sudah ada. `SyncService` hanya menerjemahkan uuid dan memvalidasi isian.
9. Draf yang dihapus dan pelanggan yang dihapus dicatat di `sync_deletions`, lalu dikirim di `deleted` pada pull berikutnya.
10. Cursor pull adalah waktu server saat pull dimulai. Pull berikutnya memakai `>=`, jadi baris pada detik yang sama bisa terkirim dua kali. Perangkat menimpanya, jadi aman.

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 00, bagian 3 dan 13 | Tidak ada API JSON | Dua rute JSON khusus sinkronisasi: `/sync/pull` dan `/sync/push`. Tidak ada rute JSON lain |
| 00, bagian 8 aturan 15 | Perubahan harga tidak boleh berlaku mundur | Tetap berlaku untuk ubah harga massal. Harga yang dicatat di perangkat saat offline boleh berlaku sejak waktu dicatat |
| 00, bagian 8 aturan 17 | Transaksi baru disimpan dengan waktu server | Transaksi dari perangkat (tugas 55) memakai waktu perangkat saat simpan |
| 14, 33, 41, 42, tag barang | `syncTags` hanya mengubah tabel penghubung | Jika tag berubah, barang ditandai berubah (`markSyncChanged`): `version` naik, `updated_at` diperbarui |
| 04, 05, 06, service | `ProductService::create`, `CustomerService::findOrCreate`, `CustomerPriceService::stop` | Ditambah parameter opsional di akhir (`uuid`, `effectiveFrom`). Pemanggil lama tidak berubah |

Tidak ada tes lama yang diubah.

## Yang dibuat

- `database/migrations/2026_12_17_000001_add_sync_columns.php`
- `app/Models/Concerns/Syncable.php`
- `app/Models/SyncDeletion.php`
- `app/Models/SyncOperation.php`
- `app/Models/SyncAlias.php`
- `app/Services/SyncService.php`
- `app/Http/Controllers/SyncController.php`
- `tests/Feature/SyncPullTest.php`
- `tests/Feature/SyncPushTest.php`

## Yang diubah

- `app/Models/Product.php`, `app/Models/Customer.php`, `app/Models/Transaction.php`
- `app/Services/ProductService.php`, `ProductBulkService.php`, `CustomerService.php`, `CustomerPriceService.php`, `TransactionService.php`
- `routes/web.php`
- `README.md` di akar proyek

## Langkah

### 1. Migrasi

Buat `database/migrations/2026_12_17_000001_add_sync_columns.php`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

/**
 * Sinkronisasi offline-first (tugas 51).
 * - uuid: kunci yang dibuat perangkat untuk data baru saat offline. Data lama diberi uuid di sini.
 * - version: naik setiap kali baris diubah. Dipakai untuk mendeteksi konflik antar perangkat.
 * - sync_deletions: catatan baris yang dihapus, agar perangkat ikut menghapusnya.
 * - sync_operations: operasi dari perangkat yang sudah diproses, agar kiriman ulang tidak diproses dua kali.
 * - sync_aliases: uuid perangkat yang ternyata menunjuk data yang sudah ada (barang atau pelanggan kembar).
 */
return new class extends Migration
{
    private const TABLES = ['products', 'customers', 'transactions'];

    public function up(): void
    {
        foreach (self::TABLES as $table) {
            Schema::table($table, function (Blueprint $table) {
                $table->string('uuid', 36)->nullable()->unique();
                $table->unsignedInteger('version')->default(1);
            });

            DB::table($table)->whereNull('uuid')->orderBy('id')->select('id')->each(function ($row) use ($table) {
                DB::table($table)->where('id', $row->id)->update(['uuid' => (string) Str::uuid()]);
            });
        }

        Schema::create('sync_deletions', function (Blueprint $table) {
            $table->id();
            $table->string('entity', 30);
            $table->string('uuid', 36);
            $table->dateTime('deleted_at')->index();
        });

        Schema::create('sync_operations', function (Blueprint $table) {
            $table->id();
            $table->string('op_id', 36)->unique();
            $table->string('type', 40);
            $table->string('status', 20);
            $table->text('response');
            $table->timestamps();
        });

        Schema::create('sync_aliases', function (Blueprint $table) {
            $table->id();
            $table->string('entity', 30);
            $table->string('device_uuid', 36)->unique();
            $table->string('uuid', 36);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sync_aliases');
        Schema::dropIfExists('sync_operations');
        Schema::dropIfExists('sync_deletions');

        foreach (self::TABLES as $table) {
            Schema::table($table, function (Blueprint $table) {
                $table->dropUnique(['uuid']);
                $table->dropColumn(['uuid', 'version']);
            });
        }
    }
};
```

Buat cadangan database sebelum menjalankan migrasi ini pada data sungguhan. Lalu jalankan `php artisan migrate`.

### 2. Trait dan model

Buat `app/Models/Concerns/Syncable.php`:

```php
<?php

namespace App\Models\Concerns;

use App\Models\SyncDeletion;
use Illuminate\Support\Str;

/**
 * Model yang ikut disinkronkan ke perangkat (tugas 51): Product, Customer, Transaction.
 * - Baris baru selalu punya uuid (dari perangkat, atau dibuat di sini).
 * - Setiap perubahan menaikkan version.
 * - Baris yang dihapus dicatat di sync_deletions.
 */
trait Syncable
{
    public static function bootSyncable(): void
    {
        static::creating(function ($model) {
            $model->uuid ??= (string) Str::uuid();
            $model->version ??= 1;
        });

        static::updating(function ($model) {
            $model->version = ($model->getOriginal('version') ?? 1) + 1;
        });

        static::deleted(function ($model) {
            SyncDeletion::create([
                'entity' => $model->getTable(),
                'uuid' => $model->uuid,
                'deleted_at' => now(),
            ]);
        });
    }

    /**
     * Tandai baris berubah walaupun kolomnya sendiri tidak berubah, misalnya saat tag barang
     * (tabel penghubung) diganti. Version naik dan updated_at diperbarui tanpa memicu event model.
     */
    public function markSyncChanged(): void
    {
        static::query()->whereKey($this->getKey())->increment('version', 1, ['updated_at' => now()]);

        $this->forceFill([
            'version' => static::query()->whereKey($this->getKey())->value('version'),
            'updated_at' => now(),
        ])->syncOriginal();
    }
}
```

Buat `app/Models/SyncDeletion.php`:

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * Baris yang dihapus di server, dikirim ke perangkat lewat /sync/pull (tugas 51).
 */
#[Fillable(['entity', 'uuid', 'deleted_at'])]
class SyncDeletion extends Model
{
    public $timestamps = false;

    protected function casts(): array
    {
        return ['deleted_at' => 'datetime'];
    }
}
```

Buat `app/Models/SyncOperation.php`:

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * Operasi dari perangkat yang sudah diproses /sync/push, beserta jawabannya (tugas 51).
 * Jika perangkat mengirim ulang operasi yang sama (op_id sama), jawaban lama dikembalikan.
 */
#[Fillable(['op_id', 'type', 'status', 'response'])]
class SyncOperation extends Model
{
    protected function casts(): array
    {
        return ['response' => 'array'];
    }
}
```

Buat `app/Models/SyncAlias.php`:

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * uuid perangkat yang menunjuk data yang sudah ada di server (tugas 51).
 * Contoh: barang baru "GULA kg" dibuat offline, padahal "GULA kg" sudah dibuat perangkat lain.
 */
#[Fillable(['entity', 'device_uuid', 'uuid'])]
class SyncAlias extends Model {}
```

Di `app/Models/Product.php`, `app/Models/Customer.php`, dan `app/Models/Transaction.php`, lakukan tiga hal yang sama:

1. Tambahkan `use App\Models\Concerns\Syncable;` di bagian `use`.
2. Tambahkan `'uuid'` sebagai isian pertama atribut `#[Fillable([...])]`. Contoh untuk Product: `#[Fillable(['uuid', 'name', 'unit', 'code', 'status', 'merged_into_id', 'created_from_transaction_id'])]`.
3. Tambahkan `use Syncable;` sebagai baris pertama di dalam kelas, di atas `use HasFactory;` (Transaction tidak punya `HasFactory`; taruh di baris pertama kelas).

### 3. Service yang sudah ada

Di `app/Services/ProductService.php`, ganti:

```php
        $product->tags()->sync($ids);
    }
```

dengan:

```php
        $changes = $product->tags()->sync($ids);

        // Tag ada di tabel penghubung: tandai barangnya berubah agar ikut terkirim ke perangkat (tugas 51).
        if (array_filter($changes) !== []) {
            $product->markSyncChanged();
        }
    }
```

Masih di file itu, ganti:

```php
        array $tags = [],
        ?string $code = null,
    ): Product {
        return DB::transaction(function () use ($name, $unit, $sellPrice, $costPrice, $status, $sourceTransactionId, $tags, $code) {
            $product = Product::create([
                'name' => self::normalizeName($name),
```

dengan:

```php
        array $tags = [],
        ?string $code = null,
        ?string $uuid = null,
        ?CarbonInterface $effectiveFrom = null,
    ): Product {
        return DB::transaction(function () use ($name, $unit, $sellPrice, $costPrice, $status, $sourceTransactionId, $tags, $code, $uuid, $effectiveFrom) {
            $product = Product::create([
                'uuid' => $uuid,
                'name' => self::normalizeName($name),
```

Masih di file itu, ganti:

```php
            $this->addPrice($product, $sellPrice, $costPrice, null, $sourceTransactionId);
            $this->syncTags($product, $tags);
```

dengan:

```php
            $this->addPrice($product, $sellPrice, $costPrice, null, $sourceTransactionId, $effectiveFrom);
            $this->syncTags($product, $tags);
```

Di `app/Services/ProductBulkService.php`, ganti:

```php
        $product->tags()->detach($ids);
```

dengan:

```php
        $product->tags()->detach($ids);
        $product->markSyncChanged();
```

Di `app/Services/CustomerService.php`, ganti:

```php
    public function findOrCreate(string $name, ?string $phone = null, ?string $address = null, SaleType $saleType = SaleType::Retail): Customer
    {
```

dengan:

```php
    public function findOrCreate(string $name, ?string $phone = null, ?string $address = null, SaleType $saleType = SaleType::Retail, ?string $uuid = null): Customer
    {
```

Masih di file itu, ganti:

```php
        return Customer::create([
            'name' => self::normalizeText($name),
```

dengan:

```php
        return Customer::create([
            'uuid' => $uuid,
            'name' => self::normalizeText($name),
```

Di `app/Services/CustomerPriceService.php`, ganti:

```php
    public function stop(int $customerId, int $productId): CustomerPrice
    {
        return CustomerPrice::create([
            'customer_id' => $customerId,
            'product_id' => $productId,
            'sell_price' => null,
            'effective_from' => now(),
```

dengan:

```php
    public function stop(int $customerId, int $productId, ?CarbonInterface $effectiveFrom = null): CustomerPrice
    {
        return CustomerPrice::create([
            'customer_id' => $customerId,
            'product_id' => $productId,
            'sell_price' => null,
            'effective_from' => $effectiveFrom ?? now(),
```

Di `app/Services/TransactionService.php`, ganti:

```php
            $transaction = Transaction::create([
                'number' => $this->generateNumber($transactedAt),
```

dengan:

```php
            $transaction = Transaction::create([
                'uuid' => $data['uuid'] ?? null,
                'number' => $this->generateNumber($transactedAt),
```

Masih di file itu, ganti:

```php
                        status: ProductStatus::NeedsReview,
                        sourceTransactionId: $transaction->id,
                    );
```

dengan:

```php
                        status: ProductStatus::NeedsReview,
                        sourceTransactionId: $transaction->id,
                        uuid: $new['uuid'] ?? null,
                    );
```

Masih di file itu, ganti:

```php
            $customer['address'] ?? null,
            $saleType,
        )->id;
```

dengan:

```php
            $customer['address'] ?? null,
            $saleType,
            $customer['uuid'] ?? null,
        )->id;
```

### 4. SyncService

Buat `app/Services/SyncService.php`:

```php
<?php

namespace App\Services;

use App\Enums\PaymentStatus;
use App\Enums\ProductStatus;
use App\Enums\SaleType;
use App\Enums\TransactionStatus;
use App\Models\Customer;
use App\Models\CustomerPrice;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\SyncAlias;
use App\Models\SyncDeletion;
use App\Models\SyncOperation;
use App\Models\Transaction;
use App\Models\TransactionItem;
use App\Support\Parse;
use App\Support\Phone;
use Carbon\Carbon;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use InvalidArgumentException;

/**
 * Sinkronisasi antara server dan database lokal di perangkat (tugas 51).
 *
 * pull(): data yang berubah sejak cursor terakhir perangkat.
 * push(): operasi yang dicatat perangkat (bisa saat offline), diproses berurutan.
 *
 * Semua data dirujuk dengan uuid, bukan id, karena data baru dari perangkat belum punya id.
 * Penulisan data tetap lewat service yang sudah ada (TransactionService, ProductService,
 * CustomerService, CustomerPriceService), jadi aturan bisnis tidak ditulis dua kali.
 */
class SyncService
{
    /** Transaksi yang dikirim saat sinkron pertama: 90 hari terakhir, ditambah semua yang belum lunas dan semua draf. */
    public const RECENT_DAYS = 90;

    /** Paling banyak operasi dalam satu kiriman /sync/push. */
    public const MAX_OPERATIONS = 100;

    public const OPERATION_TYPES = [
        'transaction.create',
        'transaction.update',
        'transaction.delete_draft',
        'product.create',
        'product.update',
        'product.add_price',
        'customer.create',
        'customer.update',
        'customer_price.set',
        'customer_price.stop',
    ];

    public function __construct(
        private TransactionService $transactions,
        private ProductService $products,
        private CustomerService $customers,
        private CustomerPriceService $customerPrices,
    ) {}

    // ----------------------------------------------------------------- pull

    /**
     * Semua data yang berubah sejak $since (null = sinkron pertama, kirim semua).
     * Cursor berikutnya adalah waktu server saat permintaan ini mulai. Baris yang berubah
     * pada detik yang sama bisa terkirim dua kali; perangkat menimpanya (upsert), jadi aman.
     */
    public function pull(?CarbonInterface $since): array
    {
        $cursor = now()->format('Y-m-d H:i:s');
        $changed = fn (Builder $query, string $column = 'updated_at') => $since === null ? $query : $query->where($column, '>=', $since);

        $transactions = Transaction::query()->with('items.product', 'customer');
        if ($since === null) {
            $transactions->notArchived()->where(function (Builder $query) {
                $query->where('transacted_at', '>=', now()->subDays(self::RECENT_DAYS)->startOfDay())
                    ->orWhere('status', TransactionStatus::Draft)
                    ->orWhere(fn (Builder $q) => $q
                        ->where('status', TransactionStatus::Confirmed)
                        ->whereIn('payment_status', [PaymentStatus::Unpaid, PaymentStatus::Partial]));
            });
        } else {
            $changed($transactions);
        }

        return [
            'cursor' => $cursor,
            'full' => $since === null,
            'products' => $changed(Product::query()->with('tags'))->orderBy('id')->get()
                ->map(fn (Product $product) => self::productRecord($product))->all(),
            'product_prices' => $changed(ProductPrice::query()->with('product:id,uuid'), 'created_at')->orderBy('id')->get()
                ->map(fn (ProductPrice $price) => self::productPriceRecord($price))->all(),
            'customers' => $changed(Customer::query())->orderBy('id')->get()
                ->map(fn (Customer $customer) => self::customerRecord($customer))->all(),
            'customer_prices' => $changed(CustomerPrice::query()->with('customer:id,uuid', 'product:id,uuid'), 'created_at')->orderBy('id')->get()
                ->map(fn (CustomerPrice $price) => self::customerPriceRecord($price))->all(),
            'transactions' => $transactions->orderBy('id')->get()
                ->map(fn (Transaction $transaction) => self::transactionRecord($transaction))->all(),
            'deleted' => $since === null ? [] : SyncDeletion::query()->where('deleted_at', '>=', $since)->orderBy('id')->get()
                ->map(fn (SyncDeletion $row) => ['entity' => $row->entity, 'uuid' => $row->uuid])->all(),
        ];
    }

    public static function productRecord(Product $product): array
    {
        return [
            'id' => $product->id,
            'uuid' => $product->uuid,
            'name' => $product->name,
            'unit' => $product->unit,
            'code' => $product->code,
            'status' => $product->status->value,
            'tags' => $product->tags->pluck('name')->all(),
            'version' => $product->version,
            'created_at' => $product->created_at?->toIso8601String(),
        ];
    }

    public static function productPriceRecord(ProductPrice $price): array
    {
        return [
            'id' => $price->id,
            'product_uuid' => $price->product->uuid,
            'sell_price' => $price->sell_price,
            'cost_price' => $price->cost_price,
            'effective_from' => $price->effective_from->toIso8601String(),
            'note' => $price->note,
        ];
    }

    public static function customerRecord(Customer $customer): array
    {
        return [
            'id' => $customer->id,
            'uuid' => $customer->uuid,
            'name' => $customer->name,
            'phone' => $customer->phone,
            'address' => $customer->address,
            'note' => $customer->note,
            'sale_type' => $customer->sale_type->value,
            'version' => $customer->version,
        ];
    }

    public static function customerPriceRecord(CustomerPrice $price): array
    {
        return [
            'id' => $price->id,
            'customer_uuid' => $price->customer->uuid,
            'product_uuid' => $price->product->uuid,
            'sell_price' => $price->sell_price,
            'effective_from' => $price->effective_from->toIso8601String(),
            'note' => $price->note,
        ];
    }

    public static function transactionRecord(Transaction $transaction): array
    {
        return [
            'id' => $transaction->id,
            'uuid' => $transaction->uuid,
            'number' => $transaction->number,
            'transacted_at' => $transaction->transacted_at->toIso8601String(),
            'customer_uuid' => $transaction->customer?->uuid,
            'sale_type' => $transaction->sale_type->value,
            'status' => $transaction->status->value,
            'payment_status' => $transaction->payment_status->value,
            'total' => $transaction->total,
            'paid_amount' => $transaction->paid_amount,
            'note' => $transaction->note,
            'input_source' => $transaction->input_source,
            'archived' => $transaction->isArchived(),
            'version' => $transaction->version,
            'items' => $transaction->items->map(fn (TransactionItem $item) => [
                'product_uuid' => $item->product->uuid,
                'quantity' => (float) $item->quantity,
                'unit' => $item->unit,
                'unit_price' => $item->unit_price,
                'list_price' => $item->list_price,
                'customer_price' => $item->customer_price,
                'discount' => $item->discount,
                'subtotal' => $item->subtotal,
            ])->values()->all(),
        ];
    }

    // ----------------------------------------------------------------- push

    /**
     * Proses operasi satu per satu, sesuai urutan. Setiap operasi berdiri sendiri:
     * yang gagal tidak membatalkan operasi lain.
     *
     * Jawaban per operasi:
     * - applied: berhasil. 'record' berisi data terbaru dari server.
     * - conflict: data di server sudah berubah sejak perangkat terakhir sinkron (version beda),
     *   atau transaksi sudah tidak bisa diubah. 'record' berisi data server saat ini.
     * - rejected: isian tidak lolos validasi. 'errors' berisi pesan galatnya.
     * Operasi dengan id yang sudah pernah diproses tidak diproses lagi; jawaban lamanya dikembalikan.
     *
     * @param  array<int, array{id: string, type: string, payload: array}>  $operations
     */
    public function push(array $operations): array
    {
        $results = [];

        foreach ($operations as $operation) {
            $done = SyncOperation::where('op_id', $operation['id'])->first();

            if ($done) {
                $results[] = $done->response;

                continue;
            }

            $result = ['id' => $operation['id'], ...$this->apply($operation['type'], $operation['payload'] ?? [])];

            SyncOperation::create([
                'op_id' => $operation['id'],
                'type' => $operation['type'],
                'status' => $result['status'],
                'response' => $result,
            ]);

            $results[] = $result;
        }

        return $results;
    }

    private function apply(string $type, array $payload): array
    {
        try {
            return DB::transaction(fn () => match ($type) {
                'transaction.create' => $this->createTransaction($payload),
                'transaction.update' => $this->updateTransaction($payload),
                'transaction.delete_draft' => $this->deleteDraft($payload),
                'product.create' => $this->createProduct($payload),
                'product.update' => $this->updateProduct($payload),
                'product.add_price' => $this->addProductPrice($payload),
                'customer.create' => $this->createCustomer($payload),
                'customer.update' => $this->updateCustomer($payload),
                'customer_price.set' => $this->setCustomerPrice($payload),
                'customer_price.stop' => $this->stopCustomerPrice($payload),
                default => throw new InvalidArgumentException("Jenis operasi tidak dikenal: {$type}"),
            });
        } catch (ValidationException $e) {
            return ['status' => 'rejected', 'message' => collect($e->errors())->flatten()->first(), 'errors' => $e->errors()];
        } catch (InvalidArgumentException $e) {
            return ['status' => 'rejected', 'message' => $e->getMessage(), 'errors' => []];
        }
    }

    private static function applied(string $entity, array $record, array $aliases = []): array
    {
        return ['status' => 'applied', 'entity' => $entity, 'record' => $record, 'aliases' => $aliases];
    }

    private static function conflict(string $entity, array $record, string $message): array
    {
        return ['status' => 'conflict', 'entity' => $entity, 'record' => $record, 'message' => $message];
    }

    /**
     * uuid dari perangkat menjadi uuid di server: lewat sync_aliases jika data itu ternyata kembar.
     */
    private function resolveUuid(?string $uuid): ?string
    {
        if ($uuid === null || $uuid === '') {
            return null;
        }

        return SyncAlias::where('device_uuid', $uuid)->value('uuid') ?? $uuid;
    }

    private function findProduct(?string $uuid): ?Product
    {
        $uuid = $this->resolveUuid($uuid);

        return $uuid === null ? null : Product::where('uuid', $uuid)->first();
    }

    private function findCustomer(?string $uuid): ?Customer
    {
        $uuid = $this->resolveUuid($uuid);

        return $uuid === null ? null : Customer::where('uuid', $uuid)->first();
    }

    private function findTransaction(?string $uuid): ?Transaction
    {
        return $uuid === null ? null : Transaction::where('uuid', $uuid)->first();
    }

    private function alias(string $entity, string $deviceUuid, string $uuid): void
    {
        if ($deviceUuid !== $uuid) {
            SyncAlias::firstOrCreate(['device_uuid' => $deviceUuid], ['entity' => $entity, 'uuid' => $uuid]);
        }
    }

    private static function deviceTime(?string $value): Carbon
    {
        try {
            return $value ? Carbon::parse($value)->setTimezone(config('app.timezone')) : now();
        } catch (\Throwable) {
            throw ValidationException::withMessages(['effective_from' => 'Waktu dari perangkat tidak valid.']);
        }
    }

    private static function requireUuid(array $payload, string $key = 'uuid'): string
    {
        $uuid = $payload[$key] ?? null;

        if (! is_string($uuid) || ! preg_match('/^[0-9a-f-]{36}$/i', $uuid)) {
            throw ValidationException::withMessages([$key => 'uuid dari perangkat tidak valid.']);
        }

        return $uuid;
    }

    // ----------------------------------------------------------- transaksi

    /**
     * Isian transaksi dari perangkat diubah ke bentuk yang dipakai TransactionService::create/update.
     * Barang dan pelanggan dirujuk dengan uuid. Barang atau pelanggan baru membawa uuid dari perangkat.
     */
    private function transactionData(array $data, array &$aliases): array
    {
        $customer = $data['customer'] ?? null;

        if (is_array($customer) && ! empty($customer['uuid'])) {
            $existing = $this->findCustomer($customer['uuid']);

            if ($existing) {
                $customer = ['id' => $existing->id];
            } elseif (! empty($customer['name'])) {
                // Pelanggan baru dari perangkat. Jika nomor HP sudah dipakai, pelanggan lama yang dipakai.
                $phone = Phone::normalize($customer['phone'] ?? null);
                $samePhone = $phone === null ? null : Customer::where('phone', $phone)->first();

                if ($samePhone) {
                    $this->alias('customers', $customer['uuid'], $samePhone->uuid);
                    $aliases[$customer['uuid']] = $samePhone->uuid;
                    $customer = ['id' => $samePhone->id];
                }
            } else {
                throw ValidationException::withMessages(['customer' => 'Pelanggan tidak ditemukan.']);
            }
        } else {
            $customer = null;
        }

        $items = [];

        foreach ($data['items'] ?? [] as $index => $item) {
            $row = [
                'quantity' => $item['quantity'] ?? null,
                'unit_price' => $item['unit_price'] ?? null,
                'discount' => $item['discount'] ?? 0,
                'price_mode' => $item['price_mode'] ?? 'this_only',
            ];

            if (! empty($item['product_uuid'])) {
                $product = $this->findProduct($item['product_uuid']);

                if (! $product) {
                    throw ValidationException::withMessages(["items.{$index}.product_id" => 'Barang tidak ditemukan.']);
                }

                $row['product_id'] = $product->id;
            } elseif (! empty($item['new_product']['uuid'])) {
                $new = $item['new_product'];
                $same = isset($new['name'], $new['unit']) ? $this->products->findByNameAndUnit($new['name'], $new['unit']) : null;

                if ($same) {
                    // Barang dengan nama dan satuan yang sama sudah dibuat perangkat lain.
                    $this->alias('products', $new['uuid'], $same->uuid);
                    $aliases[$new['uuid']] = $same->uuid;
                    $row['product_id'] = $same->id;
                } else {
                    $row['new_product'] = [
                        'uuid' => $new['uuid'],
                        'name' => $new['name'] ?? null,
                        'unit' => $new['unit'] ?? null,
                        'cost_price' => $new['cost_price'] ?? null,
                    ];
                }
            } else {
                throw ValidationException::withMessages(["items.{$index}.product_id" => 'Pilih barang.']);
            }

            $items[] = $row;
        }

        return [
            'transacted_at' => isset($data['transacted_at']) ? self::deviceTime($data['transacted_at'])->format('Y-m-d H:i:s') : null,
            'sale_type' => $data['sale_type'] ?? SaleType::Retail->value,
            'payment_status' => $data['payment_status'] ?? null,
            'paid_amount' => $data['paid_amount'] ?? null,
            'note' => $data['note'] ?? null,
            'customer' => $customer,
            'items' => $items,
        ];
    }

    private static function savableStatus(array $payload): TransactionStatus
    {
        return ($payload['status'] ?? 'confirmed') === 'draft' ? TransactionStatus::Draft : TransactionStatus::Confirmed;
    }

    private function createTransaction(array $payload): array
    {
        $uuid = self::requireUuid($payload);
        $aliases = [];
        $data = $this->transactionData($payload['data'] ?? [], $aliases);
        $data['uuid'] = $uuid;
        $inputSource = ($payload['input_source'] ?? 'form') === 'bulk' ? 'bulk' : 'form';

        $transaction = $this->transactions->create($data, self::savableStatus($payload), $inputSource);

        return self::applied('transactions', self::transactionRecord($transaction->fresh(['items.product', 'customer'])), $aliases);
    }

    private function updateTransaction(array $payload): array
    {
        $transaction = $this->findTransaction(self::requireUuid($payload));

        if (! $transaction) {
            throw ValidationException::withMessages(['uuid' => 'Transaksi tidak ditemukan di server.']);
        }

        $record = fn () => self::transactionRecord($transaction->fresh(['items.product', 'customer']));

        if ((int) ($payload['base_version'] ?? 0) !== $transaction->version) {
            return self::conflict('transactions', $record(), 'Transaksi ini sudah diubah dari perangkat lain.');
        }

        if (! $transaction->isEditable()) {
            return self::conflict('transactions', $record(), 'Transaksi ini tidak bisa diubah karena sudah dibayar atau dibatalkan.');
        }

        $aliases = [];
        $data = $this->transactionData($payload['data'] ?? [], $aliases);
        $this->transactions->update($transaction, $data, self::savableStatus($payload));

        return self::applied('transactions', $record(), $aliases);
    }

    private function deleteDraft(array $payload): array
    {
        $uuid = self::requireUuid($payload);
        $transaction = $this->findTransaction($uuid);

        if (! $transaction) {
            // Sudah dihapus (misalnya dari perangkat lain): anggap berhasil.
            return ['status' => 'applied', 'entity' => 'transactions', 'record' => null, 'deleted' => $uuid, 'aliases' => []];
        }

        if ((int) ($payload['base_version'] ?? 0) !== $transaction->version || $transaction->status !== TransactionStatus::Draft) {
            return self::conflict('transactions', self::transactionRecord($transaction->load('items.product', 'customer')), 'Draf ini sudah diubah dari perangkat lain.');
        }

        $this->transactions->deleteDraft($transaction);

        return ['status' => 'applied', 'entity' => 'transactions', 'record' => null, 'deleted' => $uuid, 'aliases' => []];
    }

    // --------------------------------------------------------------- barang

    private static function productRules(?Product $product = null): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'unit' => ['required', Rule::in(config('shop.units'))],
            'tags' => ['nullable', 'array', 'max:10'],
            'tags.*' => ['nullable', 'string', 'max:50'],
            'code' => ['nullable', 'string', 'max:255', Rule::unique('products', 'code')->ignore($product?->id)],
        ];
    }

    private const TAG_MESSAGES = [
        'tags.max' => 'Tag paling banyak 10.',
        'tags.*.max' => 'Nama tag paling banyak 50 huruf.',
    ];

    private function createProduct(array $payload): array
    {
        $uuid = self::requireUuid($payload);
        $payload['sell_price'] = Parse::rupiah($payload['sell_price'] ?? null);
        $payload['cost_price'] = Parse::rupiah($payload['cost_price'] ?? null);

        $data = Validator::make($payload, [
            ...self::productRules(),
            'sell_price' => ['required', 'integer', 'min:0'],
            'cost_price' => ['nullable', 'integer', 'min:0'],
        ], self::TAG_MESSAGES)->validate();

        $same = $this->products->findByNameAndUnit($data['name'], $data['unit']);

        if ($same) {
            // Barang ini sudah dibuat perangkat lain: pakai yang lama, harga dan tagnya tidak diubah.
            $this->alias('products', $uuid, $same->uuid);

            return self::applied('products', self::productRecord($same->load('tags')), [$uuid => $same->uuid]);
        }

        $product = $this->products->create(
            name: $data['name'],
            unit: $data['unit'],
            sellPrice: (int) $data['sell_price'],
            costPrice: isset($data['cost_price']) ? (int) $data['cost_price'] : null,
            status: ProductStatus::Active,
            tags: $data['tags'] ?? [],
            code: $data['code'] ?? null,
            uuid: $uuid,
            effectiveFrom: self::deviceTime($payload['effective_from'] ?? null),
        );

        return self::applied('products', self::productRecord($product->fresh('tags')));
    }

    private function updateProduct(array $payload): array
    {
        $product = $this->findProduct(self::requireUuid($payload));

        if (! $product) {
            throw ValidationException::withMessages(['uuid' => 'Barang tidak ditemukan di server.']);
        }

        if ((int) ($payload['base_version'] ?? 0) !== $product->version) {
            return self::conflict('products', self::productRecord($product->load('tags')), 'Barang ini sudah diubah dari perangkat lain.');
        }

        $data = Validator::make($payload, [
            ...self::productRules($product),
            'status' => ['nullable', Rule::in([ProductStatus::Active->value, ProductStatus::Inactive->value])],
        ], self::TAG_MESSAGES)->validate();

        // Aturan yang sama dengan ProductController::update.
        $unitChanged = $data['unit'] !== $product->unit;

        if ($unitChanged && $product->items()->exists()) {
            throw ValidationException::withMessages(['unit' => 'Satuan tidak bisa diubah karena barang sudah dipakai di transaksi.']);
        }

        $existing = $this->products->findByNameAndUnit($data['name'], $data['unit']);
        if ($existing && $existing->id !== $product->id) {
            throw ValidationException::withMessages(['name' => 'Barang dengan nama dan satuan ini sudah ada.']);
        }

        $product->fill([
            'name' => ProductService::normalizeName($data['name']),
            'unit' => $data['unit'],
            'code' => $data['code'] ?? null,
        ]);

        if ($product->status !== ProductStatus::NeedsReview && ! empty($data['status'])) {
            $product->status = ProductStatus::from($data['status']);
        }

        $product->save();
        $this->products->syncTags($product, $data['tags'] ?? []);

        return self::applied('products', self::productRecord($product->fresh('tags')));
    }

    private function addProductPrice(array $payload): array
    {
        $product = $this->findProduct(self::requireUuid($payload, 'product_uuid'));

        if (! $product) {
            throw ValidationException::withMessages(['product_uuid' => 'Barang tidak ditemukan di server.']);
        }

        $payload['sell_price'] = Parse::rupiah($payload['sell_price'] ?? null);
        $payload['cost_price'] = Parse::rupiah($payload['cost_price'] ?? null);

        $data = Validator::make($payload, [
            'sell_price' => ['required', 'integer', 'min:0'],
            'cost_price' => ['nullable', 'integer', 'min:0'],
            'note' => ['nullable', 'string', 'max:255'],
        ])->validate();

        // Harga berlaku sejak waktu dicatat di perangkat, walaupun sudah lewat saat sinkron.
        $price = $this->products->addPrice(
            $product,
            (int) $data['sell_price'],
            isset($data['cost_price']) ? (int) $data['cost_price'] : null,
            $data['note'] ?? null,
            null,
            self::deviceTime($payload['effective_from'] ?? null),
        );

        return self::applied('product_prices', self::productPriceRecord($price->load('product')));
    }

    // ------------------------------------------------------------ pelanggan

    private static function customerData(array $payload, ?Customer $customer = null): array
    {
        $payload['phone'] = Phone::normalize($payload['phone'] ?? null);

        $data = Validator::make($payload, [
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:20', Rule::unique('customers', 'phone')->ignore($customer?->id)],
            'address' => ['nullable', 'string', 'max:255'],
            'note' => ['nullable', 'string', 'max:255'],
            'sale_type' => ['nullable', Rule::enum(SaleType::class)],
        ], [
            'phone.unique' => 'Nomor HP ini sudah dipakai pelanggan lain.',
        ])->validate();

        return [
            'name' => CustomerService::normalizeText($data['name']),
            'phone' => $data['phone'] ?? null,
            'address' => CustomerService::normalizeText($data['address'] ?? null),
            'note' => $data['note'] ?? null,
            'sale_type' => $data['sale_type'] ?? SaleType::Retail->value,
        ];
    }

    private function createCustomer(array $payload): array
    {
        $uuid = self::requireUuid($payload);
        $phone = Phone::normalize($payload['phone'] ?? null);
        $samePhone = $phone === null ? null : Customer::where('phone', $phone)->first();

        if ($samePhone) {
            // Nomor HP sudah dipakai pelanggan lain (dibuat perangkat lain): pakai yang lama.
            $this->alias('customers', $uuid, $samePhone->uuid);

            return self::applied('customers', self::customerRecord($samePhone), [$uuid => $samePhone->uuid]);
        }

        $customer = Customer::create(['uuid' => $uuid, ...self::customerData($payload)]);

        return self::applied('customers', self::customerRecord($customer->fresh()));
    }

    private function updateCustomer(array $payload): array
    {
        $customer = $this->findCustomer(self::requireUuid($payload));

        if (! $customer) {
            throw ValidationException::withMessages(['uuid' => 'Pelanggan tidak ditemukan di server.']);
        }

        if ((int) ($payload['base_version'] ?? 0) !== $customer->version) {
            return self::conflict('customers', self::customerRecord($customer), 'Pelanggan ini sudah diubah dari perangkat lain.');
        }

        $customer->update(self::customerData($payload, $customer));

        return self::applied('customers', self::customerRecord($customer->fresh()));
    }

    private function customerAndProduct(array $payload): array
    {
        $customer = $this->findCustomer(self::requireUuid($payload, 'customer_uuid'));
        $product = $this->findProduct(self::requireUuid($payload, 'product_uuid'));

        if (! $customer) {
            throw ValidationException::withMessages(['customer_uuid' => 'Pelanggan tidak ditemukan di server.']);
        }

        if (! $product) {
            throw ValidationException::withMessages(['product_uuid' => 'Barang tidak ditemukan di server.']);
        }

        return [$customer, $product];
    }

    private function setCustomerPrice(array $payload): array
    {
        [$customer, $product] = $this->customerAndProduct($payload);
        $payload['sell_price'] = Parse::rupiah($payload['sell_price'] ?? null);

        $data = Validator::make($payload, [
            'sell_price' => ['required', 'integer', 'min:0'],
            'note' => ['nullable', 'string', 'max:255'],
        ], [], ['sell_price' => 'harga pelanggan'])->validate();

        $price = $this->customerPrices->set(
            $customer->id,
            $product->id,
            (int) $data['sell_price'],
            $data['note'] ?? null,
            null,
            self::deviceTime($payload['effective_from'] ?? null),
        );

        return self::applied('customer_prices', self::customerPriceRecord($price->load('customer', 'product')));
    }

    private function stopCustomerPrice(array $payload): array
    {
        [$customer, $product] = $this->customerAndProduct($payload);
        $price = $this->customerPrices->stop($customer->id, $product->id, self::deviceTime($payload['effective_from'] ?? null));

        return self::applied('customer_prices', self::customerPriceRecord($price->load('customer', 'product')));
    }
}
```

### 5. Controller dan rute

Buat `app/Http/Controllers/SyncController.php`:

```php
<?php

namespace App\Http\Controllers;

use App\Services\SyncService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Titik sinkronisasi untuk database lokal di perangkat (tugas 51). Satu-satunya rute JSON di aplikasi.
 */
class SyncController extends Controller
{
    public function pull(Request $request, SyncService $sync): JsonResponse
    {
        $data = $request->validate(['since' => ['nullable', 'date_format:Y-m-d H:i:s']]);

        $since = empty($data['since']) ? null : Carbon::createFromFormat('Y-m-d H:i:s', $data['since']);

        return response()->json($sync->pull($since));
    }

    public function push(Request $request, SyncService $sync): JsonResponse
    {
        $data = $request->validate([
            'operations' => ['present', 'array', 'max:'.SyncService::MAX_OPERATIONS],
            'operations.*.id' => ['required', 'string', 'size:36'],
            'operations.*.type' => ['required', Rule::in(SyncService::OPERATION_TYPES)],
            'operations.*.payload' => ['present', 'array'],
        ]);

        return response()->json(['results' => $sync->push($data['operations'])]);
    }
}
```

Di `routes/web.php`, tambahkan `use App\Http\Controllers\SyncController;` di bagian `use`, lalu di dalam grup `auth`, tepat di bawah rute `logout`, tambahkan:

```php

    // Sinkronisasi database lokal di perangkat (tugas 51).
    Route::get('/sync/pull', [SyncController::class, 'pull'])->name('sync.pull');
    Route::post('/sync/push', [SyncController::class, 'push'])->name('sync.push');
```

Kedua rute memakai middleware `web` biasa (sesi dan CSRF). Perangkat mengirim token CSRF lewat header `X-XSRF-TOKEN` (tugas 53).

Tambahkan juga dua baris ini ke tabel daftar rute di `00-aturan-umum.md` bagian 9:

```
| GET | `/sync/pull` | `sync.pull` | 51 |
| POST | `/sync/push` | `sync.push` | 51 |
```

### 6. README proyek

Perbarui `README.md` di akar proyek: pada baris `Status`, ganti `Tugas 01 sampai 50` menjadi `Tugas 01 sampai 51`.

## Tes yang wajib ada

Buat `tests/Feature/SyncPullTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\SyncDeletion;
use App\Models\Transaction;
use App\Models\User;
use App\Services\CustomerPriceService;
use App\Services\ProductService;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

// Tugas 51: kolom uuid/version dan GET /sync/pull.
class SyncPullTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    private function product(string $name = 'GULA', int $price = 18000): Product
    {
        return app(ProductService::class)->create($name, 'kg', $price, effectiveFrom: now()->subDays(200));
    }

    private function sell(Product $product, string $at, string $paymentStatus = 'paid'): Transaction
    {
        return app(TransactionService::class)->create([
            'transacted_at' => $at,
            'payment_status' => $paymentStatus,
            'customer' => null,
            'items' => [['product_id' => $product->id, 'quantity' => 1, 'unit_price' => 18000]],
        ]);
    }

    public function test_new_rows_get_uuid_and_version_increases_on_update(): void
    {
        $customer = Customer::factory()->create();
        $this->assertMatchesRegularExpression('/^[0-9a-f-]{36}$/', $customer->uuid);
        $this->assertSame(1, $customer->fresh()->version);

        $customer->update(['note' => 'baru']);
        $this->assertSame(2, $customer->fresh()->version);

        $given = Customer::factory()->create(['uuid' => '11111111-2222-3333-4444-555555555555']);
        $this->assertSame('11111111-2222-3333-4444-555555555555', $given->uuid);
    }

    public function test_migration_fills_uuid_for_existing_rows(): void
    {
        $product = $this->product();
        DB::table('products')->where('id', $product->id)->update(['uuid' => null]);

        $migration = require database_path('migrations/2026_12_17_000001_add_sync_columns.php');
        $migration->down();
        $migration->up();

        $this->assertNotNull(DB::table('products')->where('id', $product->id)->value('uuid'));
        $this->assertSame(1, (int) DB::table('products')->where('id', $product->id)->value('version'));
    }

    public function test_tag_change_touches_product(): void
    {
        $product = $this->product();
        $version = $product->fresh()->version;

        app(ProductService::class)->syncTags($product, ['Sembako']);
        $this->assertSame($version + 1, $product->fresh()->version);

        // Tag yang sama: tidak ada perubahan, version tetap.
        app(ProductService::class)->syncTags($product->fresh(), ['sembako']);
        $this->assertSame($version + 1, $product->fresh()->version);
    }

    public function test_full_pull_shape(): void
    {
        $gula = $this->product();
        app(ProductService::class)->syncTags($gula, ['Sembako']);
        $customer = Customer::factory()->create(['name' => 'BU SARI', 'phone' => '6281234', 'sale_type' => 'wholesale']);
        app(CustomerPriceService::class)->set($customer->id, $gula->id, 17000, 'Langganan', effectiveFrom: now()->subDay());
        $transaction = app(TransactionService::class)->create([
            'transacted_at' => now()->subHour()->format('Y-m-d H:i'),
            'payment_status' => 'partial',
            'paid_amount' => 5000,
            'customer' => ['id' => $customer->id],
            'items' => [['product_id' => $gula->id, 'quantity' => '1,5', 'unit_price' => 17000, 'discount' => 500]],
        ]);

        $this->travelTo(now()->setMicrosecond(0));
        $response = $this->getJson('/sync/pull')->assertOk();

        $response->assertJsonPath('full', true)
            ->assertJsonPath('cursor', now()->format('Y-m-d H:i:s'))
            ->assertJsonPath('deleted', [])
            ->assertJsonPath('products.0.uuid', $gula->uuid)
            ->assertJsonPath('products.0.name', 'GULA')
            ->assertJsonPath('products.0.tags', ['Sembako'])
            ->assertJsonPath('products.0.status', 'active')
            ->assertJsonPath('product_prices.0.product_uuid', $gula->uuid)
            ->assertJsonPath('product_prices.0.sell_price', 18000)
            ->assertJsonPath('customers.0.uuid', $customer->uuid)
            ->assertJsonPath('customers.0.sale_type', 'wholesale')
            ->assertJsonPath('customer_prices.0.customer_uuid', $customer->uuid)
            ->assertJsonPath('customer_prices.0.sell_price', 17000)
            ->assertJsonPath('transactions.0.uuid', $transaction->uuid)
            ->assertJsonPath('transactions.0.number', $transaction->number)
            ->assertJsonPath('transactions.0.customer_uuid', $customer->uuid)
            ->assertJsonPath('transactions.0.payment_status', 'partial')
            ->assertJsonPath('transactions.0.paid_amount', 5000)
            ->assertJsonPath('transactions.0.total', 25000)
            ->assertJsonPath('transactions.0.version', $transaction->fresh()->version)
            ->assertJsonPath('transactions.0.items.0.product_uuid', $gula->uuid)
            ->assertJsonPath('transactions.0.items.0.quantity', 1.5)
            ->assertJsonPath('transactions.0.items.0.customer_price', 17000)
            ->assertJsonPath('transactions.0.items.0.subtotal', 25000);

        $this->assertStringContainsString('+07:00', $response->json('transactions.0.transacted_at'));
    }

    public function test_full_pull_sends_recent_unpaid_and_draft_transactions_only(): void
    {
        $gula = $this->product();
        $recent = $this->sell($gula, now()->subDays(10)->format('Y-m-d H:i'));
        $oldPaid = $this->sell($gula, now()->subDays(120)->format('Y-m-d H:i'));
        $oldUnpaid = $this->sell($gula, now()->subDays(150)->format('Y-m-d H:i'), 'unpaid');
        $archived = $this->sell($gula, now()->subDays(5)->format('Y-m-d H:i'));
        app(TransactionService::class)->cancel($archived);
        app(TransactionService::class)->archive($archived->fresh());

        $uuids = collect($this->getJson('/sync/pull')->json('transactions'))->pluck('uuid')->all();

        $this->assertContains($recent->uuid, $uuids);
        $this->assertContains($oldUnpaid->uuid, $uuids);
        $this->assertNotContains($oldPaid->uuid, $uuids);
        $this->assertNotContains($archived->uuid, $uuids);
    }

    public function test_incremental_pull_sends_only_changes_and_deletions(): void
    {
        $gula = $this->product();
        $teh = $this->product('TEH', 5000);
        $draft = app(TransactionService::class)->create([
            'transacted_at' => now()->subHour()->format('Y-m-d H:i'),
            'payment_status' => 'unpaid',
            'customer' => null,
            'items' => [['product_id' => $gula->id, 'quantity' => 1, 'unit_price' => 18000]],
        ], \App\Enums\TransactionStatus::Draft);

        // Baris yang berubah pada detik yang sama dengan cursor ikut terkirim lagi (aman), jadi beri jeda.
        $this->travel(5)->seconds();
        $cursor = $this->getJson('/sync/pull')->json('cursor');
        $this->travel(5)->seconds();

        $teh->update(['code' => 'T1']);
        app(ProductService::class)->addPrice($gula, 19000);
        app(TransactionService::class)->deleteDraft($draft);

        $response = $this->getJson('/sync/pull?since='.urlencode($cursor))->assertOk()->assertJsonPath('full', false);

        $this->assertSame([$teh->uuid], collect($response->json('products'))->pluck('uuid')->all());
        $this->assertSame([19000], collect($response->json('product_prices'))->pluck('sell_price')->all());
        $this->assertSame([], $response->json('transactions'));
        $this->assertSame([['entity' => 'transactions', 'uuid' => $draft->uuid]], $response->json('deleted'));
        $this->assertSame(1, SyncDeletion::count());
    }

    public function test_pull_requires_login_and_valid_cursor(): void
    {
        $this->getJson('/sync/pull?since=kemarin')->assertStatus(422);

        auth()->logout();
        $this->getJson('/sync/pull')->assertStatus(401);
    }
}
```

Buat `tests/Feature/SyncPushTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Enums\ProductStatus;
use App\Models\Customer;
use App\Models\CustomerPrice;
use App\Models\Product;
use App\Models\SyncOperation;
use App\Models\Transaction;
use App\Models\User;
use App\Services\CustomerPriceService;
use App\Services\ProductService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

// Tugas 51: POST /sync/push.
class SyncPushTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    private function push(string $type, array $payload, ?string $id = null): array
    {
        return $this->postJson('/sync/push', ['operations' => [['id' => $id ?? (string) Str::uuid(), 'type' => $type, 'payload' => $payload]]])
            ->assertOk()
            ->json('results.0');
    }

    private function product(string $name = 'GULA', int $price = 18000): Product
    {
        return app(ProductService::class)->create($name, 'kg', $price, effectiveFrom: now()->subDay());
    }

    private function transactionPayload(array $items, array $extra = []): array
    {
        return array_merge([
            'transacted_at' => now()->subMinutes(30)->toIso8601String(),
            'sale_type' => 'retail',
            'payment_status' => 'paid',
            'paid_amount' => null,
            'note' => null,
            'customer' => null,
            'items' => $items,
        ], $extra);
    }

    // ---------------------------------------------------------- transaksi

    public function test_create_transaction_with_new_product_and_new_customer_from_device(): void
    {
        $gula = $this->product();
        $uuid = (string) Str::uuid();
        $productUuid = (string) Str::uuid();
        $customerUuid = (string) Str::uuid();
        $at = now()->subHours(3)->setSecond(0);

        $result = $this->push('transaction.create', [
            'uuid' => $uuid,
            'status' => 'confirmed',
            'data' => $this->transactionPayload([
                ['product_uuid' => $gula->uuid, 'quantity' => '2', 'unit_price' => 17000, 'discount' => 0, 'price_mode' => 'this_only'],
                ['new_product' => ['uuid' => $productUuid, 'name' => 'kopi', 'unit' => 'pak'], 'quantity' => '1', 'unit_price' => 5000],
            ], [
                'transacted_at' => $at->toIso8601String(),
                'customer' => ['uuid' => $customerUuid, 'name' => 'bu sari', 'phone' => '0812-1111-2222', 'address' => null],
            ]),
        ]);

        $this->assertSame('applied', $result['status']);
        $this->assertSame([], $result['aliases']);
        $transaction = Transaction::where('uuid', $uuid)->firstOrFail();
        $this->assertSame($transaction->number, $result['record']['number']);
        $this->assertSame(39000, $transaction->total);
        $this->assertSame($at->format('Y-m-d H:i'), $transaction->transacted_at->format('Y-m-d H:i'));
        $this->assertSame('form', $transaction->input_source);
        $this->assertSame($customerUuid, $transaction->customer->uuid);
        $this->assertSame('BU SARI', $transaction->customer->name);
        $kopi = Product::where('uuid', $productUuid)->firstOrFail();
        $this->assertSame('KOPI', $kopi->name);
        $this->assertSame(ProductStatus::NeedsReview, $kopi->status);
    }

    public function test_duplicate_new_product_and_customer_point_to_existing_rows(): void
    {
        $gula = $this->product();
        $sari = Customer::factory()->create(['phone' => '6281211112222']);
        $deviceProduct = (string) Str::uuid();
        $deviceCustomer = (string) Str::uuid();

        $result = $this->push('transaction.create', [
            'uuid' => (string) Str::uuid(),
            'data' => $this->transactionPayload(
                [['new_product' => ['uuid' => $deviceProduct, 'name' => 'Gula', 'unit' => 'kg'], 'quantity' => 1, 'unit_price' => 18000]],
                ['customer' => ['uuid' => $deviceCustomer, 'name' => 'Sari Lain', 'phone' => '0812-1111-2222']],
            ),
        ]);

        $this->assertSame('applied', $result['status']);
        $this->assertEquals([$deviceProduct => $gula->uuid, $deviceCustomer => $sari->uuid], $result['aliases']);
        $this->assertSame(1, Product::count());
        $this->assertSame(1, Customer::count());

        // Operasi berikutnya yang memakai uuid perangkat tetap menemukan data lama.
        $next = $this->push('product.add_price', ['product_uuid' => $deviceProduct, 'sell_price' => '19.000', 'effective_from' => now()->toIso8601String()]);
        $this->assertSame('applied', $next['status']);
        $this->assertSame(19000, $gula->fresh()->currentPrice->sell_price);
    }

    public function test_same_operation_is_processed_once(): void
    {
        $gula = $this->product();
        $id = (string) Str::uuid();
        $payload = ['uuid' => (string) Str::uuid(), 'data' => $this->transactionPayload([['product_uuid' => $gula->uuid, 'quantity' => 1, 'unit_price' => 18000]])];

        $first = $this->push('transaction.create', $payload, $id);
        $second = $this->push('transaction.create', $payload, $id);

        $this->assertSame($first, $second);
        $this->assertSame(1, Transaction::count());
        $this->assertSame(1, SyncOperation::count());
    }

    public function test_invalid_operation_is_rejected_without_stopping_others(): void
    {
        $gula = $this->product();

        $results = $this->postJson('/sync/push', ['operations' => [
            ['id' => (string) Str::uuid(), 'type' => 'transaction.create', 'payload' => [
                'uuid' => (string) Str::uuid(),
                'data' => $this->transactionPayload([['product_uuid' => $gula->uuid, 'quantity' => 1, 'unit_price' => 18000]], ['payment_status' => 'partial']),
            ]],
            ['id' => (string) Str::uuid(), 'type' => 'transaction.create', 'payload' => [
                'uuid' => (string) Str::uuid(),
                'data' => $this->transactionPayload([['product_uuid' => $gula->uuid, 'quantity' => 1, 'unit_price' => 18000]]),
            ]],
        ]])->assertOk()->json('results');

        $this->assertSame('rejected', $results[0]['status']);
        $this->assertSame('Isi nominal yang sudah dibayar.', $results[0]['message']);
        $this->assertSame('applied', $results[1]['status']);
        $this->assertSame(1, Transaction::count());
    }

    public function test_draft_is_saved_as_draft_and_bulk_source_is_kept(): void
    {
        $gula = $this->product();
        $item = [['product_uuid' => $gula->uuid, 'quantity' => 1, 'unit_price' => 18000]];

        $draft = $this->push('transaction.create', ['uuid' => (string) Str::uuid(), 'status' => 'draft', 'data' => $this->transactionPayload($item)]);
        $bulk = $this->push('transaction.create', ['uuid' => (string) Str::uuid(), 'input_source' => 'bulk', 'data' => $this->transactionPayload($item)]);

        $this->assertSame('draft', $draft['record']['status']);
        $this->assertSame('bulk', $bulk['record']['input_source']);
    }

    public function test_update_with_current_version_is_applied(): void
    {
        $gula = $this->product();
        $created = $this->push('transaction.create', [
            'uuid' => $uuid = (string) Str::uuid(),
            'status' => 'draft',
            'data' => $this->transactionPayload([['product_uuid' => $gula->uuid, 'quantity' => 1, 'unit_price' => 18000]], ['payment_status' => 'unpaid']),
        ]);

        $result = $this->push('transaction.update', [
            'uuid' => $uuid,
            'base_version' => $created['record']['version'],
            'status' => 'confirmed',
            'data' => $this->transactionPayload([['product_uuid' => $gula->uuid, 'quantity' => 3, 'unit_price' => 18000]], ['payment_status' => 'unpaid']),
        ]);

        $this->assertSame('applied', $result['status']);
        $this->assertSame('confirmed', $result['record']['status']);
        $this->assertSame(54000, $result['record']['total']);
        $this->assertGreaterThan($created['record']['version'], $result['record']['version']);
    }

    public function test_update_with_old_version_or_paid_transaction_is_a_conflict(): void
    {
        $gula = $this->product();
        $created = $this->push('transaction.create', [
            'uuid' => $uuid = (string) Str::uuid(),
            'data' => $this->transactionPayload([['product_uuid' => $gula->uuid, 'quantity' => 1, 'unit_price' => 18000]], ['payment_status' => 'unpaid']),
        ]);
        $update = fn (int $version) => $this->push('transaction.update', [
            'uuid' => $uuid,
            'base_version' => $version,
            'data' => $this->transactionPayload([['product_uuid' => $gula->uuid, 'quantity' => 5, 'unit_price' => 18000]], ['payment_status' => 'unpaid']),
        ]);

        $stale = $update($created['record']['version'] - 1);
        $this->assertSame('conflict', $stale['status']);
        $this->assertSame('Transaksi ini sudah diubah dari perangkat lain.', $stale['message']);
        $this->assertSame(18000, $stale['record']['total']);

        Transaction::where('uuid', $uuid)->first()->update(['payment_status' => 'paid', 'paid_amount' => 18000]);
        $paid = $update(Transaction::where('uuid', $uuid)->value('version'));
        $this->assertSame('conflict', $paid['status']);
        $this->assertSame('Transaksi ini tidak bisa diubah karena sudah dibayar atau dibatalkan.', $paid['message']);
        $this->assertSame(18000, Transaction::where('uuid', $uuid)->value('total'));
    }

    public function test_delete_draft(): void
    {
        $gula = $this->product();
        $created = $this->push('transaction.create', [
            'uuid' => $uuid = (string) Str::uuid(),
            'status' => 'draft',
            'data' => $this->transactionPayload([['product_uuid' => $gula->uuid, 'quantity' => 1, 'unit_price' => 18000]], ['payment_status' => 'unpaid']),
        ]);

        $result = $this->push('transaction.delete_draft', ['uuid' => $uuid, 'base_version' => $created['record']['version']]);

        $this->assertSame('applied', $result['status']);
        $this->assertSame($uuid, $result['deleted']);
        $this->assertSame(0, Transaction::count());

        // Sudah terhapus: tetap dianggap berhasil.
        $this->assertSame('applied', $this->push('transaction.delete_draft', ['uuid' => $uuid, 'base_version' => 1])['status']);
    }

    // ------------------------------------------------------------- barang

    public function test_product_create_update_and_price(): void
    {
        $uuid = (string) Str::uuid();
        $at = now()->subHours(2)->setSecond(0);

        $created = $this->push('product.create', [
            'uuid' => $uuid, 'name' => 'teh botol', 'unit' => 'botol', 'sell_price' => '5.000', 'cost_price' => '4.000',
            'tags' => ['Minuman'], 'code' => null, 'effective_from' => $at->toIso8601String(),
        ]);
        $this->assertSame('applied', $created['status']);
        $product = Product::where('uuid', $uuid)->firstOrFail();
        $this->assertSame('TEH BOTOL', $product->name);
        $this->assertSame(ProductStatus::Active, $product->status);
        $this->assertSame($at->format('Y-m-d H:i'), $product->prices()->first()->effective_from->format('Y-m-d H:i'));

        $updated = $this->push('product.update', [
            'uuid' => $uuid, 'base_version' => $created['record']['version'], 'name' => 'teh botol dingin', 'unit' => 'botol',
            'tags' => ['Minuman', 'Dingin'], 'code' => 'TB1', 'status' => 'inactive',
        ]);
        $this->assertSame('applied', $updated['status']);
        $this->assertSame(['Dingin', 'Minuman'], $updated['record']['tags']);
        $this->assertSame(ProductStatus::Inactive, $product->fresh()->status);

        $stale = $this->push('product.update', ['uuid' => $uuid, 'base_version' => $created['record']['version'], 'name' => 'lain', 'unit' => 'botol']);
        $this->assertSame('conflict', $stale['status']);
        $this->assertSame('TEH BOTOL DINGIN', $product->fresh()->name);

        // Harga dari perangkat berlaku sejak waktu dicatat, walaupun sudah lewat.
        $price = $this->push('product.add_price', ['product_uuid' => $uuid, 'sell_price' => '6.000', 'note' => 'naik', 'effective_from' => now()->subMinutes(10)->toIso8601String()]);
        $this->assertSame('applied', $price['status']);
        $this->assertSame(6000, $product->fresh()->currentPrice->sell_price);
    }

    public function test_product_create_with_existing_name_points_to_existing_product(): void
    {
        $gula = $this->product();
        $uuid = (string) Str::uuid();

        $result = $this->push('product.create', ['uuid' => $uuid, 'name' => 'GULA', 'unit' => 'kg', 'sell_price' => '1']);

        $this->assertSame('applied', $result['status']);
        $this->assertSame([$uuid => $gula->uuid], $result['aliases']);
        $this->assertSame(18000, $gula->fresh()->currentPrice->sell_price);
    }

    public function test_product_update_rejects_unit_change_when_used(): void
    {
        $gula = $this->product();
        $this->push('transaction.create', ['uuid' => (string) Str::uuid(), 'data' => $this->transactionPayload([['product_uuid' => $gula->uuid, 'quantity' => 1, 'unit_price' => 18000]])]);

        $result = $this->push('product.update', ['uuid' => $gula->uuid, 'base_version' => $gula->fresh()->version, 'name' => 'GULA', 'unit' => 'sak']);

        $this->assertSame('rejected', $result['status']);
        $this->assertSame('Satuan tidak bisa diubah karena barang sudah dipakai di transaksi.', $result['message']);
    }

    // ---------------------------------------------------------- pelanggan

    public function test_customer_create_update_and_prices(): void
    {
        $gula = $this->product();
        $uuid = (string) Str::uuid();

        $created = $this->push('customer.create', ['uuid' => $uuid, 'name' => 'toko maju', 'phone' => '0813-0000-1111', 'address' => 'jl. a', 'sale_type' => 'wholesale']);
        $this->assertSame('applied', $created['status']);
        $customer = Customer::where('uuid', $uuid)->firstOrFail();
        $this->assertSame('TOKO MAJU', $customer->name);
        $this->assertSame('6281300001111', $customer->phone);

        $updated = $this->push('customer.update', ['uuid' => $uuid, 'base_version' => $created['record']['version'], 'name' => 'toko maju jaya', 'sale_type' => 'retail']);
        $this->assertSame('applied', $updated['status']);
        $this->assertSame('TOKO MAJU JAYA', $customer->fresh()->name);
        $this->assertNull($customer->fresh()->phone);

        $this->assertSame('conflict', $this->push('customer.update', ['uuid' => $uuid, 'base_version' => 1, 'name' => 'x'])['status']);

        $set = $this->push('customer_price.set', ['customer_uuid' => $uuid, 'product_uuid' => $gula->uuid, 'sell_price' => '17.500', 'effective_from' => now()->subMinute()->toIso8601String()]);
        $this->assertSame('applied', $set['status']);
        $this->assertSame(17500, app(CustomerPriceService::class)->priceAt($customer->id, $gula->id));

        $stop = $this->push('customer_price.stop', ['customer_uuid' => $uuid, 'product_uuid' => $gula->uuid, 'effective_from' => now()->toIso8601String()]);
        $this->assertSame('applied', $stop['status']);
        $this->assertNull($stop['record']['sell_price']);
        $this->assertNull(app(CustomerPriceService::class)->priceAt($customer->id, $gula->id));
        $this->assertSame(2, CustomerPrice::count());
    }

    public function test_customer_create_with_used_phone_points_to_existing_customer(): void
    {
        $sari = Customer::factory()->create(['phone' => '6281300001111']);
        $uuid = (string) Str::uuid();

        $result = $this->push('customer.create', ['uuid' => $uuid, 'name' => 'Sari', 'phone' => '0813-0000-1111']);

        $this->assertSame([$uuid => $sari->uuid], $result['aliases']);
        $this->assertSame(1, Customer::count());
    }

    // --------------------------------------------------------- permintaan

    public function test_request_validation(): void
    {
        $this->postJson('/sync/push', ['operations' => [['id' => 'pendek', 'type' => 'x.y', 'payload' => []]]])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['operations.0.id', 'operations.0.type']);

        $this->postJson('/sync/push', ['operations' => []])->assertOk()->assertJsonPath('results', []);

        auth()->logout();
        $this->postJson('/sync/push', ['operations' => []])->assertStatus(401);
    }

    public function test_missing_uuid_is_rejected(): void
    {
        $result = $this->push('customer.create', ['name' => 'Tanpa uuid']);

        $this->assertSame('rejected', $result['status']);
        $this->assertSame('uuid dari perangkat tidak valid.', $result['message']);
        $this->assertSame(0, Customer::count());
    }
}
```

## Kriteria selesai

- [ ] `php artisan migrate:fresh --seed` berhasil (dengan `OWNER_PASSWORD` terisi).
- [ ] `npm run typecheck` dan `npm run build` berhasil.
- [ ] `php artisan test` lulus semua: 443 tes (bertambah 22).
- [ ] `npm run test:e2e` lulus semua: 60 tes (tidak bertambah).
- [ ] `php artisan route:list --path=sync` menampilkan dua rute.
- [ ] `README.md` proyek dan tabel rute di `00-aturan-umum.md` sudah diperbarui.

## Jangan lakukan

- Jangan membuat rute JSON lain selain dua rute di atas.
- Jangan menulis ulang aturan simpan transaksi di `SyncService`. Semua lewat `TransactionService`.
- Jangan memakai trait `HasUuids` bawaan Laravel: kunci utama tetap `id` angka, `uuid` hanya kolom tambahan.
- Jangan menimpa data server saat konflik. Kembalikan `conflict` dengan data server.
- Jangan mengubah migrasi lama.
- Jangan menghapus atau melemahkan tes.
