# Tugas 41: Kategori Diganti Menjadi Tag

Baca dulu: `00-aturan-umum.md`
Prasyarat: tugas 01 sampai 40 selesai. Tugas ini mengganti nama fitur kategori chip dari tugas 33.

## Tujuan

Pemilik lebih suka menyebut label barang "tag" daripada "kategori". Satu barang memang boleh punya banyak label, dan itu lebih cocok disebut tag.

Setelah tugas ini, kata "kategori" tidak muncul lagi di layar. Nama di kode dan database juga diganti agar sama dengan yang tampil di layar. Cara kerjanya tidak berubah sama sekali.

| Hal | Lama (tugas 33) | Baru |
|---|---|---|
| Teks di layar | "Kategori", "kategori" | "Tag", "tag" |
| Tabel | `categories` dan `category_product` (`category_id`, `product_id`) | `tags` dan `product_tag` (`product_id`, `tag_id`) |
| Model | `App\Models\Category` | `App\Models\Tag` (file `Category.php` dihapus) |
| Relasi | `Product::categories()` | `Product::tags()` |
| Layanan | `ProductService::normalizeCategories()`, `syncCategories()`, parameter `create(..., array $categories = [])` | `normalizeTags()`, `syncTags()`, `create(..., array $tags = [])` |
| Isian form dan URL | `categories[]` | `tags[]` |
| View | `products/_categories.blade.php` | `products/_tags.blade.php` |
| Pesan galat | "Kategori paling banyak 10." dan "Nama kategori paling banyak 50 huruf." | "Tag paling banyak 10." dan "Nama tag paling banyak 50 huruf." |
| Data | | Semua tag dan hubungannya ke barang tetap ada, dengan `id` yang sama |
| Tautan lama `?categories[]=...` | Menyaring daftar barang | Diabaikan (tidak menyaring) |

Batas, aturan perapian nama, filter ATAU, chip di form, dan datalist saran sama persis seperti tugas 33.

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 33, migrasi `2026_12_08_000002_create_categories_tables.php` | Membuat `categories` dan `category_product` | Tidak diubah. Migrasi baru tugas 41 menyalin datanya ke `tags` dan `product_tag`, lalu menghapus tabel lama |
| 33, `chip-input.js` | Tombol hapus chip berlabel "Hapus kategori ..." | "Hapus tag ..." |
| 33, tes `ProductCategoryTest` | Nama kategori | Diganti `ProductTagTest` (langkah 9) |
| 33, tes e2e `kategori-chip.spec.js` | Label "Kategori" | Diganti `tag-chip.spec.js` (langkah 9) |
| 33, tes `ProductListFilterTest::test_filter_by_category_chips_matches_any_selected_category` | `categories[]` | Diganti (langkah 9) |
| 00-aturan-umum, kamus | Kategori = `categories` | Tag = `tags` |

Mengganti dan menghapus tes lama di atas adalah pengecualian yang diizinkan, karena nama yang diuji memang berubah. Tes di `ProductTagTest` mencakup semua yang diuji `ProductCategoryTest`. Jangan mengubah tes lain.

Tes e2e dijalankan seperti di tugas 11. Lihat bagian "Tentang tes e2e" di `11-alur-tambah-barang-dan-pelanggan.md`.

## Yang dibuat

- `database/migrations/2026_12_13_000001_rename_categories_to_tags.php`
- `app/Models/Tag.php`
- `resources/views/products/_tags.blade.php`
- `tests/Feature/ProductTagTest.php`
- `tests/e2e/tag-chip.spec.js`

## Yang dihapus

- `app/Models/Category.php`
- `resources/views/products/_categories.blade.php`
- `tests/Feature/ProductCategoryTest.php`
- `tests/e2e/kategori-chip.spec.js`

Hapus file ini dengan `git rm` setelah file penggantinya dibuat.

## Yang diubah

- `app/Models/Product.php`
- `app/Services/ProductService.php`
- `app/Http/Controllers/ProductController.php`
- `resources/views/products/_form.blade.php`
- `resources/views/products/index.blade.php`
- `resources/views/products/show.blade.php`
- `resources/js/chip-input.js`
- `resources/css/app.css`
- `tests/Feature/ProductListFilterTest.php`
- `README.md` di akar proyek

## Langkah

### 1. Migrasi

