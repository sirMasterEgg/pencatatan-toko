# Tugas 85: Copot Database Lokal dan Sinkronisasi

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, lalu `00f-aturan-tanpa-offline.md`
Prasyarat: tugas 01 sampai 84 selesai.

## Tujuan

Tidak ada lagi yang memakai database lokal sejak tugas 84. Tugas ini membuang semua sisanya.

| Dibuang | Alasan |
|---|---|
| Paket `dexie` dan `fake-indexeddb`, mesin sinkron, `SyncStatus` | Form menyimpan langsung ke server |
| Rute `/sync/pull` dan `/sync/push`, `SyncController`, `SyncService` | Tidak ada yang memanggilnya |
| Tabel `sync_deletions`, `sync_operations`, `sync_aliases` | Hanya untuk sinkronisasi |
| Kolom `uuid` dan `version` di `products` dan `customers`, trait `Syncable` | Hanya untuk sinkronisasi |

| Dipertahankan | Alasan |
|---|---|
| `transactions.uuid` | Mencegah simpan ganda (tugas 81) |
| `transactions.version` | Mencegah dua perangkat saling menimpa (tugas 81) |
| `lib/search.ts`, `lib/phone.ts`, `lib/limits.ts`, `tests/fixtures/parity.json` | Masih dipakai form. Aturannya tetap harus sama dengan server |

Navbar di tablet dan laptop dulu berisi status sinkron. Karena sekarang kosong, navbar di sana hanya tampil jika ada tombol "Kembali".

Database lokal `catatan-toko` di HP dihapus otomatis saat aplikasi dibuka. Perubahan yang belum terkirim dari HP ikut hilang. Pemilik sudah menyetujui ini karena aplikasi masih tahap uji coba.

**Sebelum menjalankan migrasi pada database yang ingin disimpan, salin dulu `database/database.sqlite`.**

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 51 sampai 58, 68 sampai 70 | Sinkronisasi dan antrean | Dihapus. File tugasnya tetap disimpan sebagai riwayat |
| 53, `SyncStatus` | Tombol status sinkron di navbar | Dihapus, termasuk penanda `[data-sync-status]` |
| 61 dan 73, navbar | Selalu tampil di tablet dan laptop | Hanya jika ada tombol "Kembali" |
| 79, pembatalan terjadwal | Baris yang dihapus dicatat di `sync_deletions` | Baris dihapus tanpa dicatat |
| Aturan bisnis 28 sampai 31, 33 sampai 35 | Aturan sinkron | Tidak berlaku lagi (lihat `00f` bagian 4) |

### Tes lama yang diubah atau dihapus

- Dihapus: `SyncPullTest.php`, `SyncPushTest.php`, `SyncToReportTest.php`, `SyncSettingsTest.php`, `UnsentReferenceTest.php`, `tests/js/sync.test.ts`, `tests/e2e/sinkron-lokal.spec.js`.
- `LimitsAndServerErrorTest.php` diganti `LimitsTest.php`. Batas jumlah dan harga di transaksi sudah diuji di `TransactionStoreTest.php`.
- Diubah: `AccessAndLoginTest.php`, `BulkPriceCancelTest.php`, `tests/js/search.test.ts`, `tanpa-internet.spec.js`.

## Yang dibuat

- `database/migrations/2026_12_22_000001_drop_sync_columns_and_tables.php`
- `tests/Feature/LimitsTest.php`
- `tests/Feature/SyncRemovedTest.php`

## Yang diubah

- `app/Http/Middleware/HandleInertiaRequests.php`
- `app/Models/Customer.php`
- `app/Models/Product.php`
- `app/Models/Transaction.php`
- `app/Services/BulkPriceService.php`
- `app/Services/CustomerService.php`
- `app/Services/ProductBulkService.php`
- `app/Services/ProductService.php`
- `app/Services/TransactionService.php`
- `resources/js/layouts/app-layout.tsx`
- `resources/js/lib/product-picker.ts`
- `resources/js/lib/remove-offline-data.ts`
- `resources/js/lib/search.ts`
- `routes/web.php`
- `tests/Feature/AccessAndLoginTest.php`
- `tests/Feature/BulkPriceCancelTest.php`
- `tests/e2e/tanpa-internet.spec.js`
- `tests/js/search.test.ts`
- `vite.config.ts`
- `package-lock.json` (lewat perintah)
- `package.json` (lewat perintah)
- `phpstan-baseline.neon` (lewat perintah)

## Yang dihapus

