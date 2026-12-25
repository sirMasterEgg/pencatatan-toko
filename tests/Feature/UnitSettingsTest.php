<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\ProductCompletion;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Halaman Pengaturan: daftar satuan barang.
class UnitSettingsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    public function test_guest_cannot_open_or_change_settings(): void
    {
        auth()->logout();

        $this->get('/settings')->assertRedirect('/login');
        $this->post('/settings/units', ['name' => 'botol'])->assertRedirect('/login');
        $this->assertFalse(Unit::query()->where('name', 'botol')->exists());
    }

    public function test_page_lists_units_with_product_count(): void
    {
        Product::factory()->count(2)->create(['unit' => 'sak']);

        $this->get('/settings')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('settings')
            ->has('units', 5)
            ->where('units.0.name', 'pcs')
            ->where('units.0.product_count', 0)
            ->where('units.3.name', 'kg')
            ->where('units.3.allows_decimal', true)
            ->where('units.4.name', 'sak')
            ->where('units.4.product_count', 2)
            ->where('shop.units', ['pcs', 'dus', 'pak', 'kg', 'sak'])
            ->where('shop.decimal_units', ['kg']));
    }

    public function test_added_unit_can_be_used_for_products(): void
    {
        $product = ['name' => 'Kecap', 'unit' => 'botol', 'sell_price' => 1000];
        $this->post('/products', $product)->assertSessionHasErrors('unit');

        $this->post('/settings/units', ['name' => ' Botol '])->assertRedirect('/settings')->assertSessionHas('success');

        $this->post('/products', $product)->assertSessionDoesntHaveErrors();
        $this->assertSame('botol', Product::query()->firstOrFail()->unit);
    }

    public function test_unit_name_is_validated(): void
    {
        foreach (['', 'PCS', str_repeat('a', 21)] as $name) {
            $this->post('/settings/units', ['name' => $name])->assertSessionHasErrors('name');
        }

        $this->assertSame(5, Unit::query()->count());
    }

    public function test_decimal_can_be_turned_on_and_off(): void
    {
        $unit = Unit::query()->where('name', 'sak')->firstOrFail();

        $this->put("/settings/units/{$unit->id}", ['allows_decimal' => true])->assertRedirect('/settings');
        $this->assertSame(['kg', 'sak'], Unit::decimalNames());

        $this->put("/settings/units/{$unit->id}", ['allows_decimal' => false]);
        $this->assertSame(['kg'], Unit::decimalNames());
    }

    public function test_color_can_be_set_and_cleared(): void
    {
        $this->assertSame(['dus' => '#9333ea', 'pak' => '#db2777', 'kg' => '#ea580c', 'sak' => '#2563eb'], Unit::colors());
        $kg = Unit::query()->where('name', 'kg')->firstOrFail();

        $this->put("/settings/units/{$kg->id}", ['color' => '#0d9488'])->assertRedirect('/settings')->assertSessionHas('success');
        $this->get('/settings')->assertInertia(fn (Assert $page) => $page
            ->where('units.3.color', '#0d9488')
            ->where('units.3.allows_decimal', true)
            ->where('shop.unit_colors.kg', '#0d9488'));

        $this->put("/settings/units/{$kg->id}", ['color' => null])->assertSessionDoesntHaveErrors();
        $this->assertArrayNotHasKey('kg', Unit::colors());
    }

    public function test_new_unit_can_have_a_color(): void
    {
        $this->post('/settings/units', ['name' => 'botol', 'color' => '#dc2626'])->assertSessionDoesntHaveErrors();

        $this->assertSame('#dc2626', Unit::colors()['botol']);
    }

    public function test_color_is_validated(): void
    {
        $kg = Unit::query()->where('name', 'kg')->firstOrFail();

        foreach (['red', '#fff', '#12345g', '#123456;x'] as $color) {
            $this->put("/settings/units/{$kg->id}", ['color' => $color])->assertSessionHasErrors('color');
            $this->post('/settings/units', ['name' => 'botol', 'color' => $color])->assertSessionHasErrors('color');
        }
        $this->put("/settings/units/{$kg->id}", [])->assertSessionHasErrors('allows_decimal');

        $this->assertSame('#ea580c', $kg->refresh()->color);
    }

    public function test_only_unused_unit_can_be_deleted(): void
    {
        Product::factory()->create(['unit' => 'sak']);
        $sak = Unit::query()->where('name', 'sak')->firstOrFail();
        $pak = Unit::query()->where('name', 'pak')->firstOrFail();

        $this->delete("/settings/units/{$sak->id}")->assertRedirect('/settings')->assertSessionHas('error');
        $this->delete("/settings/units/{$pak->id}")->assertRedirect('/settings')->assertSessionHas('success');

        $this->assertSame(['pcs', 'dus', 'kg', 'sak'], Unit::names());
    }

    public function test_last_unit_cannot_be_deleted(): void
    {
        Unit::query()->where('name', '!=', 'pcs')->delete();

        $this->delete('/settings/units/'.Unit::query()->firstOrFail()->id)->assertSessionHas('error');

        $this->assertSame(['pcs'], Unit::names());
    }

    public function test_completion_draft_with_deleted_unit_falls_back_to_product_unit(): void
    {
        $product = Product::factory()->create(['unit' => 'pcs']);
        ProductCompletion::query()->create(['product_id' => $product->id, 'draft' => ['name' => 'A', 'unit' => 'pak']]);
        Unit::query()->where('name', 'pak')->delete();

        $this->get("/products/complete?product={$product->id}")
            ->assertInertia(fn (Assert $page) => $page->where('product.form.unit', 'pcs'));
    }

    public function test_migration_keeps_old_units_that_are_still_used(): void
    {
        Product::factory()->create(['unit' => 'liter']);
        Product::factory()->create(['unit' => 'rol']);
        $migration = require database_path('migrations/2026_12_25_000002_create_units_table.php');
        $migration->down();

        $migration->up();

        $this->assertSame(['pcs', 'dus', 'pak', 'kg', 'sak', 'liter', 'rol'], Unit::names());
        $this->assertSame(['kg', 'liter'], Unit::decimalNames());
        $this->assertSame(7, DB::table('units')->count());
    }
}
