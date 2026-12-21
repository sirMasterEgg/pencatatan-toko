# Tugas 78: Log Ubah Harga Massal

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, `00c-aturan-tampilan-tiga-layar.md`, `00d-aturan-empat-tampilan.md`, lalu `00e-aturan-harga-massal-lanjutan.md`
Prasyarat: tugas 01 sampai 77 selesai.

## Tujuan

Pemilik perlu melihat kembali kapan harga diubah massal, barang apa saja, dan dari berapa ke berapa. Setelah tugas ini:

1. Setiap kali "Simpan perubahan harga" berhasil, satu log tersimpan: waktu simpan, berlaku mulai, centang harga pelanggan, jumlah barang, dan per barang: kelompok, perubahan, harga lama dan baru, baris harga yang dibuat, serta harga pelanggan yang ikut berubah.
2. Halaman "Log ubah harga massal" (`/products/bulk-price/logs`) menampilkan daftar log, terbaru di atas, 20 per halaman. Tombolnya ada di halaman ubah harga massal.
3. Halaman detail log (`/products/bulk-price/logs/{id}`) menampilkan barang per kelompok dengan harga lama → baru.

Status log di tugas ini hanya dua: "Terjadwal" (berlaku mulai masih di masa depan) dan "Berlaku". Tugas 79 menambah "Dibatalkan" dan "Sebagian dibatalkan".

Log tidak bisa diubah atau dihapus dari layar. Perubahan harga yang dibuat sebelum tugas ini tidak punya log (tidak ada pengisian data lama).

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 19, `BulkPriceService::apply()` | Mengembalikan jumlah barang (`int`) | Mengembalikan `BulkPriceChange` (log). Jika tidak ada harga yang berubah, `apply()` sendiri melempar `ValidationException` |
| 19, controller `store()` | Memeriksa `$count === 0` | Memakai `$log->product_count`. Pesan sukses tidak berubah |
| 2, aturan bisnis | Riwayat harga di `product_prices` dan `customer_prices` | Tidak berubah. Log hanya menyimpan salinan angka dan id baris, tanpa kolom baru di tabel harga |

### Tes lama yang diubah

Tidak ada.

## Yang dibuat

- `database/migrations/2026_12_21_000001_create_bulk_price_changes_table.php`
- `app/Models/BulkPriceChange.php`
- `app/Models/BulkPriceChangeItem.php`
- `app/Http/Controllers/BulkPriceLogController.php`
- `resources/js/pages/products/bulk-price-logs.tsx`
- `resources/js/pages/products/bulk-price-log.tsx`
- `resources/js/lib/bulk-price-log.ts`
- `tests/Feature/BulkPriceLogTest.php`

## Yang diubah

- `app/Services/BulkPriceService.php`
- `app/Http/Controllers/BulkPriceController.php`
- `app/Support/Props.php`
- `routes/web.php`
- `resources/js/pages/products/bulk-price.tsx`
- `tests/e2e/harga-massal-lanjutan.spec.js`

## Langkah

### 1. Migrasi

Buat `database/migrations/2026_12_21_000001_create_bulk_price_changes_table.php`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Log ubah harga massal (tugas 78): satu baris per kali simpan, dan satu baris per barang yang harganya diubah.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bulk_price_changes', function (Blueprint $table) {
            $table->id();
            $table->dateTime('effective_from');
            $table->boolean('include_customer_prices');
            $table->unsignedInteger('product_count');
            $table->timestamps();
        });

        Schema::create('bulk_price_change_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('bulk_price_change_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->constrained()->restrictOnDelete();
            $table->unsignedTinyInteger('group_number');
            $table->integer('sell_change')->nullable();
            $table->integer('cost_change')->nullable();
            $table->unsignedBigInteger('old_sell');
            $table->unsignedBigInteger('new_sell');
            $table->unsignedBigInteger('old_cost')->nullable();
            $table->unsignedBigInteger('new_cost')->nullable();
            // Baris product_prices yang dibuat. Sengaja tanpa foreign key: baris itu dihapus jika
            // perubahan yang belum berlaku dibatalkan (tugas 79).
            $table->unsignedBigInteger('product_price_id')->index();
            // Harga pelanggan yang ikut diubah: [{customer_id, customer_price_id, old, new}, ...].
            $table->json('customer_prices');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bulk_price_change_items');
        Schema::dropIfExists('bulk_price_changes');
    }
};
```

### 2. Model

Buat `app/Models/BulkPriceChange.php`:

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Satu kali simpan ubah harga massal (tugas 78).
 */
#[Fillable(['effective_from', 'include_customer_prices', 'product_count'])]
class BulkPriceChange extends Model
{
    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'effective_from' => 'datetime',
            'include_customer_prices' => 'boolean',
            'product_count' => 'integer',
        ];
    }

    /**
     * @return HasMany<BulkPriceChangeItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(BulkPriceChangeItem::class);
    }

    /**
     * Status yang dihitung, tidak disimpan: scheduled (belum berlaku) atau active.
     */
    public function status(): string
    {
        return $this->effective_from->isFuture() ? 'scheduled' : 'active';
    }

    public function statusLabel(): string
    {
        return match ($this->status()) {
            'scheduled' => 'Terjadwal',
            default => 'Berlaku',
        };
    }
}
```

