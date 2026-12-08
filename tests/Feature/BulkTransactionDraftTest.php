<?php

namespace Tests\Feature;

use App\Enums\ProductStatus;
use App\Livewire\BulkTransactionForm;
use App\Models\BulkTransactionDraft;
use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\Transaction;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use Tests\TestCase;

class BulkTransactionDraftTest extends TestCase
{
    use RefreshDatabase;

    private Product $gula;

    private Product $kopi;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow(Carbon::parse('2026-12-05 09:30:00'));
        $this->actingAs(User::factory()->create());

        $this->gula = Product::factory()->create(['name' => 'GULA', 'unit' => 'kg']);
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 18000, 'effective_from' => now()->subDays(30)]);
        $this->kopi = Product::factory()->create(['name' => 'KOPI', 'unit' => 'pcs']);
        ProductPrice::factory()->for($this->kopi)->create(['sell_price' => 2000, 'effective_from' => now()->subDays(30)]);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_save_draft_stores_rows_and_reopening_loads_them(): void
    {
        $sari = Customer::factory()->create(['name' => 'BU SARI', 'address' => null, 'sale_type' => 'wholesale']);

        Livewire::test(BulkTransactionForm::class)
            ->set('defaultPaymentStatus', 'unpaid')
            ->set('rows.0.date', '2026-11-30')
            ->call('selectCustomer', 0, $sari->id)
            ->call('selectProduct', 0, $this->gula->id)
            ->set('rows.0.quantity', '2,5')
            ->set('rows.0.unit_price', '17.500')
            ->set('rows.1.product_search', 'kop')
            ->call('saveDraft')
            ->assertHasNoErrors()
            ->assertSet('draftSavedAt', '05/12/2026 09:30')
            ->assertSee('Draf tersimpan 05/12/2026 09:30');

        $this->assertSame(1, BulkTransactionDraft::count());
        $this->assertSame(0, Transaction::count(), 'Draf tidak membuat transaksi.');

        Livewire::test(BulkTransactionForm::class)
            ->assertSet('draftSavedAt', '05/12/2026 09:30')
            ->assertSet('defaultPaymentStatus', 'unpaid')
            ->assertSet('rows.0.date', '2026-11-30')
            ->assertSet('rows.0.customer_id', $sari->id)
            ->assertSet('rows.0.customer_label', 'BU SARI')
            ->assertSet('rows.0.sale_type', 'wholesale')
            ->assertSet('rows.0.payment_status', 'unpaid')
            ->assertSet('rows.0.product_id', $this->gula->id)
            ->assertSet('rows.0.quantity', '2,5')
            ->assertSet('rows.0.unit_price', '17.500')
            ->assertSet('rows.1.product_search', 'kop')
            ->assertSet('rows.2.product_search', '')
            ->assertCount('rows', 3);
    }

    public function test_saving_draft_again_replaces_the_old_one(): void
    {
        $component = Livewire::test(BulkTransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->call('saveDraft');

        $component->call('selectProduct', 1, $this->kopi->id)->call('saveDraft');

        $this->assertSame(1, BulkTransactionDraft::count());
        $this->assertCount(2, BulkTransactionDraft::sole()->rows, 'Baris kosong paling bawah tidak ikut disimpan.');
    }

    public function test_empty_table_cannot_be_saved_as_draft(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->call('saveDraft')
            ->assertHasErrors(['rows' => 'Belum ada barang untuk disimpan sebagai draf.']);

        $this->assertSame(0, BulkTransactionDraft::count());
    }

    public function test_discard_draft_empties_table(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->call('saveDraft')
            ->call('discardDraft')
            ->assertSet('draftSavedAt', null)
            ->assertCount('rows', 1)
            ->assertSet('rows.0.product_id', null)
            ->assertSet('rows.0.date', '2026-12-04')
            ->assertDontSee('Buang draf');

        $this->assertSame(0, BulkTransactionDraft::count());
    }

    public function test_successful_save_deletes_draft(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->call('saveDraft')
            ->call('save')
            ->assertHasNoErrors()
            ->assertRedirect(route('transactions.index'));

        $this->assertSame(1, Transaction::count());
        $this->assertSame(0, BulkTransactionDraft::count());
    }

    public function test_partial_save_keeps_only_failed_notas_in_draft(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->call('selectProduct', 0, $this->gula->id)
            ->call('addNota')
            ->call('selectProduct', 1, $this->kopi->id)
            ->set('rows.1.quantity', '1,5')
            ->call('saveDraft')
            ->call('save')
            ->assertHasErrors('rows.0.quantity');

        $this->assertSame(1, Transaction::count());
        $rows = BulkTransactionDraft::sole()->rows;
        $this->assertCount(1, $rows);
        $this->assertSame($this->kopi->id, $rows[0]['product_id']);
    }

    public function test_failed_save_without_draft_does_not_create_draft(): void
    {
        Livewire::test(BulkTransactionForm::class)
            ->call('selectProduct', 0, $this->kopi->id)
            ->call('addNota')
            ->call('selectProduct', 1, $this->kopi->id)
            ->set('rows.1.quantity', '1,5')
            ->call('save')
            ->assertHasErrors('rows.0.quantity');

        $this->assertSame(0, BulkTransactionDraft::count());
    }

    public function test_draft_with_inactive_product_or_deleted_customer_asks_to_choose_again(): void
    {
        $sari = Customer::factory()->create(['name' => 'BU SARI']);

        Livewire::test(BulkTransactionForm::class)
            ->call('selectCustomer', 0, $sari->id)
            ->call('selectProduct', 0, $this->gula->id)
            ->call('saveDraft');

        $this->gula->update(['status' => ProductStatus::Inactive]);
        $sari->delete();

        Livewire::test(BulkTransactionForm::class)
            ->assertSet('rows.0.product_id', null)
            ->assertSet('rows.0.product_search', 'GULA')
            ->assertSet('rows.0.customer_id', null);
    }

    public function test_page_shows_draft_buttons(): void
    {
        $this->get('/transactions/bulk')->assertOk()->assertSee('Simpan draf')->assertDontSee('Buang draf');

        BulkTransactionDraft::replaceWith([['nota' => '1', 'date' => '2026-12-01', 'product_id' => $this->gula->id, 'name' => 'GULA', 'unit' => 'kg', 'quantity' => '1', 'unit_price' => '18.000']], 'paid');

        $this->get('/transactions/bulk')->assertOk()->assertSee('Draf tersimpan')->assertSee('Buang draf')->assertSee('GULA');
    }
}
