# Tugas 42: Aksi Massal di Daftar Barang

Baca dulu: `00-aturan-umum.md`
Prasyarat: tugas 01 sampai 41 selesai. Tugas ini memakai tag dari tugas 41 (`ProductService::syncTags`, `normalizeTags`).

## Tujuan

Untuk mengubah status, tag, atau satuan banyak barang, pemilik harus membuka halaman ubah barang satu per satu.

Setelah tugas ini, setiap barang di daftar barang punya kotak centang. Pemilik mencentang beberapa barang (atau memilih semua barang hasil filter), memilih aksi, lalu menekan "Terapkan". Semua barang terpilih diubah sekaligus.

| Hal | Aturan |
|---|---|
| Letak | Kartu "Aksi massal" di daftar barang, di antara form filter dan daftar. Tidak tampil jika daftar kosong |
| Kotak centang | Selalu tampil di kiri setiap barang (`name="product_ids[]"`, terhubung ke form aksi massal lewat atribut `form`). Nama barang tetap tautan ke detail |
| Pilih semua di halaman ini | Mencentang semua barang di halaman yang tampil (maks 20), memakai `check-all.js` dari tugas 19 |
| Pilih semua N barang hasil filter | Aksi berlaku untuk SEMUA barang yang cocok dengan filter dan pencarian saat itu, di semua halaman. Centang per barang dinonaktifkan selama pilihan ini aktif |
| Aksi: Tambah tag | Tag yang diisi ditambahkan. Tag lama barang tetap ada. Barang yang akan punya lebih dari 10 tag dilewati |
| Aksi: Hapus tag | Tag yang diisi dilepas dari barang (tanpa beda huruf besar/kecil). Tag lain tetap ada |
| Aksi: Ubah status | Aktif atau Nonaktif. Berlaku juga untuk barang "Perlu dirapikan" |
| Aksi: Tandai sudah diperiksa | Hanya barang "Perlu dirapikan" yang menjadi Aktif. Barang lain tidak berubah |
| Aksi: Ubah satuan | Barang yang sudah dipakai di transaksi dilewati (aturan bisnis 10). Barang yang akan sama nama dan satuannya dengan barang lain juga dilewati |
| Konfirmasi | Dialog browser "<aksi> untuk N barang?". Batal berarti tidak ada yang dikirim |
| Hasil | Kembali ke daftar barang dengan filter yang sama, pesan "N barang diubah." ditambah "M barang dilewati: alasan (jumlah), ..." jika ada yang dilewati. Jika tidak ada yang berubah: "Tidak ada barang yang berubah." |
| Penyimpanan | Semua perubahan dalam satu `DB::transaction` lewat kelas baru `App\Services\ProductBulkService` |
| Barang digabung (`merged`) | Tidak pernah ikut diubah |
| Harga | Tidak diubah di sini. Harga tetap lewat "Ubah harga massal" (tugas 19) |

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 04, ubah barang | Satu per satu | Tetap ada, ditambah aksi massal |
| 04, `markReviewed` | Satu barang | Tetap ada. Aksi "Tandai sudah diperiksa" melakukan hal yang sama untuk banyak barang |
| 22 dan 41, filter daftar barang | Kode filter di dalam `index` | Dipindah ke method privat `filterRules()`, `selectedTags()`, dan `filteredQuery()` agar dipakai juga oleh aksi massal. Hasil filter tidak berubah |
| 19 dan 31, `check-all.js` | Dipakai di ubah harga massal | Dipakai juga untuk "Pilih semua di halaman ini" |
| 33/41, `chip-input.js` | Dipakai di form barang | Dipakai juga untuk isian tag di aksi massal |
| Daftar barang | Setiap baris `<a class="list-group-item">` | Setiap baris `<div class="list-group-item">` berisi kotak centang dan tautan |

Tes lama yang diubah (diizinkan): `tests/e2e/filter-barang.spec.js`, karena label "Satuan baru" di kartu aksi massal ikut cocok dengan `getByLabel('Satuan')`. Lihat langkah 6.

Tes e2e dijalankan seperti di tugas 11. Lihat bagian "Tentang tes e2e" di `11-alur-tambah-barang-dan-pelanggan.md`.

## Yang dibuat

- `app/Services/ProductBulkService.php`
- `resources/js/product-bulk.js`
- `tests/Feature/ProductBulkActionTest.php`
- `tests/e2e/aksi-massal-barang.spec.js`

## Yang diubah

- `app/Http/Controllers/ProductController.php`
- `routes/web.php`
- `resources/views/products/index.blade.php`
- `resources/js/app.js`
- `tests/e2e/filter-barang.spec.js`
- `README.md` di akar proyek

## Langkah

### 1. Layanan aksi massal

Buat `app/Services/ProductBulkService.php` dengan isi persis ini:

