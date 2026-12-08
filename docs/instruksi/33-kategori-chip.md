# Tugas 33: Kategori Barang Berupa Chip (Banyak Kategori per Barang)

Baca dulu: `00-aturan-umum.md`
Prasyarat: tugas 01 sampai 32 selesai.

## Tujuan

Sekarang kategori barang hanya satu teks bebas (`products.category`). Satu barang tidak bisa masuk dua kategori sekaligus, misalnya "Sembako" dan "Promo", dan ejaan yang sedikit berbeda ("sembako" dan "Sembako") menjadi dua kategori.

Setelah tugas ini, satu barang boleh punya banyak kategori. Di form barang, kategori diketik lalu menjadi "chip" (lencana bulat dengan tombol ×). Filter kategori di daftar barang juga berupa chip yang bisa dipilih lebih dari satu.

| Hal | Aturan |
|---|---|
| Penyimpanan | Tabel baru `categories` (`id`, `name` unik maks 50 huruf, timestamps) dan tabel penghubung `category_product` (`category_id`, `product_id`, kunci utama gabungan, terhapus otomatis jika barang atau kategori dihapus) |
| Data lama | Migrasi memindahkan isi `products.category` ke tabel baru (spasi dirapikan, nama yang sama tanpa beda huruf besar/kecil menjadi satu kategori), lalu kolom `products.category` dihapus |
| Nama kategori | Spasi di awal/akhir dibuang dan spasi ganda dirapikan. Huruf besar/kecil disimpan seperti diketik pertama kali. Mengetik "SEMBAKO" saat "Sembako" sudah ada memakai "Sembako" |
| Batas | Paling banyak 10 kategori per barang, nama paling banyak 50 huruf |
| Form tambah dan ubah barang | Satu kotak berisi chip dan kolom ketik. Enter atau koma menjadikan teks chip. Memilih saran (datalist berisi kategori yang sedang dipakai) juga menjadikan chip. × atau Backspace di kolom kosong menghapus chip. Teks yang belum menjadi chip ikut tersimpan saat form dikirim |
| Filter daftar barang | Di "Filter lainnya": chip (kotak centang bergaya tombol `btn-check`) untuk setiap kategori yang sedang dipakai. Beberapa chip boleh dipilih. Barang tampil jika punya SALAH SATU kategori yang dipilih (ATAU). Parameter URL `categories[]` |
| Daftar barang | Chip kategori tampil di bawah satuan setiap barang |
| Detail barang | Baris "Kategori" menampilkan chip, atau `-` jika tidak ada |
| Kategori tanpa barang | Baris di tabel `categories` dibiarkan, tetapi tidak tampil di saran dan filter |
| Form transaksi | Tidak berubah. Barang baru dari form transaksi tidak punya kategori |

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 02, kolom `products.category` | Satu teks | Dihapus lewat migrasi baru. Diganti relasi `Product::categories()` |
| 04, form barang | Kolom teks "Kategori" | Kotak chip, isian `categories[]` |
| 04, `ProductService::create` | Parameter `?string $category` | Parameter `array $categories = []`, disimpan lewat `syncCategories` |
| 22, filter kategori | Satu pilihan `?category=` | Banyak chip `?categories[]=`, cocok salah satu |
| 22, tes `test_filter_by_category_and_category_options` | Memakai kolom lama | Diganti (langkah 9) |

Mengganti tes lama itu adalah pengecualian yang diizinkan, karena kolom `category` memang dihapus. Jangan mengubah tes lain.

Tes e2e dijalankan seperti di tugas 11. Lihat bagian "Tentang tes e2e" di `11-alur-tambah-barang-dan-pelanggan.md`.

## Yang dibuat

- `database/migrations/2026_12_08_000002_create_categories_tables.php`
- `app/Models/Category.php`
- `resources/views/products/_categories.blade.php`
- `resources/js/chip-input.js`
- `tests/Feature/ProductCategoryTest.php`
- `tests/e2e/kategori-chip.spec.js`

## Yang diubah

