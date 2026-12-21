# Tugas 79: Batalkan Perubahan Harga Massal

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, `00c-aturan-tampilan-tiga-layar.md`, `00d-aturan-empat-tampilan.md`, lalu `00e-aturan-harga-massal-lanjutan.md`
Prasyarat: tugas 01 sampai 78 selesai.

## Tujuan

Pemilik kadang salah mengisi angka atau memilih barang. Setelah tugas ini, perubahan harga massal bisa dibatalkan dari halaman detail log, untuk seluruh log ("Batalkan semua") atau per barang ("Batalkan").

| Keadaan log | Yang terjadi saat dibatalkan |
|---|---|
| Belum berlaku ("Terjadwal") | Baris `product_prices` yang dibuat log untuk barang itu **dihapus**, begitu juga semua baris `customer_prices` yang dibuat log untuk barang itu. Setiap baris yang dihapus dicatat di `sync_deletions` agar HP ikut menghapusnya. Catatan item: "Jadwal perubahan dihapus." |
| Sudah berlaku ("Berlaku") | Dibuat baris `product_prices` baru berisi harga jual dan harga modal **sebelum** perubahan, berlaku sekarang, catatan `Pembatalan perubahan harga massal #ID`. Harga pelanggan yang ikut diubah dikembalikan dengan cara yang sama, satu per satu. Catatan item: "Dikembalikan ke harga sebelum perubahan." |

| Aturan | Isi |
|---|---|
| Barang yang bisa dibatalkan | Belum dibatalkan, dan baris harga yang dibuat log masih baris harga **terakhir** barang itu (urut `effective_from` turun, lalu `id` turun). Jika tidak: "Harga barang ini sudah diubah lagi setelah perubahan massal." |
| Harga pelanggan (sudah berlaku) | Tiap harga pelanggan dikembalikan hanya jika baris yang dibuat log masih baris terakhir pelanggan itu untuk barang itu. Jika tidak, harga pelanggan itu dilewati tanpa pesan |
| Harga pelanggan (terjadwal) | Selalu dihapus bersama barangnya |
| "Batalkan semua" | Semua barang yang bisa dibatalkan dibatalkan dalam satu `DB::transaction`. Barang yang tidak bisa dilewati dan disebut di pesan |
| "Batalkan" per barang | Hanya barang itu, dalam satu `DB::transaction` |
| Konfirmasi | `window.confirm`: "Batalkan semua perubahan harga di log ini?" dan "Batalkan perubahan harga barang ini?" |
| Status log | Semua barang dibatalkan: "Dibatalkan". Sebagian: "Sebagian dibatalkan". Lainnya seperti tugas 78 |
| Waktu acuan | "Belum berlaku" atau "sudah berlaku" dihitung saat tombol ditekan, bukan saat halaman dibuka |
| Mode offline | Pembatalan butuh internet. HP menghapus baris harga yang dihapus server saat sinkron berikutnya |

Pesan setelah "Batalkan semua":

- Ada yang dibatalkan: sukses, "N barang dibatalkan." ditambah " Dilewati: NAMA: alasan." untuk tiap barang yang dilewati.
- Tidak ada yang dibatalkan: galat, "Tidak ada barang yang dibatalkan." ditambah daftar yang dilewati dengan format yang sama.

Pesan setelah "Batalkan" per barang: sukses "Perubahan harga NAMA dibatalkan.", atau galat berisi alasannya.

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| Aturan bisnis 2 | Baris harga tidak pernah diubah atau dihapus | Pengecualian satu-satunya: pembatalan perubahan massal yang belum berlaku menghapus baris yang dibuatnya, lewat `BulkPriceService`, dengan `DB::table()` (model `ProductPrice` dan `CustomerPrice` tetap menolak `delete()`) |
| 51, `sync_deletions` | Hanya untuk `products`, `customers`, `transactions` (kolom `uuid` berisi uuid) | Juga `product_prices` dan `customer_prices`; kolom `uuid` berisi id baris sebagai teks |
| 53, `applyPull()` | Menghapus transaksi, pelanggan, barang dari `deleted` | Juga menghapus `productPrices` dan `customerPrices` dengan kunci `s:<id>` |
| 78, status log | Terjadwal, Berlaku | Ditambah Dibatalkan dan Sebagian dibatalkan |

### Tes lama yang diubah

