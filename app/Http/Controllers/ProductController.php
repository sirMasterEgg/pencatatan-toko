<?php

namespace App\Http\Controllers;

use App\Enums\Permission;
use App\Enums\ProductStatus;
use App\Enums\TransactionStatus;
use App\Models\HandlingCost;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\Tag;
use App\Models\TransactionItem;
use App\Models\Unit;
use App\Services\ProductBulkService;
use App\Services\ProductCsvService;
use App\Services\ProductSearchService;
use App\Services\ProductService;
use App\Support\Format;
use App\Support\Parse;
use App\Support\Props;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Inertia\ScrollMetadata;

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
    public const TAG_MESSAGES = [
        'tags.max' => 'Tag paling banyak 10.',
        'tags.*.max' => 'Nama tag paling banyak 50 huruf.',
    ];

    public function index(Request $request, ProductSearchService $productSearch): Response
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

        // Nama boleh kembar (beda satuan). Tanpa urutan pasti, barang bisa terlewat atau dobel di antara dua halaman.
        $query->orderBy('products.id');

        // Dibuka lagi lewat tombol kembali: semua halaman yang sudah digulir dimuat sekaligus dengan data terbaru.
        $loaded = max(1, min(50, (int) $request->header('X-Loaded-Pages')));
        $products = $query->paginate(20 * $loaded)->withQueryString();
        $scroll = ScrollMetadata::fromPaginator($products);

        if ($loaded > 1) {
            $page = min($loaded, max(1, (int) ceil($products->total() / 20)));
            $scroll = new ScrollMetadata('page', null, $products->hasMorePages() ? $page + 1 : null, $page);
        }

        $filtersOpen = ! empty($validated['unit']) || $selectedTags !== []
            || isset($validated['min_price']) || isset($validated['max_price']);

        $statuses = [ProductStatus::Active, ProductStatus::NeedsReview, ProductStatus::Inactive];

        return Inertia::render('products/index', [
            // Gulir tanpa batas: halaman berikutnya disambung ke products.data oleh <InfiniteScroll> Inertia.
            // matchOn: barang yang bergeser halaman karena ada barang baru tidak tampil dua kali.
            'products' => Inertia::scroll(
                Props::paginated($products, fn (Product $product) => Props::productRow($product)),
                metadata: $scroll,
            )->matchOn('data.id'),
            // Baru setiap kali halaman dimuat penuh, tetap saat barang berikutnya disambung (permintaan itu hanya meminta
            // products). Dipakai React untuk memulai ulang gulir setelah aksi massal.
            'listKey' => Str::random(8),
            'filters' => [
                'q' => $validated['q'] ?? '',
                'status' => $validated['status'] ?? '',
                'unit' => $validated['unit'] ?? '',
                'tags' => $selectedTags,
                'min_price' => Format::thousands($validated['min_price'] ?? null),
                'max_price' => Format::thousands($validated['max_price'] ?? null),
                'sort' => $sort,
            ],
            // Filter saat ini dalam bentuk query string, dikirim balik oleh aksi massal (tugas 42).
            'filterQuery' => http_build_query($request->except('page')),
            'statuses' => collect($statuses)->map(fn (ProductStatus $s) => ['value' => $s->value, 'label' => $s->label()])->all(),
            'units' => Unit::names(),
            'tags' => Tag::query()->has('products')->orderBy('name')->pluck('name')->all(),
            'sorts' => Props::options(self::SORTS),
            'bulkActions' => Props::options(ProductBulkService::ACTIONS),
            'filtersOpen' => $filtersOpen,
        ]);
    }

    /**
     * Unduh barang yang lolos filter daftar barang sebagai CSV. Bisa diubah di spreadsheet lalu diimpor lagi.
     */
    public function export(Request $request, ProductSearchService $productSearch, ProductCsvService $csv): HttpResponse
    {
        $request->merge([
            'min_price' => Parse::rupiah($request->query('min_price')),
            'max_price' => Parse::rupiah($request->query('max_price')),
        ]);

        /** @var Collection<int, Product> $products */
        $products = $this->filteredQuery($request->validate(self::filterRules()), $productSearch)
            ->where('status', '!=', ProductStatus::Merged)
            ->with('currentPrice', 'tags')
            ->orderBy('name')
            ->orderBy('unit')
            ->get();

        return response($csv->export($products), 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="barang-'.now()->format('Y-m-d').'.csv"',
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
            'unit' => ['nullable', Rule::in(Unit::names())],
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
            'new_unit' => ['required_if:action,set_unit', 'nullable', Rule::in(Unit::names())],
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

    public function create(Request $request): Response
    {
        return Inertia::render('products/create', [
            'defaultHandlingCost' => self::canSeeCost($request) ? HandlingCost::current()->amount : 0,
            'units' => Unit::names(),
            'tagOptions' => $this->tagOptions(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $request->merge([
            'sell_price' => Parse::rupiah($request->input('sell_price')),
            'cost_price' => Parse::rupiah($request->input('cost_price')),
            'handling_cost_override' => Parse::rupiah($request->input('handling_cost_override')),
        ]);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'unit' => ['required', Rule::in(Unit::names())],
            'sell_price' => ['required', 'integer', 'min:0', 'max:'.config('shop.max_price')],
            'cost_price' => ['nullable', 'integer', 'min:0', 'max:'.config('shop.max_price')],
            'tags' => ['nullable', 'array', 'max:10'],
            'tags.*' => ['nullable', 'string', 'max:50'],
            'code' => ['nullable', 'string', 'max:255', 'unique:products,code'],
            'include_handling_cost' => ['nullable', 'boolean'],
            'handling_cost_override' => ['nullable', 'integer', 'min:0', 'max:'.config('shop.max_price')],
        ], self::TAG_MESSAGES);

        if ($this->products->findByNameAndUnit($data['name'], $data['unit'])) {
            throw ValidationException::withMessages(['name' => 'Barang dengan nama dan satuan ini sudah ada.']);
        }

        $data = self::withoutCost($request, $data);

        $this->products->create(
            name: $data['name'],
            unit: $data['unit'],
            sellPrice: (int) $data['sell_price'],
            costPrice: isset($data['cost_price']) ? (int) $data['cost_price'] : null,
            status: ProductStatus::Active,
            tags: $data['tags'] ?? [],
            code: $data['code'] ?? null,
            includeHandlingCost: (bool) ($data['include_handling_cost'] ?? false),
            handlingCostOverride: isset($data['handling_cost_override']) ? (int) $data['handling_cost_override'] : null,
        );

        $route = $request->input('after_save') === 'add_another' ? 'products.create' : 'products.index';

        return redirect()->route($route)->with('success', 'Barang berhasil ditambahkan.');
    }

    /**
     * Pengguna tanpa hak "Lihat harga modal" tidak bisa mengisi atau mengubah harga modal dan ongkos.
     *
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private static function withoutCost(Request $request, array $data): array
    {
        return self::canSeeCost($request)
            ? $data
            : array_diff_key($data, array_flip(['cost_price', 'include_handling_cost', 'handling_cost_override']));
    }

    private static function canSeeCost(Request $request): bool
    {
        return (bool) $request->user()?->hasPermission(Permission::ViewCost);
    }

    public function show(Request $request, Product $product): Response
    {
        $product->load('currentPrice', 'tags');
        $withCost = self::canSeeCost($request);

        $recentItems = ! $request->user()?->hasPermission(Permission::RecordTransactions) ? collect() : TransactionItem::query()
            ->where('product_id', $product->id)
            ->whereHas('transaction', fn ($q) => $q->where('status', TransactionStatus::Confirmed))
            ->with('transaction')
            ->latest('id')
            ->limit(10)
            ->get();

        return Inertia::render('products/show', [
            'product' => Props::product($product, withCost: $withCost),
            'prices' => $product->prices()->orderByDesc('effective_from')->orderByDesc('id')->get()
                ->map(fn (ProductPrice $price) => Props::productPrice($price, $withCost))->all(),
            'recentItems' => $recentItems->map(fn (TransactionItem $item) => Props::productSale($item))->all(),
        ]);
    }

    public function edit(Request $request, Product $product): Response
    {
        $product->load('currentPrice', 'tags');

        return Inertia::render('products/edit', [
            'product' => Props::product($product, withCost: self::canSeeCost($request)),
            'units' => Unit::names(),
            'tagOptions' => $this->tagOptions(),
        ]);
    }

    public function update(Request $request, Product $product): RedirectResponse
    {
        if ($request->has('handling_cost_override')) {
            $request->merge(['handling_cost_override' => Parse::rupiah($request->input('handling_cost_override'))]);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'unit' => ['required', Rule::in(Unit::names())],
            'tags' => ['nullable', 'array', 'max:10'],
            'tags.*' => ['nullable', 'string', 'max:50'],
            'code' => ['nullable', 'string', 'max:255', Rule::unique('products', 'code')->ignore($product->id)],
            'status' => ['nullable', Rule::in([ProductStatus::Active->value, ProductStatus::Inactive->value])],
            'include_handling_cost' => ['nullable', 'boolean'],
            'handling_cost_override' => ['nullable', 'integer', 'min:0', 'max:'.config('shop.max_price')],
        ], self::TAG_MESSAGES);

        $this->products->updateDetails($product, self::withoutCost($request, $data));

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
