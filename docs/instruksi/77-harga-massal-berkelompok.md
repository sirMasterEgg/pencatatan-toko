# Tugas 77: Ubah Harga Massal Berkelompok

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, `00c-aturan-tampilan-tiga-layar.md`, `00d-aturan-empat-tampilan.md`, lalu `00e-aturan-harga-massal-lanjutan.md`
Prasyarat: tugas 01 sampai 76 selesai.

## Tujuan

Pemasok sering menaikkan harga dengan angka berbeda untuk jenis barang berbeda, misalnya semua minyak naik Rp1.000 dan semua gula naik Rp500. Setelah tugas ini, satu kali simpan bisa berisi beberapa kelompok:

```
┌ Kelompok 1 ──────────────────── [Hapus kelompok] ┐
│ [Cari nama atau kode]                             │
│ ☑ Pilih semua (3)            2 barang dipilih     │
│ ☐ Tampilkan hanya yang dipilih                    │
│ ☑ MINYAK 1L (pcs)                      Rp18.000   │
│ ☑ MINYAK 2L (pcs)                      Rp35.000   │
│ ☐ GULA 1KG (pcs)      Kelompok 2       Rp16.000   │  ← redup, tidak bisa dicentang
│ Arah perubahan [Naik]                             │
│ Perubahan harga jual [1.000]                      │
│ Perubahan harga modal [      ]                    │
└───────────────────────────────────────────────────┘
┌ Kelompok 2 ... ┐
[+ Tambah kelompok]
┌ Berlaku mulai [....]  ☑ Ubah juga harga pelanggan  [Lihat pratinjau] ┐
```

| Hal | Aturan |
|---|---|
| Jumlah kelompok | 1 sampai 10. Halaman dibuka dengan 1 kelompok. Tombol "+ Tambah kelompok" nonaktif setelah 10. Tombol "Hapus kelompok" hanya tampil jika ada lebih dari 1 kelompok |
| Isi tiap kelompok | Kolom cari, "Pilih semua", jumlah dipilih, "Tampilkan hanya yang dipilih", daftar barang, arah, perubahan harga jual, perubahan harga modal. Aturan tugas 31 dan 76 berlaku per kelompok |
| Barang di kelompok lain | Tampil redup dengan tulisan "Kelompok N", tidak bisa dicentang, dan tidak ikut "Pilih semua" |
| Isian bersama | "Berlaku mulai" dan "Ubah juga harga pelanggan" satu untuk semua kelompok |
| Satu barang di dua kelompok | Ditolak server: "NAMA dipilih di lebih dari satu kelompok." |
| Pratinjau | Per kelompok: judul "Kelompok N", ringkasan ("Harga jual naik Rp1.000. Harga modal tetap."), lalu barangnya. Tombol simpan menyebut jumlah semua barang |
| Simpan | Semua kelompok dalam satu `DB::transaction`. Satu harga di bawah Rp0 menolak seluruhnya (aturan bisnis 15) |
| Pesan sukses | Tidak berubah: "Harga N barang berhasil diubah." atau "Harga N barang akan berubah mulai ..." |

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 19, isian form | `product_ids[]`, `direction`, `sell_amount`, `cost_amount` di tingkat atas | Di dalam `groups[i]`. `effective_from` dan `include_customer_prices` tetap di tingkat atas |
| 19, `BulkPriceService` | `preview($productIds, $sellChange, $costChange, ...)` | `preview($groups, $effectiveFrom, $includeCustomerPrices)`. Tiap baris hasil punya `group` (1, 2, ...), `sell_change`, `cost_change` |
| 31, kolom cari | Satu, di luar form | Satu per kelompok, di dalam kartu kelompok. Enter di kolom cari tidak mengirim form |
| 47, props pratinjau | `sellChange`, `costChange` | `groups` (ringkasan per kelompok). `rows[].group` ditambah |
| 64, tata letak | Daftar di kiri, isian menempel di kanan | Di dalam tiap kartu kelompok: daftar di kiri, isian di kanan (tablet dan laptop). Isian bersama di bawah semua kelompok |

### Tes lama yang diubah

Bentuk kiriman form berubah, jadi tes berikut memang diubah (dan hanya bagian yang disebut di langkah 5):

- `tests/Feature/BulkPriceTest.php`: helper `form()`, `test_checked_products_survive_validation_error`, `test_preview_shows_old_and_new_prices_without_saving`, `test_preview_requires_products_and_amount`, dan dua tes dari tugas 76 (`test_both_amounts_empty_is_rejected`, `test_preview_with_only_cost_change`).
- `tests/Feature/BulkPricePageTest.php`: `test_input_from_preview_can_be_sent_to_store_as_is` dan `test_preview_shows_future_effective_date`.
- `tests/Feature/LimitsAndServerErrorTest.php`: isi kiriman ke `/products/bulk-price` saja.

Tes e2e `harga-massal.spec.js` dan `harga-massal-centang.spec.js` **tidak** diubah: dengan satu kelompok, label dan teksnya tetap sama.

## Yang diubah

- `app/Services/BulkPriceService.php`
- `app/Http/Controllers/BulkPriceController.php`
- `resources/js/pages/products/bulk-price.tsx`
- `resources/js/pages/products/bulk-price-preview.tsx`
- `tests/Feature/BulkPriceTest.php`, `tests/Feature/BulkPricePageTest.php`, `tests/Feature/LimitsAndServerErrorTest.php`
- `tests/e2e/harga-massal-lanjutan.spec.js`

## Langkah

### 1. Layanan

Di `app/Services/BulkPriceService.php`, ganti method `preview()` dan `apply()` (beserta docblock-nya) dengan kode di bawah. Method `assertValid()`, `note()`, `notInPast()`, dan `priceAt()` tidak berubah. Tambahkan dua method private baru `rowsFor()` dan `assertDistinct()` tepat sebelum `note()`.

