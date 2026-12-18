<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\User;
use App\Services\DailyReportService;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class TopProductsBySaleTypeTest extends TestCase
{
    use RefreshDatabase;

    private Product $gula;

    private Product $beras;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());

        $this->gula = Product::factory()->create(['name' => 'GULA', 'unit' => 'kg']);
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 18000, 'effective_from' => now()->subDays(5)]);
        $this->beras = Product::factory()->create(['name' => 'BERAS', 'unit' => 'sak']);
        ProductPrice::factory()->for($this->beras)->create(['sell_price' => 300000, 'effective_from' => now()->subDays(5)]);
    }

    private function sell(string $saleType, Product $product, int|string $quantity, int $price, string $status = 'confirmed'): void
    {
        $transaction = app(TransactionService::class)->create([
            'transacted_at' => now()->subDay()->setTime(10, 0)->format('Y-m-d H:i'),
            'sale_type' => $saleType,
            'payment_status' => 'paid',
            'customer' => null,
            'items' => [['product_id' => $product->id, 'quantity' => $quantity, 'unit_price' => $price]],
        ]);

        if ($status === 'cancelled') {
            app(TransactionService::class)->cancel($transaction);
        }
    }

    private function seedSales(): void
    {
        $this->sell('retail', $this->gula, 2, 18000);
        $this->sell('retail', $this->gula, '1,5', 18000);
        $this->sell('retail', $this->beras, 1, 300000);
        $this->sell('wholesale', $this->beras, 10, 280000);
        $this->sell('wholesale', $this->gula, 50, 17000);
        $this->sell('wholesale', $this->gula, 99, 17000, 'cancelled');
    }

    public function test_top_products_are_split_by_sale_type(): void
    {
        $this->seedSales();

        $report = app(DailyReportService::class)->forDate(now()->subDay());

        $retail = $report['top_products_retail'];
        $this->assertSame(['BERAS', 'GULA'], array_column($retail, 'name'));
        $this->assertSame(3.5, $retail[1]['quantity']);
        $this->assertSame(63000, $retail[1]['revenue']);

        $wholesale = $report['top_products_wholesale'];
        $this->assertSame(['BERAS', 'GULA'], array_column($wholesale, 'name'));
        $this->assertSame(10.0, $wholesale[0]['quantity']);
        $this->assertSame(2800000, $wholesale[0]['revenue']);
        $this->assertSame(50.0, $wholesale[1]['quantity'], 'Transaksi dibatalkan tidak dihitung.');

        // Gabungan tetap ada untuk yang membutuhkannya.
        $this->assertSame(['BERAS', 'GULA'], array_column($report['top_products'], 'name'));
        $this->assertSame(3100000, $report['top_products'][0]['revenue']);
    }

    public function test_report_page_shows_two_cards(): void
    {
        $this->seedSales();

        $this->get('/reports/daily?date='.now()->subDay()->format('Y-m-d'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('report.top_products_retail.0.name', 'BERAS')
                ->where('report.top_products_retail.0.quantity', 1)
                ->where('report.top_products_retail.1.name', 'GULA')
                ->where('report.top_products_retail.1.quantity', 3.5)
                ->where('report.top_products_wholesale.0.name', 'BERAS')
                ->where('report.top_products_wholesale.0.quantity', 10)
                ->where('report.top_products_wholesale.0.revenue', 2800000)
                ->where('report.top_products_wholesale.1.name', 'GULA')
                ->where('report.top_products_wholesale.1.quantity', 50));
    }

    public function test_empty_cards_say_no_sales(): void
    {
        $this->sell('retail', $this->gula, 1, 18000);

        $this->get('/reports/daily?date='.now()->subDay()->format('Y-m-d'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('report.top_products_retail', 1)
                ->where('report.top_products_retail.0.name', 'GULA')
                ->has('report.top_products_wholesale', 0));
    }
}