Tidak ada.

## Yang dibuat

- `database/migrations/2026_12_21_000002_add_cancelled_at_to_bulk_price_change_items.php`
- `tests/Feature/BulkPriceCancelTest.php`

## Yang diubah

- `app/Models/BulkPriceChange.php`
- `app/Models/BulkPriceChangeItem.php`
- `app/Services/BulkPriceService.php`
- `app/Http/Controllers/BulkPriceLogController.php`
- `app/Support/Props.php`
- `routes/web.php`
- `resources/js/lib/sync.ts`
- `resources/js/pages/products/bulk-price-log.tsx`
- `tests/js/sync.test.ts` (hanya menambah satu `it`)
- `tests/e2e/harga-massal-lanjutan.spec.js`

## Langkah

### 1. Migrasi

Buat `database/migrations/2026_12_21_000002_add_cancelled_at_to_bulk_price_change_items.php`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Pembatalan perubahan harga massal per barang (tugas 79).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('bulk_price_change_items', function (Blueprint $table) {
            $table->dateTime('cancelled_at')->nullable();
            $table->string('cancel_note')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('bulk_price_change_items', function (Blueprint $table) {
            $table->dropColumn(['cancelled_at', 'cancel_note']);
        });
    }
};
```

### 2. Model

`app/Models/BulkPriceChangeItem.php`:

Ganti:

```php
    'old_sell', 'new_sell', 'old_cost', 'new_cost', 'product_price_id', 'customer_prices',
])]
```

menjadi:

```php
    'old_sell', 'new_sell', 'old_cost', 'new_cost', 'product_price_id', 'customer_prices',
    'cancelled_at', 'cancel_note',
])]
```

Ganti:

```php
            'customer_prices' => 'array',
        ];
```

menjadi:

```php
            'customer_prices' => 'array',
            'cancelled_at' => 'datetime',
        ];
```

`app/Models/BulkPriceChange.php`, ganti method `status()` dan `statusLabel()` dengan:

```php
    /**
     * Status yang dihitung, tidak disimpan (tugas 78 dan 79). Butuh relasi items sudah dimuat.
     * cancelled, partially_cancelled, scheduled, atau active.
     */
    public function status(): string
    {
        $cancelled = $this->items->whereNotNull('cancelled_at')->count();

        if ($cancelled > 0) {
            return $cancelled === $this->items->count() ? 'cancelled' : 'partially_cancelled';
        }

        return $this->effective_from->isFuture() ? 'scheduled' : 'active';
    }

    public function statusLabel(): string
    {
        return match ($this->status()) {
            'cancelled' => 'Dibatalkan',
            'partially_cancelled' => 'Sebagian dibatalkan',
            'scheduled' => 'Terjadwal',
            default => 'Berlaku',
        };
    }