- `app/Models/Product.php`
- `app/Services/ProductService.php`
- `app/Http/Controllers/ProductController.php`
- `resources/views/products/_form.blade.php`
- `resources/views/products/index.blade.php`
- `resources/views/products/show.blade.php`
- `resources/css/app.css`
- `resources/js/app.js`
- `tests/Feature/ProductListFilterTest.php` (mengganti satu tes)
- `README.md` di akar proyek

## Langkah

### 1. Migrasi

Buat `database/migrations/2026_12_08_000002_create_categories_tables.php`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Tugas 33: satu barang boleh punya banyak kategori (chip).
 * Isi kolom lama products.category dipindah ke tabel categories, lalu kolomnya dihapus.
 */
return new class extends Migration
{
    public function up(): void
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

        $ids = [];
        $rows = DB::table('products')->whereNotNull('category')->orderBy('id')->get(['id', 'category']);

        foreach ($rows as $row) {
            $name = mb_substr(trim(preg_replace('/\s+/u', ' ', (string) $row->category)), 0, 50);

            if ($name === '') {
                continue;
            }

            $key = mb_strtolower($name);
            $ids[$key] ??= DB::table('categories')->insertGetId(['name' => $name, 'created_at' => now(), 'updated_at' => now()]);

            DB::table('category_product')->insert(['category_id' => $ids[$key], 'product_id' => $row->id]);
        }

        Schema::table('products', function (Blueprint $table) {
            $table->dropColumn('category');
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->string('category')->nullable();
        });

        $rows = DB::table('category_product')
            ->join('categories', 'categories.id', '=', 'category_product.category_id')
            ->orderBy('categories.name')
            ->get(['category_product.product_id', 'categories.name']);

        foreach ($rows->groupBy('product_id') as $productId => $group) {
            DB::table('products')->where('id', $productId)->update(['category' => $group->first()->name]);
        }

        Schema::dropIfExists('category_product');
        Schema::dropIfExists('categories');
    }
};
```

`dropColumn` di SQLite sudah didukung Laravel 13 tanpa paket tambahan. Jangan memasang `doctrine/dbal`.

### 2. Model

Buat `app/Models/Category.php`:

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

#[Fillable(['name'])]
class Category extends Model
{
    public function products(): BelongsToMany
    {
        return $this->belongsToMany(Product::class);
    }
}
```

Ganti seluruh isi `app/Models/Product.php` dengan:

```php
<?php

namespace App\Models;

use App\Enums\ProductStatus;
use Database\Factories\ProductFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable(['name', 'unit', 'code', 'status', 'merged_into_id', 'created_from_transaction_id'])]
class Product extends Model
{
    /** @use HasFactory<ProductFactory> */
    use HasFactory;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => ProductStatus::class,
        ];
    }

    public function prices(): HasMany
    {
        return $this->hasMany(ProductPrice::class);
    }

    /**
     * Kategori barang (chip), urut nama. Sejak tugas 33.
     */
    public function categories(): BelongsToMany
    {
        return $this->belongsToMany(Category::class)->orderBy('categories.name');
    }

    public function items(): HasMany
    {
        return $this->hasMany(TransactionItem::class);
    }

    public function currentPrice(): HasOne
    {
        return $this->hasOne(ProductPrice::class)->ofMany(
            ['effective_from' => 'max', 'id' => 'max'],
            fn (Builder $query) => $query->where('effective_from', '<=', now()),
        );
    }

    public function scopeSelectable(Builder $query): void
    {
        $query->whereIn('status', [ProductStatus::Active, ProductStatus::NeedsReview]);
    }
}
```

Yang berubah dari sebelumnya hanya: `'category'` hilang dari `#[Fillable]`, ada `use ...BelongsToMany;`, dan ada method `categories()`.

### 3. ProductService

Di `app/Services/ProductService.php`, ganti:

```php
use App\Enums\ProductStatus;
use App\Models\Product;
```

dengan:

```php
use App\Enums\ProductStatus;
use App\Models\Category;
use App\Models\Product;
```

Tambahkan dua method ini tepat di atas method `findByNameAndUnit`:

```php
    /**
     * Rapikan daftar nama kategori: spasi dirapikan, isian kosong dibuang, nama ganda
     * (tanpa beda huruf besar/kecil) hanya diambil sekali. Urutan isian dipertahankan.
     *
     * @return list<string>
     */
    public static function normalizeCategories(array $names): array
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
     * Ganti semua kategori barang dengan daftar nama ini. Kategori yang sudah ada dipakai lagi
     * (dicocokkan tanpa beda huruf besar/kecil, ejaan lama dipertahankan); yang belum ada dibuat.
     */
    public function syncCategories(Product $product, array $names): void
    {
        $ids = [];

        foreach (self::normalizeCategories($names) as $name) {
            $existing = Category::query()->whereRaw('LOWER(name) = ?', [mb_strtolower($name)])->first();
            $ids[] = ($existing ?? Category::create(['name' => $name]))->id;
        }

        $product->categories()->sync($ids);
    }
```

Di method `create`, ganti:

```php
        ?int $sourceTransactionId = null,
        ?string $category = null,
        ?string $code = null,
    ): Product {
        return DB::transaction(function () use ($name, $unit, $sellPrice, $costPrice, $status, $sourceTransactionId, $category, $code) {
            $product = Product::create([
                'name' => self::normalizeName($name),
                'unit' => $unit,
                'category' => $category,
                'code' => $code,
                'status' => $status,
                'created_from_transaction_id' => $sourceTransactionId,
            ]);

            $this->addPrice($product, $sellPrice, $costPrice, null, $sourceTransactionId);
```

dengan:

```php
        ?int $sourceTransactionId = null,
        array $categories = [],
        ?string $code = null,
    ): Product {
        return DB::transaction(function () use ($name, $unit, $sellPrice, $costPrice, $status, $sourceTransactionId, $categories, $code) {
            $product = Product::create([
                'name' => self::normalizeName($name),
                'unit' => $unit,
                'code' => $code,
                'status' => $status,
                'created_from_transaction_id' => $sourceTransactionId,
            ]);

            $this->addPrice($product, $sellPrice, $costPrice, null, $sourceTransactionId);
            $this->syncCategories($product, $categories);
```

Sisa method `create` (`return $product;` dan seterusnya) tidak berubah.

### 4. ProductController

Ganti seluruh isi `app/Http/Controllers/ProductController.php` dengan:

```php
<?php

namespace App\Http\Controllers;

use App\Enums\ProductStatus;
use App\Enums\TransactionStatus;
use App\Models\Category;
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
     * Pesan galat kolom kategori di form tambah dan ubah barang.
     */
    private const CATEGORY_MESSAGES = [
        'categories.max' => 'Kategori paling banyak 10.',
        'categories.*.max' => 'Nama kategori paling banyak 50 huruf.',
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
            'categories' => ['nullable', 'array'],
            'categories.*' => ['string', 'max:50'],
            'min_price' => ['nullable', 'integer', 'min:0'],
            'max_price' => ['nullable', 'integer', 'min:0'],
            'sort' => ['nullable', Rule::in(array_keys(self::SORTS))],
        ]);

        $query = Product::query()->select('products.*')->with('currentPrice', 'categories');

        if (! empty($validated['status'])) {
            $query->where('status', $validated['status']);
        } else {
            $query->where('status', '!=', ProductStatus::Merged);
        }

        if (! empty($validated['unit'])) {
            $query->where('unit', $validated['unit']);
        }

        // Beberapa chip kategori: barang tampil jika punya salah satunya (ATAU).
        $selectedCategories = array_values(array_filter($validated['categories'] ?? [], fn ($name) => $name !== ''));
        if ($selectedCategories !== []) {
            $query->whereHas('categories', fn ($q) => $q->whereIn('categories.name', $selectedCategories));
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

        $filtersOpen = ! empty($validated['unit']) || $selectedCategories !== []
            || isset($validated['min_price']) || isset($validated['max_price']);

        return view('products.index', [
            'products' => $query->paginate(20)->withQueryString(),
            'statuses' => [ProductStatus::Active, ProductStatus::NeedsReview, ProductStatus::Inactive],
            'categories' => Category::query()->has('products')->orderBy('name')->pluck('name'),
            'selectedCategories' => $selectedCategories,
            'sorts' => self::SORTS,
            'sort' => $sort,
            'filtersOpen' => $filtersOpen,
        ]);
    }

    public function create(): View
    {
        return view('products.create', ['categoryOptions' => $this->categoryOptions()]);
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
            'categories' => ['nullable', 'array', 'max:10'],
            'categories.*' => ['nullable', 'string', 'max:50'],
            'code' => ['nullable', 'string', 'max:255', 'unique:products,code'],
        ], self::CATEGORY_MESSAGES);

        if ($this->products->findByNameAndUnit($data['name'], $data['unit'])) {
            throw ValidationException::withMessages(['name' => 'Barang dengan nama dan satuan ini sudah ada.']);
        }

        $this->products->create(
            name: $data['name'],
            unit: $data['unit'],
            sellPrice: (int) $data['sell_price'],
            costPrice: isset($data['cost_price']) ? (int) $data['cost_price'] : null,
            status: ProductStatus::Active,
            categories: $data['categories'] ?? [],
            code: $data['code'] ?? null,
        );

        $route = $request->input('after_save') === 'add_another' ? 'products.create' : 'products.index';

        return redirect()->route($route)->with('success', 'Barang berhasil ditambahkan.');
    }

    public function show(Product $product): View
    {
        $product->load('currentPrice', 'categories');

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
        return view('products.edit', ['product' => $product, 'categoryOptions' => $this->categoryOptions()]);
    }

    public function update(Request $request, Product $product): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'unit' => ['required', Rule::in(config('shop.units'))],
            'categories' => ['nullable', 'array', 'max:10'],
            'categories.*' => ['nullable', 'string', 'max:50'],
            'code' => ['nullable', 'string', 'max:255', Rule::unique('products', 'code')->ignore($product->id)],
            'status' => ['nullable', Rule::in([ProductStatus::Active->value, ProductStatus::Inactive->value])],
        ], self::CATEGORY_MESSAGES);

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
        $this->products->syncCategories($product, $data['categories'] ?? []);

        return redirect()->route('products.show', $product)->with('success', 'Barang berhasil diperbarui.');
    }

    /**
     * Saran kategori di form barang: semua kategori yang sedang dipakai, urut nama.
     */
    private function categoryOptions(): array
    {
        return Category::query()->has('products')->orderBy('name')->pluck('name')->all();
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

Ringkasan perubahan dibanding sebelumnya, agar mudah diperiksa:

- `use App\Models\Category;` dan konstanta `CATEGORY_MESSAGES`.
- `index`: validasi `categories` dan `categories.*`, eager load `categories`, filter `whereHas('categories', ...)` dengan `whereIn` (cocok salah satu), `filtersOpen` memakai `$selectedCategories`, view menerima `categories` (nama kategori yang dipakai) dan `selectedCategories`.
- `create` dan `edit`: view menerima `categoryOptions`.
- `store`: validasi `categories` maks 10 dan `categories.*` maks 50, `ProductService::create(categories: ...)`.
- `update`: validasi sama, `category` hilang dari `fill`, `syncCategories` dipanggil setelah `save`.
- Method privat baru `categoryOptions()`.

### 5. View chip

Buat `resources/views/products/_categories.blade.php`:

```blade
{{-- Chip kategori barang (tugas 33). $categories: koleksi Category. --}}
@foreach ($categories as $category)
    <span class="badge rounded-pill text-bg-light border fw-normal">{{ $category->name }}</span>