- `app/Http/Controllers/SyncController.php`
- `app/Models/Concerns/Syncable.php`
- `app/Models/SyncAlias.php`
- `app/Models/SyncDeletion.php`
- `app/Models/SyncOperation.php`
- `app/Services/SyncService.php`
- `resources/js/components/sync-status.tsx`
- `resources/js/hooks/use-live-query.ts`
- `resources/js/hooks/use-sync-status.ts`
- `resources/js/lib/db.ts`
- `resources/js/lib/local-queries.ts`
- `resources/js/lib/sync-engine.ts`
- `resources/js/lib/sync.ts`
- `resources/js/lib/unsent.ts`
- `resources/js/types/local.ts`
- `tests/Feature/LimitsAndServerErrorTest.php`
- `tests/Feature/SyncPullTest.php`
- `tests/Feature/SyncPushTest.php`
- `tests/Feature/SyncSettingsTest.php`
- `tests/Feature/SyncToReportTest.php`
- `tests/Feature/UnsentReferenceTest.php`
- `tests/e2e/sinkron-lokal.spec.js`
- `tests/js/sync.test.ts`

## Langkah

Kerjakan berurutan. Setiap potongan "Ganti ... menjadi ..." harus cocok persis dan hanya ada di satu tempat. Jika tidak cocok, berhenti dan laporkan.

### 1. Hapus file

```bash
git rm app/Http/Controllers/SyncController.php
git rm app/Models/Concerns/Syncable.php
git rm app/Models/SyncAlias.php
git rm app/Models/SyncDeletion.php
git rm app/Models/SyncOperation.php
git rm app/Services/SyncService.php
git rm resources/js/components/sync-status.tsx
git rm resources/js/hooks/use-live-query.ts
git rm resources/js/hooks/use-sync-status.ts
git rm resources/js/lib/db.ts
git rm resources/js/lib/local-queries.ts
git rm resources/js/lib/sync-engine.ts
git rm resources/js/lib/sync.ts
git rm resources/js/lib/unsent.ts
git rm resources/js/types/local.ts
git rm tests/Feature/LimitsAndServerErrorTest.php
git rm tests/Feature/SyncPullTest.php
git rm tests/Feature/SyncPushTest.php
git rm tests/Feature/SyncSettingsTest.php
git rm tests/Feature/SyncToReportTest.php
git rm tests/Feature/UnsentReferenceTest.php
git rm tests/e2e/sinkron-lokal.spec.js
git rm tests/js/sync.test.ts
```

### 2. Copot paket

```bash
npm uninstall dexie fake-indexeddb
```

`vite.config.ts`:

Ganti:

```ts
    // Tes unit TypeScript (sejak tugas 53): npm run test:unit (vp test). Berjalan di Node dengan IndexedDB tiruan (fake-indexeddb).
    test: {
        include: ['tests/js/**/*.test.ts'],
        environment: 'node',
        setupFiles: ['fake-indexeddb/auto'],
```

menjadi:

```ts
    // Tes unit TypeScript (sejak tugas 53): npm run test:unit (vp test).
    test: {
        include: ['tests/js/**/*.test.ts'],
        environment: 'node',
```

### 3. Frontend

`resources/js/layouts/app-layout.tsx`:

Ganti (1 dari 5):

```tsx
import { SyncStatus } from '@/components/sync-status';
import { backTarget, isFullScreenForm } from '@/lib/navigation';
import { syncEngine } from '@/lib/sync-engine';
```

menjadi:

```tsx
import { backTarget, isFullScreenForm } from '@/lib/navigation';
```

Ganti (2 dari 5):

```tsx
// Navbar atas (kelas navbar dan navbar-brand, penanda tes e2e) hanya ada satu: gelap berisi nama aplikasi di HP,
// terang berisi status sinkron di tablet dan laptop. Di halaman yang bukan halaman utama, nama aplikasi diganti tombol
// "Kembali" ke satu tingkat di atasnya (tugas 66), karena aplikasi terpasang di iPhone tidak punya tombol kembali browser. SyncStatus juga hanya satu, karena tes mencarinya lewat [data-sync-status].
```

menjadi:

```tsx
// Navbar atas (kelas navbar dan navbar-brand, penanda tes e2e) hanya ada satu, berisi nama aplikasi di HP. Di halaman yang
// bukan halaman utama, nama aplikasi diganti tombol "Kembali" ke satu tingkat di atasnya (tugas 66), karena aplikasi terpasang
// di iPhone tidak punya tombol kembali browser. Di tablet dan laptop navbar hanya tampil jika ada tombol "Kembali" (tugas 85).
```

Ganti (3 dari 5):

