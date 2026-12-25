<?php

namespace Tests\Feature;

use App\Models\HandlingCost;
use App\Models\Product;
use App\Models\User;
use App\Services\ProductService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Halaman ongkos kirim + bongkar, dan pilihan per barang untuk menambahkannya ke harga modal.
class HandlingCostTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    public function test_old_address_redirects_to_settings(): void
    {
        $this->get('/products/handling-costs')->assertRedirect('/settings');
    }

    public function test_page_shows_zero_before_anything_is_saved(): void
    {
        $this->get('/settings')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('settings')
            ->where('handlingCost.amount', 0)
            ->where('handlingCost.product_count', 0)
            ->where('handlingCost.override_count', 0));
    }

    public function test_saving_costs_keeps_a_single_row(): void
    {
        $this->put('/settings/handling-costs', ['amount' => '3.500'])
            ->assertRedirect('/settings')
            ->assertSessionHas('success');

        $this->put('/settings/handling-costs', ['amount' => '1.000'])
            ->assertRedirect('/settings');

        $this->assertSame(1, HandlingCost::query()->count());
        $this->assertSame(1000, HandlingCost::current()->amount);

        $this->put('/settings/handling-costs', ['amount' => '']);
        $this->assertSame(0, HandlingCost::current()->amount);
    }

    public function test_costs_are_validated(): void
    {
        foreach (['abc', '1.000.000.000'] as $amount) {
            $this->from('/settings')
                ->put('/settings/handling-costs', ['amount' => $amount])
                ->assertSessionHasErrors('amount');
        }

        $this->assertSame(0, HandlingCost::query()->count());
    }

    public function test_product_can_turn_handling_cost_on_and_off(): void
    {
        HandlingCost::create(['amount' => 2000]);

        $this->post('/products', [
            'name' => 'Semen',
            'unit' => 'sak',
            'sell_price' => '60.000',
            'cost_price' => '50.000',
            'include_handling_cost' => true,
        ])->assertRedirect();

        $product = Product::query()->where('name', 'SEMEN')->firstOrFail();
        $this->assertTrue($product->include_handling_cost);

        $this->get("/products/{$product->id}")->assertInertia(fn (Assert $page) => $page
            ->where('product.cost_price', 50000)
            ->where('product.include_handling_cost', true)
            ->where('product.handling_cost_override', null)
            ->where('product.default_handling_cost', 2000)
            ->where('product.handling_cost', 2000)
            ->where('product.cost_with_handling', 52000));

        $this->get('/settings')->assertInertia(fn (Assert $page) => $page->where('handlingCost.product_count', 1));

        $this->put("/products/{$product->id}", [
            'name' => 'Semen',
            'unit' => 'sak',
            'include_handling_cost' => false,
        ])->assertRedirect();

        $this->assertFalse($product->fresh()->include_handling_cost);

        $this->get("/products/{$product->id}")->assertInertia(fn (Assert $page) => $page
            ->where('product.include_handling_cost', false)
            ->where('product.handling_cost', 0)
            ->where('product.cost_with_handling', 50000));
    }

    public function test_handling_cost_follows_the_latest_saved_value(): void
    {
        $product = app(ProductService::class)->create('Pasir', 'kg', 2000, 1000, includeHandlingCost: true);

        $this->put('/settings/handling-costs', ['amount' => '300']);

        $this->get("/products/{$product->id}")->assertInertia(fn (Assert $page) => $page
            ->where('product.cost_with_handling', 1300));
    }

    public function test_product_without_cost_price_has_no_total(): void
    {
        HandlingCost::create(['amount' => 1000]);
        $product = app(ProductService::class)->create('Batu', 'kg', 2000, null, includeHandlingCost: true);

        $this->get("/products/{$product->id}")->assertInertia(fn (Assert $page) => $page
            ->where('product.handling_cost', 1000)
            ->where('product.cost_with_handling', null));
    }

    public function test_product_can_override_the_general_handling_cost(): void
    {
        HandlingCost::create(['amount' => 2000]);
        $data = ['name' => 'Semen', 'unit' => 'sak', 'include_handling_cost' => true];

        $this->post('/products', [...$data, 'sell_price' => '60.000', 'cost_price' => '50.000', 'handling_cost_override' => '3.500'])
            ->assertSessionDoesntHaveErrors();
        $product = Product::query()->where('name', 'SEMEN')->firstOrFail();

        $this->get("/products/{$product->id}")->assertInertia(fn (Assert $page) => $page
            ->where('product.handling_cost_override', 3500)
            ->where('product.handling_cost', 3500)
            ->where('product.cost_with_handling', 53500));
        $this->get('/settings')->assertInertia(fn (Assert $page) => $page
            ->where('handlingCost.product_count', 1)
            ->where('handlingCost.override_count', 1));

        // Permintaan tanpa isian ongkos khusus tidak mengubahnya.
        $this->put("/products/{$product->id}", $data)->assertSessionDoesntHaveErrors();
        $this->assertSame(3500, $product->fresh()->handling_cost_override);

        // Rp0 adalah ongkos khusus, bukan "kosong".
        $this->put("/products/{$product->id}", [...$data, 'handling_cost_override' => '0']);
        $this->get("/products/{$product->id}")->assertInertia(fn (Assert $page) => $page
            ->where('product.handling_cost', 0)
            ->where('product.cost_with_handling', 50000));

        // Dikosongkan: kembali ke ongkos umum.
        $this->put("/products/{$product->id}", [...$data, 'handling_cost_override' => '']);
        $this->get("/products/{$product->id}")->assertInertia(fn (Assert $page) => $page
            ->where('product.handling_cost_override', null)
            ->where('product.cost_with_handling', 52000));

        $this->put("/products/{$product->id}", [...$data, 'handling_cost_override' => 'abc'])
            ->assertSessionHasErrors('handling_cost_override');
    }

    public function test_migration_adds_up_the_old_costs(): void
    {
        $migration = require database_path('migrations/2026_12_25_000001_merge_handling_costs_and_add_product_override.php');
        $migration->down();
        DB::table('handling_costs')->insert(['unloading_cost' => 500, 'vehicle_cost' => 1500]);

        $migration->up();

        $this->assertSame(2000, HandlingCost::current()->amount);
    }
}