```

### 3. Layanan

`app/Services/BulkPriceService.php`:

Tambahkan di daftar `use` (urut abjad): `use App\Models\BulkPriceChangeItem;`, `use App\Models\CustomerPrice;`, dan `use App\Models\SyncDeletion;`.

Tambahkan konstanta ini tepat setelah baris `class BulkPriceService` dan `{`:

```php
    public const CHANGED_AGAIN = 'Harga barang ini sudah diubah lagi setelah perubahan massal.';

```

Tambahkan method publik berikut tepat sebelum method private `rowsFor()`:

```php
    /**
     * Alasan satu barang di log tidak bisa dibatalkan, atau null jika bisa (tugas 79).
     */
    public function cancelBlocker(BulkPriceChangeItem $item): ?string
    {
        if ($item->cancelled_at !== null) {
            return 'Perubahan harga barang ini sudah dibatalkan.';
        }

        return $this->latestPriceId($item->product_id) === $item->product_price_id ? null : self::CHANGED_AGAIN;
    }

    /**
     * Batalkan satu barang. Lempar ValidationException (kunci "cancel") jika tidak bisa.
     */
    public function cancelItem(BulkPriceChangeItem $item): void
    {
        DB::transaction(function () use ($item) {
            $blocker = $this->cancelBlocker($item);

            if ($blocker !== null) {
                throw ValidationException::withMessages(['cancel' => $blocker]);
            }

            $this->cancelRow($item);
        });
    }

    /**
     * Batalkan semua barang yang bisa dibatalkan di satu log, dalam satu DB::transaction.
     *
     * @return array{cancelled: int, skipped: array<int, string>}
     */
    public function cancelAll(BulkPriceChange $change): array
    {
        return DB::transaction(function () use ($change) {
            $cancelled = 0;
            $skipped = [];

            $items = $change->items()->with('product')->whereNull('cancelled_at')->orderBy('group_number')->orderBy('id')->get();

            foreach ($items as $item) {
                $item->setRelation('bulkPriceChange', $change);
                $blocker = $this->cancelBlocker($item);

                if ($blocker !== null) {
                    $skipped[] = "{$item->product->name}: {$blocker}";

                    continue;
                }

                $this->cancelRow($item);
                $cancelled++;
            }

            return ['cancelled' => $cancelled, 'skipped' => $skipped];
        });
    }
```

Tambahkan method private berikut tepat sebelum method private `note()`:

```php
    /**
     * Belum berlaku: hapus baris yang dibuat log (pengecualian aturan bisnis 2) dan catat di sync_deletions.
     * Sudah berlaku: kembalikan harga sebelum perubahan dengan baris baru, berlaku sekarang.
     */
    private function cancelRow(BulkPriceChangeItem $item): void
    {
        $change = $item->bulkPriceChange;

        if ($change->effective_from->isFuture()) {
            // Model ProductPrice dan CustomerPrice menolak delete(), jadi dihapus lewat query builder. Hanya di sini.
            DB::table('product_prices')->where('id', $item->product_price_id)->delete();
            $this->recordDeletion('product_prices', $item->product_price_id);

            foreach ($item->customer_prices as $entry) {
                DB::table('customer_prices')->where('id', $entry['customer_price_id'])->delete();
                $this->recordDeletion('customer_prices', (int) $entry['customer_price_id']);
            }

            $item->update(['cancelled_at' => now(), 'cancel_note' => 'Jadwal perubahan dihapus.']);

            return;
        }

        $note = "Pembatalan perubahan harga massal #{$change->id}";
        $this->products->addPrice($item->product, $item->old_sell, $item->old_cost, $note);

        foreach ($item->customer_prices as $entry) {
            $customerId = (int) $entry['customer_id'];

            if ($this->latestCustomerPriceId($customerId, $item->product_id) === (int) $entry['customer_price_id']) {
                $this->customerPrices->set($customerId, $item->product_id, (int) $entry['old'], $note);
            }
        }

        $item->update(['cancelled_at' => now(), 'cancel_note' => 'Dikembalikan ke harga sebelum perubahan.']);
    }

    /**
     * Id baris harga umum terakhir satu barang (termasuk yang terjadwal).
     */
    private function latestPriceId(int $productId): ?int
    {
        $id = ProductPrice::query()
            ->where('product_id', $productId)
            ->orderByDesc('effective_from')
            ->orderByDesc('id')
            ->value('id');

        return $id === null ? null : (int) $id;
    }

    /**
     * Id baris harga pelanggan terakhir untuk satu pelanggan dan satu barang (termasuk yang terjadwal).
     */
    private function latestCustomerPriceId(int $customerId, int $productId): ?int
    {
        $id = CustomerPrice::query()
            ->where('customer_id', $customerId)
            ->where('product_id', $productId)
            ->orderByDesc('effective_from')
            ->orderByDesc('id')
            ->value('id');

        return $id === null ? null : (int) $id;
    }

    /**
     * Baris harga yang dihapus dikirim ke perangkat lewat /sync/pull. Kolom uuid berisi id baris.
     */
    private function recordDeletion(string $entity, int $id): void
    {
        SyncDeletion::create(['entity' => $entity, 'uuid' => (string) $id, 'deleted_at' => now()]);
    }
```

### 4. Bentuk data untuk React

`app/Support/Props.php`, di method `bulkPriceChangeItem()`, ganti:

```php
            'customer_price_count' => count($item->customer_prices),
        ];
```

menjadi:

```php
            'customer_price_count' => count($item->customer_prices),
            'cancelled_at' => $item->cancelled_at?->format('d/m/Y H:i'),
            'cancel_note' => $item->cancel_note,
        ];
```

### 5. Controller log

Ganti seluruh isi `app/Http/Controllers/BulkPriceLogController.php` dengan:

```php
<?php

namespace App\Http\Controllers;