```tsx
    const [open, setOpen] = useState(false);

    // Sinkron database lokal setiap kali halaman dibuka (tugas 53). Proses yang bersamaan digabung.
    useEffect(() => syncEngine.start(), []);
```

menjadi:

```tsx
    const [open, setOpen] = useState(false);
```

Ganti (4 dari 5):

```tsx
                    {/* Navbar dan pita koneksi menempel bersama di atas layar (tugas 82). Navbar terang di semua ukuran sejak tugas 73. HP Android: abu sangat muda tanpa garis (Material 3).
                        iPhone: tembus pandang dengan garis bawah (iOS). */}
                    <nav className="navbar bg-slate-50/95 pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] text-foreground backdrop-blur max-md:pl-[env(safe-area-inset-left)] md:border-b md:bg-background md:backdrop-blur-none ios:border-b ios:bg-[#f9f9f9]/90">
```

menjadi:

```tsx
                    {/* Navbar dan pita koneksi menempel bersama di atas layar (tugas 82).
                        Navbar terang di semua ukuran sejak tugas 73. HP Android: abu sangat muda tanpa garis (Material 3).
                        iPhone: tembus pandang dengan garis bawah (iOS). */}
                    <nav
                        className={cn(
                            'navbar bg-slate-50/95 pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] text-foreground backdrop-blur max-md:pl-[env(safe-area-inset-left)] md:border-b md:bg-background md:backdrop-blur-none ios:border-b ios:bg-[#f9f9f9]/90',
                            !back && 'md:hidden',
                        )}
                    >
```

Ganti (5 dari 5):

```tsx
                            <div className="ml-auto flex items-center gap-1">
                                <SyncStatus />
```

menjadi:

```tsx
                            <div className="ml-auto flex items-center gap-1">
```

`resources/js/lib/remove-offline-data.ts`:

Ganti (1 dari 2):

```ts
// Membersihkan sisa mode offline (tugas 52 sampai 81) dari browser yang pernah membuka versi lama (tugas 82).
```

menjadi:

```ts
// Membersihkan sisa mode offline dan database lokal dari browser yang pernah membuka versi lama (tugas 82 dan 85).
```

Ganti (2 dari 2):

```ts
    }
}
```

menjadi:

```ts
    }

    // Database lokal Dexie (tugas 53 sampai 84).
    indexedDB.deleteDatabase('catatan-toko');
}
```

`resources/js/lib/search.ts`:

Ganti:

```ts
// Pencarian barang tahan salah ketik di perangkat (tugas 54). Padanan persis App\Services\ProductSearchService,
// agar hasil cari di form transaksi offline sama dengan hasil cari di server.
```

menjadi:

```ts
// Pencarian barang tahan salah ketik di browser (tugas 54). Padanan persis App\Services\ProductSearchService,
// agar hasil cari di form transaksi sama dengan hasil cari di daftar barang (server).
```

`resources/js/lib/product-picker.ts`:

Ganti:

```ts
// Pilihan barang dengan kolom cari (tugas 80), dipakai form harga khusus di halaman pelanggan dan mode offline.

export type PickerProduct = {
    key: string; // id server sebagai teks, atau uuid di mode offline
    name: string;
    unit: string;
    code?: string | null;
    sell_price?: number | null; // tidak diisi di mode offline
```

menjadi:

```ts
// Pilihan barang dengan kolom cari (tugas 80), dipakai form harga khusus di halaman pelanggan.

export type PickerProduct = {
    key: string; // id barang sebagai teks
    name: string;
    unit: string;
    code?: string | null;
    sell_price?: number | null;
```

### 4. Migrasi

Jangan mengubah migrasi lama `2026_12_17_000001_add_sync_columns.php`.

Buat `database/migrations/2026_12_22_000001_drop_sync_columns_and_tables.php` dengan isi persis ini:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Sinkronisasi perangkat dihapus (tugas 85).
 * transactions.uuid (cegah simpan ganda) dan transactions.version (cegah saling timpa) tetap dipakai.
 */
