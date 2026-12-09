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
