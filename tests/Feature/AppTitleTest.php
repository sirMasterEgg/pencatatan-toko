<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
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
            // Beranda React (sejak tugas 44): navbar menampilkan prop bersama appName.
            ->assertInertia(fn (Assert $page) => $page->where('appName', 'Catatan Toko'))
            ->assertDontSee('pencatatan-toko');
    }

    public function test_browser_tab_title_uses_catatan_toko(): void
    {
        $this->get('/login')
            ->assertOk()
            // Halaman React (sejak tugas 43): judul awal dan nama aplikasi dari config('shop.name').
            // "Masuk - " ditambahkan di browser lewat <Head title="Masuk" /> (diperiksa di tes e2e).
            ->assertSee('<title inertia>Catatan Toko</title>', false)
            ->assertSee('<meta name="application-name" content="Catatan Toko">', false)
            ->assertDontSee('pencatatan-toko');
    }

    public function test_page_title_keeps_page_name_in_front(): void
    {
        $this->actingAs(User::factory()->create())
            ->get('/products')
            ->assertOk()
            // Daftar barang React (sejak tugas 45). Judul "Barang - Catatan Toko" diperiksa di tes e2e.
            ->assertInertia(fn (Assert $page) => $page->component('products/index')->where('appName', 'Catatan Toko'));
    }

    public function test_app_name_default_is_catatan_toko(): void
    {
        $this->assertSame('Catatan Toko', config('shop.name'));
    }
}