Buat `database/migrations/2026_12_13_000001_rename_categories_to_tags.php` dengan isi persis ini:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Tugas 41: "kategori" diganti "tag". Tabel categories menjadi tags dan category_product menjadi product_tag.
 * Tabel baru dibuat lalu datanya disalin (id tetap sama), agar jalan sama di SQLite dan MySQL.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tags', function (Blueprint $table) {
            $table->id();
            $table->string('name', 50)->unique();
            $table->timestamps();
        });

        Schema::create('product_tag', function (Blueprint $table) {
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->foreignId('tag_id')->constrained()->cascadeOnDelete();
            $table->primary(['product_id', 'tag_id']);
        });

        foreach (DB::table('categories')->orderBy('id')->get() as $row) {
            DB::table('tags')->insert([
                'id' => $row->id,
                'name' => $row->name,
                'created_at' => $row->created_at,
                'updated_at' => $row->updated_at,
            ]);
        }

        foreach (DB::table('category_product')->orderBy('product_id')->orderBy('category_id')->get() as $row) {
            DB::table('product_tag')->insert(['product_id' => $row->product_id, 'tag_id' => $row->category_id]);
        }

        Schema::dropIfExists('category_product');
        Schema::dropIfExists('categories');
    }

    public function down(): void
    {
        Schema::create('categories', function (Blueprint $table) {
            $table->id();
            $table->string('name', 50)->unique();
            $table->timestamps();
        });

        Schema::create('category_product', function (Blueprint $table) {
            $table->foreignId('category_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->primary(['category_id', 'product_id']);
        });

        foreach (DB::table('tags')->orderBy('id')->get() as $row) {
            DB::table('categories')->insert([
                'id' => $row->id,
                'name' => $row->name,
                'created_at' => $row->created_at,
                'updated_at' => $row->updated_at,
            ]);
        }

        foreach (DB::table('product_tag')->orderBy('tag_id')->orderBy('product_id')->get() as $row) {
            DB::table('category_product')->insert(['category_id' => $row->tag_id, 'product_id' => $row->product_id]);
        }

        Schema::dropIfExists('product_tag');
        Schema::dropIfExists('tags');
    }
};
```

Tabel baru dibuat lalu datanya disalin (bukan `Schema::rename`), agar hasilnya sama di SQLite dan MySQL. Jangan mengubah migrasi tugas 33.

### 2. Model

Buat `app/Models/Tag.php` dengan isi persis ini:

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

#[Fillable(['name'])]
class Tag extends Model
{
    public function products(): BelongsToMany
    {
        return $this->belongsToMany(Product::class);
    }
}
```

Setelah itu hapus file `app/Models/Category.php`.

Di `app/Models/Product.php`, ganti:

```php
     * Kategori barang (chip), urut nama. Sejak tugas 33.
     */
    public function categories(): BelongsToMany
    {
        return $this->belongsToMany(Category::class)->orderBy('categories.name');
    }
```

dengan:

```php
     * Tag barang (chip), urut nama. Sejak tugas 33, bernama "tag" sejak tugas 41.
     */
    public function tags(): BelongsToMany
    {
        return $this->belongsToMany(Tag::class)->orderBy('tags.name');
    }
```

Laravel menamai tabel penghubung `product_tag` dengan kolom `product_id` dan `tag_id` secara otomatis. Jangan menulis nama tabel atau kolom di `belongsToMany`.

### 3. ProductService

Ganti seluruh isi `app/Services/ProductService.php` dengan:

```php
<?php

namespace App\Services;

use App\Enums\ProductStatus;
use App\Models\Tag;
use App\Models\Product;
use App\Models\ProductPrice;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;

class ProductService
{
    public static function normalizeName(string $name): string
    {
        return mb_strtoupper(trim($name));
    }

    /**
     * Rapikan daftar nama tag: spasi dirapikan, isian kosong dibuang, nama ganda
     * (tanpa beda huruf besar/kecil) hanya diambil sekali. Urutan isian dipertahankan.
     *
     * @return list<string>
     */
    public static function normalizeTags(array $names): array
    {
        $result = [];

        foreach ($names as $name) {
            $name = trim(preg_replace('/\s+/u', ' ', (string) $name));

            if ($name !== '') {
                $result[mb_strtolower($name)] ??= $name;
            }
        }

        return array_values($result);
    }

    /**
     * Ganti semua tag barang dengan daftar nama ini. Tag yang sudah ada dipakai lagi
     * (dicocokkan tanpa beda huruf besar/kecil, ejaan lama dipertahankan); yang belum ada dibuat.
     */
    public function syncTags(Product $product, array $names): void
    {
        $ids = [];

        foreach (self::normalizeTags($names) as $name) {
            $existing = Tag::query()->whereRaw('LOWER(name) = ?', [mb_strtolower($name)])->first();
            $ids[] = ($existing ?? Tag::create(['name' => $name]))->id;
        }

        $product->tags()->sync($ids);
    }

    public function findByNameAndUnit(string $name, string $unit): ?Product
    {
        $lowerName = mb_strtolower(trim($name));

        return Product::selectable()
            ->whereRaw('LOWER(name) = ?', [$lowerName])
            ->where('unit', $unit)
            ->first();
    }

    public function create(
        string $name,
        string $unit,
        int $sellPrice,
        ?int $costPrice = null,
        ProductStatus $status = ProductStatus::Active,
        ?int $sourceTransactionId = null,
        array $tags = [],
        ?string $code = null,
    ): Product {
        return DB::transaction(function () use ($name, $unit, $sellPrice, $costPrice, $status, $sourceTransactionId, $tags, $code) {
            $product = Product::create([
                'name' => self::normalizeName($name),
                'unit' => $unit,
                'code' => $code,
                'status' => $status,
                'created_from_transaction_id' => $sourceTransactionId,
            ]);

            $this->addPrice($product, $sellPrice, $costPrice, null, $sourceTransactionId);
            $this->syncTags($product, $tags);

            return $product;
        });
    }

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

    public function addPrice(
        Product $product,
        int $sellPrice,
        ?int $costPrice = null,
        ?string $note = null,
        ?int $sourceTransactionId = null,
        ?CarbonInterface $effectiveFrom = null,
    ): ProductPrice {
        return $product->prices()->create([
            'sell_price' => $sellPrice,
            'cost_price' => $costPrice,
            'effective_from' => $effectiveFrom ?? now(),
            'source_transaction_id' => $sourceTransactionId,
            'note' => $note,
        ]);
    }
}
```

