<?php

namespace Tests\Feature;

use App\Enums\ProductStatus;
use App\Models\Customer;
use App\Models\CustomerPrice;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\User;
use App\Services\CustomerPriceService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class BulkPriceTest extends TestCase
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
     * Isian form dengan satu kelompok (tugas 77). Kunci di $extra yang milik kelompok masuk ke groups[0].
     */
    private function form(array $productIds, array $extra = []): array
    {
        $group = ['product_ids' => $productIds, 'direction' => 'up', 'sell_amount' => '500', 'cost_amount' => ''];
        $shared = ['effective_from' => now()->format('Y-m-d\TH:i'), 'include_customer_prices' => '1'];

        foreach ($extra as $key => $value) {
            if (array_key_exists($key, $group)) {
                $group[$key] = $value;
            } else {
                $shared[$key] = $value;
            }
        }

        return ['groups' => [$group]] + $shared;
    }

    // --- Halaman pilih barang

    public function test_create_page_lists_products_with_price(): void
    {
        $this->product('GULA', 18000);
        Product::factory()->create(['name' => 'TANPA HARGA']);
        $this->product('LAMA', 1000)->update(['status' => ProductStatus::Inactive]);

        // Halaman React (sejak tugas 47): hanya barang aktif yang punya harga.
        $this->get('/products/bulk-price')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('products/bulk-price')
                ->has('products', 1)
                ->where('products.0.name', 'GULA')
                ->where('products.0.sell_price', 18000));
    }

    public function test_create_page_loads_all_products_and_prefills_search(): void
    {
        $this->product('GULA PASIR', 18000);
        $this->product('KOPI', 2000);

        // Sejak tugas 31, pencarian menyaring di browser. ?q= hanya mengisi kolom cari.
        $this->get('/products/bulk-price?q=gula')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('products', 2)
                ->where('products.0.name', 'GULA PASIR')
                ->where('products.1.name', 'KOPI')
                ->where('q', 'gula'));
    }

    public function test_create_page_has_filter_text_selected_count_and_only_selected_switch(): void
    {
        $gula = $this->product('GULA PASIR', 18000);
        $gula->update(['code' => 'GP-01']);

        // Penanda jumlah terpilih, saklar "Tampilkan hanya yang dipilih", dan pesan "Tidak ada barang yang cocok."
        // ada di pages/products/bulk-price.tsx (diperiksa di tes e2e harga-massal-centang.spec.js).
        $this->get('/products/bulk-price')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('products.0.filter_text', 'gula pasir gp-01'));
    }

    public function test_create_page_without_priced_products_shows_message(): void
    {
        Product::factory()->create(['name' => 'TANPA HARGA']);

        $this->get('/products/bulk-price')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('products', 0));
    }

    public function test_checked_products_survive_validation_error(): void
    {
        $gula = $this->product('GULA PASIR', 18000);
        $kopi = $this->product('KOPI', 2000);

        // Centang disimpan di React dan tidak hilang saat galat validasi (diperiksa di tes e2e harga-massal.spec.js).
        $this->from('/products/bulk-price?q=kopi')
            ->post('/products/bulk-price/preview', $this->form([$gula->id, $kopi->id], ['sell_amount' => '']))
            ->assertRedirect('/products/bulk-price?q=kopi')
            ->assertSessionHasErrors('groups.0.sell_amount');
    }

    public function test_product_list_has_bulk_price_button(): void
    {
        // Tombol "Ubah harga massal" ada di resources/js/pages/products/index.tsx (diperiksa di tes e2e).
        $this->get('/products')->assertOk()->assertInertia(fn (Assert $page) => $page->component('products/index'));
    }

    // --- Pratinjau

    public function test_preview_shows_old_and_new_prices_without_saving(): void
    {
        $gula = $this->product('GULA', 18000, 15000);
        $kopi = $this->product('KOPI', 2000);

        $this->post('/products/bulk-price/preview', $this->form([$gula->id, $kopi->id], ['sell_amount' => '1.500', 'cost_amount' => '1.000']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('products/bulk-price-preview')
                ->where('groups.0.sell_change', 1500)
                ->where('groups.0.cost_change', 1000)
                ->where('groups.0.count', 2)
                ->has('rows', 2)
                ->where('rows.0.group', 1)
                ->where('rows.0.name', 'GULA')
                ->where('rows.0.new_sell', 19500)
                ->where('rows.0.new_cost', 16000)
                ->where('rows.1.name', 'KOPI')
                ->where('rows.1.new_sell', 3500)
                ->where('rows.1.old_cost', null)
                ->where('input.groups.0.product_ids', [$gula->id, $kopi->id])
                ->where('input.groups.0.sell_amount', '1500')
                ->where('input.include_customer_prices', true));

        $this->assertSame(2, ProductPrice::count());
    }

    public function test_preview_requires_products_and_amount(): void
    {
        $this->post('/products/bulk-price/preview', $this->form([], ['sell_amount' => '']))
            ->assertSessionHasErrors(['groups.0.product_ids', 'groups.0.sell_amount']);
    }

    public function test_preview_rejects_price_below_zero(): void
    {
        $gula = $this->product('GULA', 300);

        $this->post('/products/bulk-price/preview', $this->form([$gula->id], ['direction' => 'down']))
            ->assertSessionHasErrors(['product_ids' => 'Harga jual GULA akan menjadi di bawah Rp0.']);
    }

    // --- Simpan

    public function test_store_adds_new_price_rows_and_keeps_old_rows(): void
    {
        $gula = $this->product('GULA', 18000, 15000);
        $kopi = $this->product('KOPI', 2000, 1500);
        $teh = $this->product('TEH', 5000);

        $this->post('/products/bulk-price', $this->form([$gula->id, $kopi->id]))
            ->assertRedirect('/products')
            ->assertSessionHas('success', 'Harga 2 barang berhasil diubah.');

        $this->assertSame(18500, $gula->fresh()->currentPrice->sell_price);
        $this->assertSame(15000, $gula->fresh()->currentPrice->cost_price);
        $this->assertSame(2500, $kopi->fresh()->currentPrice->sell_price);
        $this->assertSame(5000, $teh->fresh()->currentPrice->sell_price);
        $this->assertSame(2, $gula->prices()->count());
        $this->assertSame('Perubahan harga massal +Rp500', $gula->fresh()->currentPrice->note);
    }

    public function test_store_decrease_with_cost_change(): void
    {
        $gula = $this->product('GULA', 18000, 15000);

        $this->post('/products/bulk-price', $this->form([$gula->id], ['direction' => 'down', 'sell_amount' => '1.000', 'cost_amount' => '500']));

        $price = $gula->fresh()->currentPrice;
        $this->assertSame(17000, $price->sell_price);
        $this->assertSame(14500, $price->cost_price);
        $this->assertSame('Perubahan harga massal -Rp1.000', $price->note);
    }

    public function test_store_keeps_empty_cost_price_empty(): void
    {
        $gula = $this->product('GULA', 18000);

        $this->post('/products/bulk-price', $this->form([$gula->id], ['cost_amount' => '500']));

        $this->assertNull($gula->fresh()->currentPrice->cost_price);
    }

    public function test_store_changes_customer_prices_when_checked(): void
    {
        $gula = $this->product('GULA', 18000);
        $sari = Customer::factory()->create();
        $prices = app(CustomerPriceService::class);
        $prices->set($sari->id, $gula->id, 17000, effectiveFrom: now()->subDay());

        $this->post('/products/bulk-price', $this->form([$gula->id]));

        $this->assertSame(17500, $prices->priceAt($sari->id, $gula->id));
    }

    public function test_store_leaves_customer_prices_when_unchecked(): void
    {
        $gula = $this->product('GULA', 18000);
        $sari = Customer::factory()->create();
        $prices = app(CustomerPriceService::class);
        $prices->set($sari->id, $gula->id, 17000, effectiveFrom: now()->subDay());

        $this->post('/products/bulk-price', $this->form([$gula->id], ['include_customer_prices' => '0']));

        $this->assertSame(17000, $prices->priceAt($sari->id, $gula->id));
        $this->assertSame(1, CustomerPrice::count());
    }

    public function test_store_does_not_revive_stopped_customer_price(): void
    {
        $gula = $this->product('GULA', 18000);
        $sari = Customer::factory()->create();
        $prices = app(CustomerPriceService::class);
        $prices->set($sari->id, $gula->id, 17000, effectiveFrom: now()->subDay());
        $prices->stop($sari->id, $gula->id);

        $this->post('/products/bulk-price', $this->form([$gula->id]));

        $this->assertNull($prices->priceAt($sari->id, $gula->id));
    }

    public function test_future_change_is_scheduled(): void
    {
        $gula = $this->product('GULA', 18000);
        $date = now()->addDays(3)->setTime(8, 0);

        $this->post('/products/bulk-price', $this->form([$gula->id], ['effective_from' => $date->format('Y-m-d\TH:i')]))
            ->assertSessionHas('success', 'Harga 1 barang akan berubah mulai '.$date->format('d/m/Y H:i').'.');

        $this->assertSame(18000, $gula->fresh()->currentPrice->sell_price);
        $this->travelTo($date->copy()->addMinute());
        $this->assertSame(18500, $gula->fresh()->currentPrice->sell_price);
    }

    public function test_past_date_is_treated_as_now(): void
    {
        $gula = $this->product('GULA', 18000);

        $this->post('/products/bulk-price', $this->form([$gula->id], ['effective_from' => now()->subYear()->format('Y-m-d\TH:i')]));

        $latest = $gula->prices()->latest('id')->first();
        $this->assertTrue($latest->effective_from->greaterThan(now()->subMinute()));
        $this->assertSame(18500, $gula->fresh()->currentPrice->sell_price);
    }

    public function test_store_with_invalid_result_saves_nothing(): void
    {
        $gula = $this->product('GULA', 18000);
        $murah = $this->product('MURAH', 200);

        $this->post('/products/bulk-price', $this->form([$gula->id, $murah->id], ['direction' => 'down']))
            ->assertSessionHasErrors('product_ids');

        $this->assertSame(2, ProductPrice::count());
    }

    // --- Harga jual boleh kosong (tugas 76)

    public function test_both_amounts_empty_is_rejected(): void
    {
        $gula = $this->product('GULA', 18000, 15000);

        $this->post('/products/bulk-price/preview', $this->form([$gula->id], ['sell_amount' => '', 'cost_amount' => '']))
            ->assertSessionHasErrors(['groups.0.sell_amount' => 'Isi perubahan harga jual atau perubahan harga modal.']);
    }

    public function test_preview_with_only_cost_change(): void
    {
        $gula = $this->product('GULA', 18000, 15000);
        $kopi = $this->product('KOPI', 2000);

        $this->post('/products/bulk-price/preview', $this->form([$gula->id, $kopi->id], ['sell_amount' => '', 'cost_amount' => '1.000']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('groups.0.sell_change', null)
                ->where('groups.0.cost_change', 1000)
                // KOPI belum punya harga modal, jadi tidak ada yang berubah dan dilewati.
                ->has('rows', 1)
                ->where('rows.0.name', 'GULA')
                ->where('rows.0.new_sell', 18000)
                ->where('rows.0.new_cost', 16000)
                ->where('input.groups.0.sell_amount', ''));
    }

    public function test_store_with_only_cost_change_keeps_sell_and_customer_prices(): void
    {
        $gula = $this->product('GULA', 18000, 15000);
        $sari = Customer::factory()->create();
        $prices = app(CustomerPriceService::class);
        $prices->set($sari->id, $gula->id, 17000, effectiveFrom: now()->subDay());

        $this->post('/products/bulk-price', $this->form([$gula->id], ['sell_amount' => '', 'cost_amount' => '500']))
            ->assertSessionHas('success', 'Harga 1 barang berhasil diubah.');

        $price = $gula->fresh()->currentPrice;
        $this->assertSame(18000, $price->sell_price);
        $this->assertSame(15500, $price->cost_price);
        $this->assertSame('Perubahan harga massal modal +Rp500', $price->note);
        $this->assertSame(17000, $prices->priceAt($sari->id, $gula->id));
        $this->assertSame(1, CustomerPrice::count());
    }

    public function test_only_cost_change_without_cost_price_changes_nothing(): void
    {
        $kopi = $this->product('KOPI', 2000);

        $this->post('/products/bulk-price', $this->form([$kopi->id], ['sell_amount' => '', 'cost_amount' => '500']))
            ->assertSessionHasErrors(['product_ids' => 'Tidak ada harga barang terpilih yang berubah.']);

        $this->assertSame(1, ProductPrice::count());
    }

    // --- Kelompok (tugas 77)

    private function group(array $productIds, string $sell, string $cost = '', string $direction = 'up'): array
    {
        return ['product_ids' => $productIds, 'direction' => $direction, 'sell_amount' => $sell, 'cost_amount' => $cost];
    }

    public function test_create_page_sends_max_groups(): void
    {
        $this->get('/products/bulk-price')->assertInertia(fn (Assert $page) => $page->where('maxGroups', 10));
    }

    public function test_preview_with_two_groups(): void
    {
        $minyak = $this->product('MINYAK', 18000);
        $gula = $this->product('GULA', 16000, 14000);

        $this->post('/products/bulk-price/preview', [
            'groups' => [$this->group([$minyak->id], '1.000'), $this->group([$gula->id], '', '200', 'down')],
            'effective_from' => now()->format('Y-m-d\TH:i'),
            'include_customer_prices' => '1',
        ])
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('groups', 2)
                ->where('groups.0.sell_change', 1000)
                ->where('groups.1.sell_change', null)
                ->where('groups.1.cost_change', -200)
                ->has('rows', 2)
                ->where('rows.0.group', 1)
                ->where('rows.0.new_sell', 19000)
                ->where('rows.1.group', 2)
                ->where('rows.1.new_sell', 16000)
                ->where('rows.1.new_cost', 13800)
                ->has('input.groups', 2));

        $this->assertSame(2, ProductPrice::count());
    }

    public function test_store_with_two_groups(): void
    {
        $minyak = $this->product('MINYAK', 18000);
        $gula = $this->product('GULA', 16000, 14000);

        $this->post('/products/bulk-price', [
            'groups' => [$this->group([$minyak->id], '1.000'), $this->group([$gula->id], '', '200', 'down')],
            'effective_from' => now()->format('Y-m-d\TH:i'),
            'include_customer_prices' => '1',
        ])->assertSessionHas('success', 'Harga 2 barang berhasil diubah.');

        $this->assertSame(19000, $minyak->fresh()->currentPrice->sell_price);
        $this->assertSame('Perubahan harga massal +Rp1.000', $minyak->fresh()->currentPrice->note);
        $this->assertSame(13800, $gula->fresh()->currentPrice->cost_price);
        $this->assertSame('Perubahan harga massal modal -Rp200', $gula->fresh()->currentPrice->note);
    }

    public function test_product_in_two_groups_is_rejected(): void
    {
        $gula = $this->product('GULA', 16000);

        $this->post('/products/bulk-price', [
            'groups' => [$this->group([$gula->id], '500'), $this->group([$gula->id], '1.000')],
            'effective_from' => now()->format('Y-m-d\TH:i'),
        ])->assertSessionHasErrors(['product_ids' => 'GULA dipilih di lebih dari satu kelompok.']);

        $this->assertSame(1, ProductPrice::count());
    }

    public function test_each_group_needs_products_and_amount(): void
    {
        $gula = $this->product('GULA', 16000);

        $this->post('/products/bulk-price/preview', [
            'groups' => [$this->group([$gula->id], '500'), $this->group([], '')],
            'effective_from' => now()->format('Y-m-d\TH:i'),
        ])->assertSessionHasErrors(['groups.1.product_ids', 'groups.1.sell_amount'])
            ->assertSessionDoesntHaveErrors(['groups.0.product_ids', 'groups.0.sell_amount']);
    }

    public function test_more_than_ten_groups_is_rejected(): void
    {
        $gula = $this->product('GULA', 16000);

        $this->post('/products/bulk-price/preview', [
            'groups' => array_fill(0, 11, $this->group([$gula->id], '500')),
            'effective_from' => now()->format('Y-m-d\TH:i'),
        ])->assertSessionHasErrors(['groups' => 'Paling banyak 10 kelompok.']);
    }

    public function test_one_invalid_group_saves_nothing(): void
    {
        $gula = $this->product('GULA', 16000);
        $murah = $this->product('MURAH', 200);

        $this->post('/products/bulk-price', [
            'groups' => [$this->group([$gula->id], '500'), $this->group([$murah->id], '500', '', 'down')],
            'effective_from' => now()->format('Y-m-d\TH:i'),
        ])->assertSessionHasErrors(['product_ids' => 'Harga jual MURAH akan menjadi di bawah Rp0.']);

        $this->assertSame(2, ProductPrice::count());
    }
}