```php
<?php

namespace App\Services;

use App\Enums\ProductStatus;
use App\Models\Product;
use App\Models\Tag;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Aksi massal dari daftar barang (tugas 42). Semua barang diubah dalam satu transaksi database.
 * Barang yang tidak bisa diubah dilewati dan dihitung per alasan, barang lain tetap diubah.
 */
class ProductBulkService
{
    /**
     * Pilihan aksi: nilai di form => label di layar.
     */
    public const ACTIONS = [
        'add_tags' => 'Tambah tag',
        'remove_tags' => 'Hapus tag',
        'set_status' => 'Ubah status',
        'mark_reviewed' => 'Tandai sudah diperiksa',
        'set_unit' => 'Ubah satuan',
    ];

    public const MAX_TAGS = 10;

    public function __construct(private ProductService $products) {}

    /**
     * @param  Collection<int, Product>  $products  barang terpilih, dengan relasi tags
     * @param  array{tags: list<string>, status: ?string, unit: ?string}  $input  tags sudah dirapikan dengan ProductService::normalizeTags
     * @return array{changed: int, skipped: array<string, int>}
     */
    public function apply(Collection $products, string $action, array $input): array
    {
        return DB::transaction(function () use ($products, $action, $input) {
            $changed = 0;
            $skipped = [];

            foreach ($products as $product) {
                $outcome = match ($action) {
                    'add_tags' => $this->addTags($product, $input['tags']),
                    'remove_tags' => $this->removeTags($product, $input['tags']),
                    'set_status' => $this->setStatus($product, ProductStatus::from($input['status'])),
                    'mark_reviewed' => $this->markReviewed($product),
                    'set_unit' => $this->setUnit($product, $input['unit']),
                };

                if ($outcome === true) {
                    $changed++;
                } elseif (is_string($outcome)) {
                    $skipped[$outcome] = ($skipped[$outcome] ?? 0) + 1;
                }
            }

            return ['changed' => $changed, 'skipped' => $skipped];
        });
    }

    /**
     * Pesan setelah aksi massal, contoh: "3 barang diubah. 2 barang dilewati: sudah dipakai di transaksi (2)."
     */
    public static function summary(array $result): string
    {
        $message = $result['changed'] > 0 ? $result['changed'].' barang diubah.' : 'Tidak ada barang yang berubah.';

        if ($result['skipped'] !== []) {
            $reasons = [];
            foreach ($result['skipped'] as $reason => $count) {
                $reasons[] = $reason.' ('.$count.')';
            }

            $message .= ' '.array_sum($result['skipped']).' barang dilewati: '.implode(', ', $reasons).'.';
        }

        return $message;
    }

    /*
     * Setiap aksi mengembalikan true (berubah), false (sudah sesuai, tidak berubah),
     * atau teks alasan (dilewati).
     */

    private function addTags(Product $product, array $tags): bool|string
    {
        $current = $product->tags->pluck('name')->all();
        $merged = ProductService::normalizeTags(array_merge($current, $tags));

        if (count($merged) === count($current)) {
            return false;
        }

        if (count($merged) > self::MAX_TAGS) {
            return 'tag akan lebih dari '.self::MAX_TAGS;
        }

        $this->products->syncTags($product, $merged);

        return true;
    }

    private function removeTags(Product $product, array $tags): bool
    {
        $lower = array_map('mb_strtolower', $tags);
        $ids = $product->tags->filter(fn (Tag $tag) => in_array(mb_strtolower($tag->name), $lower, true))->pluck('id')->all();

        if ($ids === []) {
            return false;
        }

        $product->tags()->detach($ids);

        return true;
    }

    private function setStatus(Product $product, ProductStatus $status): bool
    {
        if ($product->status === $status) {
            return false;
        }

        $product->update(['status' => $status]);

        return true;
    }

    private function markReviewed(Product $product): bool
    {
        if ($product->status !== ProductStatus::NeedsReview) {
            return false;
        }

        $product->update(['status' => ProductStatus::Active]);

        return true;
    }

    private function setUnit(Product $product, string $unit): bool|string
    {
        if ($product->unit === $unit) {
            return false;
        }

        if ($product->items()->exists()) {
            return 'sudah dipakai di transaksi';
        }

        $existing = $this->products->findByNameAndUnit($product->name, $unit);
        if ($existing && $existing->id !== $product->id) {
            return 'sudah ada barang dengan nama dan satuan itu';
        }

        $product->update(['unit' => $unit]);

        return true;
    }
}
```

### 2. ProductController

Ganti seluruh isi `app/Http/Controllers/ProductController.php` dengan:

