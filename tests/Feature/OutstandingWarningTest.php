<?php

namespace Tests\Feature;

use App\Enums\TransactionStatus;
use App\Models\Customer;
use App\Models\Transaction;
use App\Models\User;
use App\Services\DailyReportService;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class OutstandingWarningTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    private function make(int $daysAgo, string $paymentStatus, int $price = 10000, array $extra = []): Transaction
    {
        return app(TransactionService::class)->create(array_merge([
            'transacted_at' => now()->subDays($daysAgo)->subHour()->format('Y-m-d H:i'),
            'payment_status' => $paymentStatus,
            'customer' => null,
            'items' => [['new_product' => ['name' => 'Barang '.uniqid(), 'unit' => 'pcs'], 'quantity' => 1, 'unit_price' => $price]],
        ], $extra));
    }

    public function test_outstanding_counts_all_dates_oldest_first(): void
    {
        $recent = $this->make(1, 'unpaid', 10000);
        $old = $this->make(30, 'partial', 50000, ['paid_amount' => 20000]);
        $this->make(2, 'paid', 70000);
        $cancelled = $this->make(3, 'unpaid', 90000);
        app(TransactionService::class)->cancel($cancelled);
        $this->make(4, 'unpaid', 80000);
        app(TransactionService::class)->create([
            'transacted_at' => now()->subDay()->format('Y-m-d H:i'),
            'payment_status' => 'unpaid',
            'customer' => null,
            'items' => [['new_product' => ['name' => 'Draf', 'unit' => 'pcs'], 'quantity' => 1, 'unit_price' => 5000]],
        ], TransactionStatus::Draft);

        $result = app(DailyReportService::class)->outstanding();

        // 10.000 + (50.000 - 20.000) + 80.000. Lunas, dibatalkan, dan draf tidak dihitung.
        $this->assertSame(3, $result['count']);
        $this->assertSame(120000, $result['total']);
        $this->assertSame($old->id, $result['transactions']->first()->id);
        $this->assertSame($recent->id, $result['transactions']->last()->id);
    }

    public function test_outstanding_limit(): void
    {
        foreach (range(1, 4) as $day) {
            $this->make($day, 'unpaid');
        }

        $result = app(DailyReportService::class)->outstanding(2);

        $this->assertSame(4, $result['count']);
        $this->assertCount(2, $result['transactions']);
    }

    public function test_report_page_shows_warning_from_other_dates(): void
    {
        $customer = Customer::factory()->create(['name' => 'BU SARI', 'address' => null]);
        $old = $this->make(10, 'partial', 50000, ['paid_amount' => 15000, 'customer' => ['id' => $customer->id]]);

        $this->get('/reports/daily')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('outstanding.count', 1)
                ->where('outstanding.total', 35000)
                ->where('outstanding.transactions.0.id', $old->id)
                ->where('outstanding.transactions.0.number', $old->number)
                ->where('outstanding.transactions.0.customer_name', 'BU SARI')
                ->where('outstanding.transactions.0.remaining', 35000)
                ->where('outstanding.transactions.0.payment_status', 'partial')
                ->where('outstanding.transactions.0.payment_status_label', 'Sebagian'));
    }

    public function test_dashboard_shows_warning_too(): void
    {
        $old = $this->make(5, 'unpaid', 12000);

        $this->get('/')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('outstanding.count', 1)
            ->where('outstanding.transactions.0.number', $old->number));
    }

    public function test_no_warning_when_everything_is_paid(): void
    {
        $this->make(1, 'paid');

        $this->get('/reports/daily')->assertOk()->assertInertia(fn (Assert $page) => $page->where('outstanding.count', 0));
        $this->get('/')->assertOk()->assertInertia(fn (Assert $page) => $page->where('outstanding.count', 0));
    }

    public function test_links_to_full_list_when_more_than_ten(): void
    {
        foreach (range(1, 11) as $day) {
            $this->make($day, 'unpaid');
        }

        // Tautan "Belum bayar" dan "Sebagian" ke daftar lengkap diperiksa di tes e2e.
        $this->get('/reports/daily')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('outstanding.count', 11)
                ->has('outstanding.transactions', 10));
    }
}