Buat `app/Models/BulkPriceChangeItem.php`:

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Satu barang di dalam log ubah harga massal (tugas 78).
 * customer_prices: [{customer_id, customer_price_id, old, new}, ...].
 */
#[Fillable([
    'bulk_price_change_id', 'product_id', 'group_number', 'sell_change', 'cost_change',
    'old_sell', 'new_sell', 'old_cost', 'new_cost', 'product_price_id', 'customer_prices',
])]
class BulkPriceChangeItem extends Model
{
    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'group_number' => 'integer',
            'sell_change' => 'integer',
            'cost_change' => 'integer',
            'old_sell' => 'integer',
            'new_sell' => 'integer',
            'old_cost' => 'integer',
            'new_cost' => 'integer',
            'product_price_id' => 'integer',
            'customer_prices' => 'array',
        ];
    }

    /**
     * @return BelongsTo<BulkPriceChange, $this>
     */
    public function bulkPriceChange(): BelongsTo
    {
        return $this->belongsTo(BulkPriceChange::class);
    }

    /**
     * @return BelongsTo<Product, $this>
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
```

### 3. Layanan

`app/Services/BulkPriceService.php`:

Tambahkan `use App\Models\BulkPriceChange;` di daftar `use` (urut abjad, sebelum `use App\Models\Product;`).

Ganti seluruh method `apply()` (beserta docblock-nya) dengan:

```php
    /**
     * Simpan perubahan harga semua kelompok sekaligus dan catat lognya (tugas 78).
     *
     * @param  array<int, array{product_ids: array<int>, sell_change: ?int, cost_change: ?int}>  $groups
     */
    public function apply(array $groups, CarbonInterface $effectiveFrom, bool $includeCustomerPrices): BulkPriceChange
    {
        $effectiveFrom = $this->notInPast($effectiveFrom);
        $rows = $this->preview($groups, $effectiveFrom, $includeCustomerPrices);

        if ($rows === []) {
            throw ValidationException::withMessages(['product_ids' => 'Tidak ada harga barang terpilih yang berubah.']);
        }

        $this->assertValid($rows);

        return DB::transaction(function () use ($rows, $effectiveFrom, $includeCustomerPrices) {
            $log = BulkPriceChange::create([
                'effective_from' => $effectiveFrom,
                'include_customer_prices' => $includeCustomerPrices,
                'product_count' => count($rows),
            ]);

            foreach ($rows as $row) {
                $note = $this->note($row['sell_change'], $row['cost_change']);
                $price = $this->products->addPrice($row['product'], $row['new_sell'], $row['new_cost'], $note, null, $effectiveFrom);

                $customerPrices = [];
                foreach ($row['customer_prices'] as $customerId => $customerPrice) {
                    $created = $this->customerPrices->set($customerId, $row['product']->id, $customerPrice['new'], $note, null, $effectiveFrom);
                    $customerPrices[] = [
                        'customer_id' => $customerId,
                        'customer_price_id' => $created->id,
                        'old' => $customerPrice['old'],
                        'new' => $customerPrice['new'],
                    ];
                }

                $log->items()->create([
                    'product_id' => $row['product']->id,
                    'group_number' => $row['group'],
                    'sell_change' => $row['sell_change'],
                    'cost_change' => $row['cost_change'],
                    'old_sell' => $row['old_sell'],
                    'new_sell' => $row['new_sell'],
                    'old_cost' => $row['old_cost'],
                    'new_cost' => $row['new_cost'],
                    'product_price_id' => $price->id,
                    'customer_prices' => $customerPrices,
                ]);
            }

            return $log;
        });
    }
