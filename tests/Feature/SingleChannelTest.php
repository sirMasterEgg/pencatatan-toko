<?php

namespace Tests\Feature;

use App\Enums\Channel;
use App\Livewire\BulkTransactionForm;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\Transaction;
use App\Models\User;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;
use Tests\TestCase;

class SingleChannelTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    private function make(array $extra = []): Transaction
    {
        $product = Product::factory()->create(['name' => 'GULA '.uniqid(), 'unit' => 'kg']);
        ProductPrice::factory()->for($product)->create(['sell_price' => 18000, 'effective_from' => now()->subDay()]);

        return app(TransactionService::class)->create(array_merge([
            'transacted_at' => now()->subHour()->format('Y-m-d H:i'),
            'payment_status' => 'unpaid',
            'customer' => null,
            'items' => [['product_id' => $product->id, 'quantity' => 1, 'unit_price' => 18000]],
        ], $extra));
    }

    public function test_channel_enum_has_only_store(): void
    {
        $this->assertSame([Channel::Store], Channel::cases());
        $this->assertSame('Toko', Channel::Store->label());
    }

    public function test_service_saves_store_without_channel_and_ignores_old_values(): void
    {
        $this->assertSame(Channel::Store, $this->make()->channel);
        $this->assertSame(Channel::Store, $this->make(['channel' => 'whatsapp'])->channel);
    }

    public function test_update_keeps_store(): void
    {
        $transaction = $this->make();
        $item = $transaction->items->first();

        $updated = app(TransactionService::class)->update($transaction, [
            'transacted_at' => $transaction->transacted_at->format('Y-m-d H:i'),
            'channel' => 'phone',
            'payment_status' => 'unpaid',
            'customer' => null,
            'items' => [['product_id' => $item->product_id, 'quantity' => 2, 'unit_price' => 18000]],
        ], $transaction->status);

        $this->assertSame('store', DB::table('transactions')->where('id', $updated->id)->value('channel'));
    }

    public function test_migration_moves_old_channels_to_store(): void
    {
        $transaction = $this->make();
        DB::table('transactions')->where('id', $transaction->id)->update(['channel' => 'whatsapp']);

        $migration = require database_path('migrations/2026_12_08_000001_merge_channels_into_store.php');
        $migration->up();

        $this->assertSame('store', DB::table('transactions')->where('id', $transaction->id)->value('channel'));
    }

    public function test_pages_do_not_show_channel(): void
    {
        $transaction = $this->make();

        // Form transaksi React (sejak tugas 55) tidak punya pilihan saluran (diperiksa di tes e2e satu-saluran.spec.js).
        Livewire::test(BulkTransactionForm::class)->assertDontSee('Saluran');
        $this->get('/transactions/'.$transaction->id)->assertOk()->assertDontSee('Saluran');
        $this->get('/reports/daily')->assertOk()->assertInertia(fn (Assert $page) => $page->missing('report.by_channel'));
    }
}