@endforeach
```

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
@php($selectedCategories = old('categories', $editing ? $product->categories->pluck('name')->all() : []))
<div class="mb-3">
    <label for="category-input" class="form-label">Kategori</label>
    {{-- Chip kategori (tugas 33). chip-input.js menambah dan menghapus chip beserta input tersembunyinya. --}}
    <div class="form-control d-flex flex-wrap gap-1 align-items-center chip-box @if ($errors->has('categories') || $errors->has('categories.*')) is-invalid @endif" data-chip-input="categories[]">
        @foreach ($selectedCategories as $name)
            <span class="badge rounded-pill text-bg-secondary d-inline-flex align-items-center gap-1" data-chip>
                <span>{{ $name }}</span>
                <input type="hidden" name="categories[]" value="{{ $name }}">
                <button type="button" class="btn-close btn-close-white chip-close" aria-label="Hapus kategori {{ $name }}" data-chip-remove></button>
            </span>
        @endforeach
        <input type="text" id="category-input" class="chip-text" list="category-options" autocomplete="off" enterkeyhint="enter" placeholder="Ketik lalu Enter" data-chip-text>
    </div>
    <datalist id="category-options">
        @foreach ($categoryOptions as $option)
            <option value="{{ $option }}"></option>
        @endforeach
    </datalist>
    @if ($errors->has('categories') || $errors->has('categories.*'))
        <div class="invalid-feedback">{{ $errors->first('categories') ?: $errors->first('categories.*') }}</div>
    @else
        <div class="form-text">Bisa lebih dari satu. Tekan Enter atau koma setelah mengetik satu kategori.</div>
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

Hanya bagian "Kategori" yang berubah. Bagian lain sama persis dengan sebelumnya.

Di `resources/views/products/show.blade.php`, ganti:

```blade
                <dt class="col-5">Kategori</dt><dd class="col-7">{{ $product->category ?: '-' }}</dd>
```

dengan:

```blade
                <dt class="col-5">Kategori</dt>
                <dd class="col-7">
                    @if ($product->categories->isEmpty())
                        -
                    @else
                        @include('products._categories', ['categories' => $product->categories])
                    @endif
                </dd>
```

Di `resources/views/products/index.blade.php`, ganti:

```blade
                <div class="col-6">
                    <label for="filter-category" class="form-label small mb-0">Kategori</label>
                    <select id="filter-category" name="category" class="form-select">
                        <option value="">Semua kategori</option>
                        @foreach ($categories as $category)
                            <option value="{{ $category }}" @selected(request('category') === $category)>{{ $category }}</option>
                        @endforeach
                    </select>
                </div>
```

dengan:

```blade
                <div class="col-12">
                    <div class="form-label small mb-1">Kategori <span class="text-muted">(pilih satu atau lebih)</span></div>
                    <div class="d-flex flex-wrap gap-1">
                        @forelse ($categories as $category)
                            <input type="checkbox" class="btn-check" name="categories[]" value="{{ $category }}" id="filter-category-{{ $loop->index }}" autocomplete="off" @checked(in_array($category, $selectedCategories, true))>
                            <label class="btn btn-sm btn-outline-secondary rounded-pill" for="filter-category-{{ $loop->index }}">{{ $category }}</label>
                        @empty
                            <span class="small text-muted">Belum ada kategori.</span>
                        @endforelse
                    </div>
                </div>
```

Lalu di file yang sama, ganti:

```blade
                            <small class="text-muted">{{ $product->unit }}</small>
                            @if ($sort === 'best_selling')
                                <small class="text-muted">· Terjual {{ \App\Support\Format::quantity($product->sold_quantity) }}</small>
                            @endif
```

dengan:

```blade
                            <small class="text-muted">{{ $product->unit }}</small>
                            @if ($sort === 'best_selling')
                                <small class="text-muted">· Terjual {{ \App\Support\Format::quantity($product->sold_quantity) }}</small>
                            @endif
                            @if ($product->categories->isNotEmpty())
                                <div>@include('products._categories', ['categories' => $product->categories])</div>
                            @endif
```

### 6. CSS

Tambahkan di akhir `resources/css/app.css`:

```css
/* Kolom chip kategori (tugas 33). */
.chip-box {
    min-height: calc(1.5em + 0.75rem + 2px);
    cursor: text;
}

.chip-text {
    flex: 1 1 8rem;
    min-width: 8rem;
    border: 0;
    outline: 0;
    padding: 0;
    background: transparent;
}

