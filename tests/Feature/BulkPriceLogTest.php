<?php

namespace Tests\Feature;

use App\Models\BulkPriceChange;
use App\Models\BulkPriceChangeItem;
use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\User;
use App\Services\CustomerPriceService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 78: log ubah harga massal.
class BulkPriceLogTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    private function product(string $name, int $sell, ?int $cost = null): Product
    {
        $product = Product::factory()->create(['name' => $name, 'unit' => 'kg']);
        ProductPrice::factory()->for($product)->create(['sell_price' => $sell, 'cost_price' => $cost, 'effective_from' => now()->subDay()]);

        return $product;
    }

    private function save(array $groups, array $extra = []): TestResponse
    {
        return $this->post('/products/bulk-price', array_merge([
            'groups' => array_map(fn (array $group) => array_merge(['direction' => 'up', 'sell_amount' => '', 'cost_amount' => ''], $group), $groups),
            'effective_from' => now()->format('Y-m-d\TH:i'),
            'include_customer_prices' => '1',
        ], $extra));
    }

    public function test_store_creates_log_with_items(): void
    {
        $minyak = $this->product('MINYAK', 18000, 15000);
        $gula = $this->product('GULA', 16000);
        $sari = Customer::factory()->create();
        app(CustomerPriceService::class)->set($sari->id, $minyak->id, 17000, effectiveFrom: now()->subDay());

        $this->save([
            ['product_ids' => [$minyak->id], 'sell_amount' => '1.000', 'cost_amount' => '500'],
            ['product_ids' => [$gula->id], 'sell_amount' => '200', 'direction' => 'down'],
        ])->assertSessionHas('success', 'Harga 2 barang berhasil diubah.');

        $log = BulkPriceChange::sole();
        $this->assertSame(2, $log->product_count);
        $this->assertTrue($log->include_customer_prices);

        $item = BulkPriceChangeItem::where('product_id', $minyak->id)->sole();
        $this->assertSame(1, $item->group_number);
        $this->assertSame(1000, $item->sell_change);
        $this->assertSame(500, $item->cost_change);
        $this->assertSame(18000, $item->old_sell);
        $this->assertSame(19000, $item->new_sell);
        $this->assertSame(15000, $item->old_cost);
        $this->assertSame(15500, $item->new_cost);
        $this->assertSame($minyak->fresh()->currentPrice->id, $item->product_price_id);
        $this->assertCount(1, $item->customer_prices);
        $this->assertSame($sari->id, $item->customer_prices[0]['customer_id']);
        $this->assertSame(17000, $item->customer_prices[0]['old']);
        $this->assertSame(18000, $item->customer_prices[0]['new']);

        $gulaItem = BulkPriceChangeItem::where('product_id', $gula->id)->sole();
        $this->assertSame(2, $gulaItem->group_number);
        $this->assertSame(-200, $gulaItem->sell_change);
        $this->assertNull($gulaItem->cost_change);
        $this->assertSame([], $gulaItem->customer_prices);
    }

    public function test_failed_store_creates_no_log(): void
    {
        $murah = $this->product('MURAH', 200);

        $this->save([['product_ids' => [$murah->id], 'sell_amount' => '500', 'direction' => 'down']])
            ->assertSessionHasErrors('product_ids');

        $this->assertSame(0, BulkPriceChange::count());
        $this->assertSame(0, BulkPriceChangeItem::count());
    }

    public function test_preview_creates_no_log(): void
    {
        $gula = $this->product('GULA', 16000);

        $this->post('/products/bulk-price/preview', [
            'groups' => [['product_ids' => [$gula->id], 'direction' => 'up', 'sell_amount' => '500']],
            'effective_from' => now()->format('Y-m-d\TH:i'),
        ])->assertOk();

        $this->assertSame(0, BulkPriceChange::count());
    }

    public function test_log_index_lists_newest_first(): void
    {
        $gula = $this->product('GULA', 16000);
        $this->save([['product_ids' => [$gula->id], 'sell_amount' => '500']]);
        $this->save([['product_ids' => [$gula->id], 'sell_amount' => '300']], ['effective_from' => now()->addDays(2)->format('Y-m-d\TH:i')]);

        $this->get('/products/bulk-price/logs')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('products/bulk-price-logs')
                ->has('logs.data', 2)
                ->where('logs.data.0.status', 'scheduled')
                ->where('logs.data.0.status_label', 'Terjadwal')
                ->where('logs.data.0.groups.0.sell_change', 300)
                ->where('logs.data.1.status', 'active')
                ->where('logs.data.1.status_label', 'Berlaku')
                ->where('logs.data.1.product_count', 1));
    }

    public function test_log_index_without_logs(): void
    {
        $this->get('/products/bulk-price/logs')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('logs.data', 0));
    }

    public function test_log_show_lists_items_per_group(): void
    {
        $minyak = $this->product('MINYAK', 18000);
        $beras = $this->product('BERAS', 12000);
        $gula = $this->product('GULA', 16000);

        $this->save([
            ['product_ids' => [$minyak->id, $beras->id], 'sell_amount' => '1.000'],
            ['product_ids' => [$gula->id], 'sell_amount' => '500'],
        ]);
        $log = BulkPriceChange::sole();

        $this->get("/products/bulk-price/logs/{$log->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('products/bulk-price-log')
                ->where('log.id', $log->id)
                ->has('log.groups', 2)
                ->where('log.groups.0.count', 2)
                ->has('items', 3)
                ->where('items.0.name', 'BERAS')
                ->where('items.0.group', 1)
                ->where('items.0.new_sell', 13000)
                ->where('items.1.name', 'MINYAK')
                ->where('items.2.name', 'GULA')
                ->where('items.2.group', 2));
    }
}