use App\Models\BulkPriceChange;
use App\Models\BulkPriceChangeItem;
use App\Services\BulkPriceService;
use App\Support\Props;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

// Log ubah harga massal (tugas 78) dan pembatalannya (tugas 79).
class BulkPriceLogController extends Controller
{
    public function __construct(private BulkPriceService $bulk) {}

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
            'items' => $items->map(fn (BulkPriceChangeItem $item) => Props::bulkPriceChangeItem($item) + [
                // null berarti tombol "Batalkan" tampil (tugas 79).
                'cancel_blocker' => $this->bulk->cancelBlocker($item),
            ])->all(),
        ]);
    }

    public function cancel(BulkPriceChange $bulkPriceChange): RedirectResponse
    {
        $result = $this->bulk->cancelAll($bulkPriceChange);
        $skipped = $result['skipped'] === [] ? '' : ' Dilewati: '.implode(' ', array_map(fn (string $reason) => rtrim($reason, '.').'.', $result['skipped']));

        if ($result['cancelled'] === 0) {
            return back()->with('error', 'Tidak ada barang yang dibatalkan.'.$skipped);
        }

        return back()->with('success', "{$result['cancelled']} barang dibatalkan.".$skipped);
    }

    public function cancelItem(BulkPriceChange $bulkPriceChange, BulkPriceChangeItem $bulkPriceChangeItem): RedirectResponse
    {
        abort_unless((int) $bulkPriceChangeItem->bulk_price_change_id === $bulkPriceChange->id, 404);

        $bulkPriceChangeItem->setRelation('bulkPriceChange', $bulkPriceChange);
        $blocker = $this->bulk->cancelBlocker($bulkPriceChangeItem);

        if ($blocker !== null) {
            return back()->with('error', $blocker);
        }

        $this->bulk->cancelItem($bulkPriceChangeItem);

        return back()->with('success', "Perubahan harga {$bulkPriceChangeItem->product->name} dibatalkan.");
    }
}
```

### 6. Rute

`routes/web.php`, ganti:

```php
    Route::get('/products/bulk-price/logs/{bulkPriceChange}', [BulkPriceLogController::class, 'show'])->name('products.bulk-price.logs.show');
```

menjadi:

```php
    Route::get('/products/bulk-price/logs/{bulkPriceChange}', [BulkPriceLogController::class, 'show'])->name('products.bulk-price.logs.show');
    Route::post('/products/bulk-price/logs/{bulkPriceChange}/cancel', [BulkPriceLogController::class, 'cancel'])->name('products.bulk-price.logs.cancel');
    Route::post('/products/bulk-price/logs/{bulkPriceChange}/items/{bulkPriceChangeItem}/cancel', [BulkPriceLogController::class, 'cancelItem'])->name('products.bulk-price.logs.items.cancel');
```

### 7. Perangkat ikut menghapus baris harga

`resources/js/lib/sync.ts`, di dalam `applyPull()`, ganti:

```ts
                } else if (row.entity === 'products') {
                    await db.products.delete(row.uuid);
                }
```

menjadi:

```ts
                } else if (row.entity === 'products') {
                    await db.products.delete(row.uuid);
                } else if (row.entity === 'product_prices') {
                    // Harga terjadwal yang dibatalkan di server (tugas 79). uuid berisi id baris server.
                    await db.productPrices.delete(`s:${row.uuid}`);
                } else if (row.entity === 'customer_prices') {
                    await db.customerPrices.delete(`s:${row.uuid}`);
                }
```

Tambahkan di `tests/js/sync.test.ts`, di dalam `describe('applyPull', ...)`, tepat setelah `it('sinkron penuh membuang salinan lama, data dihapus server ikut terhapus', ...)`:

```ts

    it('baris harga yang dihapus server ikut terhapus (tugas 79)', async () => {
        await db.productPrices.put({
            key: 's:7',
            id: 7,
            product_uuid: 'p',
            sell_price: 5000,
            cost_price: null,
            effective_from: '2027-01-01T08:00:00+07:00',
            note: null,
        });
        await db.productPrices.put({
            key: 's:8',
            id: 8,
            product_uuid: 'p',
            sell_price: 4000,
            cost_price: null,
            effective_from: '2026-12-01T08:00:00+07:00',
            note: null,
        });
        await db.customerPrices.put({
            key: 's:3',
            id: 3,
            customer_uuid: 'c',
            product_uuid: 'p',
            sell_price: 4500,
            effective_from: '2027-01-01T08:00:00+07:00',
            note: null,
        });

        await applyPull(
            db,
            pull({
                deleted: [
                    { entity: 'product_prices', uuid: '7' },
                    { entity: 'customer_prices', uuid: '3' },
                ],
            }),
        );

        expect(await db.productPrices.toCollection().primaryKeys()).toEqual(['s:8']);
        expect(await db.customerPrices.count()).toBe(0);
    });
