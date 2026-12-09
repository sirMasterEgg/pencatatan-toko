<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Transaction;
use App\Models\User;
use App\Services\DailyReportService;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class TransactionArchiveTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    private function make(array $extra = []): Transaction
    {
        return app(TransactionService::class)->create(array_merge([
            'transacted_at' => now()->subHour()->format('Y-m-d H:i'),
            'payment_status' => 'paid',
            'customer' => null,
            'items' => [['new_product' => ['name' => 'Gula '.uniqid(), 'unit' => 'kg'], 'quantity' => 1, 'unit_price' => 18000]],
        ], $extra));
    }

    private function cancelled(array $extra = []): Transaction
    {
        return app(TransactionService::class)->cancel($this->make($extra), 'Salah catat');
    }

    public function test_archive_and_unarchive_in_service(): void
    {
        $service = app(TransactionService::class);
        $transaction = $this->cancelled();

        $service->archive($transaction);
        $this->assertTrue($transaction->fresh()->isArchived());

        $service->unarchive($transaction);
        $this->assertFalse($transaction->fresh()->isArchived());
    }

    public function test_only_cancelled_transactions_can_be_archived(): void
    {
        $this->expectException(ValidationException::class);
        app(TransactionService::class)->archive($this->make());
    }

    public function test_archiving_twice_or_unarchiving_non_archived_is_rejected(): void
    {
        $service = app(TransactionService::class);
        $transaction = $service->archive($this->cancelled());

        try {
            $service->archive($transaction);
            $this->fail('Arsip dua kali harus ditolak.');
        } catch (ValidationException) {
        }

        $this->expectException(ValidationException::class);
        $service->unarchive($this->cancelled());
    }

    public function test_archive_route_hides_transaction_from_list(): void
    {
        $archived = $this->cancelled();
        $visible = $this->cancelled();

        $this->post('/transactions/'.$archived->id.'/archive')
            ->assertRedirect('/transactions')
            ->assertSessionHas('success', 'Transaksi '.$archived->number.' dipindah ke arsip.');

        // Pesan sukses masih memuat nomor transaksi, jadi yang diperiksa tautannya.
        $this->get('/transactions')->assertOk()
            ->assertDontSee(route('transactions.show', $archived).'"', false)
            ->assertSee(route('transactions.show', $visible).'"', false);
        $this->get('/transactions?status=cancelled')->assertOk()
            ->assertDontSee(route('transactions.show', $archived).'"', false)
            ->assertSee(route('transactions.show', $visible).'"', false);
        $this->get('/transactions?status=archived')->assertOk()->assertSee($archived->number)->assertDontSee($visible->number)
            ->assertSee('<option value="archived" selected>Arsip</option>', false);
    }

    public function test_detail_shows_archive_and_unarchive_buttons(): void
    {
        $transaction = $this->cancelled();
        $this->get('/transactions/'.$transaction->id)->assertOk()->assertSee('Arsipkan')->assertDontSee('Keluarkan dari arsip');

        $this->post('/transactions/'.$transaction->id.'/archive');
        $this->get('/transactions/'.$transaction->id)->assertOk()->assertSee('Diarsipkan pada')->assertSee('Keluarkan dari arsip');

        $this->post('/transactions/'.$transaction->id.'/unarchive')
            ->assertRedirect('/transactions/'.$transaction->id)
            ->assertSessionHas('success', 'Transaksi dikeluarkan dari arsip.');
        $this->get('/transactions')->assertSee($transaction->number);
    }

    public function test_confirmed_transaction_has_no_archive_button_and_route_rejects(): void
    {
        $transaction = $this->make();

        $this->get('/transactions/'.$transaction->id)->assertOk()->assertDontSee('Arsipkan');
        $this->post('/transactions/'.$transaction->id.'/archive')->assertSessionHasErrors('status');
        $this->assertFalse($transaction->fresh()->isArchived());
    }

    public function test_archived_transactions_are_not_counted_or_listed_elsewhere(): void
    {
        $customer = Customer::factory()->create();
        $archived = $this->cancelled(['customer' => ['id' => $customer->id]]);
        $this->cancelled();
        app(TransactionService::class)->archive($archived);

        $this->assertSame(1, app(DailyReportService::class)->forDate(today())['cancelled_count']);
        $this->get('/customers/'.$customer->id)->assertOk()->assertDontSee($archived->number);
    }

    public function test_guest_cannot_archive(): void
    {
        $transaction = $this->cancelled();
        auth()->logout();

        $this->post('/transactions/'.$transaction->id.'/archive')->assertRedirect('/login');
    }
}