```php
<?php

namespace App\Http\Controllers;

use App\Enums\ProductStatus;
use App\Enums\TransactionStatus;
use App\Models\Tag;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\TransactionItem;
use App\Services\ProductBulkService;
use App\Services\ProductSearchService;
use App\Services\ProductService;
use App\Support\Parse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;

class ProductController extends Controller
{
    public function __construct(private ProductService $products) {}

    /**
     * Pilihan urutan di daftar barang: nilai di URL => label di layar.
     */
    public const SORTS = [
        'name_asc' => 'Nama A-Z',
        'name_desc' => 'Nama Z-A',
        'price_asc' => 'Harga termurah',
        'price_desc' => 'Harga termahal',
        'newest' => 'Terbaru',
        'oldest' => 'Terlama',
        'best_selling' => 'Paling laku',
    ];

    /**
     * Pesan galat kolom tag di form tambah dan ubah barang.
     */
    private const TAG_MESSAGES = [
        'tags.max' => 'Tag paling banyak 10.',
        'tags.*.max' => 'Nama tag paling banyak 50 huruf.',
    ];

    public function index(Request $request, ProductSearchService $productSearch): View
    {
        $request->merge([
            'min_price' => Parse::rupiah($request->query('min_price')),
            'max_price' => Parse::rupiah($request->query('max_price')),
        ]);

        $validated = $request->validate(array_merge(self::filterRules(), [
            'sort' => ['nullable', Rule::in(array_keys(self::SORTS))],
        ]));

        $selectedTags = self::selectedTags($validated);
        $query = $this->filteredQuery($validated, $productSearch)->with('currentPrice', 'tags');

        $sort = $validated['sort'] ?? 'name_asc';
        $currentSellPrice = ProductPrice::query()
            ->select('sell_price')
            ->whereColumn('product_id', 'products.id')
            ->where('effective_from', '<=', now())
            ->orderByDesc('effective_from')
            ->orderByDesc('id')
            ->limit(1);
        $soldQuantity = TransactionItem::query()
            ->selectRaw('COALESCE(SUM(quantity), 0)')
            ->whereColumn('product_id', 'products.id')
            ->whereHas('transaction', fn ($q) => $q->where('status', TransactionStatus::Confirmed));

        match ($sort) {
            'name_desc' => $query->orderByDesc('name'),
            'price_asc' => $query->orderBy($currentSellPrice),
            'price_desc' => $query->orderByDesc($currentSellPrice),
            'newest' => $query->orderByDesc('created_at')->orderByDesc('id'),
            'oldest' => $query->orderBy('created_at')->orderBy('id'),
            'best_selling' => $query->addSelect(['sold_quantity' => $soldQuantity])->orderByDesc($soldQuantity),
            default => $query->orderBy('name'),
        };

        if ($sort !== 'name_asc' && $sort !== 'name_desc') {
            $query->orderBy('name');
        }

        $filtersOpen = ! empty($validated['unit']) || $selectedTags !== []
            || isset($validated['min_price']) || isset($validated['max_price']);

        return view('products.index', [
            'products' => $query->paginate(20)->withQueryString(),
            'statuses' => [ProductStatus::Active, ProductStatus::NeedsReview, ProductStatus::Inactive],
            'tags' => Tag::query()->has('products')->orderBy('name')->pluck('name'),
            'selectedTags' => $selectedTags,
            'sorts' => self::SORTS,
            'sort' => $sort,
            'filtersOpen' => $filtersOpen,
        ]);
    }

    /**
     * Aturan validasi filter daftar barang. Dipakai daftar barang dan aksi massal (tugas 42).
     */
    private static function filterRules(): array
    {
        return [
            'q' => ['nullable', 'string', 'max:255'],
            'status' => ['nullable', Rule::enum(ProductStatus::class)],
            'unit' => ['nullable', Rule::in(config('shop.units'))],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['string', 'max:50'],
            'min_price' => ['nullable', 'integer', 'min:0'],
            'max_price' => ['nullable', 'integer', 'min:0'],
        ];
    }

    private static function selectedTags(array $validated): array
    {
        return array_values(array_filter($validated['tags'] ?? [], fn ($name) => $name !== ''));
    }

    /**
     * Barang yang lolos filter daftar barang, tanpa urutan. Dipakai daftar barang dan aksi massal (tugas 42).
     */
    private function filteredQuery(array $validated, ProductSearchService $productSearch): Builder
    {
        $query = Product::query()->select('products.*');

        if (! empty($validated['status'])) {
            $query->where('status', $validated['status']);
        } else {
            $query->where('status', '!=', ProductStatus::Merged);
        }

        if (! empty($validated['unit'])) {
            $query->where('unit', $validated['unit']);
        }

        // Beberapa chip tag: barang tampil jika punya salah satunya (ATAU).
        $selectedTags = self::selectedTags($validated);
        if ($selectedTags !== []) {
            $query->whereHas('tags', fn ($q) => $q->whereIn('tags.name', $selectedTags));
        }

        if (isset($validated['min_price'])) {
            $query->whereHas('currentPrice', fn ($q) => $q->where('sell_price', '>=', $validated['min_price']));
        }

        if (isset($validated['max_price'])) {
            $query->whereHas('currentPrice', fn ($q) => $q->where('sell_price', '<=', $validated['max_price']));
        }

        if (! empty($validated['q'])) {
            $query->whereIn('products.id', $productSearch->matchingIds($query, $validated['q'], includeCode: true));
        }

        return $query;
    }

    /**
     * Aksi massal dari daftar barang (tugas 42): barang yang dicentang, atau semua barang hasil filter.
     */
    public function bulkAction(Request $request, ProductSearchService $productSearch, ProductBulkService $bulk): RedirectResponse
    {
        $data = $request->validate([
            'action' => ['required', Rule::in(array_keys(ProductBulkService::ACTIONS))],
            'scope' => ['required', Rule::in(['selected', 'filtered'])],
            'product_ids' => ['required_if:scope,selected', 'array'],
            'product_ids.*' => ['integer'],
            'filter_query' => ['nullable', 'string', 'max:2000'],
            'tags' => ['required_if:action,add_tags,remove_tags', 'array', 'max:10'],
            'tags.*' => ['nullable', 'string', 'max:50'],
            'new_status' => ['required_if:action,set_status', 'nullable', Rule::in([ProductStatus::Active->value, ProductStatus::Inactive->value])],
            'new_unit' => ['required_if:action,set_unit', 'nullable', Rule::in(config('shop.units'))],
        ], array_merge(self::TAG_MESSAGES, [
            'action.required' => 'Pilih aksi.',
            'product_ids.required_if' => 'Pilih minimal satu barang.',
            'tags.required_if' => 'Isi minimal satu tag.',
            'new_status.required_if' => 'Pilih status.',
            'new_unit.required_if' => 'Pilih satuan.',
        ]));

        // Filter daftar barang saat tombol ditekan, agar kembali ke daftar yang sama.
        parse_str($data['filter_query'] ?? '', $filters);
        $filters = array_intersect_key($filters, array_flip(['q', 'status', 'unit', 'tags', 'min_price', 'max_price', 'sort']));
        $back = route('products.index').($filters === [] ? '' : '?'.http_build_query($filters));

        if ($data['scope'] === 'filtered') {
            $filters['min_price'] = Parse::rupiah($filters['min_price'] ?? null);
            $filters['max_price'] = Parse::rupiah($filters['max_price'] ?? null);
            $query = $this->filteredQuery(Validator::make($filters, self::filterRules())->validate(), $productSearch)
                ->where('status', '!=', ProductStatus::Merged);
        } else {
            $query = Product::query()->whereIn('id', $data['product_ids'])->where('status', '!=', ProductStatus::Merged);
        }

        $products = $query->with('tags')->orderBy('name')->get();

        if ($products->isEmpty()) {
            throw ValidationException::withMessages(['product_ids' => 'Pilih minimal satu barang.'])->redirectTo($back);
        }

        $tags = ProductService::normalizeTags($data['tags'] ?? []);
        if (in_array($data['action'], ['add_tags', 'remove_tags'], true) && $tags === []) {
            throw ValidationException::withMessages(['tags' => 'Isi minimal satu tag.'])->redirectTo($back);
        }

        $result = $bulk->apply($products, $data['action'], [
            'tags' => $tags,
            'status' => $data['new_status'] ?? null,
            'unit' => $data['new_unit'] ?? null,
        ]);

        return redirect()->to($back)->with('success', ProductBulkService::summary($result));
    }

    public function create(): View
    {
        return view('products.create', ['tagOptions' => $this->tagOptions()]);
    }

    public function store(Request $request): RedirectResponse
    {
        $request->merge([
            'sell_price' => Parse::rupiah($request->input('sell_price')),
            'cost_price' => Parse::rupiah($request->input('cost_price')),
        ]);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'unit' => ['required', Rule::in(config('shop.units'))],
            'sell_price' => ['required', 'integer', 'min:0'],
            'cost_price' => ['nullable', 'integer', 'min:0'],
            'tags' => ['nullable', 'array', 'max:10'],
            'tags.*' => ['nullable', 'string', 'max:50'],
            'code' => ['nullable', 'string', 'max:255', 'unique:products,code'],
        ], self::TAG_MESSAGES);

        if ($this->products->findByNameAndUnit($data['name'], $data['unit'])) {
            throw ValidationException::withMessages(['name' => 'Barang dengan nama dan satuan ini sudah ada.']);
        }

        $this->products->create(
            name: $data['name'],
            unit: $data['unit'],
            sellPrice: (int) $data['sell_price'],
            costPrice: isset($data['cost_price']) ? (int) $data['cost_price'] : null,
            status: ProductStatus::Active,
            tags: $data['tags'] ?? [],
            code: $data['code'] ?? null,
        );

        $route = $request->input('after_save') === 'add_another' ? 'products.create' : 'products.index';

        return redirect()->route($route)->with('success', 'Barang berhasil ditambahkan.');
    }

    public function show(Product $product): View
    {
        $product->load('currentPrice', 'tags');

        $recentItems = TransactionItem::query()
            ->where('product_id', $product->id)
            ->whereHas('transaction', fn ($q) => $q->where('status', TransactionStatus::Confirmed))
            ->with('transaction')
            ->latest('id')
            ->limit(10)
            ->get();

        return view('products.show', [
            'product' => $product,
            'prices' => $product->prices()->orderByDesc('effective_from')->orderByDesc('id')->get(),
            'recentItems' => $recentItems,
        ]);
    }

    public function edit(Product $product): View
    {
        return view('products.edit', ['product' => $product, 'tagOptions' => $this->tagOptions()]);
    }

    public function update(Request $request, Product $product): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'unit' => ['required', Rule::in(config('shop.units'))],
            'tags' => ['nullable', 'array', 'max:10'],
            'tags.*' => ['nullable', 'string', 'max:50'],
            'code' => ['nullable', 'string', 'max:255', Rule::unique('products', 'code')->ignore($product->id)],
            'status' => ['nullable', Rule::in([ProductStatus::Active->value, ProductStatus::Inactive->value])],
        ], self::TAG_MESSAGES);

        $unitChanged = $data['unit'] !== $product->unit;
        $nameChanged = mb_strtolower(trim($data['name'])) !== mb_strtolower($product->name);

        if ($unitChanged && $product->items()->exists()) {
            throw ValidationException::withMessages(['unit' => 'Satuan tidak bisa diubah karena barang sudah dipakai di transaksi.']);
        }

        if ($nameChanged || $unitChanged) {
            $existing = $this->products->findByNameAndUnit($data['name'], $data['unit']);
            if ($existing && $existing->id !== $product->id) {
                throw ValidationException::withMessages(['name' => 'Barang dengan nama dan satuan ini sudah ada.']);
            }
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

        return redirect()->route('products.show', $product)->with('success', 'Barang berhasil diperbarui.');
    }

    /**
     * Saran tag di form barang: semua tag yang sedang dipakai, urut nama.
     */
    private function tagOptions(): array
    {
        return Tag::query()->has('products')->orderBy('name')->pluck('name')->all();
    }

    public function markReviewed(Product $product): RedirectResponse
    {
        if ($product->status === ProductStatus::NeedsReview) {
            $product->update(['status' => ProductStatus::Active]);
        }

        return back()->with('success', 'Barang ditandai sudah diperiksa.');
    }
}
```

