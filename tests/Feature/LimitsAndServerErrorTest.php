<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\CustomerPrice;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\SyncOperation;
use App\Models\Transaction;
use App\Models\User;
use App\Services\ProductService;
use App\Services\TransactionService;
use Illuminate\Database\DeadlockException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Str;
use Tests\TestCase;

/** Tugas 68: batas jumlah dan harga, dan satu operasi yang galat tidak menahan operasi lain. */
class LimitsAndServerErrorTest extends TestCase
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

    private function op(string $type, array $payload): array
    {
        return ['id' => (string) Str::uuid(), 'type' => $type, 'payload' => $payload];
    }

    private function push(array ...$operations): array
    {
        return $this->postJson('/sync/push', ['operations' => $operations])->assertOk()->json('results');
    }

    private function sale(array $item = [], ?string $uuid = null): array
    {
        return $this->op('transaction.create', [
            'uuid' => $uuid ?? (string) Str::uuid(),
            'data' => [
                'transacted_at' => now()->subHour()->toIso8601String(),
                'payment_status' => 'paid',
                'items' => [['product_uuid' => $this->gula->uuid, 'quantity' => '2', 'unit_price' => 18000, 'discount' => 0, ...$item]],
            ],
        ]);
    }

    public function test_barcode_in_quantity_is_rejected_and_next_sale_is_saved(): void
    {
        $results = $this->push($this->sale(['quantity' => '8991234567890', 'unit_price' => 9999999]), $this->sale());

        $this->assertSame(['rejected', 'applied'], array_column($results, 'status'));
        $this->assertSame('Kolom jumlah tidak boleh lebih dari 999.999.', $results[0]['message']);
        $this->assertSame(1, Transaction::count());
    }

    public function test_largest_allowed_sale_is_saved_exactly(): void
    {
        [$result] = $this->push($this->sale(['quantity' => '999999', 'unit_price' => 999999999]));

        $this->assertSame('applied', $result['status']);
        $this->assertSame(999999 * 999999999, $result['record']['total']);
    }

    public function test_price_limit_applies_everywhere(): void
    {
        $customer = Customer::factory()->create();
        $tooHigh = '1.000.000.000';

        $this->post('/products', ['name' => 'TEH', 'unit' => 'pcs', 'sell_price' => '99999999999999999999', 'cost_price' => $tooHigh])
            ->assertSessionHasErrors(['sell_price' => self::PRICE_MESSAGE, 'cost_price' => 'Kolom harga modal tidak boleh lebih dari Rp999.999.999.']);
        $this->post("/products/{$this->gula->id}/prices", ['sell_price' => $tooHigh])->assertSessionHasErrors(['sell_price' => self::PRICE_MESSAGE]);
        $this->post("/customers/{$customer->id}/prices", ['product_id' => $this->gula->id, 'sell_price' => $tooHigh])
            ->assertSessionHasErrors(['sell_price' => 'Kolom harga pelanggan tidak boleh lebih dari Rp999.999.999.']);

        $results = $this->push(
            $this->op('product.create', ['uuid' => (string) Str::uuid(), 'name' => 'TEH', 'unit' => 'pcs', 'sell_price' => $tooHigh]),
            $this->op('product.add_price', ['product_uuid' => $this->gula->uuid, 'sell_price' => $tooHigh]),
            $this->op('customer_price.set', ['customer_uuid' => $customer->uuid, 'product_uuid' => $this->gula->uuid, 'sell_price' => $tooHigh]),
            $this->sale(['unit_price' => 1000000000]),
        );
        $this->assertSame([
            self::PRICE_MESSAGE,
            self::PRICE_MESSAGE,
            'Kolom harga pelanggan tidak boleh lebih dari Rp999.999.999.',
            'Kolom harga satuan tidak boleh lebih dari Rp999.999.999.',
        ], array_column($results, 'message'));

        $this->assertSame(1, Product::count());
        $this->assertSame(1, ProductPrice::count());
        $this->assertSame(0, CustomerPrice::count());
    }

    public function test_bulk_price_change_cannot_pass_the_limit(): void
    {
        $this->post('/products/bulk-price', [
            'product_ids' => [$this->gula->id],
            'direction' => 'up',
            'sell_amount' => '999.999.999',
            'effective_from' => now()->format('Y-m-d\TH:i'),
        ])->assertSessionHasErrors(['product_ids' => 'Harga jual GULA akan melebihi Rp999.999.999.']);

        $this->assertSame(1, ProductPrice::count());
    }

    public function test_unexpected_error_rejects_only_that_operation(): void
    {
        Exceptions::fake();
        $uuid = (string) Str::uuid();

        // Operasi kedua memakai uuid transaksi yang sudah ada: melanggar kolom unik di database.
        $results = $this->push($this->sale(uuid: $uuid), $this->sale(uuid: $uuid), $this->sale());

        $this->assertSame(['applied', 'rejected', 'applied'], array_column($results, 'status'));
        $this->assertSame('Server gagal memproses perubahan ini. Periksa isiannya, lalu simpan lagi.', $results[1]['message']);
        $this->assertSame(2, Transaction::count());
        $this->assertSame(3, SyncOperation::count());
        Exceptions::assertReportedCount(1);
    }

    public function test_locked_database_is_not_a_rejection(): void
    {
        $this->mock(TransactionService::class)->shouldReceive('create')->andThrow(new DeadlockException('database is locked'));

        $this->postJson('/sync/push', ['operations' => [$this->sale()]])->assertStatus(500);

        // Tidak dicatat, jadi perangkat mengirim ulang operasi yang sama di sinkron berikutnya.
        $this->assertSame(0, SyncOperation::count());
    }
}