Yang berubah hanya nama: `Category` menjadi `Tag`, `normalizeCategories` menjadi `normalizeTags`, `syncCategories` menjadi `syncTags`, `$categories` menjadi `$tags`, dan kata "kategori" di komentar menjadi "tag". Isi logika tidak berubah.

### 4. ProductController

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
use App\Services\ProductSearchService;
use App\Services\ProductService;
use App\Support\Parse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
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

        $validated = $request->validate([
            'q' => ['nullable', 'string', 'max:255'],
            'status' => ['nullable', Rule::enum(ProductStatus::class)],
            'unit' => ['nullable', Rule::in(config('shop.units'))],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['string', 'max:50'],
            'min_price' => ['nullable', 'integer', 'min:0'],
            'max_price' => ['nullable', 'integer', 'min:0'],
            'sort' => ['nullable', Rule::in(array_keys(self::SORTS))],
        ]);

        $query = Product::query()->select('products.*')->with('currentPrice', 'tags');

        if (! empty($validated['status'])) {
            $query->where('status', $validated['status']);
        } else {
            $query->where('status', '!=', ProductStatus::Merged);
        }

        if (! empty($validated['unit'])) {
            $query->where('unit', $validated['unit']);
        }

        // Beberapa chip tag: barang tampil jika punya salah satunya (ATAU).
        $selectedTags = array_values(array_filter($validated['tags'] ?? [], fn ($name) => $name !== ''));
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

Yang berubah hanya nama: `CATEGORY_MESSAGES` menjadi `TAG_MESSAGES` (beserta isi pesannya), isian `categories` menjadi `tags`, variabel view `categories`, `selectedCategories`, `categoryOptions` menjadi `tags`, `selectedTags`, `tagOptions`, dan method `categoryOptions()` menjadi `tagOptions()`.

### 5. View

Buat `resources/views/products/_tags.blade.php` dengan isi persis ini:

```blade
{{-- Chip tag barang (tugas 33, bernama "tag" sejak tugas 41). $tags: koleksi Tag. --}}
@foreach ($tags as $tag)
    <span class="badge rounded-pill text-bg-light border fw-normal">{{ $tag->name }}</span>
@endforeach
```

Setelah itu hapus file `resources/views/products/_categories.blade.php`.

Ganti seluruh isi `resources/views/products/_form.blade.php` dengan:

```blade
@php($editing = isset($product))
<div class="mb-3">
    <label for="name" class="form-label">Nama</label>
    <input type="text" id="name" name="name" value="{{ old('name', $product->name ?? '') }}" class="form-control text-uppercase @error('name') is-invalid @enderror" autocapitalize="characters" required>
    @error('name')<div class="invalid-feedback">{{ $message }}</div>@enderror
</div>
<div class="mb-3">
    <label for="unit" class="form-label">Satuan</label>
    <select id="unit" name="unit" class="form-select @error('unit') is-invalid @enderror" required>
        <option value="">Pilih satuan</option>
        @foreach (config('shop.units') as $unit)
            <option value="{{ $unit }}" @selected(old('unit', $product->unit ?? '') === $unit)>{{ $unit }}</option>
        @endforeach
    </select>
    @error('unit')<div class="invalid-feedback">{{ $message }}</div>@enderror
</div>
@php($selectedTags = old('tags', $editing ? $product->tags->pluck('name')->all() : []))
<div class="mb-3">
    <label for="tag-input" class="form-label">Tag</label>
    {{-- Chip tag (tugas 33). chip-input.js menambah dan menghapus chip beserta input tersembunyinya. --}}
    <div class="form-control d-flex flex-wrap gap-1 align-items-center chip-box @if ($errors->has('tags') || $errors->has('tags.*')) is-invalid @endif" data-chip-input="tags[]">
        @foreach ($selectedTags as $name)
            <span class="badge rounded-pill text-bg-secondary d-inline-flex align-items-center gap-1" data-chip>
                <span>{{ $name }}</span>
                <input type="hidden" name="tags[]" value="{{ $name }}">
                <button type="button" class="btn-close btn-close-white chip-close" aria-label="Hapus tag {{ $name }}" data-chip-remove></button>
            </span>
        @endforeach
        <input type="text" id="tag-input" class="chip-text" list="tag-options" autocomplete="off" enterkeyhint="enter" placeholder="Ketik lalu Enter" data-chip-text>
    </div>
    <datalist id="tag-options">
        @foreach ($tagOptions as $option)
            <option value="{{ $option }}"></option>
        @endforeach
    </datalist>
    @if ($errors->has('tags') || $errors->has('tags.*'))
        <div class="invalid-feedback">{{ $errors->first('tags') ?: $errors->first('tags.*') }}</div>
    @else
        <div class="form-text">Bisa lebih dari satu. Tekan Enter atau koma setelah mengetik satu tag.</div>
    @endif
</div>
<div class="mb-3">
    <label for="code" class="form-label">Kode</label>
    <input type="text" id="code" name="code" value="{{ old('code', $product->code ?? '') }}" class="form-control @error('code') is-invalid @enderror">
    @error('code')<div class="invalid-feedback">{{ $message }}</div>@enderror
</div>
@unless ($editing)
    <div class="mb-3">
        <label for="sell_price" class="form-label">Harga jual</label>
        <input type="text" id="sell_price" name="sell_price" value="{{ \App\Support\Format::thousands(old('sell_price')) }}" inputmode="numeric" autocomplete="off" data-rupiah class="form-control @error('sell_price') is-invalid @enderror" required>
        @error('sell_price')<div class="invalid-feedback">{{ $message }}</div>@enderror
    </div>
    <div class="mb-3">
        <label for="cost_price" class="form-label">Harga modal</label>
        <input type="text" id="cost_price" name="cost_price" value="{{ \App\Support\Format::thousands(old('cost_price')) }}" inputmode="numeric" autocomplete="off" data-rupiah class="form-control @error('cost_price') is-invalid @enderror">
        @error('cost_price')<div class="invalid-feedback">{{ $message }}</div>@enderror
    </div>
@endunless
@if ($editing && $product->status !== \App\Enums\ProductStatus::NeedsReview)
    <div class="mb-3">
        <label for="status" class="form-label">Status</label>
        <select id="status" name="status" class="form-select @error('status') is-invalid @enderror">
            <option value="active" @selected(old('status', $product->status->value) === 'active')>Aktif</option>
            <option value="inactive" @selected(old('status', $product->status->value) === 'inactive')>Nonaktif</option>
        </select>
        @error('status')<div class="invalid-feedback">{{ $message }}</div>@enderror
    </div>
@endif
```

Di `resources/views/products/index.blade.php`, ganti:

```blade
                    <div class="form-label small mb-1">Kategori <span class="text-muted">(pilih satu atau lebih)</span></div>
                    <div class="d-flex flex-wrap gap-1">
                        @forelse ($categories as $category)
                            <input type="checkbox" class="btn-check" name="categories[]" value="{{ $category }}" id="filter-category-{{ $loop->index }}" autocomplete="off" @checked(in_array($category, $selectedCategories, true))>
                            <label class="btn btn-sm btn-outline-secondary rounded-pill" for="filter-category-{{ $loop->index }}">{{ $category }}</label>
                        @empty
                            <span class="small text-muted">Belum ada kategori.</span>
                        @endforelse
```

dengan:

```blade
                    <div class="form-label small mb-1">Tag <span class="text-muted">(pilih satu atau lebih)</span></div>
                    <div class="d-flex flex-wrap gap-1">
                        @forelse ($tags as $tag)
                            <input type="checkbox" class="btn-check" name="tags[]" value="{{ $tag }}" id="filter-tag-{{ $loop->index }}" autocomplete="off" @checked(in_array($tag, $selectedTags, true))>
                            <label class="btn btn-sm btn-outline-secondary rounded-pill" for="filter-tag-{{ $loop->index }}">{{ $tag }}</label>
                        @empty
                            <span class="small text-muted">Belum ada tag.</span>
                        @endforelse
```