Yang berubah dibanding tugas 41:

- Validasi filter dipindah ke `filterRules()`, dan pembentukan query filter ke `filteredQuery()`. Method `index` memanggil keduanya. Urutan (`sort`) tetap di `index`.
- Method baru `bulkAction`. Isian `filter_query` berisi query string daftar barang saat tombol ditekan. Isian itu dipakai untuk menyaring barang jika `scope` = `filtered`, dan untuk kembali ke daftar yang sama.
- Isian status dan satuan baru bernama `new_status` dan `new_unit`, agar tidak bentrok dengan filter `status` dan `unit`.

### 3. Rute

Di `routes/web.php`, ganti:

```php
    Route::resource('products', ProductController::class)->except(['destroy']);
```

dengan:

```php
    Route::post('/products/bulk-action', [ProductController::class, 'bulkAction'])->name('products.bulk-action');
    Route::resource('products', ProductController::class)->except(['destroy']);
```

Rute ini wajib berada sebelum `Route::resource('products', ...)`.

### 4. View daftar barang

Ganti seluruh isi `resources/views/products/index.blade.php` dengan:

```blade
@extends('layouts.app')

@section('title', 'Barang')

@section('content')
    <div class="d-flex justify-content-between align-items-center mb-3">
        <h1 class="h4 mb-0">Barang</h1>
        <div class="d-flex gap-2">
            <a href="{{ route('products.bulk-price.create') }}" class="btn btn-outline-primary btn-sm">Ubah harga massal</a>
            <a href="{{ route('products.create') }}" class="btn btn-primary btn-sm">Tambah barang</a>
        </div>
    </div>

    <form method="GET" action="{{ route('products.index') }}" class="card card-body mb-3">
        <div class="row g-2">
            <div class="col-12">
                <input type="text" name="q" value="{{ request('q') }}" class="form-control" placeholder="Cari nama atau kode" aria-label="Cari">
            </div>
            <div class="col-6">
                <select name="status" class="form-select" aria-label="Status">
                    <option value="">Semua</option>
                    @foreach ($statuses as $status)
                        <option value="{{ $status->value }}" @selected(request('status') === $status->value)>{{ $status->label() }}</option>
                    @endforeach
                </select>
            </div>
            <div class="col-6">
                <select name="sort" class="form-select" aria-label="Urutkan">
                    @foreach ($sorts as $value => $label)
                        <option value="{{ $value }}" @selected($sort === $value)>{{ $label }}</option>
                    @endforeach
                </select>
            </div>
        </div>

        <div class="collapse {{ $filtersOpen ? 'show' : '' }}" id="productFilters">
            <div class="row g-2 mt-0">
                <div class="col-6">
                    <label for="filter-unit" class="form-label small mb-0">Satuan</label>
                    <select id="filter-unit" name="unit" class="form-select">
                        <option value="">Semua satuan</option>
                        @foreach (config('shop.units') as $unit)
                            <option value="{{ $unit }}" @selected(request('unit') === $unit)>{{ $unit }}</option>
                        @endforeach
                    </select>
                </div>
                <div class="col-12">
                    <div class="form-label small mb-1">Tag <span class="text-muted">(pilih satu atau lebih)</span></div>
                    <div class="d-flex flex-wrap gap-1">
                        @forelse ($tags as $tag)
                            <input type="checkbox" class="btn-check" name="tags[]" value="{{ $tag }}" id="filter-tag-{{ $loop->index }}" autocomplete="off" @checked(in_array($tag, $selectedTags, true))>
                            <label class="btn btn-sm btn-outline-secondary rounded-pill" for="filter-tag-{{ $loop->index }}">{{ $tag }}</label>
                        @empty
                            <span class="small text-muted">Belum ada tag.</span>
                        @endforelse
                    </div>
                </div>
                <div class="col-6">
                    <label for="filter-min-price" class="form-label small mb-0">Harga minimal</label>
                    <input type="text" id="filter-min-price" name="min_price" value="{{ \App\Support\Format::thousands(request('min_price')) }}" inputmode="numeric" autocomplete="off" data-rupiah class="form-control @error('min_price') is-invalid @enderror">
                    @error('min_price')<div class="invalid-feedback">{{ $message }}</div>@enderror
                </div>
                <div class="col-6">
                    <label for="filter-max-price" class="form-label small mb-0">Harga maksimal</label>
                    <input type="text" id="filter-max-price" name="max_price" value="{{ \App\Support\Format::thousands(request('max_price')) }}" inputmode="numeric" autocomplete="off" data-rupiah class="form-control @error('max_price') is-invalid @enderror">
                    @error('max_price')<div class="invalid-feedback">{{ $message }}</div>@enderror
                </div>
            </div>
        </div>

        <div class="d-flex gap-2 align-items-center mt-2">
            <button type="submit" class="btn btn-outline-primary">Cari</button>
            <button type="button" class="btn btn-link px-0" data-bs-toggle="collapse" data-bs-target="#productFilters" aria-expanded="{{ $filtersOpen ? 'true' : 'false' }}" aria-controls="productFilters">Filter lainnya</button>
            <a href="{{ route('products.index') }}" class="ms-auto">Reset</a>
        </div>
    </form>

    @if ($products->isEmpty())
        <p class="text-muted">Belum ada barang.</p>
    @else
        {{-- Aksi massal (tugas 42). Kotak centang barang ada di daftar di bawah dan ikut form ini lewat atribut form. --}}
        @php($bulkErrors = collect(['action', 'scope', 'product_ids', 'tags', 'tags.*', 'new_status', 'new_unit'])->map(fn ($key) => $errors->first($key))->filter())
        <form method="POST" action="{{ route('products.bulk-action') }}" id="product-bulk-form" class="card card-body mb-3" data-product-bulk data-total="{{ $products->total() }}">
            @csrf
            <input type="hidden" name="filter_query" value="{{ http_build_query(request()->except('page')) }}">
            <input type="hidden" name="scope" value="selected">
            <div class="d-flex justify-content-between align-items-center mb-2">
                <h2 class="h6 mb-0">Aksi massal</h2>
                <span class="small text-muted" data-bulk-count>0 barang dipilih</span>
            </div>
            @if ($bulkErrors->isNotEmpty())
                <div class="alert alert-danger py-2 small">{{ $bulkErrors->first() }}</div>
            @endif
            <div class="form-check">
                <input type="checkbox" class="form-check-input" id="bulk-check-page" data-check-all="[data-bulk-item]">
                <label class="form-check-label" for="bulk-check-page">Pilih semua di halaman ini</label>
            </div>
            <div class="form-check mb-2">
                <input type="checkbox" class="form-check-input" id="bulk-scope-filtered" name="scope" value="filtered" data-bulk-scope>
                <label class="form-check-label" for="bulk-scope-filtered">Pilih semua {{ $products->total() }} barang hasil filter</label>
            </div>
            <div class="row g-2">
                <div class="col-12 col-md-4">
                    <label for="bulk-action" class="form-label small mb-0">Aksi</label>
                    <select id="bulk-action" name="action" class="form-select">
                        <option value="">Pilih aksi</option>
                        @foreach (\App\Services\ProductBulkService::ACTIONS as $value => $label)
                            <option value="{{ $value }}" @selected(old('action') === $value)>{{ $label }}</option>
                        @endforeach
                    </select>
                </div>
                <div class="col-12 col-md-8 d-none" data-bulk-field="add_tags remove_tags">
                    <label for="bulk-tag-input" class="form-label small mb-0">Tag</label>
                    <div class="form-control d-flex flex-wrap gap-1 align-items-center chip-box" data-chip-input="tags[]">
                        <input type="text" id="bulk-tag-input" class="chip-text" list="bulk-tag-options" autocomplete="off" enterkeyhint="enter" placeholder="Ketik lalu Enter" data-chip-text>
                    </div>
                    <datalist id="bulk-tag-options">
                        @foreach ($tags as $option)
                            <option value="{{ $option }}"></option>
                        @endforeach
                    </datalist>
                </div>
                <div class="col-12 col-md-8 d-none" data-bulk-field="set_status">
                    <label for="bulk-status" class="form-label small mb-0">Status baru</label>
                    <select id="bulk-status" name="new_status" class="form-select">
                        <option value="{{ \App\Enums\ProductStatus::Active->value }}">{{ \App\Enums\ProductStatus::Active->label() }}</option>
                        <option value="{{ \App\Enums\ProductStatus::Inactive->value }}">{{ \App\Enums\ProductStatus::Inactive->label() }}</option>
                    </select>
                </div>
                <div class="col-12 col-md-8 d-none" data-bulk-field="set_unit">
                    <label for="bulk-unit" class="form-label small mb-0">Satuan baru</label>
                    <select id="bulk-unit" name="new_unit" class="form-select">
                        @foreach (config('shop.units') as $unit)
                            <option value="{{ $unit }}">{{ $unit }}</option>
                        @endforeach
                    </select>
                    <div class="form-text">Barang yang sudah dipakai di transaksi dilewati.</div>
                </div>
            </div>
            <button type="submit" class="btn btn-primary mt-2" data-bulk-submit>Terapkan</button>
        </form>

        <div class="list-group mb-3">
            @foreach ($products as $product)
                <div class="list-group-item d-flex gap-2 align-items-start">
                    <input type="checkbox" class="form-check-input mt-1 flex-shrink-0" name="product_ids[]" value="{{ $product->id }}" form="product-bulk-form" aria-label="Pilih {{ $product->name }}" data-bulk-item>
                    <a href="{{ route('products.show', $product) }}" class="flex-grow-1 text-reset text-decoration-none d-flex justify-content-between align-items-start">
                        <div>
                            <div class="fw-semibold">{{ $product->name }}</div>
                            <small class="text-muted">{{ $product->unit }}</small>
                            @if ($sort === 'best_selling')
                                <small class="text-muted">· Terjual {{ \App\Support\Format::quantity($product->sold_quantity) }}</small>
                            @endif
                            @if ($product->tags->isNotEmpty())
                                <div>@include('products._tags', ['tags' => $product->tags])</div>
                            @endif
                        </div>
                        <div class="text-end">
                            <div>{{ $product->currentPrice ? \App\Support\Format::rupiah($product->currentPrice->sell_price) : '-' }}</div>
                            @include('products._badge', ['status' => $product->status])
                        </div>
                    </a>
                </div>
            @endforeach
        </div>
        {{ $products->links() }}
    @endif
@endsection
```

