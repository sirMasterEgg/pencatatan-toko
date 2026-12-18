<?php

namespace Tests\Feature;

use App\Enums\PaymentStatus;
use App\Enums\TransactionStatus;

use App\Models\Customer;
use App\Models\CustomerPrice;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\Transaction;
use App\Models\User;
use App\Services\CustomerPriceService;
use App\Services\ProductService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

use Tests\TestCase;

class BulkTransactionTest extends TestCase
{
    use RefreshDatabase;

    private Product $gula;

    private Product $beras;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow(Carbon::parse('2026-12-05 09:30:00'));
        $this->actingAs(User::factory()->create());

        // Harga gula: 15.000 sejak 30 hari lalu, naik menjadi 18.000 sejak 2 hari lalu.
        $this->gula = Product::factory()->create(['name' => 'GULA PASIR', 'unit' => 'kg']);
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 15000, 'effective_from' => now()->subDays(30)]);
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 18000, 'effective_from' => now()->subDays(2)]);

        $this->beras = Product::factory()->create(['name' => 'BERAS', 'unit' => 'karung']);
        ProductPrice::factory()->for($this->beras)->create(['sell_price' => 250000, 'effective_from' => now()->subDays(30)]);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_guest_is_redirected_to_login(): void
    {
        auth()->logout();
        $this->get('/transactions/bulk')->assertRedirect('/login');
    }

    public function test_product_price_at_falls_back_to_first_price(): void
    {
        $service = app(ProductService::class);

        $this->assertSame(15000, $service->priceAt($this->gula->id, now()->subDays(10)));
        $this->assertSame(18000, $service->priceAt($this->gula->id, now()));
        $this->assertSame(15000, $service->priceAt($this->gula->id, now()->subDays(100)));
        $this->assertNull($service->priceAt(Product::factory()->create()->id, now()));
    }
}
