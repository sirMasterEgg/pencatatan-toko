<?php

namespace Tests\Feature;

use App\Models\BulkPriceChange;
use App\Models\BulkPriceChangeItem;
use App\Models\Customer;
use App\Models\CustomerPrice;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\SyncDeletion;
use App\Models\User;
use App\Services\CustomerPriceService;
use App\Services\ProductService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 79: batalkan perubahan harga massal.
class BulkPriceCancelTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    private function product(string $name, int $sell, ?int $cost = null): Product
    {
        $product = Product::factory()->create(['name' => $name, 'unit' => 'kg']);
        ProductPrice::factory()->for($product)->create(['sell_price' => $sell, 'cost_price' => $cost, 'effective_from' => now()->subDay()]);

        return $product;
    }

    /**
     * Simpan satu kelompok, kembalikan lognya.
     */
    private function bulk(array $productIds, string $sell = '500', ?\DateTimeInterface $effectiveFrom = null): BulkPriceChange
    {
        $this->post('/products/bulk-price', [
            'groups' => [['product_ids' => $productIds, 'direction' => 'up', 'sell_amount' => $sell, 'cost_amount' => '']],
            'effective_from' => ($effectiveFrom ?? now())->format('Y-m-d\TH:i'),
            'include_customer_prices' => '1',
        ])->assertSessionHasNoErrors();

        return BulkPriceChange::latest('id')->firstOrFail();
    }

    private function cancelAll(BulkPriceChange $log): TestResponse
    {
        return $this->from("/products/bulk-price/logs/{$log->id}")->post("/products/bulk-price/logs/{$log->id}/cancel");
    }

    private function cancelItem(BulkPriceChange $log, Product $product): TestResponse
    {
        $item = BulkPriceChangeItem::where('bulk_price_change_id', $log->id)->where('product_id', $product->id)->sole();

        return $this->from("/products/bulk-price/logs/{$log->id}")->post("/products/bulk-price/logs/{$log->id}/items/{$item->id}/cancel");
    }

    public function test_cancel_active_change_restores_old_prices_with_new_rows(): void
    {
        $gula = $this->product('GULA', 16000, 14000);
        $kopi = $this->product('KOPI', 2000);
        $log = $this->bulk([$gula->id, $kopi->id]);

        $this->travel(1)->minutes();

        $this->cancelAll($log)
            ->assertRedirect("/products/bulk-price/logs/{$log->id}")
            ->assertSessionHas('success', '2 barang dibatalkan.');

        $price = $gula->fresh()->currentPrice;
        $this->assertSame(16000, $price->sell_price);
        $this->assertSame(14000, $price->cost_price);
        $this->assertSame("Pembatalan perubahan harga massal #{$log->id}", $price->note);
        $this->assertSame(2000, $kopi->fresh()->currentPrice->sell_price);
        // Riwayat tetap utuh: harga awal, perubahan massal, pembatalan.
        $this->assertSame(3, $gula->prices()->count());
        $this->assertSame(0, SyncDeletion::count());

        $item = BulkPriceChangeItem::where('product_id', $gula->id)->sole();
        $this->assertNotNull($item->cancelled_at);
        $this->assertSame('Dikembalikan ke harga sebelum perubahan.', $item->cancel_note);
    }

    public function test_cancel_scheduled_change_deletes_rows_and_records_sync_deletion(): void
    {
        $gula = $this->product('GULA', 16000);
        $sari = Customer::factory()->create();
        $prices = app(CustomerPriceService::class);
        $prices->set($sari->id, $gula->id, 15000, effectiveFrom: now()->subDay());
        $log = $this->bulk([$gula->id], '500', now()->addDays(2)->setTime(8, 0));

        $item = BulkPriceChangeItem::sole();
        $customerPriceId = $item->customer_prices[0]['customer_price_id'];

        $this->cancelAll($log)->assertSessionHas('success', '1 barang dibatalkan.');

        $this->assertNull(ProductPrice::find($item->product_price_id));
        $this->assertNull(CustomerPrice::find($customerPriceId));
        $this->assertSame(1, $gula->prices()->count());
        $this->assertTrue(SyncDeletion::where('entity', 'product_prices')->where('uuid', (string) $item->product_price_id)->exists());
        $this->assertTrue(SyncDeletion::where('entity', 'customer_prices')->where('uuid', (string) $customerPriceId)->exists());
        $this->assertSame('Jadwal perubahan dihapus.', $item->fresh()->cancel_note);

        // Setelah tanggalnya lewat, harga tetap yang lama.
        $this->travelTo(now()->addDays(3));
        $this->assertSame(16000, $gula->fresh()->currentPrice->sell_price);
        $this->assertSame(15000, $prices->priceAt($sari->id, $gula->id));
    }

    public function test_pull_sends_deleted_price_rows(): void
    {
        $gula = $this->product('GULA', 16000);
        $log = $this->bulk([$gula->id], '500', now()->addDay());
        $since = now()->subMinute()->format('Y-m-d H:i:s');
        $priceId = BulkPriceChangeItem::sole()->product_price_id;

        $this->cancelAll($log);

        $this->getJson('/sync/pull?since='.urlencode($since))
            ->assertOk()
            ->assertJsonFragment(['entity' => 'product_prices', 'uuid' => (string) $priceId]);
    }

    public function test_cancel_active_change_restores_customer_prices(): void
    {
        $gula = $this->product('GULA', 16000);
        $sari = Customer::factory()->create();
        $budi = Customer::factory()->create();
        $prices = app(CustomerPriceService::class);
        $prices->set($sari->id, $gula->id, 15000, effectiveFrom: now()->subDay());
        $prices->set($budi->id, $gula->id, 15500, effectiveFrom: now()->subDay());
        $log = $this->bulk([$gula->id]);

        $this->travel(1)->minutes();
        // Harga Budi diubah lagi setelah perubahan massal: tidak ikut dikembalikan.
        $prices->set($budi->id, $gula->id, 14000);
        $this->travel(1)->minutes();

        $this->cancelAll($log)->assertSessionHas('success', '1 barang dibatalkan.');

        $this->assertSame(15000, $prices->priceAt($sari->id, $gula->id));
        $this->assertSame(14000, $prices->priceAt($budi->id, $gula->id));
    }

    public function test_product_changed_again_is_skipped(): void
    {
        $gula = $this->product('GULA', 16000);
        $kopi = $this->product('KOPI', 2000);
        $log = $this->bulk([$gula->id, $kopi->id]);

        $this->travel(1)->minutes();
        app(ProductService::class)->addPrice($kopi->fresh(), 2700, null, 'Ubah manual');
        $this->travel(1)->minutes();

        $this->cancelAll($log)
            ->assertSessionHas('success', '1 barang dibatalkan. Dilewati: KOPI: Harga barang ini sudah diubah lagi setelah perubahan massal.');

        $this->assertSame(16000, $gula->fresh()->currentPrice->sell_price);
        $this->assertSame(2700, $kopi->fresh()->currentPrice->sell_price);

        $this->get("/products/bulk-price/logs/{$log->id}")
            ->assertInertia(fn (Assert $page) => $page
                ->where('log.status', 'partially_cancelled')
                ->where('log.status_label', 'Sebagian dibatalkan'));
    }

    public function test_nothing_to_cancel_shows_error(): void
    {
        $kopi = $this->product('KOPI', 2000);
        $log = $this->bulk([$kopi->id]);

        $this->travel(1)->minutes();
        app(ProductService::class)->addPrice($kopi->fresh(), 2700, null, 'Ubah manual');

        $this->cancelAll($log)
            ->assertSessionHas('error', 'Tidak ada barang yang dibatalkan. Dilewati: KOPI: Harga barang ini sudah diubah lagi setelah perubahan massal.');
    }

    public function test_cancel_one_item(): void
    {
        $gula = $this->product('GULA', 16000);
        $kopi = $this->product('KOPI', 2000);
        $log = $this->bulk([$gula->id, $kopi->id]);
        $this->travel(1)->minutes();

        $this->cancelItem($log, $kopi)->assertSessionHas('success', 'Perubahan harga KOPI dibatalkan.');

        $this->assertSame(2000, $kopi->fresh()->currentPrice->sell_price);
        $this->assertSame(16500, $gula->fresh()->currentPrice->sell_price);

        // Dua kali: ditolak.
        $this->cancelItem($log, $kopi)->assertSessionHas('error', 'Perubahan harga barang ini sudah dibatalkan.');
        $this->assertSame(3, $kopi->prices()->count());
    }

    public function test_all_items_cancelled_marks_log_cancelled(): void
    {
        $gula = $this->product('GULA', 16000);
        $log = $this->bulk([$gula->id]);
        $this->travel(1)->minutes();
        $this->cancelAll($log);

        $this->get('/products/bulk-price/logs')
            ->assertInertia(fn (Assert $page) => $page
                ->where('logs.data.0.status', 'cancelled')
                ->where('logs.data.0.status_label', 'Dibatalkan'));

        $this->get("/products/bulk-price/logs/{$log->id}")
            ->assertInertia(fn (Assert $page) => $page
                ->where('items.0.cancel_note', 'Dikembalikan ke harga sebelum perubahan.')
                ->where('items.0.cancel_blocker', 'Perubahan harga barang ini sudah dibatalkan.'));
    }

    public function test_item_from_other_log_is_not_found(): void
    {
        $gula = $this->product('GULA', 16000);
        $kopi = $this->product('KOPI', 2000);
        $first = $this->bulk([$gula->id]);
        $second = $this->bulk([$kopi->id]);
        $item = BulkPriceChangeItem::where('bulk_price_change_id', $second->id)->sole();

        $this->post("/products/bulk-price/logs/{$first->id}/items/{$item->id}/cancel")->assertNotFound();
    }

    public function test_show_page_marks_cancellable_items(): void
    {
        $gula = $this->product('GULA', 16000);
        $log = $this->bulk([$gula->id]);

        $this->get("/products/bulk-price/logs/{$log->id}")
            ->assertInertia(fn (Assert $page) => $page
                ->where('items.0.cancel_blocker', null)
                ->where('items.0.cancelled_at', null));
    }
}
