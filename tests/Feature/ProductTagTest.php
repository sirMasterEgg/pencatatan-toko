<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\Tag;
use App\Models\User;
use App\Services\ProductService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Testing\AssertableInertia as Assert;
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

        // Form barang React (sejak tugas 46): saran tag dan chip terisi dikirim sebagai props.
        $this->get('/products/create')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('products/create')->where('tagOptions', ['Minuman', 'Sembako']));

        $this->get('/products/'.$product->id.'/edit')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('products/edit')->where('product.tags', ['Sembako']));
    }

    public function test_detail_and_list_show_tag_chips(): void
    {
        $product = $this->storeProduct(['tags' => ['Sembako', 'Dapur']]);

        $this->get('/products/'.$product->id)->assertOk()->assertInertia(fn (Assert $page) => $page->where('product.tags', ['Dapur', 'Sembako']));
        $this->get('/products')->assertOk()->assertInertia(fn (Assert $page) => $page->where('products.data.0.tags', ['Dapur', 'Sembako']));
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
