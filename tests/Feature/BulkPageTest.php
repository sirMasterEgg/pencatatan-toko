<?php

namespace Tests\Feature;

use App\Enums\ProductStatus;
use App\Models\BulkTransactionDraft;
use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 56 dan 84: halaman input transaksi terlewat beserta data dan drafnya. Simpan diuji di BulkTransactionStoreTest.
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

    public function test_page_brings_price_history_without_draft(): void
    {
        $this->get('/transactions/bulk')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('transactions/bulk')
            ->where('draft', null)
            ->where('result', null)
            ->where('catalog.products.0.id', $this->gula->id)
            ->where('catalog.products.0.prices.0.sell_price', 18000)
            ->where('catalog.products.0.prices.1.sell_price', 15000));
    }

    public function test_draft_is_sent_to_the_form(): void
    {
        $customer = Customer::factory()->create();
        $key = (string) Str::uuid();
        $row = ['key' => $key, 'nota' => '1', 'date' => '2026-12-01', 'customer_id' => $customer->id, 'customer_label' => 'BU SARI', 'customer_search' => '',
            'sale_type' => 'wholesale', 'payment_status' => 'unpaid', 'product_search' => '', 'product_id' => $this->gula->id,
            'name' => 'GULA PASIR', 'unit' => 'kg', 'quantity' => '3', 'unit_price' => '15.000', 'reference_price' => 15000];
        BulkTransactionDraft::replaceWith([$row], 'unpaid');

        $this->get('/transactions/bulk')->assertInertia(fn (Assert $page) => $page
            ->where('draft.saved_at', '05/12/2026 09:30')
            ->where('draft.state.defaultPaymentStatus', 'unpaid')
            ->where('draft.state.rows', [$row]));
    }

    public function test_missing_product_and_customer_in_draft_are_emptied(): void
    {
        $this->gula->update(['status' => ProductStatus::Inactive]);
        // Baris tanpa key: draf yang disimpan sebelum tugas 84.
        BulkTransactionDraft::replaceWith([
            ['nota' => '1', 'date' => '2026-12-01', 'customer_id' => 999, 'customer_label' => 'HILANG', 'product_id' => $this->gula->id,
                'name' => 'GULA PASIR', 'unit' => 'kg', 'quantity' => '3', 'unit_price' => '15.000', 'reference_price' => 15000],
        ], 'paid');

        $this->get('/transactions/bulk')->assertInertia(fn (Assert $page) => $page
            ->where('draft.state.rows.0.key', fn (string $key) => Str::isUuid($key))
            ->where('draft.state.rows.0.product_id', null)
            ->where('draft.state.rows.0.product_search', 'GULA PASIR')
            ->where('draft.state.rows.0.unit_price', '')
            ->where('draft.state.rows.0.quantity', '3')
            ->where('draft.state.rows.0.customer_id', null)
            ->where('draft.state.rows.0.customer_label', ''));
    }

    public function test_result_is_shown_once(): void
    {
        $this->withSession(['bulk_result' => ['saved' => [], 'failed' => []], '_flash' => ['new' => [], 'old' => ['bulk_result']]])
            ->get('/transactions/bulk')->assertInertia(fn (Assert $page) => $page->has('result.saved'));
        $this->get('/transactions/bulk')->assertInertia(fn (Assert $page) => $page->where('result', null));
    }

    public function test_livewire_is_no_longer_used_by_any_page(): void
    {
        $this->assertDirectoryDoesNotExist(app_path('Livewire'));
        $this->assertDirectoryDoesNotExist(resource_path('views/livewire'));
        $this->assertDirectoryDoesNotExist(resource_path('views/transactions'));
    }
}
