<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\SyncOperation;
use App\Models\Transaction;
use App\Models\User;
use App\Services\DailyReportService;
use App\Services\ProductService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

/** Alur gabungan: data dari perangkat (/sync/push) sampai ke detail, laporan, dan perangkat lain (/sync/pull). */
class SyncToReportTest extends TestCase
{
    use RefreshDatabase;

    private Product $gula;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(now()->setTime(12, 0));
        $this->actingAs(User::factory()->create());
        $this->gula = app(ProductService::class)->create('GULA', 'kg', 18000, effectiveFrom: now()->subDay());
    }

    private function op(string $type, array $payload): array
    {
        return ['id' => (string) Str::uuid(), 'type' => $type, 'payload' => $payload];
    }

    private function push(array ...$operations): array
    {
        return $this->postJson('/sync/push', ['operations' => $operations])->assertOk()->json('results');
    }

    private function sale(array $extra = [], array $item = [], array $top = []): array
    {
        return $this->op('transaction.create', [
            'uuid' => (string) Str::uuid(),
            ...$top,
            'data' => [
                'transacted_at' => now()->subHour()->toIso8601String(),
                'payment_status' => 'paid',
                'items' => [['product_uuid' => $this->gula->uuid, 'quantity' => '2', 'unit_price' => 18000, 'discount' => 0, ...$item]],
                ...$extra,
            ],
        ]);
    }

    public function test_device_sales_reach_the_report_and_drafts_and_cancelled_do_not(): void
    {
        $results = $this->push(
            $this->sale(),                                                              // lunas 36.000
            $this->sale(['payment_status' => 'partial', 'paid_amount' => 10000, 'sale_type' => 'wholesale']), // sisa 26.000
            $this->sale(top: ['status' => 'draft']),
            $this->sale(item: ['quantity' => '5']),                                     // dibatalkan di bawah
        );
        $this->assertSame(['applied', 'applied', 'applied', 'applied'], array_column($results, 'status'));

        $this->post('/transactions/'.$results[3]['record']['id'].'/cancel')->assertRedirect();

        $report = app(DailyReportService::class)->forDate(today());
        $this->assertSame(72000, $report['revenue']);
        $this->assertSame(2, $report['transaction_count']);
        $this->assertSame(36000, $report['average']);
        $this->assertSame(26000, $report['unpaid_total']);
        $this->assertSame(1, $report['cancelled_count']);
        $this->assertSame(36000, $report['top_products_retail'][0]['revenue']);
        $this->assertSame(36000, $report['top_products_wholesale'][0]['revenue']);

        $this->get('/reports/daily')->assertInertia(fn (AssertableInertia $page) => $page->component('reports/daily')->where('outstanding.total', 26000));
    }

    public function test_other_device_receives_only_changes_after_its_cursor(): void
    {
        $this->push($this->sale());
        $cursor = $this->getJson('/sync/pull')->assertOk()->json('cursor');

        $this->travel(5)->seconds();
        [$result] = $this->push($this->sale(['note' => 'baru']));

        $pull = $this->getJson('/sync/pull?since='.urlencode($cursor))->assertOk()->json();
        $this->assertFalse($pull['full']);
        $this->assertContains($result['record']['uuid'], array_column($pull['transactions'], 'uuid'));

        $this->travel(5)->seconds();
        $later = $this->getJson('/sync/pull?since='.urlencode(now()->format('Y-m-d H:i:s')))->assertOk()->json();
        $this->assertSame([], $later['transactions']);
        $this->assertSame([], $later['products']);
    }

    /** Operasi yang memakai barang harus datang setelah operasi yang membuatnya: server memproses berurutan. */
    public function test_operations_are_processed_in_order(): void
    {
        $uuid = (string) Str::uuid();
        $create = $this->op('product.create', ['uuid' => $uuid, 'name' => 'TEH', 'unit' => 'pcs', 'sell_price' => '5.000']);
        $item = ['product_uuid' => $uuid, 'unit_price' => 5000];

        $results = $this->push($this->sale(item: $item), $create, $this->sale(item: $item));

        $this->assertSame(['rejected', 'applied', 'applied'], array_column($results, 'status'));
        $this->assertSame('Barang tidak ditemukan.', $results[0]['message']);
        $this->assertSame(1, Transaction::count());
    }

    public function test_bad_values_from_device_are_rejected_without_saving(): void
    {
        $results = $this->push(
            $this->sale(item: ['quantity' => '0']),
            $this->sale(item: ['quantity' => '-1']),
            $this->sale(item: ['quantity' => '1,2345']),
            $this->sale(item: ['unit_price' => -1]),
            $this->sale(item: ['discount' => 36001]),
            $this->sale(['items' => []]),
            $this->sale(['transacted_at' => 'ngawur']),
            $this->sale(['transacted_at' => now()->addHour()->toIso8601String()]),
            $this->sale(['payment_status' => 'partial', 'paid_amount' => 36000]),
            $this->sale(['payment_status' => 'gratis']),
            $this->sale(['note' => str_repeat('a', 1001)]),
        );

        $this->assertSame(array_fill(0, 11, 'rejected'), array_column($results, 'status'));
        $this->assertSame(0, Transaction::count());
        $this->assertSame(11, SyncOperation::count());
    }

    public function test_push_accepts_at_most_one_hundred_operations(): void
    {
        $this->postJson('/sync/push', ['operations' => array_map(fn () => $this->sale(), range(1, 101))])->assertUnprocessable();
        $this->assertSame(0, Transaction::count());
    }
}
