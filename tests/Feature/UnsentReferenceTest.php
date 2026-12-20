<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\SyncAlias;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

/** Tugas 69: barang baru yang ikut di beberapa transaksi hanya dibuat sekali. */
class UnsentReferenceTest extends TestCase
{
    use RefreshDatabase;

    private string $productUuid;

    private string $customerUuid;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(now()->setTime(12, 0));
        $this->actingAs(User::factory()->create());
        $this->productUuid = (string) Str::uuid();
        $this->customerUuid = (string) Str::uuid();
    }

    private function push(array ...$operations): array
    {
        $operations = array_map(fn (array $op) => ['id' => (string) Str::uuid(), 'type' => $op[0], 'payload' => $op[1]], $operations);

        return $this->postJson('/sync/push', ['operations' => $operations])->assertOk()->json('results');
    }

    private function sale(string $name = 'KOPI'): array
    {
        return ['transaction.create', [
            'uuid' => (string) Str::uuid(),
            'data' => [
                'transacted_at' => now()->subHour()->toIso8601String(),
                'payment_status' => 'unpaid',
                'customer' => ['uuid' => $this->customerUuid, 'name' => 'BU SARI', 'phone' => null, 'address' => null],
                'items' => [['new_product' => ['uuid' => $this->productUuid, 'name' => $name, 'unit' => 'pak', 'cost_price' => null], 'quantity' => '1', 'unit_price' => 2000, 'discount' => 0]],
            ],
        ]];
    }

    public function test_same_new_product_and_customer_in_two_sales_are_created_once(): void
    {
        // Nama di nota kedua berbeda: barang tetap dikenali lewat uuid.
        $results = $this->push($this->sale(), $this->sale('KOPI BUBUK'));

        $this->assertSame(['applied', 'applied'], array_column($results, 'status'));
        $this->assertSame([], $results[1]['aliases']);
        $this->assertSame([1, 1, 1, 2], [Product::count(), Customer::count(), ProductPrice::count(), Transaction::count()]);
        $this->assertSame('KOPI', Product::sole()->name);
        $this->assertSame(0, SyncAlias::count());
    }

    public function test_product_and_customer_from_a_sale_can_be_edited_in_the_same_push(): void
    {
        $results = $this->push(
            $this->sale(),
            ['product.update', ['uuid' => $this->productUuid, 'base_version' => 1, 'name' => 'KOPI HITAM', 'unit' => 'pak', 'tags' => []]],
            ['customer.update', ['uuid' => $this->customerUuid, 'base_version' => 1, 'name' => 'BU SARI', 'phone' => '0812-1111-2222']],
        );

        $this->assertSame(['applied', 'applied', 'applied'], array_column($results, 'status'));
        $this->assertSame('KOPI HITAM', Product::sole()->name);
        $this->assertSame('6281211112222', Customer::sole()->phone);
    }
}
