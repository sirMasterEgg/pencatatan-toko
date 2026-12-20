<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\User;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 49: daftar dan detail transaksi sebagai halaman React.
class TransactionPagesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        // Waktu tetap siang hari, agar transaksi "pagi ini" tidak berada di masa depan saat tes dijalankan dini hari.
        $this->travelTo(today()->setTime(14, 0));
        $this->actingAs(User::factory()->create());
    }

    private function make(array $extra = [])
    {
        $product = Product::factory()->create(['name' => 'GULA', 'unit' => 'kg']);
        ProductPrice::factory()->for($product)->create(['sell_price' => 18000, 'effective_from' => now()->subDay()]);

        return app(TransactionService::class)->create(array_merge([
            'transacted_at' => now()->setTime(10, 15)->format('Y-m-d H:i'),
            'payment_status' => 'unpaid',
            'customer' => null,
            'note' => 'antar sore',
            'items' => [['product_id' => $product->id, 'quantity' => '1,5', 'unit_price' => 18000, 'discount' => 1000]],
        ], $extra));
    }

    public function test_list_row_shape_and_filters(): void
    {
        $transaction = $this->make();

        $q = substr($transaction->number, 0, 4);

        $this->get('/transactions?q='.$q.'&payment_status=unpaid')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('transactions/index')
            ->where('filters', ['q' => $q, 'from' => '', 'to' => '', 'status' => '', 'payment_status' => 'unpaid'])
            ->where('transactions.data.0', [
                'id' => $transaction->id,
                'number' => $transaction->number,
                'total' => 26000,
                'remaining' => 26000,
                'transacted_at' => now()->format('d/m/Y').' 10:15',
                'customer_name' => null,
                'status' => 'confirmed',
                'status_label' => 'Dikonfirmasi',
                'payment_status' => 'unpaid',
                'payment_status_label' => 'Belum bayar',
                'sale_type' => 'retail',
                'sale_type_label' => 'Eceran',
                'archived' => false,
            ])
            ->has('statuses', 4)
            ->has('paymentStatuses', 3));
    }

    public function test_detail_shape(): void
    {
        $customer = Customer::factory()->create(['name' => 'BU SARI', 'address' => null, 'phone' => '628123']);
        $transaction = $this->make(['customer' => ['id' => $customer->id]]);

        $this->get("/transactions/{$transaction->id}")->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('transactions/show')
            ->where('transaction.note', 'antar sore')
            ->where('transaction.paid_amount', 0)
            ->where('transaction.editable', true)
            ->where('transaction.cancelled_at', null)
            ->where('transaction.customer', ['id' => $customer->id, 'display_name' => 'BU SARI', 'phone' => '628123'])
            ->where('transaction.items.0.product_name', 'GULA')
            ->where('transaction.items.0.quantity', 1.5)
            ->where('transaction.items.0.unit', 'kg')
            ->where('transaction.items.0.discount', 1000)
            ->where('transaction.items.0.subtotal', 26000)
            ->where('paymentStatuses.0', ['value' => 'paid', 'label' => 'Lunas']));
    }

    public function test_cancelled_detail_has_reason_and_time(): void
    {
        $transaction = $this->make();
        app(TransactionService::class)->cancel($transaction, 'Salah input');

        $this->get("/transactions/{$transaction->id}")->assertInertia(fn (Assert $page) => $page
            ->where('transaction.status', 'cancelled')
            ->where('transaction.cancel_reason', 'Salah input')
            ->where('transaction.cancelled_at', $transaction->fresh()->cancelled_at->format('d/m/Y H:i'))
            ->where('transaction.editable', false));
    }

    public function test_old_blade_views_are_removed(): void
    {
        foreach (['index', 'show', '_payment_badge'] as $view) {
            $this->assertFileDoesNotExist(resource_path("views/transactions/{$view}.blade.php"));
        }
    }
}