Masih di file itu, ganti:

```blade
                            @if ($product->categories->isNotEmpty())
                                <div>@include('products._categories', ['categories' => $product->categories])</div>
                            @endif
```

dengan:

```blade
                            @if ($product->tags->isNotEmpty())
                                <div>@include('products._tags', ['tags' => $product->tags])</div>
                            @endif
```

Di `resources/views/products/show.blade.php`, ganti:

```blade
                <dt class="col-5">Kategori</dt>
                <dd class="col-7">
                    @if ($product->categories->isEmpty())
                        -
                    @else
                        @include('products._categories', ['categories' => $product->categories])
                    @endif
```

dengan:

```blade
                <dt class="col-5">Tag</dt>
                <dd class="col-7">
                    @if ($product->tags->isEmpty())
                        -
                    @else
                        @include('products._tags', ['tags' => $product->tags])
                    @endif
```

### 6. JavaScript dan CSS

Di `resources/js/chip-input.js`, ganti:

```js
// Kolom chip kategori (tugas 33).
```

dengan:

```js
// Kolom chip tag (tugas 33, bernama "tag" sejak tugas 41).
```

Masih di file itu, ganti:

```js
    remove.setAttribute('aria-label', `Hapus kategori ${name}`);
```

dengan:

```js
    remove.setAttribute('aria-label', `Hapus tag ${name}`);
```

Di `resources/css/app.css`, ganti:

```css
/* Kolom chip kategori (tugas 33). */
```

dengan:

```css
/* Kolom chip tag (tugas 33, bernama "tag" sejak tugas 41). */
```

### 7. Periksa sisa kata "kategori"

Jalankan pencarian teks `categor` dan `kategori` (huruf besar/kecil diabaikan) di folder `app`, `resources/views`, `resources/js`, `resources/css`, dan `routes`. Hasilnya harus kosong. Pengecualian: folder `database/migrations` (migrasi lama tetap memakai nama lama).

### 8. README proyek

Perbarui `README.md` di akar proyek:

- Pada baris `Status`, ganti `Tugas 01 sampai 40` menjadi `Tugas 01 sampai 41`.
- Di butir **Filter dan urutan barang**, ganti `per satuan, kategori, dan rentang harga` menjadi `per satuan, tag, dan rentang harga`.
- Ganti seluruh butir **Kategori chip** dengan:

```markdown
- **Tag chip**: satu barang bisa punya beberapa tag (dulu bernama kategori). Di form barang, ketik tag lalu tekan Enter atau koma untuk menjadikannya chip. Filter daftar barang memakai chip yang bisa dipilih lebih dari satu (barang tampil jika punya salah satunya)
```

Bagian lain README tidak diubah.

### 9. Tes lama

Hapus `tests/Feature/ProductCategoryTest.php` dan `tests/e2e/kategori-chip.spec.js`. Penggantinya dibuat di bagian "Tes yang wajib ada".

Di `tests/Feature/ProductListFilterTest.php`, ganti method ini:

```php
    public function test_filter_by_category_chips_matches_any_selected_category(): void
    {
        $service = app(ProductService::class);
        $service->syncCategories($this->product('GULA', 'kg', 18000), ['Sembako']);
        $service->syncCategories($this->product('SABUN', 'pcs', 4000), ['Kebersihan']);
        $service->syncCategories($this->product('TEH BOTOL', 'botol', 5000), ['Minuman', 'Sembako']);
        $this->product('TANPA KATEGORI', 'pcs', 1000);

        // Sejak tugas 33, filter kategori berupa chip (kotak centang) yang bisa dipilih lebih dari satu.
        $this->get('/products')
            ->assertOk()
            ->assertSee('name="categories[]" value="Kebersihan"', false)
            ->assertSee('name="categories[]" value="Minuman"', false)
            ->assertSee('name="categories[]" value="Sembako"', false);

        $this->get('/products?categories[]=Sembako')->assertOk()
            ->assertSee('GULA')->assertSee('TEH BOTOL')->assertDontSee('SABUN')->assertDontSee('TANPA KATEGORI');

        $this->get('/products?categories[]=Sembako&categories[]=Kebersihan')->assertOk()
            ->assertSee('GULA')->assertSee('SABUN')->assertSee('TEH BOTOL')->assertDontSee('TANPA KATEGORI');
    }
```

dengan:

```php
    public function test_filter_by_tag_chips_matches_any_selected_tag(): void
    {
        $service = app(ProductService::class);
        $service->syncTags($this->product('GULA', 'kg', 18000), ['Sembako']);
        $service->syncTags($this->product('SABUN', 'pcs', 4000), ['Kebersihan']);
        $service->syncTags($this->product('TEH BOTOL', 'botol', 5000), ['Minuman', 'Sembako']);
        $this->product('TANPA TAG', 'pcs', 1000);

        // Sejak tugas 33, filter berupa chip (kotak centang) yang bisa dipilih lebih dari satu. Bernama "tag" sejak tugas 41.
        $this->get('/products')
            ->assertOk()
            ->assertSee('name="tags[]" value="Kebersihan"', false)
            ->assertSee('name="tags[]" value="Minuman"', false)
            ->assertSee('name="tags[]" value="Sembako"', false);

        $this->get('/products?tags[]=Sembako')->assertOk()
            ->assertSee('GULA')->assertSee('TEH BOTOL')->assertDontSee('SABUN')->assertDontSee('TANPA TAG');

        $this->get('/products?tags[]=Sembako&tags[]=Kebersihan')->assertOk()
            ->assertSee('GULA')->assertSee('SABUN')->assertSee('TEH BOTOL')->assertDontSee('TANPA TAG');
    }
```

## Tes yang wajib ada