Bagian form filter di atas tidak berubah. Yang berubah: kartu "Aksi massal" baru, dan setiap baris barang kini `<div class="list-group-item">` berisi kotak centang dan tautan ke detail.

Kartu aksi massal punya `<input type="hidden" name="scope" value="selected">` sebelum kotak "Pilih semua N barang hasil filter" (`name="scope" value="filtered"`). Jika kotak itu dicentang, nilainya menimpa nilai tersembunyi. Jangan menukar urutannya.

### 5. JavaScript

Buat `resources/js/product-bulk.js` dengan isi persis ini:

```js
// Aksi massal di daftar barang (tugas 42).
// Menghitung barang yang dipilih, menampilkan isian yang sesuai aksi, dan meminta konfirmasi sebelum dikirim.
const form = document.querySelector('[data-product-bulk]');

if (form) {
    const count = form.querySelector('[data-bulk-count]');
    const scope = form.querySelector('[data-bulk-scope]');
    const action = form.querySelector('select[name="action"]');
    const submit = form.querySelector('[data-bulk-submit]');
    const pageBox = form.querySelector('[data-check-all]');
    const items = () => Array.from(document.querySelectorAll('[data-bulk-item]'));

    const selectedCount = () => (scope.checked ? Number(form.dataset.total) : items().filter((box) => box.checked).length);

    const refresh = () => {
        const total = selectedCount();

        count.textContent = `${total} barang dipilih`;

        // "Semua hasil filter" menggantikan centang per barang.
        items().forEach((box) => {
            box.disabled = scope.checked;
        });
        pageBox.disabled = scope.checked;

        form.querySelectorAll('[data-bulk-field]').forEach((field) => {
            field.classList.toggle('d-none', !field.dataset.bulkField.split(' ').includes(action.value));
        });

        submit.disabled = total === 0 || action.value === '';
    };

    document.addEventListener('change', refresh);

    form.addEventListener('submit', (event) => {
        const label = action.options[action.selectedIndex].text;

        if (!window.confirm(`${label} untuk ${selectedCount()} barang?`)) {
            event.preventDefault();
        }
    });

    refresh();
}
```