.chip-close {
    font-size: 0.5rem;
}
```

### 7. JavaScript chip

Buat `resources/js/chip-input.js` dengan isi persis ini:

```js
// Kolom chip kategori (tugas 33). Elemen bertanda data-chip-input="<nama input>" berisi chip
// (data-chip, masing-masing punya <input type="hidden">) dan satu kolom ketik (data-chip-text).
// - Enter atau koma: teks di kolom ketik menjadi chip baru (nama ganda tanpa beda huruf besar/kecil diabaikan).
// - Memilih saran dari datalist juga langsung menjadi chip.
// - Backspace di kolom ketik yang kosong menghapus chip terakhir. Tombol x menghapus chip itu.
// - Saat form dikirim, teks yang belum menjadi chip ikut dijadikan chip.
const clean = (text) => text.replace(/\s+/g, ' ').trim();

function names(box) {
    return [...box.querySelectorAll('[data-chip] input[type="hidden"]')].map((input) => input.value.toLowerCase());
}

function addChip(box, text) {
    const name = clean(text);

    if (name === '' || names(box).includes(name.toLowerCase())) {
        return;
    }

    const chip = document.createElement('span');
    chip.className = 'badge rounded-pill text-bg-secondary d-inline-flex align-items-center gap-1';
    chip.dataset.chip = '';

    const label = document.createElement('span');
    label.textContent = name;

    const hidden = document.createElement('input');
    hidden.type = 'hidden';
    hidden.name = box.dataset.chipInput;
    hidden.value = name;

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'btn-close btn-close-white chip-close';
    remove.setAttribute('aria-label', `Hapus kategori ${name}`);
    remove.dataset.chipRemove = '';

    chip.append(label, hidden, remove);
    box.insertBefore(chip, box.querySelector('[data-chip-text]'));
}

// Teks dipisah koma: semua bagian kecuali yang terakhir menjadi chip, bagian terakhir tetap di kolom.
function takeCommas(box, input) {
    if (!input.value.includes(',')) {
        return;
    }

    const parts = input.value.split(',');
    input.value = parts.pop().trimStart();
    parts.forEach((part) => addChip(box, part));
}

document.addEventListener('keydown', (event) => {
    const input = event.target;

    if (!(input instanceof HTMLInputElement) || !input.matches('[data-chip-text]')) {
        return;
    }

    const box = input.closest('[data-chip-input]');

    if (event.key === 'Enter' || event.key === ',') {
        event.preventDefault();
        addChip(box, input.value);
        input.value = '';
    } else if (event.key === 'Backspace' && input.value === '') {
        box.querySelectorAll('[data-chip]').forEach((chip, index, all) => {
            if (index === all.length - 1) {
                chip.remove();
            }
        });
    }
});

document.addEventListener('input', (event) => {
    const input = event.target;

    if (!(input instanceof HTMLInputElement) || !input.matches('[data-chip-text]')) {
        return;
    }

    const box = input.closest('[data-chip-input]');

    // Keyboard HP sering tidak mengirim keydown untuk koma, jadi koma juga diperiksa di sini.
    takeCommas(box, input);

    // Saran dari datalist dipilih.
    if (event.inputType === 'insertReplacementText') {
        addChip(box, input.value);
        input.value = '';
    }
});

document.addEventListener('click', (event) => {
    const remove = event.target instanceof Element ? event.target.closest('[data-chip-remove]') : null;

    if (remove) {
        remove.closest('[data-chip]').remove();

        return;
    }

    // Mengetuk area kotak (bukan chip) memfokuskan kolom ketik.
    const box = event.target instanceof Element ? event.target.closest('[data-chip-input]') : null;

    if (box && event.target === box) {
        box.querySelector('[data-chip-text]').focus();
    }
});

