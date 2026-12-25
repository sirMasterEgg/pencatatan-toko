<?php

namespace Tests\Feature;

use App\Enums\ProductStatus;
use App\Models\Unit;
use App\Models\User;
use App\Services\ProductService;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 46: tambah, ubah, dan detail barang sebagai halaman React.
class ProductPagesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    public function test_show_page_props(): void
    {
        $service = app(ProductService::class);
        $product = $service->create('Gula', 'kg', 15000, 12000, tags: ['SEMBAKO'], code: 'G01');
        $this->travel(1)->minutes();
        $service->addPrice($product, 16000, 12500, 'naik');

        $transaction = app(TransactionService::class)->create([
            'transacted_at' => now()->format('Y-m-d H:i'),
            'payment_status' => 'paid',
            'customer' => null,
            'items' => [['product_id' => $product->id, 'quantity' => '1,5', 'unit_price' => 16000]],
        ]);

        $this->get("/products/{$product->id}")->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('products/show')
            ->where('product', [
                'id' => $product->id,
                'name' => 'GULA',
                'unit' => 'kg',
                'code' => 'G01',
                'status' => 'active',
                'status_label' => 'Aktif',
                'tags' => ['SEMBAKO'],
                'sell_price' => 16000,
                'cost_price' => 12500,
                'include_handling_cost' => false,
                'handling_cost_override' => null,
                'default_handling_cost' => 0,
                'handling_cost' => 0,
                'cost_with_handling' => 12500,
            ])
            ->has('prices', 2)
            ->where('prices.0.sell_price', 16000)
            ->where('prices.0.note', 'naik')
            ->where('prices.1.sell_price', 15000)
            ->where('recentItems.0.number', $transaction->number)
            ->where('recentItems.0.transaction_id', $transaction->id)
            ->where('recentItems.0.quantity', 1.5)
            ->where('recentItems.0.unit_price', 16000));
    }

    public function test_edit_page_props(): void
    {
        $product = app(ProductService::class)->create('Kopi', 'pcs', 2000, status: ProductStatus::NeedsReview);

        $this->get("/products/{$product->id}/edit")->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('products/edit')
            ->where('product.status', 'needs_review')
            ->where('units', Unit::names()));
    }

    public function test_store_with_add_another_goes_back_to_create_page(): void
    {
        $this->post('/products', ['name' => 'Teh', 'unit' => 'pak', 'sell_price' => '8.000', 'after_save' => 'add_another'])
            ->assertRedirect('/products/create')
            ->assertSessionHas('success', 'Barang berhasil ditambahkan.');
    }

    public function test_old_blade_views_are_removed(): void
    {
        foreach (['show', 'create', 'edit', '_form', '_tags', '_badge'] as $view) {
            $this->assertFileDoesNotExist(resource_path("views/products/{$view}.blade.php"));
        }
    }
}