return new class extends Migration
{
    private const TABLES = ['products', 'customers'];

    public function up(): void
    {
        Schema::dropIfExists('sync_aliases');
        Schema::dropIfExists('sync_operations');
        Schema::dropIfExists('sync_deletions');

        foreach (self::TABLES as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->dropUnique(['uuid']);
                $table->dropColumn(['uuid', 'version']);
            });
        }
    }

    /**
     * Mengembalikan bentuk tabel dari tugas 51. Isinya (uuid lama dan catatan sinkron) tidak bisa dikembalikan.
     */
    public function down(): void
    {
        foreach (self::TABLES as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->string('uuid', 36)->nullable()->unique();
                $table->unsignedInteger('version')->default(1);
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
};
```

### 5. Model

`app/Models/Product.php`:

Ganti (1 dari 3):

```php
use App\Enums\ProductStatus;
use App\Models\Concerns\Syncable;
```

menjadi:

```php
use App\Enums\ProductStatus;
```

Ganti (2 dari 3):

```php
#[Fillable(['uuid', 'name', 'unit', 'code', 'status', 'merged_into_id', 'created_from_transaction_id'])]
```

menjadi:

```php
#[Fillable(['name', 'unit', 'code', 'status', 'merged_into_id', 'created_from_transaction_id'])]
```

Ganti (3 dari 3):

```php
    use HasFactory;

    use Syncable;
```

menjadi:

```php
    use HasFactory;
```

`app/Models/Customer.php`:

Ganti (1 dari 3):

```php
use App\Enums\SaleType;
use App\Models\Concerns\Syncable;
```

menjadi:

```php
use App\Enums\SaleType;
```

Ganti (2 dari 3):

```php
#[Fillable(['uuid', 'name', 'phone', 'address', 'note', 'sale_type'])]
```

menjadi:

```php
#[Fillable(['name', 'phone', 'address', 'note', 'sale_type'])]
```

Ganti (3 dari 3):

```php
    use HasFactory;

    use Syncable;
```

menjadi:

```php
    use HasFactory;
```

`app/Models/Transaction.php`:

Ganti (1 dari 4):

```php
use App\Enums\TransactionStatus;
use App\Models\Concerns\Syncable;
```

menjadi:

```php
use App\Enums\TransactionStatus;
```

Ganti (2 dari 4):

```php
use Illuminate\Database\Eloquent\Relations\HasMany;
```

menjadi:

```php
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;
```

Ganti (3 dari 4):

```php
    use Syncable;

    /**
```

menjadi:

```php
    /**
```

Ganti (4 dari 4):

```php
        'sale_type' => 'retail',
    ];

    /**
```

menjadi:

```php
        'sale_type' => 'retail',
    ];

    /**
     * uuid: dibuat browser untuk form transaksi, agar kiriman ulang tidak menyimpan transaksi ganda (tugas 81).
     * version: naik setiap perubahan, agar dua perangkat tidak saling menimpa (tugas 81).
     */
    protected static function booted(): void
    {
        static::creating(function (Transaction $transaction) {
            $transaction->setAttribute('uuid', $transaction->getAttribute('uuid') ?? (string) Str::uuid());
            $transaction->setAttribute('version', 1);
        });

        static::updating(function (Transaction $transaction) {
            $transaction->setAttribute('version', (int) $transaction->getOriginal('version') + 1);
        });
    }

    /**
```

### 6. Service, middleware, dan rute

`app/Services/ProductService.php`:

Ganti (1 dari 2):

```php
        $changes = $product->tags()->sync($ids);

        // Tag ada di tabel penghubung: tandai barangnya berubah agar ikut terkirim ke perangkat (tugas 51).
        if (array_filter($changes) !== []) {
            $product->markSyncChanged();
        }
```

menjadi:

```php
        $product->tags()->sync($ids);
```

Ganti (2 dari 2):

```php
        ?string $uuid = null,
        ?CarbonInterface $effectiveFrom = null,
    ): Product {
        return DB::transaction(function () use ($name, $unit, $sellPrice, $costPrice, $status, $sourceTransactionId, $tags, $code, $uuid, $effectiveFrom) {
            $product = Product::create([
                'uuid' => $uuid,
```

menjadi:

```php
        ?CarbonInterface $effectiveFrom = null,
    ): Product {
        return DB::transaction(function () use ($name, $unit, $sellPrice, $costPrice, $status, $sourceTransactionId, $tags, $code, $effectiveFrom) {
            $product = Product::create([
```

`app/Services/ProductBulkService.php`:

Ganti:

```php
        $product->tags()->detach($ids);
        $product->markSyncChanged();
```

menjadi:

```php
        $product->tags()->detach($ids);
```

`app/Services/CustomerService.php`:

Ganti (1 dari 2):

```php
    public function findOrCreate(string $name, ?string $phone = null, ?string $address = null, SaleType $saleType = SaleType::Retail, ?string $uuid = null): Customer
```

menjadi:

```php
    public function findOrCreate(string $name, ?string $phone = null, ?string $address = null, SaleType $saleType = SaleType::Retail): Customer
```

Ganti (2 dari 2):

```php
        return Customer::create([
            'uuid' => $uuid,
```

menjadi:

```php
        return Customer::create([
```

`app/Services/TransactionService.php`:

Ganti (1 dari 2):

```php
                        sourceTransactionId: $transaction->id,
                        uuid: $new['uuid'] ?? null,
```

menjadi:

```php
                        sourceTransactionId: $transaction->id,
```

Ganti (2 dari 2):

```php
            $saleType,
            $customer['uuid'] ?? null,
```

menjadi:

```php
            $saleType,
```

`app/Services/BulkPriceService.php`:

Ganti (1 dari 4):

```php
use App\Models\ProductPrice;
use App\Models\SyncDeletion;
```

menjadi:

```php
use App\Models\ProductPrice;
```

Ganti (2 dari 4):

```php
     * Belum berlaku: hapus baris yang dibuat log (pengecualian aturan bisnis 2) dan catat di sync_deletions.
```

menjadi:

```php
     * Belum berlaku: hapus baris yang dibuat log (pengecualian aturan bisnis 2).
```

Ganti (3 dari 4):

```php
            DB::table('product_prices')->where('id', $item->product_price_id)->delete();
            $this->recordDeletion('product_prices', $item->product_price_id);

            foreach ($item->customer_prices as $entry) {
                DB::table('customer_prices')->where('id', $entry['customer_price_id'])->delete();
                $this->recordDeletion('customer_prices', (int) $entry['customer_price_id']);
```

menjadi:

```php
            DB::table('product_prices')->where('id', $item->product_price_id)->delete();

            foreach ($item->customer_prices as $entry) {
                DB::table('customer_prices')->where('id', $entry['customer_price_id'])->delete();
```

Ganti (4 dari 4):

```php
    /**
     * Baris harga yang dihapus dikirim ke perangkat lewat /sync/pull. Kolom uuid berisi id baris.
     */
    private function recordDeletion(string $entity, int $id): void
    {
        SyncDeletion::create(['entity' => $entity, 'uuid' => (string) $id, 'deleted_at' => now()]);
    }

    /**
```

menjadi:

```php
    /**
```

`app/Http/Middleware/HandleInertiaRequests.php`:

Ganti:

```php
            // Daftar satuan untuk form React (tugas 55). Saat offline, form memakai salinan dari /sync/pull.
```

menjadi:

```php
            // Daftar satuan untuk form React (tugas 55).
```

`routes/web.php`:

Ganti (1 dari 2):

```php
use App\Http\Controllers\ProductPriceController;
use App\Http\Controllers\SyncController;
```

menjadi:

```php
use App\Http\Controllers\ProductPriceController;
```

Ganti (2 dari 2):

```php
    Route::post('/logout', [LoginController::class, 'destroy'])->name('logout');

    // Sinkronisasi database lokal di perangkat (tugas 51).
    Route::get('/sync/pull', [SyncController::class, 'pull'])->name('sync.pull');
    Route::post('/sync/push', [SyncController::class, 'push'])->name('sync.push');
```

menjadi:

```php
    Route::post('/logout', [LoginController::class, 'destroy'])->name('logout');
```

### 7. Tes

Buat `tests/Feature/SyncRemovedTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Product;
use App\Models\Transaction;
use App\Models\User;
use App\Services\ProductService;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Tests\TestCase;

/** Tugas 85: sinkronisasi dan database lokal sudah dicopot, data toko tetap utuh. */
class SyncRemovedTest extends TestCase
{
    use RefreshDatabase;

    private const MIGRATION = 'migrations/2026_12_22_000001_drop_sync_columns_and_tables.php';

    public function test_tables_columns_routes_and_packages_are_removed(): void
    {
        foreach (['sync_deletions', 'sync_operations', 'sync_aliases'] as $table) {
            $this->assertFalse(Schema::hasTable($table), $table);
        }
        $this->assertFalse(Schema::hasColumn('products', 'uuid') || Schema::hasColumn('products', 'version'));
        $this->assertFalse(Schema::hasColumn('customers', 'uuid') || Schema::hasColumn('customers', 'version'));
        $this->assertTrue(Schema::hasColumns('transactions', ['uuid', 'version']));

        $this->actingAs(User::factory()->create());
        $this->get('/sync/pull')->assertNotFound();
        $this->post('/sync/push')->assertNotFound();

        $packages = (string) file_get_contents(base_path('package.json'));
        $this->assertStringNotContainsString('dexie', $packages);
        $this->assertStringNotContainsString('fake-indexeddb', $packages);
    }

    public function test_migration_keeps_existing_data(): void
    {
        $migration = require database_path(self::MIGRATION);
        $migration->down();
        DB::table('products')->insert(['name' => 'GULA', 'unit' => 'kg', 'status' => 'active', 'uuid' => (string) Str::uuid(), 'version' => 3]);
        DB::table('customers')->insert(['name' => 'BU SARI', 'phone' => '62812', 'uuid' => (string) Str::uuid(), 'version' => 2]);

        $migration->up();

        $this->assertSame('GULA', Product::sole()->name);
        $this->assertSame('62812', Customer::sole()->phone);
    }

    public function test_transactions_still_get_uuid_and_version(): void
    {
        $product = app(ProductService::class)->create('GULA', 'kg', 18000);
        $transaction = app(TransactionService::class)->create([
            'transacted_at' => now()->format('Y-m-d H:i:s'),
            'payment_status' => 'unpaid',
            'items' => [['product_id' => $product->id, 'quantity' => 1, 'unit_price' => 18000]],
        ])->fresh();

        $this->assertTrue(Str::isUuid($transaction->getAttribute('uuid')));
        $version = $transaction->getAttribute('version');

        $transaction->update(['note' => 'ubah']);

        $this->assertSame($version + 1, Transaction::sole()->getAttribute('version'));
    }
}
```

Buat `tests/Feature/LimitsTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\CustomerPrice;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\User;
use App\Services\ProductService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** Tugas 68: batas harga di semua form. Batas di form transaksi diuji di TransactionStoreTest. */
class LimitsTest extends TestCase
{
    use RefreshDatabase;

    private const PRICE_MESSAGE = 'Kolom harga jual tidak boleh lebih dari Rp999.999.999.';

    private Product $gula;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(now()->setTime(12, 0));
        $this->actingAs(User::factory()->create());
        $this->gula = app(ProductService::class)->create('GULA', 'kg', 18000, effectiveFrom: now()->subDay());
    }

    public function test_price_limit_applies_to_product_and_customer_price_forms(): void
    {
        $customer = Customer::factory()->create();
        $tooHigh = '1.000.000.000';

        $this->post('/products', ['name' => 'TEH', 'unit' => 'pcs', 'sell_price' => '99999999999999999999', 'cost_price' => $tooHigh])
            ->assertSessionHasErrors(['sell_price' => self::PRICE_MESSAGE, 'cost_price' => 'Kolom harga modal tidak boleh lebih dari Rp999.999.999.']);
        $this->post("/products/{$this->gula->id}/prices", ['sell_price' => $tooHigh])->assertSessionHasErrors(['sell_price' => self::PRICE_MESSAGE]);
        $this->post("/customers/{$customer->id}/prices", ['product_id' => $this->gula->id, 'sell_price' => $tooHigh])
            ->assertSessionHasErrors(['sell_price' => 'Kolom harga pelanggan tidak boleh lebih dari Rp999.999.999.']);

        $this->assertSame(1, Product::count());
        $this->assertSame(1, ProductPrice::count());
        $this->assertSame(0, CustomerPrice::count());
    }

    public function test_bulk_price_change_cannot_pass_the_limit(): void
    {
        $this->post('/products/bulk-price', [
            'groups' => [['product_ids' => [$this->gula->id], 'direction' => 'up', 'sell_amount' => '999.999.999']],
            'effective_from' => now()->format('Y-m-d\TH:i'),
        ])->assertSessionHasErrors(['product_ids' => 'Harga jual GULA akan melebihi Rp999.999.999.']);

        $this->assertSame(1, ProductPrice::count());
    }
}
```

`tests/Feature/AccessAndLoginTest.php`:

Ganti:

```php
        $this->getJson('/sync/pull')->assertUnauthorized();
        $this->postJson('/sync/push', ['operations' => []])->assertUnauthorized();