document.addEventListener('submit', (event) => {
    event.target.querySelectorAll('[data-chip-text]').forEach((input) => {
        addChip(input.closest('[data-chip-input]'), input.value);
        input.value = '';
    });
});
```

Catatan:

- Keyboard HP sering tidak mengirim `keydown` untuk koma, jadi koma juga diperiksa di event `input`.
- Chip dibuat dengan `createElement` dan `textContent`, bukan `innerHTML`, agar nama kategori tidak bisa menyisipkan HTML.

Ganti seluruh isi `resources/js/app.js` dengan:

```js
import 'bootstrap';
import './rupiah';
import './check-all';
import './bulk-price-filter';
import './clear-default';
import './live-clock';
import './chip-input';
```

### 8. README proyek

Perbarui `README.md` di akar proyek:

- Pada baris `Status`, ganti `Tugas 01 sampai 32` menjadi `Tugas 01 sampai 33`.
- Di bagian "Fitur tahap 1", tepat di bawah butir **Filter dan urutan barang**, tambahkan:

  ```
  - **Kategori chip**: satu barang bisa punya beberapa kategori. Di form barang, ketik kategori lalu tekan Enter atau koma untuk menjadikannya chip. Filter daftar barang memakai chip yang bisa dipilih lebih dari satu (barang tampil jika punya salah satunya)
  ```

Bagian lain README tidak diubah.

### 9. Tes lama

Di `tests/Feature/ProductListFilterTest.php`, tambahkan `use App\Services\ProductService;` di bawah `use App\Models\User;`, lalu ganti seluruh method `test_filter_by_category_and_category_options` dengan:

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

## Tes yang wajib ada

Buat `tests/Feature/ProductCategoryTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use App\Services\ProductService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class ProductCategoryTest extends TestCase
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

    public function test_normalize_categories_trims_and_removes_duplicates(): void
    {
        $this->assertSame(
            ['Sembako', 'Minuman Dingin'],
            ProductService::normalizeCategories([' Sembako ', '', 'sembako', 'Minuman   Dingin', null]),
        );
    }

    public function test_store_with_several_categories(): void
    {
        $product = $this->storeProduct(['categories' => ['Sembako', ' Kebutuhan Dapur ', 'sembako']]);

        $this->assertSame(['Kebutuhan Dapur', 'Sembako'], $product->categories->pluck('name')->all());
        $this->assertSame(2, Category::count());
    }

    public function test_existing_category_is_reused_with_its_original_spelling(): void
    {
        Category::create(['name' => 'Sembako']);

        $product = $this->storeProduct(['categories' => ['SEMBAKO']]);

        $this->assertSame(['Sembako'], $product->categories->pluck('name')->all());
        $this->assertSame(1, Category::count());
    }

    public function test_store_without_categories(): void
    {
        $product = $this->storeProduct();

        $this->assertCount(0, $product->categories);
    }

    public function test_update_replaces_categories(): void
    {
        $product = $this->storeProduct(['categories' => ['Sembako', 'Dapur']]);

        $this->put('/products/'.$product->id, [
            'name' => 'Gula Pasir',
            'unit' => 'kg',
            'categories' => ['Dapur', 'Promo'],
        ])->assertSessionHasNoErrors();

        $this->assertSame(['Dapur', 'Promo'], $product->fresh()->categories->pluck('name')->all());

        $this->put('/products/'.$product->id, ['name' => 'Gula Pasir', 'unit' => 'kg'])->assertSessionHasNoErrors();

        $this->assertCount(0, $product->fresh()->categories);
    }

    public function test_category_validation(): void
    {
        $this->post('/products', [
            'name' => 'Kopi',
            'unit' => 'pcs',
            'sell_price' => '2.000',
            'categories' => [str_repeat('a', 51)],
        ])->assertSessionHasErrors(['categories.0' => 'Nama kategori paling banyak 50 huruf.']);

        $this->post('/products', [
            'name' => 'Kopi',
            'unit' => 'pcs',
            'sell_price' => '2.000',
            'categories' => array_map(fn ($i) => 'K'.$i, range(1, 11)),
        ])->assertSessionHasErrors(['categories' => 'Kategori paling banyak 10.']);
    }

    public function test_form_shows_chips_and_suggestions(): void
    {
        $product = $this->storeProduct(['categories' => ['Sembako']]);
        $this->storeProduct(['name' => 'Teh', 'unit' => 'pak', 'categories' => ['Minuman']]);

        $this->get('/products/create')
            ->assertOk()
            ->assertSee('data-chip-input="categories[]"', false)
            ->assertSee('<option value="Minuman"></option>', false)
            ->assertSee('<option value="Sembako"></option>', false);

        $this->get('/products/'.$product->id.'/edit')
            ->assertOk()
            ->assertSee('<input type="hidden" name="categories[]" value="Sembako">', false)
            ->assertSee('Hapus kategori Sembako');
    }

    public function test_detail_and_list_show_category_chips(): void
    {
        $product = $this->storeProduct(['categories' => ['Sembako', 'Dapur']]);

        $this->get('/products/'.$product->id)->assertOk()->assertSeeInOrder(['Kategori', 'Dapur', 'Sembako']);
        $this->get('/products')->assertOk()->assertSee('rounded-pill text-bg-light border fw-normal">Sembako', false);
    }

    public function test_migration_moves_old_category_column_into_chips(): void
    {
        $migration = require database_path('migrations/2026_12_08_000002_create_categories_tables.php');
        $migration->down();

        $this->assertTrue(Schema::hasColumn('products', 'category'));
        $gula = Product::factory()->create(['name' => 'GULA']);
        $teh = Product::factory()->create(['name' => 'TEH']);
        $kopi = Product::factory()->create(['name' => 'KOPI']);
        DB::table('products')->where('id', $gula->id)->update(['category' => ' Sembako ']);
        DB::table('products')->where('id', $teh->id)->update(['category' => 'sembako']);
        DB::table('products')->where('id', $kopi->id)->update(['category' => '']);

        $migration->up();

        $this->assertFalse(Schema::hasColumn('products', 'category'));
        $this->assertSame(['Sembako'], Category::pluck('name')->all());
        $this->assertSame(['Sembako'], $gula->categories()->pluck('name')->all());
        $this->assertSame(['Sembako'], $teh->categories()->pluck('name')->all());
        $this->assertCount(0, $kopi->categories()->get());
    }
}
```

Buat `tests/e2e/kategori-chip.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

