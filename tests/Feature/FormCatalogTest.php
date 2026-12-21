<?php

namespace Tests\Feature;

use App\Enums\ProductStatus;
use App\Models\Customer;
use App\Models\CustomerPrice;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Services\CustomerPriceService;
use App\Services\FormCatalogService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

/** Tugas 81: data barang, harga, dan pelanggan yang dimuat bersama form transaksi. */
class FormCatalogTest extends TestCase
{
    use RefreshDatabase;

    private Product $gula;

    private Customer $sari;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(Carbon::parse('2026-12-05 09:30:00'));

        $this->gula = Product::factory()->create(['name' => 'GULA', 'unit' => 'kg', 'status' => ProductStatus::NeedsReview]);
        foreach ([[15000, -30], [18000, -2], [20000, 5]] as [$price, $days]) {
            ProductPrice::factory()->for($this->gula)->create(['sell_price' => $price, 'effective_from' => now()->addDays($days)]);
        }
        Product::factory()->create(['name' => 'BARANG LAMA', 'status' => ProductStatus::Inactive]);
        Product::factory()->create(['name' => 'TANPA HARGA', 'unit' => 'pcs']);

        $this->sari = Customer::factory()->create(['name' => 'BU SARI', 'phone' => '62812', 'address' => 'JL. MAWAR', 'sale_type' => 'wholesale']);
        $service = app(CustomerPriceService::class);
        $service->set($this->sari->id, $this->gula->id, 14000, effectiveFrom: now()->subDays(20));
        $service->set($this->sari->id, $this->gula->id, 17000, effectiveFrom: now()->subDay());
    }

    public function test_current_prices_only(): void
    {
        $this->assertSame([
            'products' => [
                ['id' => $this->gula->id, 'name' => 'GULA', 'unit' => 'kg', 'prices' => [
                    ['sell_price' => 18000, 'effective_from' => '2026-12-03T09:30:00+07:00'],
                ]],
                ['id' => Product::where('name', 'TANPA HARGA')->value('id'), 'name' => 'TANPA HARGA', 'unit' => 'pcs', 'prices' => []],
            ],
            'customers' => [
                ['id' => $this->sari->id, 'name' => 'BU SARI', 'phone' => '62812', 'address' => 'JL. MAWAR', 'sale_type' => 'wholesale'],
            ],
            'customer_prices' => [
                ['customer_id' => $this->sari->id, 'product_id' => $this->gula->id, 'sell_price' => 17000, 'effective_from' => '2026-12-04T09:30:00+07:00'],
            ],
        ], app(FormCatalogService::class)->build());
    }

    public function test_history_is_newest_first_without_scheduled_prices(): void
    {
        $catalog = app(FormCatalogService::class)->build(withHistory: true);

        $this->assertSame([18000, 15000], array_column($catalog['products'][0]['prices'], 'sell_price'));
        $this->assertSame([17000, 14000], array_column($catalog['customer_prices'], 'sell_price'));
    }

    public function test_stopped_customer_price(): void
    {
        app(CustomerPriceService::class)->stop($this->sari->id, $this->gula->id);

        // Tanpa riwayat: harga khusus yang dihentikan tidak dikirim, dan harga lamanya tidak muncul lagi.
        $this->assertSame([], app(FormCatalogService::class)->build()['customer_prices']);
        $this->assertSame([null, 17000, 14000], array_column(app(FormCatalogService::class)->build(withHistory: true)['customer_prices'], 'sell_price'));
        $this->assertSame(3, CustomerPrice::count());
    }
}