```

### 4. Controller ubah harga massal

`app/Http/Controllers/BulkPriceController.php`, ganti:

```php
        $input = $this->validated($request);
        $count = $this->bulk->apply(...$input);

        if ($count === 0) {
            throw ValidationException::withMessages(['product_ids' => 'Tidak ada harga barang terpilih yang berubah.']);
        }

        $message = $input['effectiveFrom']->isFuture()
```

menjadi:

```php
        $input = $this->validated($request);
        $count = $this->bulk->apply(...$input)->product_count;

        $message = $input['effectiveFrom']->isFuture()
```

`ValidationException` masih dipakai di `preview()`, jadi baris `use`-nya tetap.

### 5. Bentuk data untuk React

`app/Support/Props.php`:

Tambahkan `use App\Models\BulkPriceChange;` dan `use App\Models\BulkPriceChangeItem;` di daftar `use` (urut abjad, sebelum `use App\Models\Customer;`).

Tambahkan dua method ini tepat sebelum `}` penutup kelas:

```php

    /**
     * Ringkasan satu log ubah harga massal (tugas 78). Butuh relasi items sudah dimuat.
     */
    public static function bulkPriceChange(BulkPriceChange $change): array
    {
        return [
            'id' => $change->id,
            'created_at' => $change->created_at?->format('d/m/Y H:i'),
            'effective_from' => $change->effective_from->format('d/m/Y H:i'),
            'include_customer_prices' => $change->include_customer_prices,
            'product_count' => $change->product_count,
            'status' => $change->status(),
            'status_label' => $change->statusLabel(),
            'groups' => $change->items->groupBy('group_number')->sortKeys()
                ->map(fn ($items, $number) => [
                    'number' => (int) $number,
                    'sell_change' => $items->first()->sell_change,
                    'cost_change' => $items->first()->cost_change,
                    'count' => $items->count(),
                ])->values()->all(),
        ];
    }

    /**
     * Satu barang di detail log ubah harga massal (tugas 78). Butuh relasi product sudah dimuat.
     */
    public static function bulkPriceChangeItem(BulkPriceChangeItem $item): array
    {
        return [
            'id' => $item->id,
            'group' => $item->group_number,
            'product_id' => $item->product_id,
            'name' => $item->product->name,
            'unit' => $item->product->unit,
            'old_sell' => $item->old_sell,
            'new_sell' => $item->new_sell,
            'old_cost' => $item->old_cost,
            'new_cost' => $item->new_cost,
            'customer_price_count' => count($item->customer_prices),
        ];
    }
```

### 6. Controller log

Buat `app/Http/Controllers/BulkPriceLogController.php`:

```php
<?php

namespace App\Http\Controllers;

use App\Models\BulkPriceChange;
use App\Models\BulkPriceChangeItem;
use App\Support\Props;
use Inertia\Inertia;
use Inertia\Response;

// Log ubah harga massal (tugas 78).
class BulkPriceLogController extends Controller
{
    public function index(): Response
    {
        $logs = BulkPriceChange::query()->with('items')->latest('id')->paginate(20)->withQueryString();

        return Inertia::render('products/bulk-price-logs', [
            'logs' => Props::paginated($logs, fn (BulkPriceChange $change) => Props::bulkPriceChange($change)),
        ]);
    }

    public function show(BulkPriceChange $bulkPriceChange): Response
    {
        $bulkPriceChange->load('items.product');

        $items = $bulkPriceChange->items
            // Urut kelompok, lalu nama barang.
            ->sortBy(fn (BulkPriceChangeItem $item) => sprintf('%03d %s', $item->group_number, $item->product->name))
            ->values();

        return Inertia::render('products/bulk-price-log', [
            'log' => Props::bulkPriceChange($bulkPriceChange),
            'items' => $items->map(fn (BulkPriceChangeItem $item) => Props::bulkPriceChangeItem($item))->all(),
        ]);
    }
}
```

### 7. Rute

`routes/web.php`:

Tambahkan `use App\Http\Controllers\BulkPriceLogController;` tepat di bawah `use App\Http\Controllers\BulkPriceController;`.

Ganti:

```php
    Route::post('/products/bulk-price', [BulkPriceController::class, 'store'])->name('products.bulk-price.store');
