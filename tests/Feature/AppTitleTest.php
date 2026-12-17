<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AppTitleTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // Meniru server yang APP_NAME di .env-nya diisi nama folder proyek.
        config(['app.name' => 'pencatatan-toko']);
    }

    public function test_navbar_shows_catatan_toko_regardless_of_app_name(): void
    {
        $this->actingAs(User::factory()->create())
            ->get('/')
            ->assertOk()
            ->assertSee('<a class="navbar-brand" href="'.url('/').'">Catatan Toko</a>', false)
            ->assertDontSee('pencatatan-toko');
    }

    public function test_browser_tab_title_uses_catatan_toko(): void
    {
        $this->get('/login')
            ->assertOk()
            ->assertSee('<title>Masuk - Catatan Toko</title>', false)
            ->assertDontSee('pencatatan-toko');
    }

    public function test_page_title_keeps_page_name_in_front(): void
    {
        $this->actingAs(User::factory()->create())
            ->get('/products')
            ->assertOk()
            ->assertSee('<title>Barang - Catatan Toko</title>', false);
    }

    public function test_app_name_default_is_catatan_toko(): void
    {
        $this->assertSame('Catatan Toko', config('shop.name'));
    }
}
