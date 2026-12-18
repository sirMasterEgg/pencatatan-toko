<?php

namespace Tests\Feature;

use App\Enums\PaymentStatus;
use App\Enums\TransactionStatus;
use App\Livewire\BulkTransactionForm;
use App\Models\Customer;
use App\Models\CustomerPrice;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\Transaction;
use App\Models\User;
use App\Services\CustomerPriceService;
use App\Services\ProductService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Livewire\Livewire;
use Tests\TestCase;

class BulkTransactionTest extends TestCase
{
    use RefreshDatabase;

    private Product $gula;

    private Product $beras;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow(Carbon::parse('2026-12-05 09:30:00'));
        $this->actingAs(User::factory()->create());

        // Harga gula: 15.000 sejak 30 hari lalu, naik menjadi 18.000 sejak 2 hari lalu.
        $this->gula = Product::factory()->create(['name' => 'GULA PASIR', 'unit' => 'kg']);
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 15000, 'effective_from' => now()->subDays(30)]);
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 18000, 'effective_from' => now()->subDays(2)]);

        $this->beras = Product::factory()->create(['name' => 'BERAS', 'unit' => 'karung']);
        ProductPrice::factory()->for($this->beras)->create(['sell_price' => 250000, 'effective_from' => now()->subDays(30)]);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_guest_is_redirected_to_login(): void
    {
        auth()->logout();
        $this->get('/transactions/bulk')->assertRedirect('/login');
    }

    public function test_page_contains_component_and_index_links_to_it(): void
    {
        $this->get('/transactions/bulk')->assertOk()->assertSee('Input transaksi terlewat')->assertSeeLivewire(BulkTransactionForm::class);
        // Tombol "Input terlewat" ada di pages/transactions/index.tsx (React sejak tugas 49, diperiksa di tes e2e).
        $this->get('/transactions')->assertOk()->assertInertia(fn (Assert $page) => $page->component('transactions/index'));
    }

    public function test_new_form_has_one_row_dated_yesterday(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->assertCount('rows', 1)
            ->assertSet('rows.0.nota', '1')
            ->assertSet('rows.0.date', '2026-12-04')
            ->assertSet('rows.0.payment_status', 'paid');
    }

    public function test_product_search_uses_typo_tolerant_search(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->set('rows.0.product_search', 'gual')
            ->assertSet('rows.0.product_results.0.id', $this->gula->id);
    }

    public function test_selecting_product_fills_price_on_that_date(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->set('rows.0.date', '2026-11-25')
            ->call('selectProduct', 0, $this->gula->id)
            ->assertSet('rows.0.unit_price', '15.000')
            ->set('rows.0.date', '2026-12-04')
            ->assertSet('rows.0.unit_price', '18.000');
    }

    public function test_typed_price_is_kept_when_date_changes(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->set('rows.0.unit_price', '17.000')
            ->set('rows.0.date', '2026-11-25')
            ->assertSet('rows.0.unit_price', '17.000');
    }

    public function test_customer_price_on_that_date_is_used(): void
    {
        $sari = Customer::factory()->create(['name' => 'BU SARI']);
        app(CustomerPriceService::class)->set($sari->id, $this->gula->id, 14000, effectiveFrom: now()->subDays(20));

        Livewire::test(BulkTransactionForm::class)
            ->set('rows.0.date', '2026-11-25')
            ->call('selectProduct', 0, $this->gula->id)
            ->assertSet('rows.0.unit_price', '15.000')
            ->call('selectCustomer', 0, $sari->id)
            ->assertSet('rows.0.unit_price', '14.000')
            ->call('clearCustomer', 0)
            ->assertSet('rows.0.unit_price', '15.000');
    }

    public function test_save_one_row_creates_confirmed_bulk_transaction(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->set('rows.0.date', '2026-11-25')
            ->call('selectProduct', 0, $this->gula->id)
            ->set('rows.0.quantity', '2')
            ->call('save')
            ->assertHasNoErrors()
            ->assertRedirect(route('transactions.index'));

        $transaction = Transaction::with('items')->sole();
        $this->assertSame(TransactionStatus::Confirmed, $transaction->status);
        $this->assertSame('bulk', $transaction->input_source);
        $this->assertSame('2026-11-25 12:00', $transaction->transacted_at->format('Y-m-d H:i'));
        $this->assertSame('TRX-20261125-001', $transaction->number);
        $this->assertSame(30000, $transaction->total);
        $this->assertSame(30000, $transaction->paid_amount);
        $this->assertSame(15000, $transaction->items[0]->unit_price);
        $this->assertSame(15000, $transaction->items[0]->list_price);
        $this->assertSame('1 transaksi terlewat berhasil disimpan.', session('success'));
    }

    public function test_rows_with_same_nota_become_one_transaction(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->call('addRow')
            ->call('selectProduct', 1, $this->beras->id)
            ->call('addNota')
            ->call('selectProduct', 2, $this->beras->id)
            ->call('save')
            ->assertHasNoErrors();

        $this->assertSame(2, Transaction::count());
        $first = Transaction::orderBy('id')->first();
        $this->assertSame(2, $first->items()->count());
        $this->assertSame(18000 + 250000, $first->total);
        $this->assertSame(1, Transaction::orderByDesc('id')->first()->items()->count());
    }

    public function test_add_row_copies_header_and_add_nota_increments_number(): void
    {
        $sari = Customer::factory()->create(['name' => 'BU SARI']);

        Livewire::test(BulkTransactionForm::class)
            ->set('rows.0.date', '2026-11-25')
            ->call('selectCustomer', 0, $sari->id)
            ->set('rows.0.payment_status', 'unpaid')
            ->call('addRow')
            ->assertSet('rows.1.nota', '1')
            ->assertSet('rows.1.customer_id', $sari->id)
            ->call('selectProduct', 1, $this->gula->id)
            ->call('addNota')
            ->assertSet('rows.2.nota', '2')
            ->assertSet('rows.2.date', '2026-11-25')
            ->assertSet('rows.2.customer_id', null)
            ->assertSet('rows.2.payment_status', 'paid');
    }

    public function test_follower_rows_use_header_values(): void
    {
        $sari = Customer::factory()->create(['name' => 'BU SARI']);

        Livewire::test(BulkTransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->call('addNota')
            ->call('selectProduct', 1, $this->beras->id)
            ->set('rows.1.nota', '1')
            ->call('selectCustomer', 0, $sari->id)
            ->set('rows.0.payment_status', 'unpaid')
            ->set('rows.0.date', '2026-11-20')
            ->call('save')
            ->assertHasNoErrors();

        $transaction = Transaction::sole();
        $this->assertSame($sari->id, $transaction->customer_id);
        $this->assertSame(PaymentStatus::Unpaid, $transaction->payment_status);
        $this->assertSame(0, $transaction->paid_amount);
        $this->assertSame('2026-11-20', $transaction->transacted_at->format('Y-m-d'));
        $this->assertSame(2, $transaction->items()->count());
    }

    public function test_removing_header_row_hands_header_to_next_row(): void
    {
        $sari = Customer::factory()->create(['name' => 'BU SARI']);

        Livewire::test(BulkTransactionForm::class)
            ->call('addRow')
            ->set('rows.0.date', '2026-11-20')
            ->call('selectCustomer', 0, $sari->id)
            ->call('removeRow', 0)
            ->assertCount('rows', 1)
            ->assertSet('rows.0.date', '2026-11-20')
            ->assertSet('rows.0.customer_id', $sari->id);
    }

    public function test_bulk_save_does_not_add_price_history(): void
    {
        $sari = Customer::factory()->create(['name' => 'BU SARI']);

        Livewire::test(BulkTransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->call('selectCustomer', 0, $sari->id)
            ->set('rows.0.unit_price', '16.500')
            ->call('save')
            ->assertHasNoErrors();

        $this->assertSame(3, ProductPrice::count());
        $this->assertSame(0, CustomerPrice::count());
        $item = Transaction::sole()->items()->sole();
        $this->assertSame(16500, $item->unit_price);
        $this->assertSame(18000, $item->list_price);
        $this->assertNull($item->customer_price);
    }

    public function test_customer_price_copy_is_taken_on_transaction_date(): void
    {
        $sari = Customer::factory()->create(['name' => 'BU SARI']);
        app(CustomerPriceService::class)->set($sari->id, $this->gula->id, 14000, effectiveFrom: now()->subDays(20));
        app(CustomerPriceService::class)->set($sari->id, $this->gula->id, 17000, effectiveFrom: now()->subDay());

        Livewire::test(BulkTransactionForm::class)
            ->set('rows.0.date', '2026-11-25')
            ->call('selectCustomer', 0, $sari->id)
            ->call('selectProduct', 0, $this->gula->id)
            ->call('save')
            ->assertHasNoErrors();

        $item = Transaction::sole()->items()->sole();
        $this->assertSame(14000, $item->unit_price);
        $this->assertSame(14000, $item->customer_price);
        $this->assertSame(15000, $item->list_price);
    }

    public function test_today_uses_current_time(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->set('rows.0.date', '2026-12-05')
            ->call('selectProduct', 0, $this->gula->id)
            ->call('save')
            ->assertHasNoErrors();

        $this->assertSame('2026-12-05 09:30', Transaction::sole()->transacted_at->format('Y-m-d H:i'));
    }

    public function test_valid_notas_are_saved_and_invalid_nota_stays(): void
    {
        $component = Livewire::test(BulkTransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->call('addNota')
            ->call('selectProduct', 1, $this->beras->id)
            ->set('rows.1.quantity', '1,5')
            ->call('save')
            ->assertHasErrors(['rows.0.quantity', 'rows'])
            ->assertNoRedirect()
            ->assertCount('rows', 2)
            ->assertSet('rows.0.product_id', $this->beras->id)
            ->assertSet('rows.1.product_id', null)
            ->assertCount('saved', 1)
            ->assertSee('1 transaksi tersimpan');

        $this->assertSame(1, Transaction::count());
        $this->assertSame(1, Transaction::sole()->items()->count());

        $component->set('rows.0.quantity', '2')
            ->call('save')
            ->assertHasNoErrors()
            ->assertRedirect(route('transactions.index'));

        $this->assertSame(2, Transaction::count());
    }

    public function test_one_wrong_row_rejects_its_whole_nota(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->call('addRow')
            ->set('rows.1.product_search', 'barang tidak ada')
            ->call('save')
            ->assertHasErrors(['rows.1.product_search'])
            ->assertCount('rows', 3);

        $this->assertSame(0, Transaction::count());
    }

    public function test_future_date_is_rejected(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->set('rows.0.date', '2026-12-06')
            ->call('selectProduct', 0, $this->gula->id)
            ->call('save')
            ->assertHasErrors(['rows.0.date']);

        $this->assertSame(0, Transaction::count());
    }

    public function test_empty_date_and_invalid_nota_are_rejected(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->set('rows.0.date', '')
            ->call('selectProduct', 0, $this->gula->id)
            ->call('addNota')
            ->call('selectProduct', 1, $this->beras->id)
            ->set('rows.1.nota', 'a')
            ->call('save')
            ->assertHasErrors(['rows.0.date', 'rows.1.nota']);

        $this->assertSame(0, Transaction::count());
    }

    public function test_empty_price_is_rejected(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->set('rows.0.unit_price', '')
            ->call('save')
            ->assertHasErrors(['rows.0.unit_price']);

        $this->assertSame(0, Transaction::count());
    }

    public function test_empty_form_shows_error(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->call('save')
            ->assertHasErrors(['rows'])
            ->assertCount('rows', 1);

        $this->assertSame(0, Transaction::count());
    }

    public function test_empty_rows_are_ignored(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->call('addRow')
            ->call('save')
            ->assertHasNoErrors();

        $this->assertSame(1, Transaction::sole()->items()->count());
    }

    public function test_changing_default_payment_status_updates_untouched_notas(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->call('addNota')
            ->set('rows.1.payment_status', 'unpaid')
            ->set('defaultPaymentStatus', 'unpaid')
            ->assertSet('rows.0.payment_status', 'unpaid')
            ->call('addNota')
            ->assertSet('rows.2.payment_status', 'unpaid');
    }

    public function test_row_limit(): void
    {
        $component = Livewire::test(BulkTransactionForm::class);

        for ($i = 1; $i < BulkTransactionForm::MAX_ROWS + 5; $i++) {
            $component->call('addRow');
        }

        $component->assertCount('rows', BulkTransactionForm::MAX_ROWS);
    }

    public function test_product_price_at_falls_back_to_first_price(): void
    {
        $service = app(ProductService::class);

        $this->assertSame(15000, $service->priceAt($this->gula->id, now()->subDays(10)));
        $this->assertSame(18000, $service->priceAt($this->gula->id, now()));
        $this->assertSame(15000, $service->priceAt($this->gula->id, now()->subDays(100)));
        $this->assertNull($service->priceAt(Product::factory()->create()->id, now()));
    }
}