Di `resources/js/app.js`, ganti:

```js
import './chip-input';
```

dengan:

```js
import './chip-input';
import './product-bulk';
```

### 6. Tes e2e lama

Di `tests/e2e/filter-barang.spec.js`, ganti:

```js
    await page.getByLabel('Satuan').selectOption(unit);
```

dengan:

```js
    await page.getByLabel('Satuan', { exact: true }).selectOption(unit);
```

Masih di file itu, ganti:

```js
    await page.getByLabel('Satuan').selectOption('kg');
```

dengan:

```js
    await page.getByLabel('Satuan', { exact: true }).selectOption('kg');
```

Masih di file itu, ganti:

```js
    await expect(page.getByLabel('Satuan')).toHaveValue('kg');
```

dengan:

```js
    await expect(page.getByLabel('Satuan', { exact: true })).toHaveValue('kg');
```

### 7. README proyek

Perbarui `README.md` di akar proyek:

- Pada baris `Status`, ganti `Tugas 01 sampai 41` menjadi `Tugas 01 sampai 42`.
- Tepat di bawah butir **Tag chip**, tambahkan butir:

```markdown
- **Aksi massal barang**: di daftar barang, centang beberapa barang (atau pilih semua barang hasil filter), lalu tambah tag, hapus tag, ubah status, tandai sudah diperiksa, atau ubah satuan sekaligus. Barang yang tidak bisa diubah dilewati dan disebut alasannya
```

- Di tabel **Rute**, baris `Barang`, tambahkan `` `POST /products/bulk-action` `` di akhir, setelah `` `POST /products/bulk-price` ``.

Bagian lain README tidak diubah.

## Tes yang wajib ada

