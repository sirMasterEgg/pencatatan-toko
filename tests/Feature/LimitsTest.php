<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\CustomerPrice;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\User;
use App\Services\ProductService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** Tugas 68: batas harga di semua form. Batas di form transaksi diuji di TransactionStoreTest. */
class LimitsTest extends TestCase
{
    use RefreshDatabase;

    private const PRICE_MESSAGE = 'Kolom harga jual tidak boleh lebih dari Rp999.999.999.';

    private Product $gula;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(now()->setTime(12, 0));
        $this->actingAs(User::factory()->create());
        $this->gula = app(ProductService::class)->create('GULA', 'kg', 18000, effectiveFrom: now()->subDay());
    }

    public function test_price_limit_applies_to_product_and_customer_price_forms(): void
    {
        $customer = Customer::factory()->create();
        $tooHigh = '1.000.000.000';

        $this->post('/products', ['name' => 'TEH', 'unit' => 'pcs', 'sell_price' => '99999999999999999999', 'cost_price' => $tooHigh])
            ->assertSessionHasErrors(['sell_price' => self::PRICE_MESSAGE, 'cost_price' => 'Kolom harga modal tidak boleh lebih dari Rp999.999.999.']);
        $this->post("/products/{$this->gula->id}/prices", ['sell_price' => $tooHigh])->assertSessionHasErrors(['sell_price' => self::PRICE_MESSAGE]);
        $this->post("/customers/{$customer->id}/prices", ['product_id' => $this->gula->id, 'sell_price' => $tooHigh])
            ->assertSessionHasErrors(['sell_price' => 'Kolom harga pelanggan tidak boleh lebih dari Rp999.999.999.']);

        $this->assertSame(1, Product::count());
        $this->assertSame(1, ProductPrice::count());
        $this->assertSame(0, CustomerPrice::count());
    }

    public function test_bulk_price_change_cannot_pass_the_limit(): void
    {
        $this->post('/products/bulk-price', [
            'groups' => [['product_ids' => [$this->gula->id], 'direction' => 'up', 'sell_amount' => '999.999.999']],
            'effective_from' => now()->format('Y-m-d\TH:i'),
        ])->assertSessionHasErrors(['product_ids' => 'Harga jual GULA akan melebihi Rp999.999.999.']);

        $this->assertSame(1, ProductPrice::count());
    }
}
