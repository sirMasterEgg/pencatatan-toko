<?php

namespace Tests\Feature;

use App\Enums\SaleType;
use App\Livewire\BulkTransactionForm;
use App\Livewire\TransactionForm;
use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\Transaction;
use App\Models\User;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Livewire\Livewire;
use Tests\TestCase;

class SaleTypeTest extends TestCase
{
    use RefreshDatabase;

    private Product $gula;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
        $this->gula = Product::factory()->create(['name' => 'GULA', 'unit' => 'kg']);
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 18000, 'effective_from' => now()->subDays(5)]);
    }

    private function data(array $extra = []): array
    {
        return array_merge([
            'transacted_at' => now()->subHour()->format('Y-m-d H:i'),
            'payment_status' => 'unpaid',
            'customer' => null,
            'items' => [['product_id' => $this->gula->id, 'quantity' => 1, 'unit_price' => 18000]],
        ], $extra);
    }

    public function test_enum_labels(): void
    {
        $this->assertSame('Eceran', SaleType::Retail->label());
        $this->assertSame('Grosir', SaleType::Wholesale->label());
    }

    public function test_defaults_to_retail(): void
    {
        $this->assertSame(SaleType::Retail, Customer::factory()->create()->sale_type);
        $this->assertSame(SaleType::Retail, app(TransactionService::class)->create($this->data())->sale_type);
    }

    public function test_service_saves_and_updates_sale_type(): void
    {
        $service = app(TransactionService::class);
        $transaction = $service->create($this->data(['sale_type' => 'wholesale']));
        $this->assertSame(SaleType::Wholesale, $transaction->fresh()->sale_type);

        $service->update($transaction, $this->data(), $transaction->status);
        $this->assertSame(SaleType::Wholesale, $transaction->fresh()->sale_type, 'Tanpa sale_type, jenis lama dipertahankan.');

        $service->update($transaction, $this->data(['sale_type' => 'retail']), $transaction->status);
        $this->assertSame(SaleType::Retail, $transaction->fresh()->sale_type);
    }

    public function test_invalid_sale_type_is_rejected(): void
    {
        $this->expectException(\Illuminate\Validation\ValidationException::class);
        app(TransactionService::class)->create($this->data(['sale_type' => 'grosir']));
    }

    public function test_new_customer_from_transaction_gets_nota_sale_type(): void
    {
        app(TransactionService::class)->create($this->data([
            'sale_type' => 'wholesale',
            'customer' => ['name' => 'Toko Maju', 'phone' => '0812-1111-2222'],
        ]));

        $this->assertSame(SaleType::Wholesale, Customer::sole()->sale_type);
    }

    public function test_customer_form_sets_default_sale_type(): void
    {
        $this->post('/customers', ['name' => 'Toko Maju', 'sale_type' => 'wholesale'])->assertSessionHasNoErrors();
        $customer = Customer::sole();
        $this->assertSame(SaleType::Wholesale, $customer->sale_type);

        $this->get('/customers/'.$customer->id)->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('customer.sale_type', 'wholesale')
            ->where('customer.sale_type_label', 'Grosir'));
        $this->get('/customers/'.$customer->id.'/edit')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('customer.sale_type', 'wholesale')
            ->where('saleTypes', [['value' => 'retail', 'label' => 'Eceran'], ['value' => 'wholesale', 'label' => 'Grosir']]));

        $this->put('/customers/'.$customer->id, ['name' => 'Toko Maju'])->assertSessionHasNoErrors();
        $this->assertSame(SaleType::Retail, $customer->fresh()->sale_type);

        $this->post('/customers', ['name' => 'Salah', 'sale_type' => 'grosir'])->assertSessionHasErrors('sale_type');
    }

    public function test_transaction_form_follows_customer_and_can_be_changed(): void
    {
        $grosir = Customer::factory()->create(['name' => 'TOKO MAJU', 'sale_type' => 'wholesale']);

        Livewire::test(TransactionForm::class)
            ->assertSet('saleType', 'retail')
            ->assertSee('Jenis penjualan')
            ->call('selectCustomer', $grosir->id)
            ->assertSet('saleType', 'wholesale')
            ->call('clearCustomer')
            ->assertSet('saleType', 'retail')
            ->call('selectCustomer', $grosir->id)
            ->set('saleType', 'retail')
            ->call('selectProduct', 0, $this->gula->id)
            ->call('save')
            ->assertHasNoErrors();

        $this->assertSame(SaleType::Retail, Transaction::sole()->sale_type);
    }

    public function test_edit_form_keeps_transaction_sale_type(): void
    {
        $grosir = Customer::factory()->create(['sale_type' => 'wholesale']);
        $transaction = app(TransactionService::class)->create($this->data(['sale_type' => 'retail', 'customer' => ['id' => $grosir->id]]));

        Livewire::test(TransactionForm::class, ['transaction' => $transaction])
            ->assertSet('saleType', 'retail');
    }

    public function test_bulk_form_follows_customer_per_nota(): void
    {
        $grosir = Customer::factory()->create(['sale_type' => 'wholesale']);

        Livewire::test(BulkTransactionForm::class)
            ->assertSet('rows.0.sale_type', 'retail')
            ->call('selectCustomer', 0, $grosir->id)
            ->assertSet('rows.0.sale_type', 'wholesale')
            ->call('selectProduct', 0, $this->gula->id)
            ->call('addNota')
            ->assertSet('rows.1.sale_type', 'retail')
            ->set('rows.1.sale_type', 'wholesale')
            ->call('selectProduct', 1, $this->gula->id)
            ->call('save')
            ->assertHasNoErrors();

        $this->assertSame(['wholesale', 'wholesale'], Transaction::orderBy('id')->get()->map(fn ($t) => $t->sale_type->value)->all());
    }

    public function test_detail_and_list_show_sale_type(): void
    {
        $transaction = app(TransactionService::class)->create($this->data(['sale_type' => 'wholesale']));

        $this->get('/transactions/'.$transaction->id)->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('transaction.sale_type', 'wholesale')
            ->where('transaction.sale_type_label', 'Grosir'));
        $this->get('/transactions')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('transactions.data.0.sale_type', 'wholesale'));
    }
}