```

menjadi:

```php
    Route::post('/products/bulk-price', [BulkPriceController::class, 'store'])->name('products.bulk-price.store');
    Route::get('/products/bulk-price/logs', [BulkPriceLogController::class, 'index'])->name('products.bulk-price.logs.index');
    Route::get('/products/bulk-price/logs/{bulkPriceChange}', [BulkPriceLogController::class, 'show'])->name('products.bulk-price.logs.show');
```

Rute ini harus tetap di atas `Route::resource('products', ...)`. Tombol "Kembali" di HP (`backTarget()` dari tugas 66) otomatis benar: detail log kembali ke daftar log, daftar log kembali ke `/products/bulk-price`.

### 8. Tombol di halaman ubah harga massal

`resources/js/pages/products/bulk-price.tsx`:

Ganti (1 dari 2):

```tsx
import { Head, useForm, usePage } from '@inertiajs/react';
```

menjadi:

```tsx
import { Head, Link, useForm, usePage } from '@inertiajs/react';
```

Ganti (2 dari 2):

```tsx
            <Head title="Ubah harga massal" />
            <h1 className="mb-3 text-2xl font-semibold">Ubah harga massal</h1>
```

menjadi:

```tsx
            <Head title="Ubah harga massal" />
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-2xl font-semibold">Ubah harga massal</h1>
                <Button asChild variant="outline" size="sm">
                    <Link href="/products/bulk-price/logs">Log ubah harga massal</Link>
                </Button>
            </div>
```

### 9. Bantuan bersama untuk halaman log

Buat `resources/js/lib/bulk-price-log.ts` (dipakai daftar log, detail log, dan tugas 79):

```ts
import { rupiah } from '@/lib/format';

// Tipe dan bantuan tampilan untuk log ubah harga massal (tugas 78).

export type BulkPriceLogGroup = {
    number: number;
    sell_change: number | null;
    cost_change: number | null;
    count: number;
};

export type BulkPriceLog = {
    id: number;
    created_at: string;
    effective_from: string;
    include_customer_prices: boolean;
    product_count: number;
    status: string;
    status_label: string;
    groups: BulkPriceLogGroup[];
};

const amount = (change: number) => `${change >= 0 ? '+' : '-'}${rupiah(Math.abs(change))}`;

/** "jual +Rp500, modal tetap" untuk satu kelompok. */
export function groupChange(group: BulkPriceLogGroup): string {
    const sell = group.sell_change === null ? 'jual tetap' : `jual ${amount(group.sell_change)}`;
    const cost = group.cost_change === null ? 'modal tetap' : `modal ${amount(group.cost_change)}`;

    return `${sell}, ${cost}`;
}

/** Warna lencana status log. cancelled dan partially_cancelled dipakai sejak tugas 79. */
export function statusVariant(status: string): 'destructive' | 'outline' | 'secondary' | 'success' {
    if (status === 'cancelled') return 'destructive';
    if (status === 'partially_cancelled') return 'outline';
    if (status === 'scheduled') return 'secondary';

    return 'success';
}
```

### 10. Halaman daftar log

Buat `resources/js/pages/products/bulk-price-logs.tsx`:

```tsx
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Pagination } from '@/components/pagination';
import { ResponsiveList, listRowClass } from '@/components/responsive-list';
import { Badge } from '@/components/ui/badge';
import { groupChange, statusVariant, type BulkPriceLog } from '@/lib/bulk-price-log';
import type { Paginated } from '@/types';

const COLUMNS = 'xl:grid-cols-[4rem_9rem_9rem_minmax(0,1fr)_7rem_9rem]';