Buat `tests/Feature/ProductBulkActionTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Enums\ProductStatus;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\Tag;
use App\Models\User;
use App\Services\ProductService;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProductBulkActionTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    private function product(string $name, string $unit = 'pcs', array $tags = [], ProductStatus $status = ProductStatus::Active, int $price = 1000): Product
    {
        $product = Product::factory()->create(['name' => $name, 'unit' => $unit, 'status' => $status]);
        ProductPrice::factory()->for($product)->create(['sell_price' => $price, 'effective_from' => now()->subDay()]);
        app(ProductService::class)->syncTags($product, $tags);

        return $product;
    }

    private function bulk(array $data)
    {
        return $this->from('/products')->post('/products/bulk-action', array_merge(['scope' => 'selected'], $data));
    }

    private function tagsOf(Product $product): array
    {
        return $product->fresh()->tags->pluck('name')->all();
    }

    public function test_list_shows_checkboxes_and_bulk_form(): void
    {
        $gula = $this->product('GULA');

        $this->get('/products')
            ->assertOk()
            ->assertSee('id="product-bulk-form"', false)
            ->assertSee('name="product_ids[]" value="'.$gula->id.'" form="product-bulk-form"', false)
            ->assertSee('Pilih semua di halaman ini')
            ->assertSee('Pilih semua 1 barang hasil filter')
            ->assertSeeInOrder(['Tambah tag', 'Hapus tag', 'Ubah status', 'Tandai sudah diperiksa', 'Ubah satuan']);
    }

    public function test_add_tags_keeps_existing_tags_and_spelling(): void
    {
        Tag::create(['name' => 'Sembako']);
        $gula = $this->product('GULA', tags: ['Dapur']);
        $teh = $this->product('TEH', tags: ['Sembako']);
        $kopi = $this->product('KOPI');

        $this->bulk(['action' => 'add_tags', 'product_ids' => [$gula->id, $teh->id], 'tags' => ['SEMBAKO', ' Promo ']])
            ->assertRedirect('/products')
            ->assertSessionHas('success', '2 barang diubah.');

        $this->assertSame(['Dapur', 'Promo', 'Sembako'], $this->tagsOf($gula));
        $this->assertSame(['Promo', 'Sembako'], $this->tagsOf($teh));
        $this->assertSame([], $this->tagsOf($kopi));
        $this->assertSame(3, Tag::count());
    }

    public function test_add_tags_skips_product_that_would_have_more_than_ten_tags(): void
    {
        $full = $this->product('PENUH', tags: array_map(fn ($i) => 'T'.$i, range(1, 10)));
        $gula = $this->product('GULA');

        $this->bulk(['action' => 'add_tags', 'product_ids' => [$full->id, $gula->id], 'tags' => ['Baru']])
            ->assertSessionHas('success', '1 barang diubah. 1 barang dilewati: tag akan lebih dari 10 (1).');

        $this->assertCount(10, $this->tagsOf($full));
        $this->assertSame(['Baru'], $this->tagsOf($gula));
    }

    public function test_remove_tags_ignores_letter_case_and_keeps_other_tags(): void
    {
        $gula = $this->product('GULA', tags: ['Sembako', 'Promo']);
        $teh = $this->product('TEH', tags: ['Minuman']);

        $this->bulk(['action' => 'remove_tags', 'product_ids' => [$gula->id, $teh->id], 'tags' => ['promo']])
            ->assertSessionHas('success', '1 barang diubah.');

        $this->assertSame(['Sembako'], $this->tagsOf($gula));
        $this->assertSame(['Minuman'], $this->tagsOf($teh));
    }

    public function test_set_status_includes_needs_review_products(): void
    {
        $gula = $this->product('GULA');
        $teh = $this->product('TEH', status: ProductStatus::NeedsReview);
        $kopi = $this->product('KOPI', status: ProductStatus::Inactive);

        $this->bulk(['action' => 'set_status', 'new_status' => 'inactive', 'product_ids' => [$gula->id, $teh->id, $kopi->id]])
            ->assertSessionHas('success', '2 barang diubah.');

        $this->assertSame(ProductStatus::Inactive, $gula->fresh()->status);
        $this->assertSame(ProductStatus::Inactive, $teh->fresh()->status);
        $this->assertSame(ProductStatus::Inactive, $kopi->fresh()->status);
    }

    public function test_mark_reviewed_only_changes_needs_review_products(): void
    {
        $teh = $this->product('TEH', status: ProductStatus::NeedsReview);
        $kopi = $this->product('KOPI', status: ProductStatus::Inactive);

        $this->bulk(['action' => 'mark_reviewed', 'product_ids' => [$teh->id, $kopi->id]])
            ->assertSessionHas('success', '1 barang diubah.');

        $this->assertSame(ProductStatus::Active, $teh->fresh()->status);
        $this->assertSame(ProductStatus::Inactive, $kopi->fresh()->status);
    }

    public function test_set_unit_skips_used_products_and_duplicates(): void
    {
        $used = $this->product('BERAS', 'pcs');
        app(TransactionService::class)->create([
            'transacted_at' => now()->subHour()->format('Y-m-d H:i'),
            'payment_status' => 'paid',
            'customer' => null,
            'items' => [['product_id' => $used->id, 'quantity' => 1, 'unit_price' => 1000]],
        ]);
        $this->product('GULA', 'kg');
        $gulaPcs = $this->product('GULA', 'pcs');
        $teh = $this->product('TEH', 'pcs');
        $kopi = $this->product('KOPI', 'kg');

        $this->bulk(['action' => 'set_unit', 'new_unit' => 'kg', 'product_ids' => [$used->id, $gulaPcs->id, $teh->id, $kopi->id]])
            ->assertSessionHas('success', '1 barang diubah. 2 barang dilewati: sudah dipakai di transaksi (1), sudah ada barang dengan nama dan satuan itu (1).');

        $this->assertSame('pcs', $used->fresh()->unit);
        $this->assertSame('pcs', $gulaPcs->fresh()->unit);
        $this->assertSame('kg', $teh->fresh()->unit);
        $this->assertSame('kg', $kopi->fresh()->unit);
    }

    public function test_filtered_scope_changes_every_matching_product_on_all_pages(): void
    {
        foreach (range(1, 25) as $i) {
            $this->product('SABUN '.$i, tags: ['Kebersihan']);
        }
        $gula = $this->product('GULA', tags: ['Sembako']);

        $this->bulk([
            'action' => 'set_status',
            'new_status' => 'inactive',
            'scope' => 'filtered',
            'filter_query' => 'tags%5B0%5D=Kebersihan&sort=name_desc',
            'product_ids' => [$gula->id], // diabaikan jika semua hasil filter dipilih
        ])->assertRedirect('/products?tags%5B0%5D=Kebersihan&sort=name_desc')
            ->assertSessionHas('success', '25 barang diubah.');

        $this->assertSame(25, Product::where('status', ProductStatus::Inactive)->count());
        $this->assertSame(ProductStatus::Active, $gula->fresh()->status);
    }

    public function test_filtered_scope_uses_search_and_price_filters(): void
    {
        $murah = $this->product('SABUN MURAH', price: 3000);
        $mahal = $this->product('SABUN MAHAL', price: 30000);
        $gula = $this->product('GULA', price: 3000);

        $this->bulk([
            'action' => 'add_tags',
            'tags' => ['Promo'],
            'scope' => 'filtered',
            'filter_query' => 'q=sabun&max_price=10.000',
        ])->assertSessionHas('success', '1 barang diubah.');

        $this->assertSame(['Promo'], $this->tagsOf($murah));
        $this->assertSame([], $this->tagsOf($mahal));
        $this->assertSame([], $this->tagsOf($gula));
    }

    public function test_validation_messages(): void
    {
        $gula = $this->product('GULA');

        $this->bulk(['product_ids' => [$gula->id]])->assertSessionHasErrors(['action' => 'Pilih aksi.']);
        $this->bulk(['action' => 'mark_reviewed'])->assertSessionHasErrors(['product_ids' => 'Pilih minimal satu barang.']);
        $this->bulk(['action' => 'add_tags', 'product_ids' => [$gula->id]])->assertSessionHasErrors(['tags' => 'Isi minimal satu tag.']);
        $this->bulk(['action' => 'add_tags', 'product_ids' => [$gula->id], 'tags' => [' ']])->assertSessionHasErrors(['tags' => 'Isi minimal satu tag.']);
        $this->bulk(['action' => 'set_status', 'product_ids' => [$gula->id]])->assertSessionHasErrors(['new_status' => 'Pilih status.']);
        $this->bulk(['action' => 'set_status', 'new_status' => 'merged', 'product_ids' => [$gula->id]])->assertSessionHasErrors('new_status');
        $this->bulk(['action' => 'set_unit', 'product_ids' => [$gula->id]])->assertSessionHasErrors(['new_unit' => 'Pilih satuan.']);
        $this->bulk(['action' => 'add_tags', 'product_ids' => [$gula->id], 'tags' => [str_repeat('a', 51)]])
            ->assertSessionHasErrors(['tags.0' => 'Nama tag paling banyak 50 huruf.']);
    }

    public function test_list_shows_bulk_error(): void
    {
        $gula = $this->product('GULA');

        $this->bulk(['action' => 'set_unit', 'product_ids' => [$gula->id]]);

        $this->get('/products')->assertOk()->assertSee('<div class="alert alert-danger py-2 small">Pilih satuan.</div>', false);
    }

    public function test_merged_or_unknown_products_are_not_changed(): void
    {
        $merged = $this->product('LAMA', status: ProductStatus::Merged);

        $this->bulk(['action' => 'set_status', 'new_status' => 'inactive', 'product_ids' => [$merged->id, 99999]])
            ->assertSessionHasErrors(['product_ids' => 'Pilih minimal satu barang.']);

        $this->bulk(['action' => 'set_status', 'new_status' => 'inactive', 'scope' => 'filtered', 'filter_query' => 'status=merged'])
            ->assertSessionHasErrors(['product_ids' => 'Pilih minimal satu barang.']);

        $this->assertSame(ProductStatus::Merged, $merged->fresh()->status);
    }

    public function test_nothing_changed_message(): void
    {
        $gula = $this->product('GULA');

        $this->bulk(['action' => 'mark_reviewed', 'product_ids' => [$gula->id]])
            ->assertSessionHas('success', 'Tidak ada barang yang berubah.');
    }
}
```

