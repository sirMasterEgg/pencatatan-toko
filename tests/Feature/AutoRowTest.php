<?php

namespace Tests\Feature;

use App\Livewire\BulkTransactionForm;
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