```

menjadi:

```php
        $this->post('/transactions/bulk', ['complete' => true, 'notas' => []])->assertRedirect('/login');
        $this->delete('/transactions/bulk/draft')->assertRedirect('/login');
```

`tests/Feature/BulkPriceCancelTest.php`:

Ganti (1 dari 5):

```php
use App\Models\ProductPrice;
use App\Models\SyncDeletion;
```

menjadi:

```php
use App\Models\ProductPrice;
```

Ganti (2 dari 5):

```php
        $this->assertSame(3, $gula->prices()->count());
        $this->assertSame(0, SyncDeletion::count());
```

menjadi:

```php
        $this->assertSame(3, $gula->prices()->count());
```

Ganti (3 dari 5):

```php
    public function test_cancel_scheduled_change_deletes_rows_and_records_sync_deletion(): void
```

menjadi:

```php
    public function test_cancel_scheduled_change_deletes_rows(): void
```

Ganti (4 dari 5):

```php
        $this->assertSame(1, $gula->prices()->count());
        $this->assertTrue(SyncDeletion::where('entity', 'product_prices')->where('uuid', (string) $item->product_price_id)->exists());
        $this->assertTrue(SyncDeletion::where('entity', 'customer_prices')->where('uuid', (string) $customerPriceId)->exists());
