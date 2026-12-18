<?php

namespace Tests\Feature;

use App\Enums\ProductStatus;
use App\Enums\TransactionStatus;
use App\Models\Customer;
use App\Models\Product;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Illuminate\Support\Str;
use Tests\TestCase;

class FullFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_full_flow_from_product_to_cancelled_report(): void
    {
        $this->actingAs(User::factory()->create());

        // 2. Barang lewat halaman barang
        $this->post('/products', ['name' => 'Mi Instan', 'unit' => 'dus', 'sell_price' => 118000, 'cost_price' => 105000])
            ->assertRedirect();
        $mi = Product::where('name', 'MI INSTAN')->firstOrFail();

        // 3. Form transaksi (sejak tugas 55: form menyimpan lokal lalu mengirim lewat /sync/push)
        $result = $this->postJson('/sync/push', ['operations' => [[
            'id' => (string) Str::uuid(),
            'type' => 'transaction.create',
            'payload' => [
                'uuid' => (string) Str::uuid(),
                'status' => 'confirmed',
                'input_source' => 'form',
                'data' => [
                    'transacted_at' => now()->toIso8601String(),
                    'sale_type' => 'retail',
                    'payment_status' => 'paid',
                    'paid_amount' => null,
                    'note' => null,
                    'customer' => ['uuid' => (string) Str::uuid(), 'name' => 'Bu Sari', 'phone' => '0812-0000-1234', 'address' => ''],
                    'items' => [
                        ['product_uuid' => $mi->uuid, 'quantity' => '2', 'unit_price' => 115000, 'discount' => 0, 'price_mode' => 'this_only'],
                        ['new_product' => ['uuid' => (string) Str::uuid(), 'name' => 'Gula', 'unit' => 'kg', 'cost_price' => null], 'quantity' => '1', 'unit_price' => 18000, 'discount' => 0],
                    ],
                ],
            ],
        ]]])->assertOk()->json('results.0');

        // 4. Database
        $transaction = Transaction::firstOrFail();
        $this->assertSame('applied', $result['status']);
        $this->assertSame($transaction->number, $result['record']['number']);
        $this->assertSame(248000, $transaction->total);
        $this->assertSame(TransactionStatus::Confirmed, $transaction->status);
        $this->assertNotNull(Customer::where('phone', '6281200001234')->first());
        $gula = Product::where('name', 'GULA')->firstOrFail();
        $this->assertSame(ProductStatus::NeedsReview, $gula->status);
        $this->assertSame(118000, $mi->fresh()->currentPrice->sell_price);

        // 5. Detail transaksi
        $this->get("/transactions/{$transaction->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('transaction.total', 248000)
                ->where('transaction.customer.display_name', 'BU SARI')
                ->where('transaction.items.0.list_price', 118000)
                ->where('transaction.items.0.unit_price', 115000));

        // 6. Barang perlu dirapikan
        $this->get('/products?status=needs_review')->assertOk()->assertSee('GULA');

        // 7. Tandai sudah diperiksa
        $this->post("/products/{$gula->id}/mark-reviewed")->assertRedirect();
        $this->assertSame(ProductStatus::Active, $gula->fresh()->status);

        // 8. Laporan harian
        $this->get('/reports/daily')->assertOk()->assertInertia(fn (Assert $page) => $page->where('report.revenue', 248000));

        // 9. Batalkan
        $this->post("/transactions/{$transaction->id}/cancel", ['reason' => 'Salah input'])->assertRedirect();
        $this->assertSame(TransactionStatus::Cancelled, $transaction->fresh()->status);

        // 10. Omzet kembali Rp0, barang tetap ada
        $this->get('/reports/daily')->assertOk()->assertInertia(fn (Assert $page) => $page->where('report.revenue', 0));
        $this->assertNotNull(Product::where('name', 'GULA')->first());
    }
}