// Daftar log ubah harga massal, terbaru di atas (tugas 78).
export default function BulkPriceLogs({ logs }: { logs: Paginated<BulkPriceLog> }) {
    return (
        <AppLayout>
            <Head title="Log ubah harga massal" />
            <h1 className="mb-3 text-2xl font-semibold">Log ubah harga massal</h1>

            {logs.data.length === 0 ? (
                <p className="text-muted-foreground">Belum ada perubahan harga massal.</p>
            ) : (
                <>
                    <ResponsiveList
                        columns={COLUMNS}
                        header={
                            <>
                                <span>Nomor</span>
                                <span>Disimpan</span>
                                <span>Berlaku mulai</span>
                                <span>Perubahan</span>
                                <span>Barang</span>
                                <span>Status</span>
                            </>
                        }
                    >
                        {logs.data.map((log) => (
                            <Link
                                key={log.id}
                                href={`/products/bulk-price/logs/${log.id}`}
                                className={listRowClass(COLUMNS, 'hover:bg-accent')}
                                data-bulk-price-log
                            >
                                <div className="flex justify-between xl:contents">
                                    <span className="font-semibold xl:col-start-1 xl:row-start-1">#{log.id}</span>
                                    <span className="xl:col-start-6 xl:row-start-1">
                                        <Badge variant={statusVariant(log.status)}>{log.status_label}</Badge>
                                    </span>
                                </div>
                                <div className="text-sm text-muted-foreground xl:contents">
                                    <span className="block xl:col-start-2 xl:row-start-1">
                                        Disimpan {log.created_at}
                                    </span>
                                    <span className="block xl:col-start-3 xl:row-start-1">
                                        Berlaku {log.effective_from}
                                    </span>
                                    <span className="block xl:col-start-4 xl:row-start-1 xl:text-foreground">
                                        {log.groups.map((group) => (
                                            <span key={group.number} className="block">
                                                Kelompok {group.number}: {groupChange(group)}
                                            </span>
                                        ))}
                                    </span>
                                    <span className="block xl:col-start-5 xl:row-start-1">
                                        {log.product_count} barang
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </ResponsiveList>
                    <Pagination
                        currentPage={logs.current_page}
                        lastPage={logs.last_page}
                        prevUrl={logs.prev_page_url}
                        nextUrl={logs.next_page_url}
                    />
                </>
            )}
        </AppLayout>
    );
}
```

### 11. Halaman detail log

Buat `resources/js/pages/products/bulk-price-log.tsx`:

```tsx
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { rupiah } from '@/lib/format';
import { groupChange, statusVariant, type BulkPriceLog } from '@/lib/bulk-price-log';

export type BulkPriceLogItem = {
    id: number;
    group: number;
    product_id: number;
    name: string;
    unit: string;
    old_sell: number;
    new_sell: number;
    old_cost: number | null;
    new_cost: number | null;
    customer_price_count: number;
};

// Detail log ubah harga massal: barang per kelompok, harga lama → baru (tugas 78).
export default function BulkPriceLogShow({ log, items }: { log: BulkPriceLog; items: BulkPriceLogItem[] }) {
    return (
        <AppLayout>
            <Head title={`Log ubah harga massal #${log.id}`} />
            <div className="mb-3 flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold">Log ubah harga massal #{log.id}</h1>
                <Badge variant={statusVariant(log.status)}>{log.status_label}</Badge>
            </div>

            <Card className="mb-3">
                <CardContent>
                    <dl className="grid grid-cols-[2fr_3fr] gap-y-2">
                        <dt className="font-medium">Disimpan</dt>
                        <dd>{log.created_at}</dd>
                        <dt className="font-medium">Berlaku mulai</dt>
                        <dd>{log.effective_from}</dd>
                        <dt className="font-medium">Harga pelanggan</dt>
                        <dd>{log.include_customer_prices ? 'Ikut diubah' : 'Tidak diubah'}</dd>
                        <dt className="font-medium">Jumlah barang</dt>
                        <dd>{log.product_count}</dd>
                    </dl>
                </CardContent>
            </Card>

            {log.groups.map((group) => (
                <section key={group.number} className="mb-3" data-log-group={group.number}>
                    <h2 className="font-semibold">
                        Kelompok {group.number} <small className="font-normal">({group.count} barang)</small>
                    </h2>
                    <p className="mb-2 text-sm text-muted-foreground">{groupChange(group)}</p>
                    <ul className="divide-y rounded-xl border bg-card">
                        {items
                            .filter((item) => item.group === group.number)
                            .map((item) => (
                                <li key={item.id} className="p-3" data-log-item>
                                    <Link href={`/products/${item.product_id}`} className="font-semibold underline">
                                        {item.name}
                                    </Link>{' '}
                                    <small className="text-muted-foreground">({item.unit})</small>
                                    <div>
                                        Harga jual: {rupiah(item.old_sell)} → <strong>{rupiah(item.new_sell)}</strong>
                                    </div>
                                    {item.old_cost !== null && (
                                        <div className="text-sm text-muted-foreground">
                                            Harga modal: {rupiah(item.old_cost)} → {rupiah(item.new_cost)}
                                        </div>
                                    )}
                                    {item.customer_price_count > 0 && (
                                        <div className="text-sm text-muted-foreground">
                                            Harga pelanggan ikut berubah: {item.customer_price_count} pelanggan
                                        </div>
                                    )}
                                </li>
                            ))}
                    </ul>
                </section>
            ))}
        </AppLayout>
    );
}
```

### 12. Tes PHPUnit

Buat `tests/Feature/BulkPriceLogTest.php`:

```php
<?php

namespace Tests\Feature;

use App\Models\BulkPriceChange;
use App\Models\BulkPriceChangeItem;
use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\User;
use App\Services\CustomerPriceService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 78: log ubah harga massal.
class BulkPriceLogTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    private function product(string $name, int $sell, ?int $cost = null): Product
    {
        $product = Product::factory()->create(['name' => $name, 'unit' => 'kg']);
        ProductPrice::factory()->for($product)->create(['sell_price' => $sell, 'cost_price' => $cost, 'effective_from' => now()->subDay()]);

        return $product;
    }

    private function save(array $groups, array $extra = []): \Illuminate\Testing\TestResponse
    {
        return $this->post('/products/bulk-price', array_merge([
            'groups' => array_map(fn (array $group) => array_merge(['direction' => 'up', 'sell_amount' => '', 'cost_amount' => ''], $group), $groups),
            'effective_from' => now()->format('Y-m-d\TH:i'),
            'include_customer_prices' => '1',
        ], $extra));
    }

    public function test_store_creates_log_with_items(): void
    {
        $minyak = $this->product('MINYAK', 18000, 15000);
        $gula = $this->product('GULA', 16000);
        $sari = Customer::factory()->create();
        app(CustomerPriceService::class)->set($sari->id, $minyak->id, 17000, effectiveFrom: now()->subDay());

        $this->save([
            ['product_ids' => [$minyak->id], 'sell_amount' => '1.000', 'cost_amount' => '500'],
            ['product_ids' => [$gula->id], 'sell_amount' => '200', 'direction' => 'down'],
        ])->assertSessionHas('success', 'Harga 2 barang berhasil diubah.');

        $log = BulkPriceChange::sole();
        $this->assertSame(2, $log->product_count);
        $this->assertTrue($log->include_customer_prices);

        $item = BulkPriceChangeItem::where('product_id', $minyak->id)->sole();
        $this->assertSame(1, $item->group_number);
        $this->assertSame(1000, $item->sell_change);
        $this->assertSame(500, $item->cost_change);
        $this->assertSame(18000, $item->old_sell);
        $this->assertSame(19000, $item->new_sell);
        $this->assertSame(15000, $item->old_cost);
        $this->assertSame(15500, $item->new_cost);
        $this->assertSame($minyak->fresh()->currentPrice->id, $item->product_price_id);
        $this->assertCount(1, $item->customer_prices);
        $this->assertSame($sari->id, $item->customer_prices[0]['customer_id']);
        $this->assertSame(17000, $item->customer_prices[0]['old']);
        $this->assertSame(18000, $item->customer_prices[0]['new']);

        $gulaItem = BulkPriceChangeItem::where('product_id', $gula->id)->sole();
        $this->assertSame(2, $gulaItem->group_number);
        $this->assertSame(-200, $gulaItem->sell_change);
        $this->assertNull($gulaItem->cost_change);
        $this->assertSame([], $gulaItem->customer_prices);
    }

    public function test_failed_store_creates_no_log(): void
    {
        $murah = $this->product('MURAH', 200);

        $this->save([['product_ids' => [$murah->id], 'sell_amount' => '500', 'direction' => 'down']])
            ->assertSessionHasErrors('product_ids');

        $this->assertSame(0, BulkPriceChange::count());
        $this->assertSame(0, BulkPriceChangeItem::count());
    }

    public function test_preview_creates_no_log(): void
    {
        $gula = $this->product('GULA', 16000);

        $this->post('/products/bulk-price/preview', [
            'groups' => [['product_ids' => [$gula->id], 'direction' => 'up', 'sell_amount' => '500']],
            'effective_from' => now()->format('Y-m-d\TH:i'),
        ])->assertOk();

        $this->assertSame(0, BulkPriceChange::count());
    }

    public function test_log_index_lists_newest_first(): void
    {
        $gula = $this->product('GULA', 16000);
        $this->save([['product_ids' => [$gula->id], 'sell_amount' => '500']]);
        $this->save([['product_ids' => [$gula->id], 'sell_amount' => '300']], ['effective_from' => now()->addDays(2)->format('Y-m-d\TH:i')]);

        $this->get('/products/bulk-price/logs')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('products/bulk-price-logs')
                ->has('logs.data', 2)
                ->where('logs.data.0.status', 'scheduled')
                ->where('logs.data.0.status_label', 'Terjadwal')
                ->where('logs.data.0.groups.0.sell_change', 300)
                ->where('logs.data.1.status', 'active')
                ->where('logs.data.1.status_label', 'Berlaku')
                ->where('logs.data.1.product_count', 1));
    }

    public function test_log_index_without_logs(): void
    {
        $this->get('/products/bulk-price/logs')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('logs.data', 0));
    }

    public function test_log_show_lists_items_per_group(): void
    {
        $minyak = $this->product('MINYAK', 18000);
        $beras = $this->product('BERAS', 12000);
        $gula = $this->product('GULA', 16000);

        $this->save([
            ['product_ids' => [$minyak->id, $beras->id], 'sell_amount' => '1.000'],
            ['product_ids' => [$gula->id], 'sell_amount' => '500'],
        ]);
        $log = BulkPriceChange::sole();

        $this->get("/products/bulk-price/logs/{$log->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('products/bulk-price-log')
                ->where('log.id', $log->id)
                ->has('log.groups', 2)
                ->where('log.groups.0.count', 2)
                ->has('items', 3)
                ->where('items.0.name', 'BERAS')
                ->where('items.0.group', 1)
                ->where('items.0.new_sell', 13000)
                ->where('items.1.name', 'MINYAK')
                ->where('items.2.name', 'GULA')
                ->where('items.2.group', 2));
    }
}
```

### 13. Tes e2e

Tambahkan di akhir `tests/e2e/harga-massal-lanjutan.spec.js`:

```js

