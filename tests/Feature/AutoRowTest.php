<?php

namespace Tests\Feature;

use App\Livewire\BulkTransactionForm;
use App\Livewire\TransactionForm;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\Transaction;
use App\Models\User;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use Tests\TestCase;

class AutoRowTest extends TestCase
{
    use RefreshDatabase;

    private Product $gula;

    private Product $kopi;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
        $this->gula = Product::factory()->create(['name' => 'GULA', 'unit' => 'kg']);
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 18000, 'effective_from' => now()->subDays(5)]);
        $this->kopi = Product::factory()->create(['name' => 'KOPI', 'unit' => 'pcs']);
        ProductPrice::factory()->for($this->kopi)->create(['sell_price' => 2000, 'effective_from' => now()->subDays(5)]);
    }

    public function test_form_has_no_add_row_button(): void
    {
        Livewire::test(TransactionForm::class)->assertDontSee('+ Tambah barang')->assertCount('items', 1);
        Livewire::test(BulkTransactionForm::class)->assertDontSee('+ Tambah barang')->assertSee('+ Nota baru');
    }

    public function test_typing_in_last_row_adds_blank_row_below(): void
    {
        Livewire::test(TransactionForm::class)
            ->set('items.0.search', 'gu')
            ->assertCount('items', 2)
            ->assertSet('items.1.mode', 'search')
            ->assertSet('items.1.search', '')
            ->set('items.0.search', 'gula')
            ->assertCount('items', 2, 'Mengetik lagi di baris yang sama tidak menambah baris.')
            ->call('selectProduct', 0, $this->gula->id)
            ->assertCount('items', 2)
            ->set('items.1.search', 'Teh baru')
            ->call('startNewProduct', 1)
            ->assertCount('items', 3)
            ->assertSet('items.2.mode', 'search');
    }

    public function test_clearing_search_does_not_add_row(): void
    {
        Livewire::test(TransactionForm::class)
            ->set('items.0.search', '')
            ->assertCount('items', 1);
    }

    public function test_removing_rows_keeps_one_blank_row_at_bottom(): void
    {
        Livewire::test(TransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->assertCount('items', 2)
            ->call('removeRow', 1)
            ->assertCount('items', 2)
            ->assertSet('items.1.mode', 'search')
            ->call('removeRow', 0)
            ->assertCount('items', 1)
            ->assertSet('items.0.mode', 'search');
    }

    public function test_blank_bottom_row_is_ignored_on_save(): void
    {
        Livewire::test(TransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->call('selectProduct', 1, $this->kopi->id)
            ->assertCount('items', 3)
            ->call('save')
            ->assertHasNoErrors();

        $this->assertSame(2, Transaction::sole()->items()->count());
    }

    public function test_blank_row_stays_after_validation_error(): void
    {
        Livewire::test(TransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->set('items.0.quantity', '0')
            ->call('save')
            ->assertHasErrors('items.0.quantity')
            ->assertCount('items', 2)
            ->assertSet('items.1.mode', 'search');
    }

    public function test_edit_form_has_blank_row_at_bottom(): void
    {
        $transaction = app(TransactionService::class)->create([
            'transacted_at' => now()->subHour()->format('Y-m-d H:i'),
            'payment_status' => 'unpaid',
            'customer' => null,
            'items' => [['product_id' => $this->gula->id, 'quantity' => 1, 'unit_price' => 18000]],
        ]);

        Livewire::test(TransactionForm::class, ['transaction' => $transaction])
            ->assertCount('items', 2)
            ->assertSet('items.0.product_id', $this->gula->id)
            ->assertSet('items.1.mode', 'search');
    }

    public function test_bulk_typing_adds_follower_row_of_same_nota(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->set('rows.0.product_search', 'gula')
            ->assertCount('rows', 2)
            ->assertSet('rows.1.nota', '1')
            ->assertSet('rows.1.product_search', '')
            ->call('selectProduct', 0, $this->gula->id)
            ->assertCount('rows', 2)
            ->call('selectProduct', 1, $this->kopi->id)
            ->assertCount('rows', 3)
            ->assertSee('1 nota, 2 baris');
    }

    public function test_bulk_new_nota_replaces_blank_follower_row(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->assertCount('rows', 2)
            ->call('addNota')
            ->assertCount('rows', 2)
            ->assertSet('rows.1.nota', '2')
            ->call('selectProduct', 1, $this->kopi->id)
            ->assertCount('rows', 3)
            ->assertSet('rows.2.nota', '2')
            ->call('save')
            ->assertHasNoErrors();

        $this->assertSame(2, Transaction::count());
    }

    public function test_bulk_rows_never_exceed_limit(): void
    {
        $component = Livewire::test(BulkTransactionForm::class);

        for ($i = 1; $i < BulkTransactionForm::MAX_ROWS; $i++) {
            $component->call('addRow');
        }

        $component->call('selectProduct', BulkTransactionForm::MAX_ROWS - 1, $this->gula->id)
            ->assertCount('rows', BulkTransactionForm::MAX_ROWS);
    }
}