```php
    /**
     * Hitung harga lama dan baru untuk setiap kelompok, tanpa menyimpan apa pun (tugas 77).
     * Barang yang tidak aktif, belum punya harga, atau harganya tidak berubah dilewati.
     * sell_change null berarti harga jual tetap dan harga pelanggan tidak ikut berubah (tugas 76).
     *
     * @param  array<int, array{product_ids: array<int>, sell_change: ?int, cost_change: ?int}>  $groups
     * @return array<int, array{group: int, sell_change: ?int, cost_change: ?int, product: Product, old_sell: int, new_sell: int, old_cost: ?int, new_cost: ?int, customer_prices: array<int, array{old: int, new: int}>}>
     */
    public function preview(array $groups, CarbonInterface $effectiveFrom, bool $includeCustomerPrices): array
    {
        $this->assertDistinct($groups);
        $effectiveFrom = $this->notInPast($effectiveFrom);
        $rows = [];

        foreach (array_values($groups) as $index => $group) {
            $rows = [...$rows, ...$this->rowsFor($index + 1, $group, $effectiveFrom, $includeCustomerPrices)];
        }

        return $rows;
    }
```

```php
    /**
     * Simpan perubahan harga semua kelompok sekaligus. Mengembalikan jumlah barang yang harganya diubah.
     *
     * @param  array<int, array{product_ids: array<int>, sell_change: ?int, cost_change: ?int}>  $groups
     */
    public function apply(array $groups, CarbonInterface $effectiveFrom, bool $includeCustomerPrices): int
    {
        $effectiveFrom = $this->notInPast($effectiveFrom);
        $rows = $this->preview($groups, $effectiveFrom, $includeCustomerPrices);
        $this->assertValid($rows);

        DB::transaction(function () use ($rows, $effectiveFrom) {
            foreach ($rows as $row) {
                $note = $this->note($row['sell_change'], $row['cost_change']);
                $this->products->addPrice($row['product'], $row['new_sell'], $row['new_cost'], $note, null, $effectiveFrom);

                foreach ($row['customer_prices'] as $customerId => $price) {
                    $this->customerPrices->set($customerId, $row['product']->id, $price['new'], $note, null, $effectiveFrom);
                }
            }
        });

        return count($rows);
    }
```

```php
    /**
     * Baris pratinjau untuk satu kelompok, urut nama barang.
     *
     * @param  array{product_ids: array<int>, sell_change: ?int, cost_change: ?int}  $group
     * @return array<int, array{group: int, sell_change: ?int, cost_change: ?int, product: Product, old_sell: int, new_sell: int, old_cost: ?int, new_cost: ?int, customer_prices: array<int, array{old: int, new: int}>}>
     */
    private function rowsFor(int $number, array $group, CarbonInterface $effectiveFrom, bool $includeCustomerPrices): array
    {
        $sellChange = $group['sell_change'];
        $costChange = $group['cost_change'];
        $rows = [];

        $products = Product::selectable()->whereKey($group['product_ids'])->orderBy('name')->get();

        foreach ($products as $product) {
            $base = $this->priceAt($product, $effectiveFrom);

            if ($base === null) {
                continue;
            }

            $newSell = $sellChange === null ? $base->sell_price : $base->sell_price + $sellChange;
            $newCost = $base->cost_price === null || $costChange === null ? $base->cost_price : $base->cost_price + $costChange;

            if ($newSell === $base->sell_price && $newCost === $base->cost_price) {
                continue;
            }

            $customerPrices = [];
            if ($includeCustomerPrices && $sellChange !== null) {
                foreach ($this->customerPrices->activeForProduct($product->id, $effectiveFrom) as $customerId => $price) {
                    $customerPrices[$customerId] = ['old' => $price, 'new' => $price + $sellChange];
                }
            }

            $rows[] = [
                'group' => $number,
                'sell_change' => $sellChange,
                'cost_change' => $costChange,
                'product' => $product,
                'old_sell' => $base->sell_price,
                'new_sell' => $newSell,
                'old_cost' => $base->cost_price,
                'new_cost' => $newCost,
                'customer_prices' => $customerPrices,
            ];
        }

        return $rows;
    }

    /**
     * Satu barang hanya boleh ada di satu kelompok (tugas 77).
     *
     * @param  array<int, array{product_ids: array<int>, sell_change: ?int, cost_change: ?int}>  $groups
     */
    private function assertDistinct(array $groups): void
    {
        $ids = array_merge(...array_map(fn (array $group) => $group['product_ids'], array_values($groups)));
        $duplicates = array_keys(array_filter(array_count_values($ids), fn (int $count) => $count > 1));

        if ($duplicates === []) {
            return;
        }

        $names = Product::whereKey($duplicates)->orderBy('name')->pluck('name');

        throw ValidationException::withMessages([
            'product_ids' => $names->map(fn (string $name) => "{$name} dipilih di lebih dari satu kelompok.")->all(),
        ]);
    }
```

### 2. Controller

Ganti seluruh isi `app/Http/Controllers/BulkPriceController.php` dengan:

```php
<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Services\BulkPriceService;
use App\Support\Parse;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class BulkPriceController extends Controller
{
    public const MAX_GROUPS = 10;

    public function __construct(private BulkPriceService $bulk) {}

    /**
     * Semua barang yang punya harga dimuat sekaligus. Pencarian menyaring daftar di browser
     * (resources/js/pages/products/bulk-price.tsx), jadi centang tidak hilang saat mencari. ?q= hanya mengisi kolom cari kelompok 1.
     */
    public function create(Request $request): Response
    {
        $products = Product::selectable()->with('currentPrice')->has('currentPrice')->orderBy('name')->get();

        return Inertia::render('products/bulk-price', [
            'products' => $products->map(fn (Product $product) => [
                'id' => $product->id,
                'name' => $product->name,
                'unit' => $product->unit,
                'sell_price' => $product->currentPrice->sell_price,
                // Teks yang dicocokkan kolom cari di browser: nama dan kode, huruf kecil (tugas 31).
                'filter_text' => mb_strtolower(trim($product->name.' '.$product->code)),
            ])->all(),
            'q' => trim((string) $request->query('q', '')),
            'now' => now()->format('Y-m-d\TH:i'),
            'maxGroups' => self::MAX_GROUPS,
        ]);
    }

    public function preview(Request $request): Response
    {
        $input = $this->validated($request);
        $rows = $this->bulk->preview(...$input);

        if ($rows === []) {
            throw ValidationException::withMessages(['product_ids' => 'Tidak ada harga barang terpilih yang berubah.']);
        }

        $this->bulk->assertValid($rows);

        $effectiveFrom = $input['effectiveFrom']->isPast() ? now() : $input['effectiveFrom'];

        return Inertia::render('products/bulk-price-preview', [
            'rows' => collect($rows)->map(fn (array $row) => [
                'group' => $row['group'],
                'product_id' => $row['product']->id,
                'name' => $row['product']->name,
                'unit' => $row['product']->unit,
                'old_sell' => $row['old_sell'],
                'new_sell' => $row['new_sell'],
                'old_cost' => $row['old_cost'],
                'new_cost' => $row['new_cost'],
                'customer_price_count' => count($row['customer_prices']),
            ])->values()->all(),
            // Ringkasan per kelompok untuk judul di pratinjau (tugas 77).
            'groups' => collect($input['groups'])->values()->map(fn (array $group, int $index) => [
                'number' => $index + 1,
                'sell_change' => $group['sell_change'],
                'cost_change' => $group['cost_change'],
                'count' => collect($rows)->where('group', $index + 1)->count(),
            ])->all(),
            // Isian form untuk dikirim ulang saat "Simpan perubahan harga".
            'input' => [
                'groups' => collect((array) $request->input('groups'))->values()->map(fn (array $group) => [
                    'product_ids' => array_map('intval', $group['product_ids']),
                    'direction' => $group['direction'],
                    'sell_amount' => (string) ($group['sell_amount'] ?? ''),
                    'cost_amount' => (string) ($group['cost_amount'] ?? ''),
                ])->all(),
                'effective_from' => $request->input('effective_from'),
                'include_customer_prices' => $input['includeCustomerPrices'],
            ],
            'effectiveFrom' => $effectiveFrom->format('d/m/Y H:i'),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $input = $this->validated($request);
        $count = $this->bulk->apply(...$input);

        if ($count === 0) {
            throw ValidationException::withMessages(['product_ids' => 'Tidak ada harga barang terpilih yang berubah.']);
        }

        $message = $input['effectiveFrom']->isFuture()
            ? "Harga {$count} barang akan berubah mulai {$input['effectiveFrom']->format('d/m/Y H:i')}."
            : "Harga {$count} barang berhasil diubah.";

        return redirect()->route('products.index')->with('success', $message);
    }

    /**
     * @return array{groups: array<int, array{product_ids: array<int>, sell_change: ?int, cost_change: ?int}>, effectiveFrom: Carbon, includeCustomerPrices: bool}
     */
    private function validated(Request $request): array
    {
        // Rapikan titik ribuan di setiap kelompok sebelum divalidasi.
        $groups = collect((array) $request->input('groups', []))->map(fn ($group) => is_array($group) ? array_merge($group, [
            'sell_amount' => Parse::rupiah($group['sell_amount'] ?? null),
            'cost_amount' => Parse::rupiah($group['cost_amount'] ?? null),
        ]) : $group)->all();
        $request->merge(['groups' => $groups]);

        $max = config('shop.max_price');

        $data = $request->validate([
            'groups' => ['required', 'array', 'min:1', 'max:'.self::MAX_GROUPS],
            'groups.*.product_ids' => ['required', 'array', 'min:1'],
            'groups.*.product_ids.*' => ['integer', 'exists:products,id'],
            'groups.*.direction' => ['required', 'in:up,down'],
            // Harga jual boleh kosong jika harga modal diisi (tugas 76).
            'groups.*.sell_amount' => ['nullable', 'required_without:groups.*.cost_amount', 'integer', 'min:1', 'max:'.$max],
            'groups.*.cost_amount' => ['nullable', 'integer', 'min:1', 'max:'.$max],
            'effective_from' => ['required', 'date'],
            'include_customer_prices' => ['boolean'],
        ], [
            'groups.required' => 'Tambahkan minimal satu kelompok.',
            'groups.max' => 'Paling banyak '.self::MAX_GROUPS.' kelompok.',
            'groups.*.product_ids.required' => 'Pilih minimal satu barang.',
            'groups.*.sell_amount.required_without' => 'Isi perubahan harga jual atau perubahan harga modal.',
        ], [
            'groups.*.direction' => 'arah perubahan',
            'groups.*.sell_amount' => 'perubahan harga jual',
            'groups.*.cost_amount' => 'perubahan harga modal',
            'effective_from' => 'berlaku mulai',
        ]);

        return [
            'groups' => array_map(function (array $group) {
                $sign = $group['direction'] === 'down' ? -1 : 1;

                return [
                    'product_ids' => array_map('intval', $group['product_ids']),
                    'sell_change' => isset($group['sell_amount']) ? $sign * (int) $group['sell_amount'] : null,
                    'cost_change' => isset($group['cost_amount']) ? $sign * (int) $group['cost_amount'] : null,
                ];
            }, array_values($data['groups'])),
            'effectiveFrom' => Carbon::parse($data['effective_from']),
            'includeCustomerPrices' => (bool) ($data['include_customer_prices'] ?? false),
        ];
    }
}
```

