<?php

namespace Tests\Feature;

use App\Models\HandlingCost;
use App\Models\Product;
use App\Models\User;
use App\Services\ProductService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Halaman ongkos bongkar + kendaraan, dan pilihan per barang untuk menambahkannya ke harga modal.
class HandlingCostTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    public function test_page_shows_zero_before_anything_is_saved(): void
    {
        $this->get('/products/handling-costs')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('products/handling-costs')
            ->where('unloadingCost', 0)
            ->where('vehicleCost', 0)
            ->where('productCount', 0));
    }

    public function test_saving_costs_keeps_a_single_row(): void
    {
        $this->put('/products/handling-costs', ['unloading_cost' => '1.500', 'vehicle_cost' => '2.000'])
            ->assertRedirect('/products/handling-costs')
            ->assertSessionHas('success');

        $this->put('/products/handling-costs', ['unloading_cost' => '1.000', 'vehicle_cost' => ''])
            ->assertRedirect('/products/handling-costs');

        $this->assertSame(1, HandlingCost::query()->count());
        $costs = HandlingCost::current();
        $this->assertSame(1000, $costs->unloading_cost);
        $this->assertSame(0, $costs->vehicle_cost);
    }

    public function test_costs_are_validated(): void
    {
        $this->from('/products/handling-costs')
            ->put('/products/handling-costs', ['unloading_cost' => 'abc', 'vehicle_cost' => '1.000.000.000'])
            ->assertSessionHasErrors(['unloading_cost', 'vehicle_cost']);

        $this->assertSame(0, HandlingCost::query()->count());
    }

    public function test_product_can_turn_handling_cost_on_and_off(): void
    {
        HandlingCost::create(['unloading_cost' => 500, 'vehicle_cost' => 1500]);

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
            ->where('product.unloading_cost', 500)
            ->where('product.vehicle_cost', 1500)
            ->where('product.handling_cost', 2000)
            ->where('product.cost_with_handling', 52000));

        $this->get('/products/handling-costs')->assertInertia(fn (Assert $page) => $page->where('productCount', 1));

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

        $this->put('/products/handling-costs', ['unloading_cost' => '100', 'vehicle_cost' => '200']);

        $this->get("/products/{$product->id}")->assertInertia(fn (Assert $page) => $page
            ->where('product.cost_with_handling', 1300));
    }

    public function test_product_without_cost_price_has_no_total(): void
    {
        HandlingCost::create(['unloading_cost' => 500, 'vehicle_cost' => 500]);
        $product = app(ProductService::class)->create('Batu', 'kg', 2000, null, includeHandlingCost: true);

        $this->get("/products/{$product->id}")->assertInertia(fn (Assert $page) => $page
            ->where('product.handling_cost', 1000)
            ->where('product.cost_with_handling', null));
    }
}
