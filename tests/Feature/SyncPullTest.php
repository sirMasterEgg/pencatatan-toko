<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\SyncDeletion;
use App\Models\Transaction;
use App\Models\User;
use App\Services\CustomerPriceService;
use App\Services\ProductService;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

// Tugas 51: kolom uuid/version dan GET /sync/pull.
class SyncPullTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    private function product(string $name = 'GULA', int $price = 18000): Product
    {
        return app(ProductService::class)->create($name, 'kg', $price, effectiveFrom: now()->subDays(200));
    }

    private function sell(Product $product, string $at, string $paymentStatus = 'paid'): Transaction
    {
        return app(TransactionService::class)->create([
            'transacted_at' => $at,
            'payment_status' => $paymentStatus,
            'customer' => null,
            'items' => [['product_id' => $product->id, 'quantity' => 1, 'unit_price' => 18000]],
        ]);
    }

    public function test_new_rows_get_uuid_and_version_increases_on_update(): void
    {
        $customer = Customer::factory()->create();
        $this->assertMatchesRegularExpression('/^[0-9a-f-]{36}$/', $customer->uuid);
        $this->assertSame(1, $customer->fresh()->version);

        $customer->update(['note' => 'baru']);
        $this->assertSame(2, $customer->fresh()->version);

        $given = Customer::factory()->create(['uuid' => '11111111-2222-3333-4444-555555555555']);
        $this->assertSame('11111111-2222-3333-4444-555555555555', $given->uuid);
    }

    public function test_migration_fills_uuid_for_existing_rows(): void
    {
        $product = $this->product();
        DB::table('products')->where('id', $product->id)->update(['uuid' => null]);

        $migration = require database_path('migrations/2026_12_17_000001_add_sync_columns.php');
        $migration->down();
        $migration->up();

        $this->assertNotNull(DB::table('products')->where('id', $product->id)->value('uuid'));
        $this->assertSame(1, (int) DB::table('products')->where('id', $product->id)->value('version'));
    }

    public function test_tag_change_touches_product(): void
    {
        $product = $this->product();
        $version = $product->fresh()->version;

        app(ProductService::class)->syncTags($product, ['Sembako']);
        $this->assertSame($version + 1, $product->fresh()->version);

        // Tag yang sama: tidak ada perubahan, version tetap.
        app(ProductService::class)->syncTags($product->fresh(), ['sembako']);
        $this->assertSame($version + 1, $product->fresh()->version);
    }

    public function test_full_pull_shape(): void
    {
        $gula = $this->product();
        app(ProductService::class)->syncTags($gula, ['Sembako']);
        $customer = Customer::factory()->create(['name' => 'BU SARI', 'phone' => '6281234', 'sale_type' => 'wholesale']);
        app(CustomerPriceService::class)->set($customer->id, $gula->id, 17000, 'Langganan', effectiveFrom: now()->subDay());
        $transaction = app(TransactionService::class)->create([
            'transacted_at' => now()->subHour()->format('Y-m-d H:i'),
            'payment_status' => 'partial',
            'paid_amount' => 5000,
            'customer' => ['id' => $customer->id],
            'items' => [['product_id' => $gula->id, 'quantity' => '1,5', 'unit_price' => 17000, 'discount' => 500]],
        ]);

        $this->travelTo(now()->setMicrosecond(0));
        $response = $this->getJson('/sync/pull')->assertOk();

        $response->assertJsonPath('full', true)
            ->assertJsonPath('cursor', now()->format('Y-m-d H:i:s'))
            ->assertJsonPath('deleted', [])
            ->assertJsonPath('products.0.uuid', $gula->uuid)
            ->assertJsonPath('products.0.name', 'GULA')
            ->assertJsonPath('products.0.tags', ['Sembako'])
            ->assertJsonPath('products.0.status', 'active')
            ->assertJsonPath('product_prices.0.product_uuid', $gula->uuid)
            ->assertJsonPath('product_prices.0.sell_price', 18000)
            ->assertJsonPath('customers.0.uuid', $customer->uuid)
            ->assertJsonPath('customers.0.sale_type', 'wholesale')
            ->assertJsonPath('customer_prices.0.customer_uuid', $customer->uuid)
            ->assertJsonPath('customer_prices.0.sell_price', 17000)
            ->assertJsonPath('transactions.0.uuid', $transaction->uuid)
            ->assertJsonPath('transactions.0.number', $transaction->number)
            ->assertJsonPath('transactions.0.customer_uuid', $customer->uuid)
            ->assertJsonPath('transactions.0.payment_status', 'partial')
            ->assertJsonPath('transactions.0.paid_amount', 5000)
            ->assertJsonPath('transactions.0.total', 25000)
            ->assertJsonPath('transactions.0.version', $transaction->fresh()->version)
            ->assertJsonPath('transactions.0.items.0.product_uuid', $gula->uuid)
            ->assertJsonPath('transactions.0.items.0.quantity', 1.5)
            ->assertJsonPath('transactions.0.items.0.customer_price', 17000)
            ->assertJsonPath('transactions.0.items.0.subtotal', 25000);

        $this->assertStringContainsString('+07:00', $response->json('transactions.0.transacted_at'));
    }

    public function test_full_pull_sends_recent_unpaid_and_draft_transactions_only(): void
    {
        $gula = $this->product();
        $recent = $this->sell($gula, now()->subDays(10)->format('Y-m-d H:i'));
        $oldPaid = $this->sell($gula, now()->subDays(120)->format('Y-m-d H:i'));
        $oldUnpaid = $this->sell($gula, now()->subDays(150)->format('Y-m-d H:i'), 'unpaid');
        $archived = $this->sell($gula, now()->subDays(5)->format('Y-m-d H:i'));
        app(TransactionService::class)->cancel($archived);
        app(TransactionService::class)->archive($archived->fresh());

        $uuids = collect($this->getJson('/sync/pull')->json('transactions'))->pluck('uuid')->all();

        $this->assertContains($recent->uuid, $uuids);
        $this->assertContains($oldUnpaid->uuid, $uuids);
        $this->assertNotContains($oldPaid->uuid, $uuids);
        $this->assertNotContains($archived->uuid, $uuids);
    }

    public function test_incremental_pull_sends_only_changes_and_deletions(): void
    {
        $gula = $this->product();
        $teh = $this->product('TEH', 5000);
        $draft = app(TransactionService::class)->create([
            'transacted_at' => now()->subHour()->format('Y-m-d H:i'),
            'payment_status' => 'unpaid',
            'customer' => null,
            'items' => [['product_id' => $gula->id, 'quantity' => 1, 'unit_price' => 18000]],
        ], \App\Enums\TransactionStatus::Draft);

        // Baris yang berubah pada detik yang sama dengan cursor ikut terkirim lagi (aman), jadi beri jeda.
        $this->travel(5)->seconds();
        $cursor = $this->getJson('/sync/pull')->json('cursor');
        $this->travel(5)->seconds();

        $teh->update(['code' => 'T1']);
        app(ProductService::class)->addPrice($gula, 19000);
        app(TransactionService::class)->deleteDraft($draft);

        $response = $this->getJson('/sync/pull?since='.urlencode($cursor))->assertOk()->assertJsonPath('full', false);

        $this->assertSame([$teh->uuid], collect($response->json('products'))->pluck('uuid')->all());
        $this->assertSame([19000], collect($response->json('product_prices'))->pluck('sell_price')->all());
        $this->assertSame([], $response->json('transactions'));
        $this->assertSame([['entity' => 'transactions', 'uuid' => $draft->uuid]], $response->json('deleted'));
        $this->assertSame(1, SyncDeletion::count());
    }

    public function test_pull_requires_login_and_valid_cursor(): void
    {
        $this->getJson('/sync/pull?since=kemarin')->assertStatus(422);

        auth()->logout();
        $this->getJson('/sync/pull')->assertStatus(401);
    }
}