test('harga massal: log tersimpan dan bisa dibuka (tugas 78)', async ({ page }) => {
    const suffix = Date.now();
    await newProduct(page, `Log Barang ${suffix}`, '7000');

    await page.goto(`/products/bulk-price?q=${suffix}`);
    await page.getByLabel(new RegExp(`Log Barang ${suffix}`, 'i')).check();
    await page.getByLabel('Perubahan harga jual').fill('250');
    await page.getByRole('button', { name: 'Lihat pratinjau' }).click();
    await page.getByRole('button', { name: 'Simpan perubahan harga (1 barang)' }).click();
    await page.waitForURL(/\/products$/);

    await page.goto('/products/bulk-price');
    await page.getByRole('link', { name: 'Log ubah harga massal' }).click();
    await expect(page.getByRole('heading', { name: 'Log ubah harga massal' })).toBeVisible();
    await page.locator('[data-bulk-price-log]').first().click();

    await expect(page.getByRole('heading', { name: /Log ubah harga massal #\d+/ })).toBeVisible();
    await expect(page.locator('[data-log-group="1"]')).toContainText('jual +Rp250, modal tetap');
    await expect(page.locator('[data-log-item]').filter({ hasText: `LOG BARANG ${suffix}` })).toContainText(
        'Harga jual: Rp7.000 → Rp7.250',
    );

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
});
```

## Kriteria selesai

- [ ] Simpan ubah harga massal membuat satu baris `bulk_price_changes` dan satu baris `bulk_price_change_items` per barang, di dalam `DB::transaction` yang sama dengan baris harga.
- [ ] Simpan yang ditolak dan pratinjau tidak membuat log.
- [ ] `product_prices` dan `customer_prices` tidak ditambah kolom.
- [ ] Halaman daftar log (terbaru di atas, 20 per halaman) dan detail log tampil di HP, tablet, dan laptop tanpa geser ke samping.
- [ ] Tombol "Log ubah harga massal" ada di halaman ubah harga massal.
- [ ] `composer lint:check`, `composer types:check`, `npm run check`, `npm run typecheck`, `npm run test:unit`, `npm run build`, `php artisan test`, `npm run test:e2e` lulus.
