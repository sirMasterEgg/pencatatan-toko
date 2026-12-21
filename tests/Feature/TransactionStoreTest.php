<?php

namespace Tests\Feature;

use App\Enums\PaymentStatus;
use App\Enums\ProductStatus;
use App\Enums\TransactionStatus;
use App\Models\Customer;
use App\Models\Product;
use App\Models\Transaction;
use App\Models\User;
use App\Services\ProductService;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

/** Tugas 81: form transaksi disimpan langsung ke server lewat POST /transactions dan PUT /transactions/{transaction}. */
class TransactionStoreTest extends TestCase
{
    use RefreshDatabase;

    private Product $gula;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(today()->setTime(14, 0));
        $this->actingAs(User::factory()->create());
        $this->gula = app(ProductService::class)->create('GULA', 'kg', 18000, effectiveFrom: now()->subDay());
    }

    private function payload(array $extra = [], array $item = []): array
    {
        return [
            'uuid' => (string) Str::uuid(),
            'status' => 'confirmed',
            'transacted_at' => null,
            'sale_type' => 'retail',
            'payment_status' => 'paid',
            'paid_amount' => null,
            'note' => null,
            'customer' => null,
            'items' => [['product_id' => $this->gula->id, 'quantity' => '2', 'unit_price' => 18000, 'discount' => 0, 'price_mode' => 'this_only', ...$item]],
            ...$extra,
        ];
    }

    public function test_store_with_new_product_and_new_customer(): void
    {
        $payload = $this->payload([
            'customer' => ['name' => 'Bu Sari', 'phone' => '0812-0000-1234', 'address' => 'Jl. Mawar'],
            'sale_type' => 'wholesale',
            'items' => [
                ['product_id' => $this->gula->id, 'quantity' => '1.5', 'unit_price' => 18000, 'discount' => 0, 'price_mode' => 'this_only'],
                ['new_product' => ['name' => 'Kopi', 'unit' => 'pak', 'cost_price' => 1500], 'quantity' => '1', 'unit_price' => 2000, 'discount' => 0],
            ],
        ]);

        $response = $this->post('/transactions', $payload);

        $transaction = Transaction::sole();
        $response->assertRedirect("/transactions/{$transaction->id}")
            ->assertSessionHas('success', "Transaksi {$transaction->number} berhasil disimpan.");
        $this->assertSame($payload['uuid'], $transaction->uuid);
        $this->assertSame('form', $transaction->input_source);
        $this->assertSame(29000, $transaction->total);
        $this->assertSame('6281200001234', Customer::sole()->phone);
        $this->assertSame('wholesale', Customer::sole()->sale_type->value);
        $this->assertSame(ProductStatus::NeedsReview, Product::where('name', 'KOPI')->sole()->status);
    }

    public function test_empty_time_uses_server_time_and_manual_time_is_kept(): void
    {
        $this->post('/transactions', $this->payload());
        $this->post('/transactions', $this->payload(['transacted_at' => '2026-01-15T08:30']));

        $this->assertSame(
            [now()->format('Y-m-d H:i'), '2026-01-15 08:30'],
            Transaction::orderBy('id')->get()->map(fn (Transaction $t) => $t->transacted_at->format('Y-m-d H:i'))->all(),
        );
    }

    public function test_store_draft(): void
    {
        $this->post('/transactions', $this->payload(['status' => 'draft']));

        $transaction = Transaction::sole();
        $this->assertSame(TransactionStatus::Draft, $transaction->status);
        $this->assertSame("Draf {$transaction->number} berhasil disimpan.", session('success'));
    }

    public function test_save_and_new_returns_to_empty_form_with_link(): void
    {
        $this->post('/transactions', $this->payload(['start_new' => true]))
            ->assertRedirect('/transactions/create')
            ->assertSessionHas('saved_transaction', ['id' => Transaction::sole()->id, 'number' => Transaction::sole()->number]);
    }

    public function test_same_uuid_is_saved_once(): void
    {
        $payload = $this->payload();
        $this->post('/transactions', $payload);
        $transaction = Transaction::sole();

        // Kiriman ulang setelah internet putus: membuka transaksi yang sudah ada, juga untuk "Simpan & transaksi baru".
        $this->post('/transactions', [...$payload, 'start_new' => true])
            ->assertRedirect("/transactions/{$transaction->id}")
            ->assertSessionHas('success', "Transaksi {$transaction->number} sudah tersimpan dari kiriman sebelumnya. Periksa isinya.");

        $this->assertSame(1, Transaction::count());
    }

    public function test_errors_use_form_row_keys_and_nothing_is_saved(): void
    {
        $this->post('/transactions', $this->payload(item: ['discount' => 36001]))
            ->assertSessionHasErrors(['items.0.discount' => 'Diskon melebihi nilai baris.']);
        $this->post('/transactions', $this->payload(item: ['quantity' => '8991234567890']))
            ->assertSessionHasErrors(['items.0.quantity' => 'Kolom jumlah tidak boleh lebih dari 999.999.']);
        $this->post('/transactions', $this->payload(item: ['unit_price' => 1000000000]))
            ->assertSessionHasErrors(['items.0.unit_price' => 'Kolom harga satuan tidak boleh lebih dari Rp999.999.999.']);
        $this->post('/transactions', $this->payload(['transacted_at' => now()->addHour()->format('Y-m-d\TH:i')]))
            ->assertSessionHasErrors(['transacted_at' => 'Tanggal transaksi tidak boleh di masa depan.']);
        $this->post('/transactions', $this->payload(['items' => []]))->assertSessionHasErrors('items');
        $this->post('/transactions', $this->payload(['status' => 'cancelled']))->assertSessionHasErrors('status');
        $this->post('/transactions', $this->payload(['uuid' => 'bukan-uuid']))->assertSessionHasErrors('uuid');

        $this->assertSame(0, Transaction::count());
    }

    public function test_largest_allowed_sale_is_saved_exactly(): void
    {
        $this->post('/transactions', $this->payload(item: ['quantity' => '999999', 'unit_price' => 999999999]));

        $this->assertSame(999999 * 999999999, Transaction::sole()->total);
    }

    private function unpaid(): Transaction
    {
        return app(TransactionService::class)->create([
            'transacted_at' => now()->subHour()->format('Y-m-d H:i'),
            'payment_status' => 'unpaid',
            'items' => [['product_id' => $this->gula->id, 'quantity' => 1, 'unit_price' => 18000]],
        ])->fresh();
    }

    public function test_update_with_current_version(): void
    {
        $transaction = $this->unpaid();

        $this->put("/transactions/{$transaction->id}", $this->payload(['version' => $transaction->version, 'payment_status' => 'unpaid', 'note' => 'ubah']))
            ->assertRedirect("/transactions/{$transaction->id}")
            ->assertSessionHas('success', "Transaksi {$transaction->number} berhasil diperbarui.");

        $this->assertSame(36000, $transaction->fresh()->total);
        $this->assertSame('ubah', $transaction->fresh()->note);
        $this->assertSame($transaction->uuid, $transaction->fresh()->uuid);
        $this->assertGreaterThan($transaction->version, $transaction->fresh()->version);
    }

    public function test_version_rises_even_if_only_the_items_change(): void
    {
        $transaction = $this->unpaid();
        $teh = app(ProductService::class)->create('TEH', 'pcs', 18000);

        // Barang diganti dengan barang lain berharga sama: total, tanggal, dan kolom lain tidak berubah.
        $this->put("/transactions/{$transaction->id}", $this->payload([
            'version' => $transaction->version,
            'transacted_at' => $transaction->transacted_at->format('Y-m-d\TH:i'),
            'payment_status' => 'unpaid',
        ], ['product_id' => $teh->id, 'quantity' => '1']))->assertSessionHasNoErrors();

        $this->assertGreaterThan($transaction->version, $transaction->fresh()->version);
    }

    public function test_update_with_old_version_is_rejected(): void
    {
        $transaction = $this->unpaid();
        $first = $this->payload(['version' => $transaction->version, 'payment_status' => 'unpaid', 'note' => 'HP']);
        $second = $this->payload(['version' => $transaction->version, 'payment_status' => 'unpaid', 'note' => 'laptop']);

        $this->put("/transactions/{$transaction->id}", $first)->assertSessionHasNoErrors();
        $this->put("/transactions/{$transaction->id}", $second)->assertSessionHasErrors([
            'status' => 'Transaksi ini sudah diubah di perangkat lain atau sudah tersimpan sebelumnya. Muat ulang halaman untuk melihat isi terbaru.',
        ]);

        $this->assertSame('HP', $transaction->fresh()->note);
    }

    public function test_paid_transaction_cannot_be_updated(): void
    {
        $transaction = $this->unpaid();
        app(TransactionService::class)->updatePaymentStatus($transaction, PaymentStatus::Paid);

        $this->put("/transactions/{$transaction->id}", $this->payload(['version' => $transaction->fresh()->version]))
            ->assertSessionHasErrors(['status' => 'Transaksi ini tidak bisa diubah karena sudah dibayar atau dibatalkan.']);

        $this->assertSame(18000, $transaction->fresh()->total);
    }

    public function test_draft_becomes_transaction_and_opens_empty_form(): void
    {
        $this->post('/transactions', $this->payload(['status' => 'draft']));
        $draft = Transaction::sole();

        $this->put("/transactions/{$draft->id}", $this->payload(['version' => $draft->version, 'start_new' => true]))
            ->assertRedirect('/transactions/create')
            ->assertSessionHas('success', "Transaksi {$draft->number} berhasil disimpan.");

        $this->assertSame(TransactionStatus::Confirmed, $draft->fresh()->status);
    }

    public function test_guest_cannot_save(): void
    {
        auth()->logout();

        $this->post('/transactions', $this->payload())->assertRedirect('/login');

        $this->assertSame(0, Transaction::count());
    }
}
