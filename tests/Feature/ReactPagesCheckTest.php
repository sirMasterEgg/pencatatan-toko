<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\User;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

// Tugas 50: pemeriksaan akhir tahap migrasi halaman. Sejak tugas 56 semua halaman GET adalah React.
class ReactPagesCheckTest extends TestCase
{
    use RefreshDatabase;

    public function test_every_page_except_transaction_forms_is_react(): void
    {
        $this->actingAs(User::factory()->create());
        $product = Product::factory()->create();
        ProductPrice::factory()->for($product)->create(['sell_price' => 1000, 'effective_from' => now()->subDay()]);
        $customer = Customer::factory()->create();
        $transaction = app(TransactionService::class)->create([
            'transacted_at' => now()->subHour()->format('Y-m-d H:i'),
            'payment_status' => 'unpaid',
            'customer' => null,
            'items' => [['product_id' => $product->id, 'quantity' => 1, 'unit_price' => 1000]],
        ]);

        $react = [
            '/', '/reports/daily', '/products', '/products/create', "/products/{$product->id}", "/products/{$product->id}/edit",
            '/products/bulk-price', '/customers', '/customers/create', "/customers/{$customer->id}", "/customers/{$customer->id}/edit",
            '/transactions', "/transactions/{$transaction->id}",
            '/transactions/create', "/transactions/{$transaction->id}/edit", '/transactions/bulk', '/settings',
        ];

        foreach ($react as $url) {
            $this->get($url)->assertOk()->assertSee('data-page="app"', false);
        }

        auth()->logout();
        $this->get('/login')->assertOk()->assertSee('data-page="app"', false);
    }

    public function test_unused_blade_scripts_are_removed(): void
    {
        // Sejak tugas 59 semua skrip Blade dihapus.
        foreach (['check-all.js', 'bulk-price-filter.js', 'chip-input.js', 'product-bulk.js', 'app.js', 'rupiah.js', 'clear-default.js', 'live-clock.js'] as $file) {
            $this->assertFileDoesNotExist(resource_path("js/{$file}"));
        }

        // Sejak tugas 59 hanya tersisa view pembungkus halaman React.
        $this->assertSame(['inertia.blade.php'], collect(scandir(resource_path('views')))
            ->reject(fn ($name) => str_starts_with($name, '.'))->values()->all());
    }
}
