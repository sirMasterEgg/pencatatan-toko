<?php

namespace Tests\Feature;

use App\Models\BulkTransactionDraft;
use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\Transaction;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 56: input transaksi terlewat sebagai halaman React, disimpan lewat /sync/push.
class BulkPageTest extends TestCase
{
    use RefreshDatabase;

    private Product $gula;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow(Carbon::parse('2026-12-05 09:30:00'));
        $this->actingAs(User::factory()->create());

        $this->gula = Product::factory()->create(['name' => 'GULA PASIR', 'unit' => 'kg']);
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 15000, 'effective_from' => now()->subDays(30)]);
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 18000, 'effective_from' => now()->subDays(2)]);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_page_is_react_without_legacy_draft(): void
    {
        $this->get('/transactions/bulk')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('transactions/bulk')
            ->where('legacyDraft', null));
    }

    public function test_old_server_draft_is_sent_with_uuids(): void
    {
        $customer = Customer::factory()->create();
        BulkTransactionDraft::replaceWith([
            ['nota' => '1', 'date' => '2026-12-01', 'customer_id' => $customer->id, 'customer_label' => 'BU SARI', 'customer_search' => '',
                'sale_type' => 'wholesale', 'payment_status' => 'unpaid', 'product_search' => '', 'product_id' => $this->gula->id,
                'name' => 'GULA PASIR', 'unit' => 'kg', 'quantity' => '3', 'unit_price' => '15.000', 'reference_price' => 15000],
            ['nota' => '1', 'date' => '', 'customer_id' => 999, 'customer_label' => 'HILANG', 'product_id' => 999, 'name' => 'HILANG', 'unit' => 'pcs'],
        ], 'unpaid');

        $this->get('/transactions/bulk')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('legacyDraft.state.defaultPaymentStatus', 'unpaid')
            ->where('legacyDraft.state.rows.0.product_uuid', $this->gula->uuid)
            ->where('legacyDraft.state.rows.0.customer_uuid', $customer->uuid)
            ->where('legacyDraft.state.rows.0.customer_label', 'BU SARI')
            ->where('legacyDraft.state.rows.0.sale_type', 'wholesale')
            ->where('legacyDraft.state.rows.0.quantity', '3')
            ->where('legacyDraft.state.rows.1.product_uuid', null)
            ->where('legacyDraft.state.rows.1.customer_uuid', null)
            ->where('legacyDraft.state.rows.1.customer_label', ''));
    }

    public function test_bulk_nota_from_device_uses_prices_on_that_date_without_new_price_history(): void
    {
        $result = $this->postJson('/sync/push', ['operations' => [[
            'id' => (string) Str::uuid(),
            'type' => 'transaction.create',
            'payload' => [
                'uuid' => (string) Str::uuid(),
                'status' => 'confirmed',
                'input_source' => 'bulk',
                'data' => [
                    'transacted_at' => Carbon::parse('2026-12-01 12:00')->toIso8601String(),
                    'sale_type' => 'retail',
                    'payment_status' => 'paid',
                    'customer' => null,
                    'items' => [['product_uuid' => $this->gula->uuid, 'quantity' => '2', 'unit_price' => 14000, 'discount' => 0]],
                ],
            ],
        ]]])->assertOk()->json('results.0');

        $this->assertSame('applied', $result['status']);
        $transaction = Transaction::with('items')->sole();
        $this->assertSame('bulk', $transaction->input_source);
        $this->assertSame(15000, $transaction->items->first()->list_price);
        $this->assertSame(28000, $transaction->total);
        $this->assertSame(2, $this->gula->prices()->count());
    }

    public function test_livewire_is_no_longer_used_by_any_page(): void
    {
        $this->assertDirectoryDoesNotExist(app_path('Livewire'));
        $this->assertDirectoryDoesNotExist(resource_path('views/livewire'));
        $this->assertDirectoryDoesNotExist(resource_path('views/transactions'));
    }
}
