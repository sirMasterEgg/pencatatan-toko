<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\Transaction;
use App\Models\User;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 55: halaman form transaksi React dan simpan lewat /sync/push.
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
        ProductPrice::factory()->for($this->gula)->create(['sell_price' => 18000, 'effective_from' => now()->subDay()]);
    }

    private function push(array $payload, string $type = 'transaction.create'): array
    {
        return $this->postJson('/sync/push', ['operations' => [['id' => (string) Str::uuid(), 'type' => $type, 'payload' => $payload]]])
            ->assertOk()
            ->json('results.0');
    }

    private function data(string $time, array $extra = []): array
    {
        return array_merge([
            'transacted_at' => $time,
            'sale_type' => 'retail',
            'payment_status' => 'paid',
            'customer' => null,
            'items' => [['product_uuid' => $this->gula->uuid, 'quantity' => '1', 'unit_price' => 18000, 'discount' => 0, 'price_mode' => 'this_only']],
        ], $extra);
    }

    public function test_create_and_edit_pages_are_react(): void
    {
        $this->get('/transactions/create')->assertOk()->assertInertia(fn (Assert $page) => $page->component('transactions/create'));

        $transaction = app(TransactionService::class)->create([
            'transacted_at' => now()->subHour()->format('Y-m-d H:i'),
            'payment_status' => 'unpaid',
            'customer' => null,
            'items' => [['product_id' => $this->gula->id, 'quantity' => '1,5', 'unit_price' => 18000]],
        ]);

        $this->get("/transactions/{$transaction->id}/edit")->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('transactions/edit')
            ->where('transaction.status', 'confirmed')
            ->where('transaction.payment_status', 'unpaid')
            ->where('transaction.items.0.product_uuid', $this->gula->uuid)
            ->where('transaction.items.0.quantity', 1.5));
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

    public function test_device_time_a_little_ahead_is_saved_with_server_time(): void
    {
        $result = $this->push(['uuid' => (string) Str::uuid(), 'data' => $this->data(now()->addMinutes(3)->toIso8601String())]);

        $this->assertSame('applied', $result['status']);
        $this->assertSame(now()->format('Y-m-d H:i'), Transaction::first()->transacted_at->format('Y-m-d H:i'));
    }

    public function test_device_time_far_in_the_future_is_rejected(): void
    {
        $result = $this->push(['uuid' => (string) Str::uuid(), 'data' => $this->data(now()->addHour()->toIso8601String())]);

        $this->assertSame('rejected', $result['status']);
        $this->assertSame('Tanggal transaksi tidak boleh di masa depan.', $result['message']);
        $this->assertSame(['transacted_at' => ['Tanggal transaksi tidak boleh di masa depan.']], $result['errors']);
    }

    public function test_device_time_in_the_past_is_kept(): void
    {
        $at = now()->subDays(2)->setTime(9, 30);

        $this->push(['uuid' => (string) Str::uuid(), 'data' => $this->data($at->toIso8601String())]);

        $this->assertSame($at->format('Y-m-d H:i'), Transaction::first()->transacted_at->format('Y-m-d H:i'));
    }

    public function test_rejected_errors_use_form_row_keys(): void
    {
        $result = $this->push(['uuid' => (string) Str::uuid(), 'data' => $this->data(now()->toIso8601String(), [
            'items' => [
                ['product_uuid' => $this->gula->uuid, 'quantity' => '1', 'unit_price' => 18000],
                ['product_uuid' => $this->gula->uuid, 'quantity' => '1', 'unit_price' => 1000, 'discount' => 5000],
            ],
        ])]);

        $this->assertSame('rejected', $result['status']);
        $this->assertSame(['items.1.discount' => ['Diskon melebihi nilai baris.']], $result['errors']);
    }

    public function test_livewire_transaction_form_is_removed(): void
    {
        $this->assertFileDoesNotExist(app_path('Livewire/TransactionForm.php'));
        $this->assertFileDoesNotExist(resource_path('views/livewire/transaction-form.blade.php'));
        $this->assertFileDoesNotExist(resource_path('views/transactions/create.blade.php'));
        $this->assertFileDoesNotExist(resource_path('views/transactions/edit.blade.php'));
    }
}
