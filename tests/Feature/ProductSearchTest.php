<?php

namespace Tests\Feature;

use App\Enums\ProductStatus;
use App\Livewire\TransactionForm;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\User;
use App\Services\ProductSearchService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use Tests\TestCase;

class ProductSearchTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    private function product(string $name, string $unit = 'pcs', array $extra = []): Product
    {
        $product = Product::factory()->create(array_merge(['name' => $name, 'unit' => $unit], $extra));
        ProductPrice::factory()->for($product)->create(['sell_price' => 1000]);

        return $product;
    }

    /** @return list<string> */
    private function names(string $term): array
    {
        $ids = app(ProductSearchService::class)->matchingIds(Product::selectable(), $term);

        return array_map(fn (int $id) => Product::find($id)->name, $ids);
    }

    public function test_distance_counts_typos_including_swapped_letters(): void
    {
        $this->assertSame(0, ProductSearchService::distance('KOPI', 'KOPI'));
        $this->assertSame(1, ProductSearchService::distance('GUAL', 'GULA'));
        $this->assertSame(1, ProductSearchService::distance('MINYK', 'MINYAK'));
        $this->assertSame(1, ProductSearchService::distance('BERAS', 'BERAZ'));
        $this->assertSame(1, ProductSearchService::distance('SABNU', 'SABUN'));
        $this->assertSame(2, ProductSearchService::distance('SABUT', 'SABNU'));
    }

    public function test_allowed_typos_depend_on_word_length(): void
    {
        $this->assertSame(0, ProductSearchService::allowedTypos('TEH'));
        $this->assertSame(1, ProductSearchService::allowedTypos('GULA'));
        $this->assertSame(1, ProductSearchService::allowedTypos('MENTEGA'));
        $this->assertSame(2, ProductSearchService::allowedTypos('MARGARIN'));
    }

    public function test_exact_matches_are_sorted_by_name(): void
    {
        $this->product('GULA PASIR');
        $this->product('GULA MERAH');
        $this->product('KOPI');

        $this->assertSame(['GULA MERAH', 'GULA PASIR'], $this->names('gula'));
    }

    public function test_every_word_must_match_in_any_order(): void
    {
        $this->product('GULA PASIR');
        $this->product('GULA MERAH');

        $this->assertSame(['GULA PASIR'], $this->names('pasir gula'));
        $this->assertSame(['GULA PASIR'], $this->names('gul pas'));
    }

    public function test_search_without_spaces_matches_name_with_spaces(): void
    {
        $this->product('GULA PASIR');

        $this->assertSame(['GULA PASIR'], $this->names('gulapasir'));
    }

    public function test_typo_finds_product_when_nothing_matches_exactly(): void
    {
        $this->product('GULA PASIR');
        $this->product('MINYAK GORENG');
        $this->product('MARGARIN');

        $this->assertSame(['GULA PASIR'], $this->names('gual'));
        $this->assertSame(['MINYAK GORENG'], $this->names('minyk goreng'));
        $this->assertSame(['MINYAK GORENG'], $this->names('mnyak'));
        $this->assertSame(['MARGARIN'], $this->names('margarn'));
        $this->assertSame([], $this->names('margrn'));
    }

    public function test_similar_products_are_hidden_when_exact_match_exists(): void
    {
        $this->product('KOPI BUBUK');
        $this->product('TOPI');

        $this->assertSame(['KOPI BUBUK'], $this->names('kopi'));
    }

    public function test_short_words_get_no_typo_tolerance(): void
    {
        $this->product('TEH CELUP');

        $this->assertSame([], $this->names('tek'));
    }

    public function test_typo_results_are_sorted_by_fewest_typos_then_name(): void
    {
        $this->product('DETERGEN');
        $this->product('DETERJEN');

        $this->assertSame(['DETERJEN', 'DETERGEN'], $this->names('deterjem'));
        $this->assertSame(['DETERGEN', 'DETERJEN'], $this->names('detergan'));
    }

    public function test_empty_term_returns_nothing(): void
    {
        $this->product('GULA PASIR');

        $this->assertSame([], $this->names('   '));
        $this->assertSame([], $this->names('-'));
    }

    public function test_transaction_form_search_tolerates_typo_and_skips_inactive(): void
    {
        $this->product('GULA PASIR', 'kg');
        $this->product('GULA BATU', 'pak', ['status' => ProductStatus::Inactive]);

        $results = Livewire::test(TransactionForm::class)->set('items.0.search', 'gual')->get('items.0.results');

        $this->assertSame(['GULA PASIR'], array_column($results, 'name'));
    }

    public function test_product_list_search_tolerates_typo_and_matches_code(): void
    {
        $this->product('GULA PASIR', 'kg', ['code' => 'GP-01']);
        $this->product('KOPI BUBUK');

        $this->get('/products?q=gual')->assertOk()->assertSee('GULA PASIR')->assertDontSee('KOPI BUBUK');
        $this->get('/products?q=gp-01')->assertOk()->assertSee('GULA PASIR')->assertDontSee('KOPI BUBUK');
    }

    public function test_product_list_search_respects_other_filters(): void
    {
        $this->product('GULA PASIR', 'kg');
        $this->product('GULA SACHET', 'pcs');

        $this->get('/products?q=gula&unit=kg')->assertOk()->assertSee('GULA PASIR')->assertDontSee('GULA SACHET');
    }
}