Catatan: `required_without:groups.*.cost_amount` memakai kelompok yang sama, karena Laravel mengganti `*` di parameter aturan dengan indeks yang sedang divalidasi.

### 3. Halaman pilih barang

Ganti seluruh isi `resources/js/pages/products/bulk-price.tsx` dengan:

```tsx
import { Head, useForm, usePage } from '@inertiajs/react';
import { useRef, useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Field } from '@/components/field';
import { RupiahInput } from '@/components/rupiah-input';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { rupiah } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { SharedProps } from '@/types';

type BulkPriceProduct = { id: number; name: string; unit: string; sell_price: number; filter_text: string };
type GroupData = { product_ids: number[]; direction: string; sell_amount: string; cost_amount: string };

const words = (text: string) => text.toLowerCase().split(/\s+/).filter(Boolean);
const emptyGroup = (): GroupData => ({ product_ids: [], direction: 'up', sell_amount: '', cost_amount: '' });

// Satu kelompok: kolom cari, daftar barang, arah, dan angka perubahan (tugas 77).
// Pencarian menyaring daftar di browser, jadi centang tidak hilang (tugas 31). "Pilih semua" hanya untuk barang yang tampil
// dan belum dipilih di kelompok lain.
function GroupCard({
    index,
    group,
    products,
    owner,
    initialSearch,
    errors,
    canRemove,
    onChange,
    onRemove,
}: {
    index: number;
    group: GroupData;
    products: BulkPriceProduct[];
    owner: Map<number, number>;
    initialSearch: string;
    errors: Record<string, string>;
    canRemove: boolean;
    onChange: (changes: Partial<GroupData>) => void;
    onRemove: () => void;
}) {
    const [search, setSearch] = useState(initialSearch);
    const [onlySelected, setOnlySelected] = useState(false);
    const number = index + 1;
    const id = (name: string) => `group-${number}-${name}`;
    const error = (name: string) => errors[`groups.${index}.${name}`];

    const selected = new Set(group.product_ids);
    const takenBy = (productId: number) => {
        const other = owner.get(productId);

        return other === undefined || other === index ? null : other + 1;
    };
    const terms = words(search);
    const visible = products.filter(
        (product) =>
            terms.every((term) => product.filter_text.includes(term)) && (!onlySelected || selected.has(product.id)),
    );
    const visibleIds = visible.map((product) => product.id);
    const selectableIds = visibleIds.filter((productId) => takenBy(productId) === null);
    const checkedVisible = selectableIds.filter((productId) => selected.has(productId)).length;
    const allVisibleChecked = selectableIds.length > 0 && checkedVisible === selectableIds.length;

    function toggle(productId: number) {
        onChange({
            product_ids: selected.has(productId)
                ? group.product_ids.filter((x) => x !== productId)
                : [...group.product_ids, productId],
        });
    }

    function toggleVisible() {
        const others = group.product_ids.filter((productId) => !selectableIds.includes(productId));
        onChange({ product_ids: allVisibleChecked ? others : [...others, ...selectableIds] });
    }

    return (
        <Card className="mb-3" data-group={number}>
            <CardContent>
                <div className="mb-3 flex items-center justify-between gap-2">
                    <h2 className="font-semibold">Kelompok {number}</h2>
                    {canRemove && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="text-destructive"
                            onClick={onRemove}
                        >
                            Hapus kelompok
                        </Button>
                    )}
                </div>
                {error('product_ids') && (
                    <Alert variant="destructive" className="mb-3">
                        {error('product_ids')}
                    </Alert>
                )}

                {/* Tablet dan laptop: daftar barang di kiri, isian perubahan di kanan. */}
                <div className="md:grid md:grid-cols-[minmax(0,1fr)_16rem] md:items-start md:gap-x-4 xl:grid-cols-[minmax(0,1fr)_19rem] xl:gap-x-6">
                    <div className="mb-3">
                        <Input
                            type="search"
                            className="mb-3"
                            placeholder="Cari nama atau kode"
                            aria-label="Cari"
                            autoComplete="off"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            // Enter di kolom cari tidak mengirim form pratinjau.
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') e.preventDefault();
                            }}
                        />
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <Checkbox
                                    id={id('check-all')}
                                    checked={allVisibleChecked}
                                    ref={(el) => {
                                        if (el) el.indeterminate = checkedVisible > 0 && !allVisibleChecked;
                                    }}
                                    onChange={toggleVisible}
                                />
                                <Label htmlFor={id('check-all')} className="font-semibold">
                                    Pilih semua ({selectableIds.length})
                                </Label>
                            </div>
                            <Badge data-selected-count>{selected.size} barang dipilih</Badge>
                        </div>
                        <div className="mb-2 flex items-center gap-2">
                            <Checkbox
                                id={id('only-selected')}
                                role="switch"
                                checked={onlySelected}
                                onChange={(e) => setOnlySelected(e.target.checked)}
                            />
                            <Label htmlFor={id('only-selected')}>Tampilkan hanya yang dipilih</Label>
                        </div>
                        <div className="max-h-[60vh] divide-y overflow-y-auto rounded-md border">
                            {products.map((product) => {
                                const other = takenBy(product.id);

                                return (
                                    <label
                                        key={product.id}
                                        className={cn(
                                            'flex items-start gap-2 p-2',
                                            !visibleIds.includes(product.id) && 'hidden',
                                            other !== null && 'opacity-50',
                                        )}
                                    >
                                        <Checkbox
                                            className="mt-1"
                                            name="product_ids[]"
                                            value={product.id}
                                            checked={selected.has(product.id)}
                                            disabled={other !== null}
                                            onChange={() => toggle(product.id)}
                                        />
                                        <span className="flex-1">
                                            <span className="font-semibold">{product.name}</span>{' '}
                                            <small className="text-muted-foreground">({product.unit})</small>
                                            {other !== null && (
                                                <small className="ml-1 text-muted-foreground">Kelompok {other}</small>
                                            )}
                                        </span>
                                        <span>{rupiah(product.sell_price)}</span>
                                    </label>
                                );
                            })}
                        </div>
                        {visible.length === 0 && (
                            <p className="mt-2 text-muted-foreground">Tidak ada barang yang cocok.</p>
                        )}
                    </div>

                    <div className="grid gap-3">
                        <Field id={id('direction')} label="Arah perubahan" error={error('direction')}>
                            <NativeSelect
                                id={id('direction')}
                                value={group.direction}
                                onChange={(e) => onChange({ direction: e.target.value })}
                            >
                                <option value="up">Naik</option>
                                <option value="down">Turun</option>
                            </NativeSelect>
                        </Field>
                        <Field
                            id={id('sell_amount')}
                            label="Perubahan harga jual"
                            error={error('sell_amount')}
                            hint="Kosongkan jika harga jual tetap."
                        >
                            <RupiahInput
                                id={id('sell_amount')}
                                value={group.sell_amount}
                                onValueChange={(value) => onChange({ sell_amount: value })}
                                aria-invalid={!!error('sell_amount')}
                            />
                        </Field>
                        <Field
                            id={id('cost_amount')}
                            label="Perubahan harga modal"
                            error={error('cost_amount')}
                            hint="Kosongkan jika harga modal tetap."
                        >
                            <RupiahInput
                                id={id('cost_amount')}
                                value={group.cost_amount}
                                onValueChange={(value) => onChange({ cost_amount: value })}
                            />
                        </Field>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

// Ubah harga massal: pilih barang per kelompok (tugas 19, 31, 76, 77; React sejak tugas 47).
export default function BulkPrice({
    products,
    q,
    now,
    maxGroups,
}: {
    products: BulkPriceProduct[];
    q: string;
    now: string;
    maxGroups: number;
}) {
    const { errors } = usePage<SharedProps>().props;
    const form = useForm({
        groups: [emptyGroup()],
        effective_from: now,
        include_customer_prices: true,
    });
    // Kunci tetap per kartu, agar isi kolom cari tidak pindah ke kartu lain saat satu kelompok dihapus.
    const nextKey = useRef(2);
    const [keys, setKeys] = useState([1]);

    // Barang mana dipilih di kelompok mana (indeks mulai 0).
    const owner = new Map<number, number>();
    form.data.groups.forEach((group, index) => group.product_ids.forEach((productId) => owner.set(productId, index)));

    function updateGroup(index: number, changes: Partial<GroupData>) {
        form.setData(
            'groups',
            form.data.groups.map((group, i) => (i === index ? { ...group, ...changes } : group)),
        );
    }

    function addGroup() {
        form.setData('groups', [...form.data.groups, emptyGroup()]);
        setKeys([...keys, nextKey.current++]);
    }

    function removeGroup(index: number) {
        form.setData(
            'groups',
            form.data.groups.filter((_, i) => i !== index),
        );
        setKeys(keys.filter((_, i) => i !== index));
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post('/products/bulk-price/preview');
    }

    const pageErrors = Object.entries(errors)
        .filter(([key]) => key === 'groups' || key === 'product_ids' || key.startsWith('product_ids.'))
        .map(([, message]) => message);

    return (
        <AppLayout>
            <Head title="Ubah harga massal" />
            <h1 className="mb-3 text-2xl font-semibold">Ubah harga massal</h1>

            {pageErrors.length > 0 && (
                <Alert variant="destructive" className="mb-3">
                    {pageErrors.map((message) => (
                        <div key={message}>{message}</div>
                    ))}
                </Alert>
            )}

            {products.length === 0 ? (
                <p className="text-muted-foreground">Belum ada barang yang punya harga.</p>
            ) : (
                <form onSubmit={submit}>
                    {form.data.groups.map((group, index) => (
                        <GroupCard
                            key={keys[index]}
                            index={index}
                            group={group}
                            products={products}
                            owner={owner}
                            initialSearch={keys[index] === 1 ? q : ''}
                            errors={errors}
                            canRemove={form.data.groups.length > 1}
                            onChange={(changes) => updateGroup(index, changes)}
                            onRemove={() => removeGroup(index)}
                        />
                    ))}

                    <Button
                        type="button"
                        variant="outline"
                        className="mb-3 w-full md:w-auto"
                        onClick={addGroup}
                        disabled={form.data.groups.length >= maxGroups}
                    >
                        + Tambah kelompok
                    </Button>

                    <Card className="mb-3">
                        <CardContent className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
                            <Field id="effective_from" label="Berlaku mulai" error={form.errors.effective_from}>
                                <Input
                                    id="effective_from"
                                    type="datetime-local"
                                    value={form.data.effective_from}
                                    onChange={(e) => form.setData('effective_from', e.target.value)}
                                    required
                                />
                            </Field>
                            <div className="flex items-center gap-2 md:h-9">
                                <Checkbox
                                    id="include_customer_prices"
                                    checked={form.data.include_customer_prices}
                                    onChange={(e) => form.setData('include_customer_prices', e.target.checked)}
                                />
                                <Label htmlFor="include_customer_prices">Ubah juga harga pelanggan</Label>
                            </div>
                            <Button type="submit" disabled={form.processing} className="md:col-span-2">
                                Lihat pratinjau
                            </Button>
                        </CardContent>
                    </Card>
                </form>
            )}
        </AppLayout>
    );
}
```