Buat `tests/Feature/ProductTagTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Models\Tag;
use App\Models\Product;
use App\Models\User;
use App\Services\ProductService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

/**
 * Tag barang berupa chip. Sampai tugas 40 bernama "kategori" (tes ini dulu ProductCategoryTest, tugas 33).
 */
class ProductTagTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    private function storeProduct(array $extra = []): Product
    {
        $this->post('/products', array_merge([
            'name' => 'Gula Pasir',
            'unit' => 'kg',
            'sell_price' => '18.000',
        ], $extra))->assertSessionHasNoErrors();

        return Product::where('name', 'GULA PASIR')->firstOrFail();
    }

    public function test_normalize_tags_trims_and_removes_duplicates(): void
    {
        $this->assertSame(
            ['Sembako', 'Minuman Dingin'],
            ProductService::normalizeTags([' Sembako ', '', 'sembako', 'Minuman   Dingin', null]),
        );
    }

    public function test_store_with_several_tags(): void
    {
        $product = $this->storeProduct(['tags' => ['Sembako', ' Kebutuhan Dapur ', 'sembako']]);

        $this->assertSame(['Kebutuhan Dapur', 'Sembako'], $product->tags->pluck('name')->all());
        $this->assertSame(2, Tag::count());
    }

    public function test_existing_tag_is_reused_with_its_original_spelling(): void
    {
        Tag::create(['name' => 'Sembako']);

        $product = $this->storeProduct(['tags' => ['SEMBAKO']]);

        $this->assertSame(['Sembako'], $product->tags->pluck('name')->all());
        $this->assertSame(1, Tag::count());
    }

    public function test_store_without_tags(): void
    {
        $product = $this->storeProduct();

        $this->assertCount(0, $product->tags);
    }

    public function test_update_replaces_tags(): void
    {
        $product = $this->storeProduct(['tags' => ['Sembako', 'Dapur']]);

        $this->put('/products/'.$product->id, [
            'name' => 'Gula Pasir',
            'unit' => 'kg',
            'tags' => ['Dapur', 'Promo'],
        ])->assertSessionHasNoErrors();

        $this->assertSame(['Dapur', 'Promo'], $product->fresh()->tags->pluck('name')->all());

        $this->put('/products/'.$product->id, ['name' => 'Gula Pasir', 'unit' => 'kg'])->assertSessionHasNoErrors();

        $this->assertCount(0, $product->fresh()->tags);
    }

    public function test_tag_validation(): void
    {
        $this->post('/products', [
            'name' => 'Kopi',
            'unit' => 'pcs',
            'sell_price' => '2.000',
            'tags' => [str_repeat('a', 51)],
        ])->assertSessionHasErrors(['tags.0' => 'Nama tag paling banyak 50 huruf.']);

        $this->post('/products', [
            'name' => 'Kopi',
            'unit' => 'pcs',
            'sell_price' => '2.000',
            'tags' => array_map(fn ($i) => 'K'.$i, range(1, 11)),
        ])->assertSessionHasErrors(['tags' => 'Tag paling banyak 10.']);
    }

    public function test_form_shows_chips_and_suggestions(): void
    {
        $product = $this->storeProduct(['tags' => ['Sembako']]);
        $this->storeProduct(['name' => 'Teh', 'unit' => 'pak', 'tags' => ['Minuman']]);

        $this->get('/products/create')
            ->assertOk()
            ->assertSee('data-chip-input="tags[]"', false)
            ->assertSee('<option value="Minuman"></option>', false)
            ->assertSee('<option value="Sembako"></option>', false);

        $this->get('/products/'.$product->id.'/edit')
            ->assertOk()
            ->assertSee('<input type="hidden" name="tags[]" value="Sembako">', false)
            ->assertSee('Hapus tag Sembako');
    }

    public function test_detail_and_list_show_tag_chips(): void
    {
        $product = $this->storeProduct(['tags' => ['Sembako', 'Dapur']]);

        $this->get('/products/'.$product->id)->assertOk()->assertSeeInOrder(['Tag', 'Dapur', 'Sembako']);
        $this->get('/products')->assertOk()->assertSee('rounded-pill text-bg-light border fw-normal">Sembako', false);
    }

    public function test_old_category_column_ends_up_as_tags(): void
    {
        // Mundur ke sebelum tugas 33: kolom teks products.category.
        $renameToTags = require database_path('migrations/2026_12_13_000001_rename_categories_to_tags.php');
        $createCategories = require database_path('migrations/2026_12_08_000002_create_categories_tables.php');
        $renameToTags->down();
        $createCategories->down();

        $this->assertTrue(Schema::hasColumn('products', 'category'));
        $gula = Product::factory()->create(['name' => 'GULA']);
        $teh = Product::factory()->create(['name' => 'TEH']);
        $kopi = Product::factory()->create(['name' => 'KOPI']);
        DB::table('products')->where('id', $gula->id)->update(['category' => ' Sembako ']);
        DB::table('products')->where('id', $teh->id)->update(['category' => 'sembako']);
        DB::table('products')->where('id', $kopi->id)->update(['category' => '']);

        $createCategories->up();
        $renameToTags->up();

        $this->assertFalse(Schema::hasColumn('products', 'category'));
        $this->assertSame(['Sembako'], Tag::pluck('name')->all());
        $this->assertSame(['Sembako'], $gula->tags()->pluck('name')->all());
        $this->assertSame(['Sembako'], $teh->tags()->pluck('name')->all());
        $this->assertCount(0, $kopi->tags()->get());
    }

    public function test_rename_migration_keeps_ids_and_links(): void
    {
        $migration = require database_path('migrations/2026_12_13_000001_rename_categories_to_tags.php');
        $migration->down();

        $this->assertTrue(Schema::hasTable('categories'));
        $this->assertFalse(Schema::hasTable('tags'));
        $gula = Product::factory()->create(['name' => 'GULA']);
        $teh = Product::factory()->create(['name' => 'TEH']);
        DB::table('categories')->insert([
            ['id' => 5, 'name' => 'Sembako', 'created_at' => now(), 'updated_at' => now()],
            ['id' => 9, 'name' => 'Minuman', 'created_at' => now(), 'updated_at' => now()],
        ]);
        DB::table('category_product')->insert([
            ['category_id' => 5, 'product_id' => $gula->id],
            ['category_id' => 5, 'product_id' => $teh->id],
            ['category_id' => 9, 'product_id' => $teh->id],
        ]);

        $migration->up();

        $this->assertFalse(Schema::hasTable('categories'));
        $this->assertFalse(Schema::hasTable('category_product'));
        $this->assertSame([5 => 'Sembako', 9 => 'Minuman'], Tag::orderBy('id')->pluck('name', 'id')->all());
        $this->assertSame(['Sembako'], $gula->tags()->pluck('name')->all());
        $this->assertSame(['Minuman', 'Sembako'], $teh->tags()->pluck('name')->all());

        // Tag baru tetap bisa dibuat setelah id disalin.
        app(ProductService::class)->syncTags($gula, ['Sembako', 'Promo']);
        $this->assertSame(['Promo', 'Sembako'], $gula->fresh()->tags->pluck('name')->all());
    }

    public function test_old_category_url_parameter_is_ignored(): void
    {
        $product = $this->storeProduct(['tags' => ['Sembako']]);
        $this->storeProduct(['name' => 'Sabun', 'unit' => 'pcs', 'tags' => ['Kebersihan']]);

        $this->get('/products?tags[]=Sembako')->assertOk()->assertSee($product->name)->assertDontSee('SABUN');
        $this->get('/products?categories[]=Sembako')->assertOk()->assertSee('SABUN');
    }
}
```

Tes `test_old_category_column_ends_up_as_tags` menjalankan mundur migrasi tugas 41 lalu tugas 33, lalu maju lagi. Itu menggantikan tes migrasi di `ProductCategoryTest` yang lama.

