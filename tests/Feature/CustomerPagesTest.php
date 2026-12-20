<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\User;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 48: halaman pelanggan sebagai halaman React.
class CustomerPagesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    public function test_customer_props_shape(): void
    {
        $customer = Customer::factory()->create([
            'name' => 'BU SARI', 'address' => 'JL. MAWAR', 'phone' => '6281234', 'note' => 'langganan', 'sale_type' => 'wholesale',
        ]);

        $this->get('/customers')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('customers/index')
            ->where('q', '')
            ->where('customers.data.0', [
                'id' => $customer->id,
                'name' => 'BU SARI',
                'display_name' => 'BU SARI - JL. MAWAR',
                'phone' => '6281234',
                'address' => 'JL. MAWAR',
                'note' => 'langganan',
                'sale_type' => 'wholesale',
                'sale_type_label' => 'Grosir',
            ]));
    }

    public function test_show_page_lists_transactions_without_archive(): void
    {
        $customer = Customer::factory()->create();
        $product = Product::factory()->create();
        ProductPrice::factory()->for($product)->create(['sell_price' => 5000, 'effective_from' => now()->subDay()]);
        $service = app(TransactionService::class);
        $make = fn () => $service->create([
            'transacted_at' => now()->subHour()->format('Y-m-d H:i'),
            'payment_status' => 'paid',
            'customer' => ['id' => $customer->id],
            'items' => [['product_id' => $product->id, 'quantity' => 2, 'unit_price' => 5000]],
        ]);

        $kept = $make();
        $archived = $make();
        $service->cancel($archived);
        $service->archive($archived->fresh());

        $this->get("/customers/{$customer->id}")->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('transactionCount', 1)
            ->where('totalSpent', 10000)
            ->has('transactions', 1)
            ->where('transactions.0', [
                'id' => $kept->id,
                'number' => $kept->number,
                'transacted_at' => $kept->transacted_at->format('d/m/Y H:i'),
                'total' => 10000,
                'status' => 'confirmed',
                'status_label' => 'Dikonfirmasi',
            ]));
    }

    public function test_deleting_customer_with_transactions_shows_error_on_show_page(): void
    {
        $customer = Customer::factory()->create();
        $product = Product::factory()->create();
        ProductPrice::factory()->for($product)->create(['sell_price' => 5000, 'effective_from' => now()->subDay()]);
        app(TransactionService::class)->create([
            'transacted_at' => now()->subHour()->format('Y-m-d H:i'),
            'payment_status' => 'paid',
            'customer' => ['id' => $customer->id],
            'items' => [['product_id' => $product->id, 'quantity' => 1, 'unit_price' => 5000]],
        ]);

        $this->from("/customers/{$customer->id}")
            ->delete("/customers/{$customer->id}")
            ->assertRedirect("/customers/{$customer->id}");

        $this->get("/customers/{$customer->id}")->assertInertia(fn (Assert $page) => $page
            ->where('flash.error', 'Pelanggan tidak bisa dihapus karena sudah punya transaksi.'));
    }

    public function test_old_blade_views_are_removed(): void
    {
        $this->assertDirectoryDoesNotExist(resource_path('views/customers'));
    }
}
