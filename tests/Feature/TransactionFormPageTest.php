<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\User;
use App\Services\CustomerPriceService;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 55 dan 83: halaman form transaksi React beserta data yang dimuat bersamanya. Simpan diuji di TransactionStoreTest.
class TransactionFormPageTest extends TestCase
{
    use RefreshDatabase;

    private Product $gula;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(today()->setTime(14, 0));
        $this->actingAs(User::factory()->create());
        $this->gula = Product::factory()->create(['name' => 'GULA', 'unit' => 'kg']);
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 15000, 'effective_from' => now()->subDays(9)]);
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 18000, 'effective_from' => now()->subDay()]);
    }

    public function test_create_page_brings_the_catalog(): void
    {
        $this->get('/transactions/create')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('transactions/create')
            ->where('savedTransaction', null)
            ->where('catalog.products.0.id', $this->gula->id)
            ->has('catalog.products.0.prices', 1)
            ->where('catalog.products.0.prices.0.sell_price', 18000)
            ->where('catalog.customers', [])
            ->where('catalog.customer_prices', []));
    }

    public function test_link_to_saved_transaction_is_shown_once(): void
    {
        $this->post('/transactions', [
            'uuid' => (string) Str::uuid(),
            'status' => 'confirmed',
            'start_new' => true,
            'payment_status' => 'paid',
            'items' => [['product_id' => $this->gula->id, 'quantity' => '1', 'unit_price' => 18000]],
        ])->assertRedirect('/transactions/create');

        $this->get('/transactions/create')->assertInertia(fn (Assert $page) => $page
            ->has('savedTransaction.id')
            ->has('savedTransaction.number')
            ->where('flash.success', fn (string $message) => str_ends_with($message, 'berhasil disimpan.')));
        $this->get('/transactions/create')->assertInertia(fn (Assert $page) => $page->where('savedTransaction', null));
    }

    public function test_edit_page_brings_the_transaction_with_current_prices(): void
    {
        $customer = Customer::factory()->create(['name' => 'BU SARI', 'phone' => '62812', 'address' => 'JL. MAWAR']);
        $transaction = app(TransactionService::class)->create([
            'transacted_at' => now()->subHour()->format('Y-m-d H:i'),
            'payment_status' => 'unpaid',
            'customer' => ['id' => $customer->id],
            'items' => [['product_id' => $this->gula->id, 'quantity' => '1,5', 'unit_price' => 17500, 'discount' => 500]],
        ])->fresh();
        app(CustomerPriceService::class)->set($customer->id, $this->gula->id, 16000);

        $this->get("/transactions/{$transaction->id}/edit")->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('transactions/edit')
            ->has('catalog.products', 1)
            ->where('transaction', [
                'id' => $transaction->id,
                'uuid' => $transaction->uuid,
                'version' => $transaction->version,
                'number' => $transaction->number,
                'status' => 'confirmed',
                'transacted_at' => now()->format('Y-m-d').'T13:00',
                'sale_type' => 'retail',
                'payment_status' => 'unpaid',
                'paid_amount' => 0,
                'note' => null,
                'customer' => ['id' => $customer->id, 'display_name' => 'BU SARI - JL. MAWAR', 'phone' => '62812'],
                'items' => [[
                    'product_id' => $this->gula->id,
                    'product_name' => 'GULA',
                    'unit' => 'kg',
                    'quantity' => 1.5,
                    'unit_price' => 17500,
                    'discount' => 500,
                    'list_price' => 18000,
                    'customer_price' => 16000,
                ]],
            ]));
    }

    public function test_paid_transaction_edit_page_redirects_with_message(): void
    {
        $transaction = app(TransactionService::class)->create([
            'transacted_at' => now()->subHour()->format('Y-m-d H:i'),
            'payment_status' => 'paid',
            'customer' => null,
            'items' => [['product_id' => $this->gula->id, 'quantity' => 1, 'unit_price' => 18000]],
        ]);

        $this->get("/transactions/{$transaction->id}/edit")
            ->assertRedirect("/transactions/{$transaction->id}")
            ->assertSessionHas('error', 'Transaksi ini tidak bisa diubah karena sudah dibayar atau dibatalkan.');
    }
}