test('kategori chip: banyak kategori di form barang dan filter daftar barang', async ({ page }) => {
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

    const chipText = page.getByRole('combobox', { name: 'Kategori' });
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
    await page.getByRole('button', { name: `Hapus kategori ${minuman}` }).click();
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
```

## Kriteria selesai

- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua. Jumlah tes bertambah 9 (satu tes diganti, sembilan tes baru).
- [ ] `npm run test:e2e` lulus semua. Jumlah tes bertambah 1.
- [ ] `grep -rn "'category'\|->category\b" app resources` tidak menemukan apa pun.
- [ ] Di form tambah barang, mengetik "Sembako" lalu Enter dan "Minuman," menghasilkan dua chip. Tombol × menghapus chip.
- [ ] Setelah disimpan, detail barang menampilkan kedua chip.
- [ ] Di daftar barang, memilih dua chip kategori menampilkan barang yang punya salah satunya.
- [ ] Data lama: barang yang dulu berkategori tetap punya kategori yang sama setelah `php artisan migrate`.
- [ ] Rapi di lebar 375px.
- [ ] `README.md` proyek sudah diperbarui.

Pada laporan selesai, tambahkan baris `Hasil npm run test:e2e: <jumlah lulus dan gagal, atau "tidak dijalankan" beserta alasannya>` di bawah `Hasil npm run build`.

## Jangan lakukan

- Jangan menyimpan kategori sebagai JSON atau teks dipisah koma di tabel `products`. Pakai tabel `categories` dan `category_product`.
- Jangan memakai fungsi JSON atau SQL khusus satu database untuk filter.
- Jangan memasang pustaka tag atau chip (Tagify, Choices.js, Select2, dan sejenisnya). Chip memakai `chip-input.js`.
- Jangan membuat halaman kelola kategori. Kategori dibuat dan dipakai lewat form barang saja.
- Jangan menambah kategori ke form transaksi atau input transaksi terlewat.
- Jangan memakai `innerHTML` untuk membuat chip.
- Jangan menghapus atau melemahkan tes selain perubahan di langkah 9.