```

menjadi:

```php
        $this->assertSame(1, $gula->prices()->count());
```

Ganti (5 dari 5):

```php
        $this->assertSame(15000, $prices->priceAt($sari->id, $gula->id));
    }

    public function test_pull_sends_deleted_price_rows(): void
    {
        $gula = $this->product('GULA', 16000);
        $log = $this->bulk([$gula->id], '500', now()->addDay());
        $since = now()->subMinute()->format('Y-m-d H:i:s');
        $priceId = BulkPriceChangeItem::sole()->product_price_id;

        $this->cancelAll($log);

        $this->getJson('/sync/pull?since='.urlencode($since))
            ->assertOk()
            ->assertJsonFragment(['entity' => 'product_prices', 'uuid' => (string) $priceId]);
```

menjadi:

```php
        $this->assertSame(15000, $prices->priceAt($sari->id, $gula->id));
```

`tests/js/search.test.ts`:

Ganti (1 dari 3):

```ts
import { LocalDatabase } from '@/lib/db';
import { customerDisplayName, customerPriceAt, priceAt, searchCustomers, searchProducts } from '@/lib/local-queries';
import { normalizePhone } from '@/lib/phone';
import { allowedTypos, distance, matchProducts, productSearchResults } from '@/lib/search';
import type { LocalProductPrice } from '@/types/local';

// Tugas 54: pencarian dan harga di perangkat. Kasus disalin dari tests/Feature/ProductSearchTest.php,
// agar hasil di perangkat sama dengan hasil di server.
```

menjadi:

```ts
import { normalizePhone } from '@/lib/phone';
import { allowedTypos, distance, matchProducts, productSearchResults } from '@/lib/search';

// Tugas 54: pencarian di browser. Kasus disalin dari tests/Feature/ProductSearchTest.php,
// agar hasilnya sama dengan hasil di server.
```

Ganti (2 dari 3):

```ts
describe('harga dan pelanggan', () => {
    const price = (id: number | null, sell: number, at: string): LocalProductPrice => ({
        key: id === null ? 'l:x' : `s:${id}`,
        id,
        product_uuid: 'p',
        sell_price: sell,
        cost_price: null,
        effective_from: at,
        note: null,
    });

    it('harga berlaku: terbaru yang tidak melewati waktu; harga lokal menang jika waktunya sama', () => {
        const prices = [
            price(1, 1000, '2026-01-01T00:00:00+07:00'),
            price(2, 2000, '2026-06-01T00:00:00+07:00'),
            price(3, 3000, '2099-01-01T00:00:00+07:00'),
        ];
        expect(priceAt(prices, new Date('2026-07-01'))?.sell_price).toBe(2000);
        expect(priceAt(prices, new Date('2025-01-01'))).toBeNull();
        expect(priceAt(prices, new Date('2025-01-01'), true)?.sell_price).toBe(1000);
        expect(
            priceAt(
                [price(5, 1, '2026-01-01T00:00:00Z'), price(null, 2, '2026-01-01T00:00:00Z')],
                new Date('2026-02-01'),
            )?.sell_price,
        ).toBe(2);
    });

    it('harga pelanggan yang dihentikan menjadi null', () => {
        const rows = [
            {
                key: 's:1',
                id: 1,
                customer_uuid: 'c',
                product_uuid: 'p',
                sell_price: 900,
                effective_from: '2026-01-01T00:00:00Z',
                note: null,
            },
            {
                key: 's:2',
                id: 2,
                customer_uuid: 'c',
                product_uuid: 'p',
                sell_price: null,
                effective_from: '2026-02-01T00:00:00Z',
                note: null,
            },
        ];
        expect(customerPriceAt(rows, new Date('2026-01-15'))).toBe(900);
        expect(customerPriceAt(rows, new Date('2026-03-01'))).toBeNull();
    });

    it('nomor HP dan nama tampilan sama dengan server', () => {
```

menjadi:

```ts
describe('normalizePhone', () => {
    it('sama dengan App\\Support\\Phone', () => {
```

Ganti (3 dari 3):

```ts
        expect(normalizePhone('---')).toBeNull();
        expect(customerDisplayName({ name: 'BU SARI', address: 'JL. MAWAR' })).toBe('BU SARI - JL. MAWAR');
        expect(customerDisplayName({ name: 'BU SARI', address: null })).toBe('BU SARI');
    });

    it('cari di database lokal: barang aktif dengan harga, pelanggan lewat nama atau nomor HP', async () => {
        const db = new LocalDatabase('tes-cari');
        await db.meta.put({ key: 'settings', value: JSON.stringify({ units: ['kg', 'pcs'], decimal_units: ['kg'] }) });
        const base = { id: 1, code: null, tags: [], version: 1, created_at: null };
        await db.products.bulkPut([
            { ...base, uuid: 'a', name: 'GULA PASIR', unit: 'kg', status: 'active' },
            { ...base, uuid: 'b', name: 'GULA LAMA', unit: 'kg', status: 'inactive' },
        ]);
        await db.productPrices.put({ ...price(1, 18000, '2026-01-01T00:00:00Z'), product_uuid: 'a' });
        const customer = { id: 1, address: null, note: null, sale_type: 'retail' as const, version: 1 };
        await db.customers.bulkPut([
            { ...customer, uuid: 'c1', name: 'BU SARI', phone: '6281211112222' },
            { ...customer, uuid: 'c2', name: 'PAK BUDI', phone: null },
        ]);

        const found = await searchProducts(db, 'gula');
        expect(found.map((p) => [p.name, p.price])).toEqual([['GULA PASIR', 18000]]);
        expect((await searchCustomers(db, 'sari')).map((c) => c.uuid)).toEqual(['c1']);
        expect((await searchCustomers(db, '0812-1111')).map((c) => c.uuid)).toEqual(['c1']);
        expect(await searchCustomers(db, '  ')).toEqual([]);
```

menjadi:

```ts
        expect(normalizePhone('---')).toBeNull();
```

`tests/e2e/tanpa-internet.spec.js`:

Ganti (1 dari 3):

```js
test('service worker dan cache versi lama dicopot', async ({ page, context }) => {
```

menjadi:

```js
test('service worker, cache, dan database lokal versi lama dihapus', async ({ page, context }) => {
```

Ganti (2 dari 3):

```js
        await caches.open('lama');
    });
```

menjadi:

```js
        await caches.open('lama');
        await new Promise((resolve) => {
            const open = indexedDB.open('catatan-toko');
            open.onsuccess = () => {
                open.result.close();
                resolve();
            };
        });
    });
```

Ganti (3 dari 3):

```js
            ]),
        )
        .toEqual([0, 0]);
```

menjadi:

```js
                (await indexedDB.databases()).length,
            ]),
        )
        .toEqual([0, 0, 0]);
```

### 8. Daftar galat lama PHPStan

`phpstan-baseline.neon` masih menyebut file yang sudah dihapus, dan PHPStan menolak berjalan karenanya ("Invalid entries in ignoreErrors"). Kosongkan dulu isinya menjadi dua baris ini (baris kedua diawali satu tab):

```neon
parameters:
	ignoreErrors: []
```

Lalu buat ulang dan periksa:

```bash
vendor/bin/phpstan analyse --memory-limit=1G --generate-baseline
git diff --stat phpstan-baseline.neon
```

Hasil `git diff --stat` harus hanya berisi penghapusan (420 baris) tanpa penambahan. Jika ada penambahan, berarti kode baru punya galat: perbaiki kodenya, jangan menerima daftar baru.

### 9. Jalankan migrasi di database lokal

```bash
php artisan migrate
```

## Kriteria selesai

- [ ] `grep -rniE "dexie|sync/pull|sync/push|SyncService|markSyncChanged" app resources routes` hanya menemukan komentar di `resources/js/lib/remove-offline-data.ts`.
- [ ] `php artisan migrate` berhasil, dan barang, pelanggan, serta transaksi lama masih ada.
- [ ] Di laptop, halaman Beranda, Transaksi, Barang, Pelanggan, dan Laporan tampil tanpa navbar kosong di atasnya.
- [ ] `composer lint:check` dan `composer types:check` lulus.
- [ ] `npm run check` tanpa galat (12 peringatan, berkurang dari 16 karena file yang dihapus).
- [ ] `npm run typecheck` lulus.
- [ ] `npm run test:unit` lulus (82 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus (393 tes).
- [ ] `npm run test:e2e` lulus (100 tes termasuk `setup`).

## Jangan lakukan

- Jangan menghapus kolom `uuid` dan `version` di tabel `transactions`.
- Jangan menghapus atau mengganti nama `ProductService::syncTags()`. Namanya mirip, tetapi isinya menyimpan tag barang.
- Jangan mengubah migrasi lama.
- Jangan menghapus `lib/remove-offline-data.ts`.
- Jangan menghapus file tugas lama di `docs/instruksi/`.
