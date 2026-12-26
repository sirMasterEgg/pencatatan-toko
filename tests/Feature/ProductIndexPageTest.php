<?php

namespace Tests\Feature;

use App\Enums\ProductStatus;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\Unit;
use App\Models\User;
use App\Services\ProductService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 45: daftar barang sebagai halaman React.
class ProductIndexPageTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    private function product(string $name, ?int $price = 1000, ProductStatus $status = ProductStatus::Active): Product
    {
        $product = Product::factory()->create(['name' => $name, 'unit' => 'pcs', 'status' => $status]);

        if ($price !== null) {
            ProductPrice::factory()->for($product)->create(['sell_price' => $price, 'effective_from' => now()->subDay()]);
        }

        return $product;
    }

    public function test_row_shape(): void
    {
        $gula = $this->product('GULA', 18000, ProductStatus::NeedsReview);
        app(ProductService::class)->syncTags($gula, ['SEMBAKO']);

        $this->get('/products')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('products/index')
            ->where('products.data.0', [
                'id' => $gula->id,
                'name' => 'GULA',
                'unit' => 'pcs',
                'status' => 'needs_review',
                'status_label' => 'Perlu dirapikan',
                'sell_price' => 18000,
                'tags' => ['SEMBAKO'],
                'sold_quantity' => null,
            ]));
    }

    public function test_product_without_price_has_null_price(): void
    {
        $this->product('TANPA HARGA', null);

        $this->get('/products')->assertInertia(fn (Assert $page) => $page->where('products.data.0.sell_price', null));
    }

    public function test_filters_and_options_are_sent(): void
    {
        $this->get('/products?q=gul&unit=kg&min_price=1000&sort=price_desc&tags[]=SEMBAKO')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters', [
                    'q' => 'gul',
                    'status' => '',
                    'unit' => 'kg',
                    'tags' => ['SEMBAKO'],
                    'min_price' => '1.000',
                    'max_price' => '',
                    'sort' => 'price_desc',
                ])
                ->where('filterQuery', 'q=gul&unit=kg&min_price=1000&sort=price_desc&tags%5B0%5D=SEMBAKO')
                ->where('units', Unit::names())
                ->where('statuses.0', ['value' => 'active', 'label' => 'Aktif'])
                ->has('statuses', 3)
                ->where('sorts.0', ['value' => 'name_asc', 'label' => 'Nama A-Z'])
                ->has('sorts', 7)
                ->where('filtersOpen', true));
    }

    public function test_pagination_props_keep_query_string(): void
    {
        foreach (range(1, 21) as $i) {
            $this->product(sprintf('BARANG %02d', $i));
        }

        $this->get('/products?sort=name_desc')->assertInertia(fn (Assert $page) => $page
            ->has('products.data', 20)
            ->where('products.current_page', 1)
            ->where('products.last_page', 2)
            ->where('products.total', 21)
            ->where('products.prev_page_url', null)
            ->where('products.next_page_url', url('/products?sort=name_desc&page=2')));

        $this->get('/products?sort=name_desc&page=2')->assertInertia(fn (Assert $page) => $page
            ->has('products.data', 1)
            ->where('products.data.0.name', 'BARANG 01')
            ->where('filterQuery', 'sort=name_desc'));
    }

    public function test_next_page_is_merged_for_infinite_scroll(): void
    {
        foreach (range(1, 21) as $i) {
            $this->product(sprintf('BARANG %02d', $i));
        }

        $first = $this->get('/products')->assertOk()->viewData('page');
        $this->assertSame(
            ['pageName' => 'page', 'previousPage' => null, 'nextPage' => 2, 'currentPage' => 1, 'reset' => false],
            $first['scrollProps']['products'],
        );

        $this->get('/products?page=2', [
            'X-Inertia' => 'true',
            'X-Inertia-Version' => $first['version'],
            'X-Inertia-Partial-Component' => 'products/index',
            'X-Inertia-Partial-Data' => 'products',
            'X-Inertia-Infinite-Scroll-Merge-Intent' => 'append',
        ])->assertOk()
            ->assertJsonPath('mergeProps', ['products.data'])
            ->assertJsonPath('matchPropsOn', ['products.data.id'])
            ->assertJsonPath('scrollProps.products.nextPage', null)
            ->assertJsonPath('props.products.data.0.name', 'BARANG 21');
    }

    public function test_back_button_refresh_loads_all_scrolled_pages_at_once(): void
    {
        foreach (range(1, 45) as $i) {
            $this->product(sprintf('BARANG %02d', $i));
        }

        $two = $this->get('/products', ['X-Loaded-Pages' => '2'])->assertOk()->viewData('page');
        $this->assertCount(40, $two['props']['products']['data']);
        $this->assertSame(
            ['pageName' => 'page', 'previousPage' => null, 'nextPage' => 3, 'currentPage' => 2, 'reset' => false],
            $two['scrollProps']['products'],
        );

        $all = $this->get('/products', ['X-Loaded-Pages' => '9'])->assertOk()->viewData('page');
        $this->assertCount(45, $all['props']['products']['data']);
        $this->assertNull($all['scrollProps']['products']['nextPage']);
        $this->assertSame(3, $all['scrollProps']['products']['currentPage']);
    }

    public function test_same_names_are_not_skipped_or_repeated_between_pages(): void
    {
        $ids = collect(range(1, 45))->map(fn () => Product::factory()->create(['name' => 'GULA'])->id);

        foreach (['name_asc', 'name_desc', 'price_asc', 'best_selling'] as $sort) {
            $seen = collect([1, 2, 3])->flatMap(fn (int $page) => collect(
                $this->get("/products?sort={$sort}&page={$page}")->viewData('page')['props']['products']['data'],
            )->pluck('id'));

            $this->assertSame($ids->all(), $seen->all(), $sort);
        }
    }

    public function test_merged_products_are_hidden(): void
    {
        $this->product('LAMA', status: ProductStatus::Merged);

        $this->get('/products')->assertInertia(fn (Assert $page) => $page->where('products.total', 0));
    }

    public function test_bulk_action_redirects_back_to_filtered_list_with_message(): void
    {
        $gula = $this->product('GULA');

        $this->post('/products/bulk-action', [
            'action' => 'add_tags',
            'scope' => 'selected',
            'product_ids' => [$gula->id],
            'tags' => ['PROMO'],
            'filter_query' => 'q=gula&page=3',
        ])->assertRedirect('/products?q=gula');

        $this->get('/products?q=gula')->assertInertia(fn (Assert $page) => $page
            ->where('products.data.0.tags', ['PROMO']));
    }

    public function test_old_blade_view_is_removed(): void
    {
        $this->assertFileDoesNotExist(resource_path('views/products/index.blade.php'));
    }
}
