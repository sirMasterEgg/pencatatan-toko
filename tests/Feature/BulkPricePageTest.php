<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 47: ubah harga massal sebagai halaman React.
class BulkPricePageTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    public function test_input_from_preview_can_be_sent_to_store_as_is(): void
    {
        $gula = Product::factory()->create(['name' => 'GULA']);
        ProductPrice::factory()->for($gula)->create(['sell_price' => 18000, 'cost_price' => null, 'effective_from' => now()->subDay()]);

        $input = $this->post('/products/bulk-price/preview', [
            'groups' => [[
                'product_ids' => [(string) $gula->id],
                'direction' => 'down',
                'sell_amount' => '2.000',
                'cost_amount' => '',
            ]],
            'effective_from' => now()->format('Y-m-d\TH:i'),
            'include_customer_prices' => false,
        ])->assertOk()->inertiaProps('input');

        $this->assertSame('', $input['groups'][0]['cost_amount']);
        $this->assertSame([$gula->id], $input['groups'][0]['product_ids']);
        $this->assertFalse($input['include_customer_prices']);

        // Halaman pratinjau mengirim ulang "input" persis seperti yang diterimanya.
        $this->post('/products/bulk-price', $input)
            ->assertRedirect('/products')
            ->assertSessionHas('success', 'Harga 1 barang berhasil diubah.');

        $this->assertSame(16000, $gula->fresh()->currentPrice->sell_price);
    }

    public function test_create_page_sends_current_time_for_effective_from(): void
    {
        $this->travelTo(now()->setTime(9, 30));

        $this->get('/products/bulk-price')->assertInertia(fn (Assert $page) => $page
            ->where('now', now()->format('Y-m-d\TH:i'))
            ->where('q', ''));
    }

    public function test_preview_shows_future_effective_date(): void
    {
        $gula = Product::factory()->create(['name' => 'GULA']);
        ProductPrice::factory()->for($gula)->create(['sell_price' => 18000, 'effective_from' => now()->subDay()]);
        $future = now()->addDays(2)->setTime(8, 0);

        $this->post('/products/bulk-price/preview', [
            'groups' => [['product_ids' => [$gula->id], 'direction' => 'up', 'sell_amount' => '500']],
            'effective_from' => $future->format('Y-m-d\TH:i'),
        ])->assertInertia(fn (Assert $page) => $page->where('effectiveFrom', $future->format('d/m/Y H:i')));
    }

    public function test_old_blade_views_are_removed(): void
    {
        $this->assertDirectoryDoesNotExist(resource_path('views/products'));
    }
}
