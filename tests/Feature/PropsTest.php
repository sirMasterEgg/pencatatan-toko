<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\User;
use App\Services\DailyReportService;
use App\Services\TransactionService;
use App\Support\Props;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 44: App\Support\Props dan halaman React beranda serta laporan harian.
class PropsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        // Waktu tetap siang hari, agar transaksi "pagi ini" tidak berada di masa depan saat tes dijalankan dini hari.
        $this->travelTo(today()->setTime(14, 0));
        $this->actingAs(User::factory()->create());
    }

    private function makeTransaction(array $extra = [])
    {
        $product = Product::factory()->create(['unit' => 'pcs']);
        ProductPrice::factory()->for($product)->create(['sell_price' => 10000, 'effective_from' => now()->subDay()]);

        return app(TransactionService::class)->create(array_merge([
            'transacted_at' => now()->setTime(9, 5)->format('Y-m-d H:i'),
            'payment_status' => 'partial',
            'paid_amount' => 4000,
            'customer' => null,
            'items' => [['product_id' => $product->id, 'quantity' => 2, 'unit_price' => 10000]],
        ], $extra));
    }

    public function test_transaction_summary_shape(): void
    {
        $customer = Customer::factory()->create(['name' => 'BU SARI', 'address' => 'JL. MAWAR']);
        $transaction = $this->makeTransaction(['customer' => ['id' => $customer->id]]);

        $this->assertSame([
            'id' => $transaction->id,
            'number' => $transaction->number,
            'total' => 20000,
            'remaining' => 16000,
            'date' => now()->format('d/m/Y'),
            'time' => '09:05',
            'customer_name' => 'BU SARI - JL. MAWAR',
            'payment_status' => 'partial',
            'payment_status_label' => 'Sebagian',
        ], Props::transactionSummary($transaction->fresh('customer')));
    }

    public function test_general_buyer_has_null_customer_name(): void
    {
        $transaction = $this->makeTransaction();

        $this->assertNull(Props::transactionSummary($transaction)['customer_name']);
    }

    public function test_daily_report_props_have_no_models(): void
    {
        $this->makeTransaction();

        $props = Props::dailyReport(app(DailyReportService::class)->forDate(today()));

        $this->assertSame(today()->format('Y-m-d'), $props['date']);
        $this->assertSame(20000, $props['revenue']);
        $this->assertIsArray($props['transactions']);
        $this->assertIsArray($props['transactions'][0]);
        $this->assertArrayNotHasKey('top_products', $props);
    }

    public function test_dashboard_and_report_render_react_pages(): void
    {
        $transaction = $this->makeTransaction();

        $this->get('/')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('report.transactions.0.number', $transaction->number)
            ->where('outstanding.count', 1)
            ->where('outstanding.total', 16000));

        $this->get('/reports/daily')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('reports/daily')
            ->where('nextDate', today()->addDay()->format('Y-m-d'))
            ->where('report.unpaid_total', 16000)
            ->where('report.unpaid_count', 1));
    }

    public function test_old_blade_views_are_removed(): void
    {
        $this->assertFileDoesNotExist(resource_path('views/dashboard.blade.php'));
        $this->assertFileDoesNotExist(resource_path('views/reports/daily.blade.php'));
    }
}