### 4. Halaman pratinjau

Ganti seluruh isi `resources/js/pages/products/bulk-price-preview.tsx` dengan:

```tsx
import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { rupiah } from '@/lib/format';

type Row = {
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

type Group = { number: number; sell_change: number | null; cost_change: number | null; count: number };

type Input = {
    groups: { product_ids: number[]; direction: string; sell_amount: string; cost_amount: string }[];
    effective_from: string;
    include_customer_prices: boolean;
};

const change = (amount: number) => `${amount >= 0 ? 'naik' : 'turun'} ${rupiah(Math.abs(amount))}`;

const summary = (group: Group) =>
    `${group.sell_change === null ? 'Harga jual tetap.' : `Harga jual ${change(group.sell_change)}.`} ` +
    `${group.cost_change === null ? 'Harga modal tetap.' : `Harga modal ${change(group.cost_change)}.`}`;

// Pratinjau ubah harga massal per kelompok (tugas 19, 76, 77; React sejak tugas 47).
// Belum ada yang tersimpan sampai tombol Simpan ditekan.
export default function BulkPricePreview({
    rows,
    groups,
    input,
    effectiveFrom,
}: {
    rows: Row[];
    groups: Group[];
    input: Input;
    effectiveFrom: string;
}) {
    const [saving, setSaving] = useState(false);

    function save() {
        router.post('/products/bulk-price', input, {
            onStart: () => setSaving(true),
            onFinish: () => setSaving(false),
        });
    }

    return (
        <AppLayout>
            <Head title="Pratinjau perubahan harga" />
            <h1 className="mb-3 text-2xl font-semibold">Pratinjau perubahan harga</h1>

            <Alert className="mb-3">Berlaku mulai {effectiveFrom}.</Alert>

            {groups.map((group) => (
                <section key={group.number} className="mb-3" data-preview-group={group.number}>
                    <h2 className="font-semibold">
                        Kelompok {group.number} <small className="font-normal">({group.count} barang)</small>
                    </h2>
                    <p className="mb-2 text-sm text-muted-foreground">{summary(group)}</p>
                    {group.count === 0 ? (
                        <p className="text-muted-foreground">Tidak ada harga yang berubah di kelompok ini.</p>
                    ) : (
                        <ul className="divide-y rounded-xl border bg-card">
                            {rows
                                .filter((row) => row.group === group.number)
                                .map((row) => (
                                    <li key={row.product_id} className="p-3">
                                        <div className="font-semibold">
                                            {row.name}{' '}
                                            <small className="font-normal text-muted-foreground">({row.unit})</small>
                                        </div>
                                        <div>
                                            Harga jual: {rupiah(row.old_sell)} → <strong>{rupiah(row.new_sell)}</strong>
                                        </div>
                                        {row.old_cost !== null && (
                                            <div className="text-sm text-muted-foreground">
                                                Harga modal: {rupiah(row.old_cost)} → {rupiah(row.new_cost)}
                                            </div>
                                        )}
                                        {row.customer_price_count > 0 && (
                                            <div className="text-sm text-muted-foreground">
                                                Harga pelanggan ikut berubah: {row.customer_price_count} pelanggan
                                            </div>
                                        )}
                                    </li>
                                ))}
                        </ul>
                    )}
                </section>
            ))}

            <div className="grid gap-2">
                <Button type="button" onClick={save} disabled={saving}>
                    Simpan perubahan harga ({rows.length} barang)
                </Button>
                <Button asChild variant="outline">
                    <Link href="/products/bulk-price">Batal</Link>
                </Button>
            </div>
        </AppLayout>
    );
}
```