```

### 8. Halaman detail log

`resources/js/pages/products/bulk-price-log.tsx`:

Ganti (1 dari 5):

```tsx
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Badge } from '@/components/ui/badge';
```

menjadi:

```tsx
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
```

Ganti (2 dari 5):

```tsx
    customer_price_count: number;
};
```

menjadi:

```tsx
    customer_price_count: number;
    cancelled_at: string | null;
    cancel_note: string | null;
    cancel_blocker: string | null;
};
```

Ganti (3 dari 5):

```tsx
// Detail log ubah harga massal: barang per kelompok, harga lama → baru (tugas 78).
export default function BulkPriceLogShow({ log, items }: { log: BulkPriceLog; items: BulkPriceLogItem[] }) {
    return (
```

menjadi:

```tsx
// Detail log ubah harga massal: barang per kelompok, harga lama → baru (tugas 78), dan pembatalan (tugas 79).
export default function BulkPriceLogShow({ log, items }: { log: BulkPriceLog; items: BulkPriceLogItem[] }) {
    const cancellable = items.filter((item) => item.cancelled_at === null && item.cancel_blocker === null).length;

    function cancelAll() {
        if (window.confirm('Batalkan semua perubahan harga di log ini?')) {
            router.post(`/products/bulk-price/logs/${log.id}/cancel`, {}, { preserveScroll: true });
        }
    }

    function cancelItem(item: BulkPriceLogItem) {
        if (window.confirm('Batalkan perubahan harga barang ini?')) {
            router.post(`/products/bulk-price/logs/${log.id}/items/${item.id}/cancel`, {}, { preserveScroll: true });
        }
    }

    return (
```

Ganti (4 dari 5):

```tsx
                        <dt className="font-medium">Jumlah barang</dt>
                        <dd>{log.product_count}</dd>
                    </dl>
                </CardContent>
            </Card>
```

menjadi:

```tsx
                        <dt className="font-medium">Jumlah barang</dt>
                        <dd>{log.product_count}</dd>
                    </dl>
                    {cancellable > 0 && (
                        <div className="mt-3 grid gap-2 border-t pt-3">
                            <p className="text-sm text-muted-foreground">
                                {log.status === 'scheduled'
                                    ? 'Perubahan ini belum berlaku. Membatalkan akan menghapus jadwal harganya.'
                                    : 'Membatalkan akan mengembalikan harga sebelum perubahan, mulai sekarang.'}
                            </p>
                            <Button type="button" variant="outline" className="text-destructive" onClick={cancelAll}>
                                Batalkan semua ({cancellable} barang)
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>
```

Ganti (5 dari 5):

```tsx
                                    {item.customer_price_count > 0 && (
                                        <div className="text-sm text-muted-foreground">
                                            Harga pelanggan ikut berubah: {item.customer_price_count} pelanggan
                                        </div>
                                    )}
                                </li>
```

menjadi:

```tsx
                                    {item.customer_price_count > 0 && (
                                        <div className="text-sm text-muted-foreground">
                                            Harga pelanggan ikut berubah: {item.customer_price_count} pelanggan
                                        </div>
                                    )}
                                    {item.cancelled_at !== null ? (
                                        <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                                            <Badge variant="destructive">Dibatalkan</Badge>
                                            <span className="text-muted-foreground">
                                                {item.cancelled_at}. {item.cancel_note}
                                            </span>
                                        </div>
                                    ) : item.cancel_blocker === null ? (
                                        <Button
                                            type="button"
                                            variant="link"
                                            size="sm"
                                            className="h-auto p-0 text-destructive"
                                            onClick={() => cancelItem(item)}
                                        >
                                            Batalkan
                                        </Button>
                                    ) : (
                                        <div className="mt-1 text-sm text-muted-foreground">{item.cancel_blocker}</div>
                                    )}
                                </li>
```

### 9. Tes PHPUnit

Buat `tests/Feature/BulkPriceCancelTest.php`:

```php
<?php

namespace Tests\Feature;

use App\Models\BulkPriceChange;
use App\Models\BulkPriceChangeItem;
use App\Models\Customer;
use App\Models\CustomerPrice;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\SyncDeletion;
use App\Models\User;
use App\Services\CustomerPriceService;
use App\Services\ProductService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 79: batalkan perubahan harga massal.
class BulkPriceCancelTest extends TestCase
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

    /**
     * Simpan satu kelompok, kembalikan lognya.
     */
    private function bulk(array $productIds, string $sell = '500', ?\DateTimeInterface $effectiveFrom = null): BulkPriceChange
    {
        $this->post('/products/bulk-price', [
            'groups' => [['product_ids' => $productIds, 'direction' => 'up', 'sell_amount' => $sell, 'cost_amount' => '']],
            'effective_from' => ($effectiveFrom ?? now())->format('Y-m-d\TH:i'),
            'include_customer_prices' => '1',
        ])->assertSessionHasNoErrors();

        return BulkPriceChange::latest('id')->firstOrFail();
    }

    private function cancelAll(BulkPriceChange $log): TestResponse
    {
        return $this->from("/products/bulk-price/logs/{$log->id}")->post("/products/bulk-price/logs/{$log->id}/cancel");
    }

    private function cancelItem(BulkPriceChange $log, Product $product): TestResponse
    {
        $item = BulkPriceChangeItem::where('bulk_price_change_id', $log->id)->where('product_id', $product->id)->sole();

        return $this->from("/products/bulk-price/logs/{$log->id}")->post("/products/bulk-price/logs/{$log->id}/items/{$item->id}/cancel");
    }

    public function test_cancel_active_change_restores_old_prices_with_new_rows(): void
    {
        $gula = $this->product('GULA', 16000, 14000);
        $kopi = $this->product('KOPI', 2000);
        $log = $this->bulk([$gula->id, $kopi->id]);

        $this->travel(1)->minutes();

        $this->cancelAll($log)
            ->assertRedirect("/products/bulk-price/logs/{$log->id}")
            ->assertSessionHas('success', '2 barang dibatalkan.');

        $price = $gula->fresh()->currentPrice;
        $this->assertSame(16000, $price->sell_price);
        $this->assertSame(14000, $price->cost_price);
        $this->assertSame("Pembatalan perubahan harga massal #{$log->id}", $price->note);
        $this->assertSame(2000, $kopi->fresh()->currentPrice->sell_price);
        // Riwayat tetap utuh: harga awal, perubahan massal, pembatalan.
        $this->assertSame(3, $gula->prices()->count());
        $this->assertSame(0, SyncDeletion::count());

        $item = BulkPriceChangeItem::where('product_id', $gula->id)->sole();
        $this->assertNotNull($item->cancelled_at);
        $this->assertSame('Dikembalikan ke harga sebelum perubahan.', $item->cancel_note);
    }

    public function test_cancel_scheduled_change_deletes_rows_and_records_sync_deletion(): void
    {
        $gula = $this->product('GULA', 16000);
        $sari = Customer::factory()->create();
        $prices = app(CustomerPriceService::class);
        $prices->set($sari->id, $gula->id, 15000, effectiveFrom: now()->subDay());
        $log = $this->bulk([$gula->id], '500', now()->addDays(2)->setTime(8, 0));

        $item = BulkPriceChangeItem::sole();
        $customerPriceId = $item->customer_prices[0]['customer_price_id'];

        $this->cancelAll($log)->assertSessionHas('success', '1 barang dibatalkan.');

        $this->assertNull(ProductPrice::find($item->product_price_id));
        $this->assertNull(CustomerPrice::find($customerPriceId));
        $this->assertSame(1, $gula->prices()->count());
        $this->assertTrue(SyncDeletion::where('entity', 'product_prices')->where('uuid', (string) $item->product_price_id)->exists());
        $this->assertTrue(SyncDeletion::where('entity', 'customer_prices')->where('uuid', (string) $customerPriceId)->exists());
        $this->assertSame('Jadwal perubahan dihapus.', $item->fresh()->cancel_note);

        // Setelah tanggalnya lewat, harga tetap yang lama.
        $this->travelTo(now()->addDays(3));
        $this->assertSame(16000, $gula->fresh()->currentPrice->sell_price);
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
    }

    public function test_cancel_active_change_restores_customer_prices(): void
    {
        $gula = $this->product('GULA', 16000);
        $sari = Customer::factory()->create();
        $budi = Customer::factory()->create();
        $prices = app(CustomerPriceService::class);
        $prices->set($sari->id, $gula->id, 15000, effectiveFrom: now()->subDay());
        $prices->set($budi->id, $gula->id, 15500, effectiveFrom: now()->subDay());
        $log = $this->bulk([$gula->id]);

        $this->travel(1)->minutes();
        // Harga Budi diubah lagi setelah perubahan massal: tidak ikut dikembalikan.
        $prices->set($budi->id, $gula->id, 14000);
        $this->travel(1)->minutes();

        $this->cancelAll($log)->assertSessionHas('success', '1 barang dibatalkan.');

        $this->assertSame(15000, $prices->priceAt($sari->id, $gula->id));
        $this->assertSame(14000, $prices->priceAt($budi->id, $gula->id));
    }

    public function test_product_changed_again_is_skipped(): void
    {
        $gula = $this->product('GULA', 16000);
        $kopi = $this->product('KOPI', 2000);
        $log = $this->bulk([$gula->id, $kopi->id]);

        $this->travel(1)->minutes();
        app(ProductService::class)->addPrice($kopi->fresh(), 2700, null, 'Ubah manual');
        $this->travel(1)->minutes();

        $this->cancelAll($log)
            ->assertSessionHas('success', '1 barang dibatalkan. Dilewati: KOPI: Harga barang ini sudah diubah lagi setelah perubahan massal.');

        $this->assertSame(16000, $gula->fresh()->currentPrice->sell_price);
        $this->assertSame(2700, $kopi->fresh()->currentPrice->sell_price);

        $this->get("/products/bulk-price/logs/{$log->id}")
            ->assertInertia(fn (Assert $page) => $page
                ->where('log.status', 'partially_cancelled')
                ->where('log.status_label', 'Sebagian dibatalkan'));
    }

    public function test_nothing_to_cancel_shows_error(): void
    {
        $kopi = $this->product('KOPI', 2000);
        $log = $this->bulk([$kopi->id]);

        $this->travel(1)->minutes();
        app(ProductService::class)->addPrice($kopi->fresh(), 2700, null, 'Ubah manual');

        $this->cancelAll($log)
            ->assertSessionHas('error', 'Tidak ada barang yang dibatalkan. Dilewati: KOPI: Harga barang ini sudah diubah lagi setelah perubahan massal.');
    }

    public function test_cancel_one_item(): void
    {
        $gula = $this->product('GULA', 16000);
        $kopi = $this->product('KOPI', 2000);
        $log = $this->bulk([$gula->id, $kopi->id]);
        $this->travel(1)->minutes();

        $this->cancelItem($log, $kopi)->assertSessionHas('success', 'Perubahan harga KOPI dibatalkan.');

        $this->assertSame(2000, $kopi->fresh()->currentPrice->sell_price);
        $this->assertSame(16500, $gula->fresh()->currentPrice->sell_price);

        // Dua kali: ditolak.
        $this->cancelItem($log, $kopi)->assertSessionHas('error', 'Perubahan harga barang ini sudah dibatalkan.');
        $this->assertSame(3, $kopi->prices()->count());
    }

    public function test_all_items_cancelled_marks_log_cancelled(): void
    {
        $gula = $this->product('GULA', 16000);
        $log = $this->bulk([$gula->id]);
        $this->travel(1)->minutes();
        $this->cancelAll($log);

        $this->get('/products/bulk-price/logs')
            ->assertInertia(fn (Assert $page) => $page
                ->where('logs.data.0.status', 'cancelled')
                ->where('logs.data.0.status_label', 'Dibatalkan'));

        $this->get("/products/bulk-price/logs/{$log->id}")
            ->assertInertia(fn (Assert $page) => $page
                ->where('items.0.cancel_note', 'Dikembalikan ke harga sebelum perubahan.')
                ->where('items.0.cancel_blocker', 'Perubahan harga barang ini sudah dibatalkan.'));
    }

    public function test_item_from_other_log_is_not_found(): void
    {
        $gula = $this->product('GULA', 16000);
        $kopi = $this->product('KOPI', 2000);
        $first = $this->bulk([$gula->id]);
        $second = $this->bulk([$kopi->id]);
        $item = BulkPriceChangeItem::where('bulk_price_change_id', $second->id)->sole();

        $this->post("/products/bulk-price/logs/{$first->id}/items/{$item->id}/cancel")->assertNotFound();
    }

    public function test_show_page_marks_cancellable_items(): void
    {
        $gula = $this->product('GULA', 16000);
        $log = $this->bulk([$gula->id]);

        $this->get("/products/bulk-price/logs/{$log->id}")
            ->assertInertia(fn (Assert $page) => $page
                ->where('items.0.cancel_blocker', null)
                ->where('items.0.cancelled_at', null));
    }
}
```

### 10. Tes e2e

Tambahkan di akhir `tests/e2e/harga-massal-lanjutan.spec.js`:

```js

test('harga massal: batalkan dari detail log (tugas 79)', async ({ page }) => {
    const suffix = Date.now();
    await newProduct(page, `Batal Satu ${suffix}`, '5000');
    await newProduct(page, `Batal Dua ${suffix}`, '6000');

    await page.goto(`/products/bulk-price?q=${suffix}`);
    await page.getByLabel(/Pilih semua \(2\)/).check();
    await page.getByLabel('Perubahan harga jual').fill('1000');
    await page.getByRole('button', { name: 'Lihat pratinjau' }).click();
    await page.getByRole('button', { name: 'Simpan perubahan harga (2 barang)' }).click();
    await page.waitForURL(/\/products$/);

    await page.goto('/products/bulk-price/logs');
    await page.locator('[data-bulk-price-log]').first().click();
    await expect(page.getByRole('heading', { name: /Log ubah harga massal #\d+/ })).toBeVisible();

    // Batalkan satu barang.
    const satu = page.locator('[data-log-item]').filter({ hasText: `BATAL SATU ${suffix}` });
    page.once('dialog', (dialog) => {
        expect(dialog.message()).toBe('Batalkan perubahan harga barang ini?');
        void dialog.accept();
    });
    await satu.getByRole('button', { name: 'Batalkan' }).click();
    await expect(page.getByText(`Perubahan harga BATAL SATU ${suffix} dibatalkan.`)).toBeVisible();
    await expect(satu.getByText('Dibatalkan', { exact: true })).toBeVisible();
    await expect(page.getByText('Sebagian dibatalkan')).toBeVisible();

    // Batalkan sisanya.
    page.once('dialog', (dialog) => void dialog.accept());
    await page.getByRole('button', { name: 'Batalkan semua (1 barang)' }).click();
    await expect(page.getByText('1 barang dibatalkan.')).toBeVisible();
    await expect(page.getByRole('button', { name: /Batalkan semua/ })).toHaveCount(0);

    await page.goto(`/products?q=${suffix}`);
    await expect(page.getByText('Rp5.000')).toBeVisible();
    await expect(page.getByText('Rp6.000')).toBeVisible();
});
```

## Kriteria selesai

- [ ] Pembatalan yang sudah berlaku menambah baris harga baru berisi harga lama; baris lama tidak berubah.
- [ ] Pembatalan yang belum berlaku menghapus baris `product_prices` dan `customer_prices` milik log dan mencatatnya di `sync_deletions`; `/sync/pull` mengirimnya di `deleted`.
- [ ] HP menghapus `productPrices`/`customerPrices` berkunci `s:<id>` dari `deleted`.
- [ ] Barang yang harganya sudah berubah lagi dilewati dengan alasan; harga pelanggan yang sudah berubah lagi tidak dikembalikan.
- [ ] "Batalkan semua" dan "Batalkan" per barang memakai konfirmasi dan menampilkan pesan sesuai bagian Tujuan.
- [ ] Status log "Dibatalkan" dan "Sebagian dibatalkan" tampil di daftar dan detail log.
- [ ] `ProductPrice` dan `CustomerPrice` tetap menolak `delete()` dan `update()`; tidak ada `DB::table('product_prices')->delete()` di luar `BulkPriceService`.
- [ ] `composer lint:check`, `composer types:check`, `npm run check`, `npm run typecheck`, `npm run test:unit`, `npm run build`, `php artisan test`, `npm run test:e2e` lulus.