Buat `tests/e2e/aksi-massal-barang.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

async function createProduct(page, name, tag) {
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await page.getByLabel('Satuan').selectOption('pcs');
    await page.getByLabel('Harga jual').fill('1000');
    const chipText = page.getByRole('combobox', { name: 'Tag' });
    await chipText.fill(tag);
    await chipText.press('Enter');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
}

// Daftar barang yang disaring dengan satu tag, agar tes tidak tersandung barang dari tes lain.
async function openTag(page, tag) {
    await page.goto(`/products?tags[]=${encodeURIComponent(tag)}`);
}

test('aksi massal: centang barang lalu tambah tag dan ubah status', async ({ page }) => {
    const suffix = Date.now();
    const group = `Massal ${suffix}`;
    const names = [`Massal A ${suffix}`, `Massal B ${suffix}`, `Massal C ${suffix}`].map((n) => n.toUpperCase());

    for (const name of names) {
        await createProduct(page, name, group);
    }

    await openTag(page, group);
    const submit = page.getByRole('button', { name: 'Terapkan' });
    await expect(page.getByText('0 barang dipilih')).toBeVisible();
    await expect(submit).toBeDisabled();

    // Centang dua barang, pilih aksi "Tambah tag".
    await page.getByRole('checkbox', { name: `Pilih ${names[0]}` }).check();
    await page.getByRole('checkbox', { name: `Pilih ${names[1]}` }).check();
    await expect(page.getByText('2 barang dipilih')).toBeVisible();
    await page.getByLabel('Aksi', { exact: true }).selectOption('add_tags');
    await page.getByRole('combobox', { name: 'Tag' }).fill(`Promo ${suffix}`);

    // Rapi di layar HP.
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    page.once('dialog', (dialog) => {
        expect(dialog.message()).toBe('Tambah tag untuk 2 barang?');
        dialog.accept();
    });
    await submit.click();
    await expect(page.getByText('2 barang diubah.')).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`tags%5B0%5D=Massal`));
    await expect(page.locator('.list-group-item').getByText(`Promo ${suffix}`, { exact: true })).toHaveCount(2);

    // Batal di dialog konfirmasi: tidak ada yang berubah.
    await page.getByRole('checkbox', { name: `Pilih ${names[2]}` }).check();
    await page.getByLabel('Aksi', { exact: true }).selectOption('set_status');
    await page.getByLabel('Status baru').selectOption('inactive');
    page.once('dialog', (dialog) => dialog.dismiss());
    await submit.click();
    await expect(page.locator('.list-group-item').getByText('Nonaktif')).toHaveCount(0);

    // Semua hasil filter: ketiga barang menjadi Nonaktif.
    await page.getByLabel(/Pilih semua 3 barang hasil filter/).check();
    await expect(page.getByText('3 barang dipilih')).toBeVisible();
    await expect(page.getByRole('checkbox', { name: `Pilih ${names[0]}` })).toBeDisabled();
    page.once('dialog', (dialog) => {
        expect(dialog.message()).toBe('Ubah status untuk 3 barang?');
        dialog.accept();
    });
    await submit.click();
    await expect(page.getByText('3 barang diubah.')).toBeVisible();
    await expect(page.locator('.list-group-item').getByText('Nonaktif')).toHaveCount(3);
});

test('aksi massal: ubah satuan, klik nama barang tetap membuka detail', async ({ page }) => {
    const suffix = Date.now();
    const group = `Satuan ${suffix}`;
    const name = `Satuan A ${suffix}`.toUpperCase();

    await createProduct(page, name, group);
    await openTag(page, group);

    await page.getByRole('checkbox', { name: `Pilih ${name}` }).check();
    await page.getByLabel('Aksi', { exact: true }).selectOption('set_unit');
    await expect(page.getByText('Barang yang sudah dipakai di transaksi dilewati.')).toBeVisible();
    await page.getByLabel('Satuan baru').selectOption('dus');
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Terapkan' }).click();
    await expect(page.getByText('1 barang diubah.')).toBeVisible();

    await page.getByText(name, { exact: true }).click();
    await page.waitForURL(/\/products\/\d+$/);
    await expect(page.getByText('dus', { exact: true })).toBeVisible();
});
```

## Kriteria selesai

- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua. Jumlah tes bertambah 13.
- [ ] `npm run test:e2e` lulus semua. Jumlah tes bertambah 2.
- [ ] Mencentang dua barang, memilih "Tambah tag", lalu "Terapkan" menambah tag ke dua barang itu saja.
- [ ] "Pilih semua N barang hasil filter" mengubah semua barang hasil filter, termasuk yang ada di halaman berikutnya.
- [ ] Menekan "Batal" di dialog konfirmasi tidak mengubah apa pun.
- [ ] "Ubah satuan" melewati barang yang sudah dipakai di transaksi dan menyebut alasannya.
- [ ] Mengetuk nama barang di daftar tetap membuka halaman detail.
- [ ] Rapi di lebar 375px.
- [ ] `README.md` proyek sudah diperbarui.

Pada laporan selesai, tambahkan baris `Hasil npm run test:e2e: <jumlah lulus dan gagal, atau "tidak dijalankan" beserta alasannya>` di bawah `Hasil npm run build`.

## Jangan lakukan

- Jangan membuat komponen Livewire untuk aksi massal. Pakai form biasa dan `product-bulk.js`.
- Jangan menambah aksi ubah nama, ubah harga, hapus barang, atau gabung barang.
- Jangan mengubah satuan barang yang sudah dipakai di transaksi.
- Jangan menulis query filter kedua di `bulkAction`. Pakai `filteredQuery()`.
- Jangan menyimpan pilihan centang di sesi, cookie, atau `localStorage`.
- Jangan memasang paket apa pun.
- Jangan mengubah tes lama selain yang disebut di langkah 6.
