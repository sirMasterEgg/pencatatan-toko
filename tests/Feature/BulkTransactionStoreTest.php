<?php

namespace Tests\Feature;

use App\Models\BulkTransactionDraft;
use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Tests\TestCase;

/** Tugas 81: input transaksi terlewat dan drafnya disimpan langsung ke server. */
class BulkTransactionStoreTest extends TestCase
{
    use RefreshDatabase;

    private Product $gula;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(Carbon::parse('2026-12-05 09:30:00'));
        $this->actingAs(User::factory()->create());

        $this->gula = Product::factory()->create(['name' => 'GULA PASIR', 'unit' => 'kg']);
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 15000, 'effective_from' => now()->subDays(30)]);
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 18000, 'effective_from' => now()->subDays(2)]);
    }

    private function nota(array $extra = [], array $item = []): array
    {
        return [
            'uuid' => (string) Str::uuid(),
            'transacted_at' => '2026-12-01T12:00',
            'sale_type' => 'retail',
            'payment_status' => 'paid',
            'customer' => null,
            'items' => [['product_id' => $this->gula->id, 'quantity' => '2', 'unit_price' => 14000, 'discount' => 0, ...$item]],
            ...$extra,
        ];
    }

    public function test_all_saved_with_prices_on_that_date_and_draft_removed(): void
    {
        $customer = Customer::factory()->create();
        BulkTransactionDraft::replaceWith([BulkTransactionDraft::cleanRow([])], 'paid');

        $this->post('/transactions/bulk', ['complete' => true, 'notas' => [
            $this->nota(),
            $this->nota(['transacted_at' => null, 'customer' => ['id' => $customer->id], 'payment_status' => 'unpaid', 'sale_type' => 'wholesale']),
        ]])->assertRedirect('/transactions')->assertSessionHas('success', '2 transaksi terlewat berhasil disimpan.');

        [$first, $second] = Transaction::with('items')->orderBy('id')->get()->all();
        $this->assertSame('bulk', $first->input_source);
        $this->assertSame('2026-12-01 12:00', $first->transacted_at->format('Y-m-d H:i'));
        $this->assertSame(15000, $first->items->first()->list_price);
        $this->assertSame(28000, $first->total);
        // transacted_at kosong: nota hari ini memakai waktu server.
        $this->assertSame('2026-12-05 09:30', $second->transacted_at->format('Y-m-d H:i'));
        $this->assertSame($customer->id, $second->customer_id);
        $this->assertSame(0, $second->paid_amount);
        $this->assertSame(2, $this->gula->prices()->count());
        $this->assertNull(BulkTransactionDraft::current());
    }

    public function test_wrong_nota_is_reported_and_others_are_saved(): void
    {
        BulkTransactionDraft::replaceWith([BulkTransactionDraft::cleanRow([])], 'paid');
        $good = $this->nota();
        $bad = $this->nota(item: ['quantity' => '0']);

        $this->post('/transactions/bulk', ['complete' => true, 'notas' => [$bad, $good]])->assertRedirect('/transactions/bulk');

        $transaction = Transaction::sole();
        $this->assertSame([
            'saved' => [['uuid' => $good['uuid'], 'id' => $transaction->id, 'number' => $transaction->number]],
            'failed' => [$bad['uuid'] => ['items.0.quantity' => 'Kolom jumlah harus lebih dari 0.']],
        ], session('bulk_result'));
        $this->assertNotNull(BulkTransactionDraft::current());
    }

    public function test_incomplete_send_stays_on_the_page_and_keeps_the_draft(): void
    {
        BulkTransactionDraft::replaceWith([BulkTransactionDraft::cleanRow([])], 'paid');

        // complete false: ada nota yang sudah ditolak di browser dan masih di layar.
        $this->post('/transactions/bulk', ['complete' => false, 'notas' => [$this->nota()]])
            ->assertRedirect('/transactions/bulk')
            ->assertSessionHas('bulk_result', fn (array $result) => count($result['saved']) === 1 && $result['failed'] === []);

        $this->assertNotNull(BulkTransactionDraft::current());
    }

    public function test_same_nota_is_saved_once(): void
    {
        $nota = $this->nota();

        $this->post('/transactions/bulk', ['complete' => true, 'notas' => [$nota]]);
        $this->post('/transactions/bulk', ['complete' => true, 'notas' => [$nota, $this->nota()]])
            ->assertSessionHas('success', '2 transaksi terlewat berhasil disimpan.');

        $this->assertSame(2, Transaction::count());
    }

    public function test_request_shape_is_validated(): void
    {
        $this->post('/transactions/bulk', ['complete' => true, 'notas' => []])->assertSessionHasErrors('notas');
        $this->post('/transactions/bulk', ['complete' => true, 'notas' => [$this->nota(['uuid' => 'x'])]])->assertSessionHasErrors('notas.0.uuid');
        $this->post('/transactions/bulk', ['complete' => true, 'notas' => array_map(fn () => $this->nota(), range(1, 101))])->assertSessionHasErrors('notas');

        $this->assertSame(0, Transaction::count());
    }

    public function test_draft_is_replaced_cleaned_and_discarded(): void
    {
        $key = (string) Str::uuid();
        BulkTransactionDraft::replaceWith([BulkTransactionDraft::cleanRow([])], 'paid');

        $this->put('/transactions/bulk/draft', ['default_payment_status' => 'unpaid', 'rows' => [[
            'key' => $key, 'nota' => '1', 'date' => '2026-12-01', 'product_id' => $this->gula->id, 'name' => 'GULA PASIR', 'unit' => 'kg',
            'quantity' => '3', 'unit_price' => '15.000', 'reference_price' => 15000, 'sale_type' => 'wholesale', 'payment_status' => 'unpaid', 'lain' => 'dibuang',
        ]]])->assertRedirect('/transactions/bulk');

        $this->assertSame(1, BulkTransactionDraft::count());
        $draft = BulkTransactionDraft::current();
        $this->assertSame('unpaid', $draft->default_payment_status);
        // Urutan kolom tidak dijamin database (MySQL), jadi dibandingkan tanpa melihat urutan.
        $this->assertEqualsCanonicalizing([
            'key' => $key, 'nota' => '1', 'date' => '2026-12-01', 'customer_id' => null, 'customer_label' => '', 'customer_search' => '',
            'sale_type' => 'wholesale', 'payment_status' => 'unpaid', 'product_search' => '', 'product_id' => $this->gula->id,
            'name' => 'GULA PASIR', 'unit' => 'kg', 'quantity' => '3', 'unit_price' => '15.000', 'reference_price' => 15000,
        ], $draft->rows[0]);

        $this->delete('/transactions/bulk/draft')->assertRedirect('/transactions/bulk');
        $this->assertNull(BulkTransactionDraft::current());
        $this->assertSame(0, Transaction::count());
    }

    public function test_draft_shape_is_validated(): void
    {
        $this->put('/transactions/bulk/draft', ['default_payment_status' => 'paid', 'rows' => []])->assertSessionHasErrors('rows');
        $this->put('/transactions/bulk/draft', ['default_payment_status' => 'partial', 'rows' => [[]]])->assertSessionHasErrors('default_payment_status');

        $this->assertNull(BulkTransactionDraft::current());
    }
}