### 5. Tes PHPUnit lama yang diubah

`tests/Feature/BulkPriceTest.php`:

Ganti helper `form()`:

```php
    private function form(array $productIds, array $extra = []): array
    {
        return array_merge([
            'product_ids' => $productIds,
            'direction' => 'up',
            'sell_amount' => '500',
            'cost_amount' => '',
            'effective_from' => now()->format('Y-m-d\TH:i'),
            'include_customer_prices' => '1',
        ], $extra);
    }
```

menjadi:

```php
    /**
     * Isian form dengan satu kelompok (tugas 77). Kunci di $extra yang milik kelompok masuk ke groups[0].
     */
    private function form(array $productIds, array $extra = []): array
    {
        $group = ['product_ids' => $productIds, 'direction' => 'up', 'sell_amount' => '500', 'cost_amount' => ''];
        $shared = ['effective_from' => now()->format('Y-m-d\TH:i'), 'include_customer_prices' => '1'];

        foreach ($extra as $key => $value) {
            if (array_key_exists($key, $group)) {
                $group[$key] = $value;
            } else {
                $shared[$key] = $value;
            }
        }

        return ['groups' => [$group]] + $shared;
    }
```

Di `test_checked_products_survive_validation_error`, ganti `->assertSessionHasErrors('sell_amount');` menjadi `->assertSessionHasErrors('groups.0.sell_amount');`.

Di `test_preview_requires_products_and_amount`, ganti `->assertSessionHasErrors(['product_ids', 'sell_amount']);` menjadi `->assertSessionHasErrors(['groups.0.product_ids', 'groups.0.sell_amount']);`.

Di `test_preview_shows_old_and_new_prices_without_saving`, ganti:

```php
                ->component('products/bulk-price-preview')
                ->where('sellChange', 1500)
                ->where('costChange', 1000)
                ->has('rows', 2)
```

menjadi:

```php
                ->component('products/bulk-price-preview')
                ->where('groups.0.sell_change', 1500)
                ->where('groups.0.cost_change', 1000)
                ->where('groups.0.count', 2)
                ->has('rows', 2)
                ->where('rows.0.group', 1)
```

dan ganti:

```php
                ->where('input.product_ids', [$gula->id, $kopi->id])
                ->where('input.sell_amount', '1500')
```

menjadi:

```php
                ->where('input.groups.0.product_ids', [$gula->id, $kopi->id])
                ->where('input.groups.0.sell_amount', '1500')
```

Di `test_both_amounts_empty_is_rejected` (tugas 76), ganti `['sell_amount' => 'Isi perubahan harga jual atau perubahan harga modal.']` menjadi `['groups.0.sell_amount' => 'Isi perubahan harga jual atau perubahan harga modal.']`.

