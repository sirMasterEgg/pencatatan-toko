<?php

namespace Tests\Feature;

use App\Enums\ProductStatus;
use App\Models\Customer;
use App\Models\CustomerPrice;
use App\Models\Product;
use App\Models\SyncOperation;
use App\Models\Transaction;
use App\Models\User;
use App\Services\CustomerPriceService;
use App\Services\ProductService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

// Tugas 51: POST /sync/push.
class SyncPushTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    private function push(string $type, array $payload, ?string $id = null): array
    {
        return $this->postJson('/sync/push', ['operations' => [['id' => $id ?? (string) Str::uuid(), 'type' => $type, 'payload' => $payload]]])
            ->assertOk()
            ->json('results.0');
    }

    private function product(string $name = 'GULA', int $price = 18000): Product
    {
        return app(ProductService::class)->create($name, 'kg', $price, effectiveFrom: now()->subDay());
    }

    private function transactionPayload(array $items, array $extra = []): array
    {
        return array_merge([
            'transacted_at' => now()->subMinutes(30)->toIso8601String(),
            'sale_type' => 'retail',
            'payment_status' => 'paid',
            'paid_amount' => null,
            'note' => null,
            'customer' => null,
            'items' => $items,
        ], $extra);
    }

    // ---------------------------------------------------------- transaksi

    public function test_create_transaction_with_new_product_and_new_customer_from_device(): void
    {
        $gula = $this->product();
        $uuid = (string) Str::uuid();
        $productUuid = (string) Str::uuid();
        $customerUuid = (string) Str::uuid();
        $at = now()->subHours(3)->setSecond(0);

        $result = $this->push('transaction.create', [
            'uuid' => $uuid,
            'status' => 'confirmed',
            'data' => $this->transactionPayload([
                ['product_uuid' => $gula->uuid, 'quantity' => '2', 'unit_price' => 17000, 'discount' => 0, 'price_mode' => 'this_only'],
                ['new_product' => ['uuid' => $productUuid, 'name' => 'kopi', 'unit' => 'pak'], 'quantity' => '1', 'unit_price' => 5000],
            ], [
                'transacted_at' => $at->toIso8601String(),
                'customer' => ['uuid' => $customerUuid, 'name' => 'bu sari', 'phone' => '0812-1111-2222', 'address' => null],
            ]),
        ]);

        $this->assertSame('applied', $result['status']);
        $this->assertSame([], $result['aliases']);
        $transaction = Transaction::where('uuid', $uuid)->firstOrFail();
        $this->assertSame($transaction->number, $result['record']['number']);
        $this->assertSame(39000, $transaction->total);
        $this->assertSame($at->format('Y-m-d H:i'), $transaction->transacted_at->format('Y-m-d H:i'));
        $this->assertSame('form', $transaction->input_source);
        $this->assertSame($customerUuid, $transaction->customer->uuid);
        $this->assertSame('BU SARI', $transaction->customer->name);
        $kopi = Product::where('uuid', $productUuid)->firstOrFail();
        $this->assertSame('KOPI', $kopi->name);
        $this->assertSame(ProductStatus::NeedsReview, $kopi->status);
    }

    public function test_duplicate_new_product_and_customer_point_to_existing_rows(): void
    {
        $gula = $this->product();
        $sari = Customer::factory()->create(['phone' => '6281211112222']);
        $deviceProduct = (string) Str::uuid();
        $deviceCustomer = (string) Str::uuid();

        $result = $this->push('transaction.create', [
            'uuid' => (string) Str::uuid(),
            'data' => $this->transactionPayload(
                [['new_product' => ['uuid' => $deviceProduct, 'name' => 'Gula', 'unit' => 'kg'], 'quantity' => 1, 'unit_price' => 18000]],
                ['customer' => ['uuid' => $deviceCustomer, 'name' => 'Sari Lain', 'phone' => '0812-1111-2222']],
            ),
        ]);

        $this->assertSame('applied', $result['status']);
        $this->assertEquals([$deviceProduct => $gula->uuid, $deviceCustomer => $sari->uuid], $result['aliases']);
        $this->assertSame(1, Product::count());
        $this->assertSame(1, Customer::count());

        // Operasi berikutnya yang memakai uuid perangkat tetap menemukan data lama.
        $next = $this->push('product.add_price', ['product_uuid' => $deviceProduct, 'sell_price' => '19.000', 'effective_from' => now()->toIso8601String()]);
        $this->assertSame('applied', $next['status']);
        $this->assertSame(19000, $gula->fresh()->currentPrice->sell_price);
    }

    public function test_same_operation_is_processed_once(): void
    {
        $gula = $this->product();
        $id = (string) Str::uuid();
        $payload = ['uuid' => (string) Str::uuid(), 'data' => $this->transactionPayload([['product_uuid' => $gula->uuid, 'quantity' => 1, 'unit_price' => 18000]])];

        $first = $this->push('transaction.create', $payload, $id);
        $second = $this->push('transaction.create', $payload, $id);

        $this->assertSame($first, $second);
        $this->assertSame(1, Transaction::count());
        $this->assertSame(1, SyncOperation::count());
    }

    public function test_invalid_operation_is_rejected_without_stopping_others(): void
    {
        $gula = $this->product();

        $results = $this->postJson('/sync/push', ['operations' => [
            ['id' => (string) Str::uuid(), 'type' => 'transaction.create', 'payload' => [
                'uuid' => (string) Str::uuid(),
                'data' => $this->transactionPayload([['product_uuid' => $gula->uuid, 'quantity' => 1, 'unit_price' => 18000]], ['payment_status' => 'partial']),
            ]],
            ['id' => (string) Str::uuid(), 'type' => 'transaction.create', 'payload' => [
                'uuid' => (string) Str::uuid(),
                'data' => $this->transactionPayload([['product_uuid' => $gula->uuid, 'quantity' => 1, 'unit_price' => 18000]]),
            ]],
        ]])->assertOk()->json('results');

        $this->assertSame('rejected', $results[0]['status']);
        $this->assertSame('Isi nominal yang sudah dibayar.', $results[0]['message']);
        $this->assertSame('applied', $results[1]['status']);
        $this->assertSame(1, Transaction::count());
    }

    public function test_draft_is_saved_as_draft_and_bulk_source_is_kept(): void
    {
        $gula = $this->product();
        $item = [['product_uuid' => $gula->uuid, 'quantity' => 1, 'unit_price' => 18000]];

        $draft = $this->push('transaction.create', ['uuid' => (string) Str::uuid(), 'status' => 'draft', 'data' => $this->transactionPayload($item)]);
        $bulk = $this->push('transaction.create', ['uuid' => (string) Str::uuid(), 'input_source' => 'bulk', 'data' => $this->transactionPayload($item)]);

        $this->assertSame('draft', $draft['record']['status']);
        $this->assertSame('bulk', $bulk['record']['input_source']);
    }

    public function test_update_with_current_version_is_applied(): void
    {
        $gula = $this->product();
        $created = $this->push('transaction.create', [
            'uuid' => $uuid = (string) Str::uuid(),
            'status' => 'draft',
            'data' => $this->transactionPayload([['product_uuid' => $gula->uuid, 'quantity' => 1, 'unit_price' => 18000]], ['payment_status' => 'unpaid']),
        ]);

        $result = $this->push('transaction.update', [
            'uuid' => $uuid,
            'base_version' => $created['record']['version'],
            'status' => 'confirmed',
            'data' => $this->transactionPayload([['product_uuid' => $gula->uuid, 'quantity' => 3, 'unit_price' => 18000]], ['payment_status' => 'unpaid']),
        ]);

        $this->assertSame('applied', $result['status']);
        $this->assertSame('confirmed', $result['record']['status']);
        $this->assertSame(54000, $result['record']['total']);
        $this->assertGreaterThan($created['record']['version'], $result['record']['version']);
    }

    public function test_update_with_old_version_or_paid_transaction_is_a_conflict(): void
    {
        $gula = $this->product();
        $created = $this->push('transaction.create', [
            'uuid' => $uuid = (string) Str::uuid(),
            'data' => $this->transactionPayload([['product_uuid' => $gula->uuid, 'quantity' => 1, 'unit_price' => 18000]], ['payment_status' => 'unpaid']),
        ]);
        $update = fn (int $version) => $this->push('transaction.update', [
            'uuid' => $uuid,
            'base_version' => $version,
            'data' => $this->transactionPayload([['product_uuid' => $gula->uuid, 'quantity' => 5, 'unit_price' => 18000]], ['payment_status' => 'unpaid']),
        ]);

        $stale = $update($created['record']['version'] - 1);
        $this->assertSame('conflict', $stale['status']);
        $this->assertSame('Transaksi ini sudah diubah dari perangkat lain.', $stale['message']);
        $this->assertSame(18000, $stale['record']['total']);

        Transaction::where('uuid', $uuid)->first()->update(['payment_status' => 'paid', 'paid_amount' => 18000]);
        $paid = $update(Transaction::where('uuid', $uuid)->value('version'));
        $this->assertSame('conflict', $paid['status']);
        $this->assertSame('Transaksi ini tidak bisa diubah karena sudah dibayar atau dibatalkan.', $paid['message']);
        $this->assertSame(18000, Transaction::where('uuid', $uuid)->value('total'));
    }

    public function test_delete_draft(): void
    {
        $gula = $this->product();
        $created = $this->push('transaction.create', [
            'uuid' => $uuid = (string) Str::uuid(),
            'status' => 'draft',
            'data' => $this->transactionPayload([['product_uuid' => $gula->uuid, 'quantity' => 1, 'unit_price' => 18000]], ['payment_status' => 'unpaid']),
        ]);

        $result = $this->push('transaction.delete_draft', ['uuid' => $uuid, 'base_version' => $created['record']['version']]);

        $this->assertSame('applied', $result['status']);
        $this->assertSame($uuid, $result['deleted']);
        $this->assertSame(0, Transaction::count());

        // Sudah terhapus: tetap dianggap berhasil.
        $this->assertSame('applied', $this->push('transaction.delete_draft', ['uuid' => $uuid, 'base_version' => 1])['status']);
    }

    // ------------------------------------------------------------- barang

    public function test_product_create_update_and_price(): void
    {
        $uuid = (string) Str::uuid();
        $at = now()->subHours(2)->setSecond(0);

        $created = $this->push('product.create', [
            'uuid' => $uuid, 'name' => 'teh botol', 'unit' => 'botol', 'sell_price' => '5.000', 'cost_price' => '4.000',
            'tags' => ['Minuman'], 'code' => null, 'effective_from' => $at->toIso8601String(),
        ]);
        $this->assertSame('applied', $created['status']);
        $product = Product::where('uuid', $uuid)->firstOrFail();
        $this->assertSame('TEH BOTOL', $product->name);
        $this->assertSame(ProductStatus::Active, $product->status);
        $this->assertSame($at->format('Y-m-d H:i'), $product->prices()->first()->effective_from->format('Y-m-d H:i'));

        $updated = $this->push('product.update', [
            'uuid' => $uuid, 'base_version' => $created['record']['version'], 'name' => 'teh botol dingin', 'unit' => 'botol',
            'tags' => ['Minuman', 'Dingin'], 'code' => 'TB1', 'status' => 'inactive',
        ]);
        $this->assertSame('applied', $updated['status']);
        $this->assertSame(['Dingin', 'Minuman'], $updated['record']['tags']);
        $this->assertSame(ProductStatus::Inactive, $product->fresh()->status);

        $stale = $this->push('product.update', ['uuid' => $uuid, 'base_version' => $created['record']['version'], 'name' => 'lain', 'unit' => 'botol']);
        $this->assertSame('conflict', $stale['status']);
        $this->assertSame('TEH BOTOL DINGIN', $product->fresh()->name);

        // Harga dari perangkat berlaku sejak waktu dicatat, walaupun sudah lewat.
        $price = $this->push('product.add_price', ['product_uuid' => $uuid, 'sell_price' => '6.000', 'note' => 'naik', 'effective_from' => now()->subMinutes(10)->toIso8601String()]);
        $this->assertSame('applied', $price['status']);
        $this->assertSame(6000, $product->fresh()->currentPrice->sell_price);
    }

    public function test_product_create_with_existing_name_points_to_existing_product(): void
    {
        $gula = $this->product();
        $uuid = (string) Str::uuid();

        $result = $this->push('product.create', ['uuid' => $uuid, 'name' => 'GULA', 'unit' => 'kg', 'sell_price' => '1']);

        $this->assertSame('applied', $result['status']);
        $this->assertSame([$uuid => $gula->uuid], $result['aliases']);
        $this->assertSame(18000, $gula->fresh()->currentPrice->sell_price);
    }

    public function test_product_update_rejects_unit_change_when_used(): void
    {
        $gula = $this->product();
        $this->push('transaction.create', ['uuid' => (string) Str::uuid(), 'data' => $this->transactionPayload([['product_uuid' => $gula->uuid, 'quantity' => 1, 'unit_price' => 18000]])]);

        $result = $this->push('product.update', ['uuid' => $gula->uuid, 'base_version' => $gula->fresh()->version, 'name' => 'GULA', 'unit' => 'sak']);

        $this->assertSame('rejected', $result['status']);
        $this->assertSame('Satuan tidak bisa diubah karena barang sudah dipakai di transaksi.', $result['message']);
    }

    // ---------------------------------------------------------- pelanggan

    public function test_customer_create_update_and_prices(): void
    {
        $gula = $this->product();
        $uuid = (string) Str::uuid();

        $created = $this->push('customer.create', ['uuid' => $uuid, 'name' => 'toko maju', 'phone' => '0813-0000-1111', 'address' => 'jl. a', 'sale_type' => 'wholesale']);
        $this->assertSame('applied', $created['status']);
        $customer = Customer::where('uuid', $uuid)->firstOrFail();
        $this->assertSame('TOKO MAJU', $customer->name);
        $this->assertSame('6281300001111', $customer->phone);

        $updated = $this->push('customer.update', ['uuid' => $uuid, 'base_version' => $created['record']['version'], 'name' => 'toko maju jaya', 'sale_type' => 'retail']);
        $this->assertSame('applied', $updated['status']);
        $this->assertSame('TOKO MAJU JAYA', $customer->fresh()->name);
        $this->assertNull($customer->fresh()->phone);

        $this->assertSame('conflict', $this->push('customer.update', ['uuid' => $uuid, 'base_version' => 1, 'name' => 'x'])['status']);

        $set = $this->push('customer_price.set', ['customer_uuid' => $uuid, 'product_uuid' => $gula->uuid, 'sell_price' => '17.500', 'effective_from' => now()->subMinute()->toIso8601String()]);
        $this->assertSame('applied', $set['status']);
        $this->assertSame(17500, app(CustomerPriceService::class)->priceAt($customer->id, $gula->id));

        $stop = $this->push('customer_price.stop', ['customer_uuid' => $uuid, 'product_uuid' => $gula->uuid, 'effective_from' => now()->toIso8601String()]);
        $this->assertSame('applied', $stop['status']);
        $this->assertNull($stop['record']['sell_price']);
        $this->assertNull(app(CustomerPriceService::class)->priceAt($customer->id, $gula->id));
        $this->assertSame(2, CustomerPrice::count());
    }

    public function test_customer_create_with_used_phone_points_to_existing_customer(): void
    {
        $sari = Customer::factory()->create(['phone' => '6281300001111']);
        $uuid = (string) Str::uuid();

        $result = $this->push('customer.create', ['uuid' => $uuid, 'name' => 'Sari', 'phone' => '0813-0000-1111']);

        $this->assertSame([$uuid => $sari->uuid], $result['aliases']);
        $this->assertSame(1, Customer::count());
    }

    // --------------------------------------------------------- permintaan

    public function test_request_validation(): void
    {
        $this->postJson('/sync/push', ['operations' => [['id' => 'pendek', 'type' => 'x.y', 'payload' => []]]])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['operations.0.id', 'operations.0.type']);

        $this->postJson('/sync/push', ['operations' => []])->assertOk()->assertJsonPath('results', []);

        auth()->logout();
        $this->postJson('/sync/push', ['operations' => []])->assertStatus(401);
    }

    public function test_missing_uuid_is_rejected(): void
    {
        $result = $this->push('customer.create', ['name' => 'Tanpa uuid']);

        $this->assertSame('rejected', $result['status']);
        $this->assertSame('uuid dari perangkat tidak valid.', $result['message']);
        $this->assertSame(0, Customer::count());
    }
}