Buat `tests/e2e/tag-chip.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

test('tag chip: banyak tag di form barang dan filter daftar barang', async ({ page }) => {
    const suffix = Date.now();
    const name = `Chip Satu ${suffix}`;
    const other = `Chip Dua ${suffix}`;
    const sembako = `Sembako ${suffix}`;
    const minuman = `Minuman ${suffix}`;
    const dapur = `Dapur ${suffix}`;

    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await page.getByLabel('Satuan').selectOption('pcs');
    await page.getByLabel('Harga jual').fill('1000');

    const chipText = page.getByRole('combobox', { name: 'Tag' });
    await chipText.fill(sembako);
    await chipText.press('Enter');
    await chipText.pressSequentially(`${minuman},`);
    await chipText.fill(`${dapur}`);
    await chipText.press('Enter');

    // Nama ganda tidak menambah chip.
    await chipText.fill(sembako.toUpperCase());
    await chipText.press('Enter');
    await expect(page.locator('[data-chip]')).toHaveCount(3);

    // Hapus satu chip dengan tombol x, lalu Backspace di kolom kosong menghapus chip terakhir.
    await page.getByRole('button', { name: `Hapus tag ${minuman}` }).click();
    await chipText.press('Backspace');
    await expect(page.locator('[data-chip]')).toHaveCount(1);

    // Teks yang belum menjadi chip ikut tersimpan saat form dikirim.
    await chipText.fill(minuman);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    await page.getByRole('button', { name: 'Simpan dan tambah lagi' }).click();
    await page.waitForURL(/\/products\/create$/);

    await page.getByLabel('Nama').fill(other);
    await page.getByLabel('Satuan').selectOption('pcs');
    await page.getByLabel('Harga jual').fill('2000');
    await chipText.fill(dapur);
    await chipText.press('Enter');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);

    // Filter: Sembako saja, lalu Sembako ATAU Dapur.
    await page.getByRole('button', { name: 'Filter lainnya' }).click();
    await page.locator('label', { hasText: sembako }).click();
    await page.getByRole('button', { name: 'Cari' }).click();
    await expect(page.getByText(name.toUpperCase())).toBeVisible();
    await expect(page.getByText(other.toUpperCase())).toHaveCount(0);

    await page.locator('label', { hasText: dapur }).click();
    await page.getByRole('button', { name: 'Cari' }).click();
    await expect(page.getByText(name.toUpperCase())).toBeVisible();
    await expect(page.getByText(other.toUpperCase())).toBeVisible();

    // Detail barang menampilkan chipnya.
    await page.getByText(name.toUpperCase()).click();
    await expect(page.getByText(sembako, { exact: true })).toBeVisible();
    await expect(page.getByText(minuman, { exact: true })).toBeVisible();
    await expect(page.getByText(dapur, { exact: true })).toHaveCount(0);
});

test('tag: tidak ada lagi tulisan kategori di halaman barang', async ({ page }) => {
    await page.goto('/products/create');
    await expect(page.getByText('Kategori')).toHaveCount(0);
    await expect(page.getByText('Tag', { exact: true })).toBeVisible();

    await page.goto('/products');
    await page.getByRole('button', { name: 'Filter lainnya' }).click();
    await expect(page.getByText(/kategori/i)).toHaveCount(0);
    await expect(page.locator('#productFilters')).toContainText('Tag (pilih satu atau lebih)');
});
```

## Kriteria selesai

- [ ] `php artisan migrate` berhasil, dan `php artisan migrate:rollback --step=1` lalu `php artisan migrate` juga berhasil.
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua. Jumlah tes bertambah 2 (9 tes `ProductCategoryTest` hilang, 11 tes `ProductTagTest` masuk).
- [ ] `npm run test:e2e` lulus semua. Jumlah tes bertambah 1 (`tag-chip.spec.js` berisi 2 tes, menggantikan 1 tes lama).
- [ ] Tag barang yang sudah ada sebelum tugas ini masih tampil di daftar, detail, dan form barang.
- [ ] Kata "kategori" tidak muncul lagi di halaman barang.
- [ ] `README.md` proyek sudah diperbarui.

Pada laporan selesai, tambahkan baris `Hasil npm run test:e2e: <jumlah lulus dan gagal, atau "tidak dijalankan" beserta alasannya>` di bawah `Hasil npm run build`.

## Jangan lakukan

- Jangan mengubah migrasi tugas 33 atau migrasi lain yang sudah ada.
- Jangan memakai `Schema::rename` atau `renameColumn` untuk tabel ini.
- Jangan mengubah cara kerja tag (batas, filter ATAU, perapian nama). Tugas ini hanya mengganti nama.
- Jangan menambah alias atau pengalihan untuk parameter lama `categories[]`.
- Jangan memasang paket apa pun.
- Jangan menghapus atau melemahkan tes selain yang disebut di langkah 9.