Di `test_preview_with_only_cost_change` (tugas 76), ganti:

```php
                ->where('sellChange', null)
                ->where('costChange', 1000)
```

menjadi:

```php
                ->where('groups.0.sell_change', null)
                ->where('groups.0.cost_change', 1000)
```

dan ganti `->where('input.sell_amount', ''));` menjadi `->where('input.groups.0.sell_amount', ''));`.

`tests/Feature/BulkPricePageTest.php`:

Di `test_input_from_preview_can_be_sent_to_store_as_is`, ganti:

```php
        $input = $this->post('/products/bulk-price/preview', [
            'product_ids' => [(string) $gula->id],
            'direction' => 'down',
            'sell_amount' => '2.000',
            'cost_amount' => '',
            'effective_from' => now()->format('Y-m-d\TH:i'),
            'include_customer_prices' => false,
        ])->assertOk()->inertiaProps('input');

        $this->assertSame('', $input['cost_amount']);
```

menjadi:

```php
        $input = $this->post('/products/bulk-price/preview', [
            'groups' => [[
                'product_ids' => [(string) $gula->id],
                'direction' => 'down',
                'sell_amount' => '2.000',
                'cost_amount' => '',
            ]],
            'effective_from' => now()->format('Y-m-d\TH:i'),
            'include_customer_prices' => false,
        ])->assertOk()->inertiaProps('input');

        $this->assertSame('', $input['groups'][0]['cost_amount']);
        $this->assertSame([$gula->id], $input['groups'][0]['product_ids']);
```

Di `test_preview_shows_future_effective_date`, ganti:

```php
        $this->post('/products/bulk-price/preview', [
            'product_ids' => [$gula->id],
            'direction' => 'up',
            'sell_amount' => '500',
            'effective_from' => $future->format('Y-m-d\TH:i'),
```

menjadi:

```php
        $this->post('/products/bulk-price/preview', [
            'groups' => [['product_ids' => [$gula->id], 'direction' => 'up', 'sell_amount' => '500']],
            'effective_from' => $future->format('Y-m-d\TH:i'),
```

`tests/Feature/LimitsAndServerErrorTest.php`, ganti:

```php
        $this->post('/products/bulk-price', [
            'product_ids' => [$this->gula->id],
            'direction' => 'up',
            'sell_amount' => '999.999.999',
            'effective_from' => now()->format('Y-m-d\TH:i'),
```

menjadi:

```php
        $this->post('/products/bulk-price', [
            'groups' => [['product_ids' => [$this->gula->id], 'direction' => 'up', 'sell_amount' => '999.999.999']],
            'effective_from' => now()->format('Y-m-d\TH:i'),
```

### 6. Tes PHPUnit baru

Tambahkan di `tests/Feature/BulkPriceTest.php`, tepat sebelum `}` penutup kelas:

```php

    // --- Kelompok (tugas 77)

    private function group(array $productIds, string $sell, string $cost = '', string $direction = 'up'): array
    {
        return ['product_ids' => $productIds, 'direction' => $direction, 'sell_amount' => $sell, 'cost_amount' => $cost];
    }

    public function test_create_page_sends_max_groups(): void
    {
        $this->get('/products/bulk-price')->assertInertia(fn (Assert $page) => $page->where('maxGroups', 10));
    }

    public function test_preview_with_two_groups(): void
    {
        $minyak = $this->product('MINYAK', 18000);
        $gula = $this->product('GULA', 16000, 14000);

        $this->post('/products/bulk-price/preview', [
            'groups' => [$this->group([$minyak->id], '1.000'), $this->group([$gula->id], '', '200', 'down')],
            'effective_from' => now()->format('Y-m-d\TH:i'),
            'include_customer_prices' => '1',
        ])
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('groups', 2)
                ->where('groups.0.sell_change', 1000)
                ->where('groups.1.sell_change', null)
                ->where('groups.1.cost_change', -200)
                ->has('rows', 2)
                ->where('rows.0.group', 1)
                ->where('rows.0.new_sell', 19000)
                ->where('rows.1.group', 2)
                ->where('rows.1.new_sell', 16000)
                ->where('rows.1.new_cost', 13800)
                ->has('input.groups', 2));

        $this->assertSame(2, ProductPrice::count());
    }

    public function test_store_with_two_groups(): void
    {
        $minyak = $this->product('MINYAK', 18000);
        $gula = $this->product('GULA', 16000, 14000);

        $this->post('/products/bulk-price', [
            'groups' => [$this->group([$minyak->id], '1.000'), $this->group([$gula->id], '', '200', 'down')],
            'effective_from' => now()->format('Y-m-d\TH:i'),
            'include_customer_prices' => '1',
        ])->assertSessionHas('success', 'Harga 2 barang berhasil diubah.');

        $this->assertSame(19000, $minyak->fresh()->currentPrice->sell_price);
        $this->assertSame('Perubahan harga massal +Rp1.000', $minyak->fresh()->currentPrice->note);
        $this->assertSame(13800, $gula->fresh()->currentPrice->cost_price);
        $this->assertSame('Perubahan harga massal modal -Rp200', $gula->fresh()->currentPrice->note);
    }

    public function test_product_in_two_groups_is_rejected(): void
    {
        $gula = $this->product('GULA', 16000);

        $this->post('/products/bulk-price', [
            'groups' => [$this->group([$gula->id], '500'), $this->group([$gula->id], '1.000')],
            'effective_from' => now()->format('Y-m-d\TH:i'),
        ])->assertSessionHasErrors(['product_ids' => 'GULA dipilih di lebih dari satu kelompok.']);

        $this->assertSame(1, ProductPrice::count());
    }

    public function test_each_group_needs_products_and_amount(): void
    {
        $gula = $this->product('GULA', 16000);

        $this->post('/products/bulk-price/preview', [
            'groups' => [$this->group([$gula->id], '500'), $this->group([], '')],
            'effective_from' => now()->format('Y-m-d\TH:i'),
        ])->assertSessionHasErrors(['groups.1.product_ids', 'groups.1.sell_amount'])
            ->assertSessionDoesntHaveErrors(['groups.0.product_ids', 'groups.0.sell_amount']);
    }

    public function test_more_than_ten_groups_is_rejected(): void
    {
        $gula = $this->product('GULA', 16000);

        $this->post('/products/bulk-price/preview', [
            'groups' => array_fill(0, 11, $this->group([$gula->id], '500')),
            'effective_from' => now()->format('Y-m-d\TH:i'),
        ])->assertSessionHasErrors(['groups' => 'Paling banyak 10 kelompok.']);
    }

    public function test_one_invalid_group_saves_nothing(): void
    {
        $gula = $this->product('GULA', 16000);
        $murah = $this->product('MURAH', 200);

        $this->post('/products/bulk-price', [
            'groups' => [$this->group([$gula->id], '500'), $this->group([$murah->id], '500', '', 'down')],
            'effective_from' => now()->format('Y-m-d\TH:i'),
        ])->assertSessionHasErrors(['product_ids' => 'Harga jual MURAH akan menjadi di bawah Rp0.']);

        $this->assertSame(2, ProductPrice::count());
    }
```

### 7. Tes e2e

Tambahkan di akhir `tests/e2e/harga-massal-lanjutan.spec.js`:

```js

test('harga massal: dua kelompok dengan angka berbeda (tugas 77)', async ({ page }) => {
    const suffix = Date.now();
    await newProduct(page, `Grup Minyak ${suffix}`, '18000');
    await newProduct(page, `Grup Gula ${suffix}`, '16000');

    await page.goto('/products/bulk-price');
    const first = page.locator('[data-group="1"]');
    await first.getByPlaceholder('Cari nama atau kode').fill(`minyak ${suffix}`);
    await first.getByLabel(new RegExp(`Grup Minyak ${suffix}`, 'i')).check();
    await first.getByLabel('Perubahan harga jual').fill('1000');

    await page.getByRole('button', { name: '+ Tambah kelompok' }).click();
    const second = page.locator('[data-group="2"]');
    await expect(second.getByRole('heading', { name: 'Kelompok 2' })).toBeVisible();

    // Barang yang sudah di kelompok 1 tidak bisa dicentang di kelompok 2.
    await second.getByPlaceholder('Cari nama atau kode').fill(String(suffix));
    await expect(second.getByLabel(new RegExp(`Grup Minyak ${suffix}`, 'i'))).toBeDisabled();
    await expect(second.getByText('Kelompok 1', { exact: true })).toBeVisible();
    await expect(second.getByLabel(/Pilih semua \(1\)/)).toBeVisible();

    await second.getByLabel(new RegExp(`Grup Gula ${suffix}`, 'i')).check();
    await second.getByLabel('Perubahan harga jual').fill('500');

    // Enter di kolom cari tidak mengirim form.
    await second.getByPlaceholder('Cari nama atau kode').press('Enter');
    await expect(page.getByRole('heading', { name: 'Ubah harga massal' })).toBeVisible();

    await page.getByRole('button', { name: 'Lihat pratinjau' }).click();
    await expect(page.getByRole('heading', { name: 'Pratinjau perubahan harga' })).toBeVisible();
    await expect(page.locator('[data-preview-group="1"]')).toContainText('Harga jual naik Rp1.000.');
    await expect(page.locator('[data-preview-group="1"]')).toContainText('Rp19.000');
    await expect(page.locator('[data-preview-group="2"]')).toContainText('Harga jual naik Rp500.');
    await expect(page.locator('[data-preview-group="2"]')).toContainText('Rp16.500');

    await page.getByRole('button', { name: 'Simpan perubahan harga (2 barang)' }).click();
    await page.waitForURL(/\/products$/);
    await expect(page.getByText('Harga 2 barang berhasil diubah.')).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
});

test('harga massal: hapus kelompok (tugas 77)', async ({ page }) => {
    await newProduct(page, `Hapus Grup ${Date.now()}`, '1000');
    await page.goto('/products/bulk-price');
    await expect(page.getByRole('button', { name: 'Hapus kelompok' })).toHaveCount(0);
    await page.getByRole('button', { name: '+ Tambah kelompok' }).click();
    await expect(page.getByRole('button', { name: 'Hapus kelompok' })).toHaveCount(2);
    await page.locator('[data-group="2"]').getByRole('button', { name: 'Hapus kelompok' }).click();
    await expect(page.locator('[data-group="2"]')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Hapus kelompok' })).toHaveCount(0);
});
```

## Kriteria selesai

- [ ] Halaman ubah harga massal dibuka dengan satu kartu "Kelompok 1". "+ Tambah kelompok" menambah kartu, paling banyak 10.
- [ ] Barang yang dipilih di kelompok lain redup, bertulisan "Kelompok N", dan tidak bisa dicentang.
- [ ] Pratinjau menampilkan barang per kelompok dengan ringkasan tiap kelompok.
- [ ] Simpan dua kelompok menghasilkan perubahan berbeda per kelompok, dalam satu `DB::transaction`.
- [ ] Barang di dua kelompok ditolak dengan pesan "NAMA dipilih di lebih dari satu kelompok."
- [ ] Hanya tes lama yang disebut di bagian "Tes lama yang diubah" yang diubah. `harga-massal.spec.js` dan `harga-massal-centang.spec.js` tidak diubah dan lulus.
- [ ] `composer lint:check`, `composer types:check`, `npm run check`, `npm run typecheck`, `npm run test:unit`, `npm run build`, `php artisan test`, `npm run test:e2e` lulus.
