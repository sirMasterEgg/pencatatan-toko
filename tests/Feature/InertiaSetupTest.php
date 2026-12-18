<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 43: Inertia + React. Sejak tugas 59 semua halaman React; tes halaman Blade campuran dihapus.
class InertiaSetupTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_page_is_rendered_by_inertia_root_view(): void
    {
        $this->get('/login')
            ->assertOk()
            ->assertSee('<div id="app"></div>', false)
            ->assertSee('data-page="app"', false)
            ->assertInertia(fn (Assert $page) => $page
                ->component('auth/login')
                ->where('appName', 'Catatan Toko')
                ->where('auth.user', null)
                ->where('flash.success', null)
                ->where('flash.error', null));
    }

    public function test_shared_props_contain_logged_in_user_and_flash(): void
    {
        $user = User::factory()->create(['name' => 'Pemilik']);

        // Halaman tamu dibuka dengan sesi berisi pesan sukses: pesan ikut dikirim ke React.
        $this->withSession(['success' => 'Tersimpan.'])
            ->get('/login')
            ->assertInertia(fn (Assert $page) => $page->where('flash.success', 'Tersimpan.'));

        $this->actingAs($user)
            ->get('/login')
            ->assertRedirect('/');
    }

    public function test_login_validation_error_is_shared_with_react(): void
    {
        $this->from('/login')
            ->post('/login', ['email' => 'bukan-email', 'password' => ''])
            ->assertRedirect('/login')
            ->assertSessionHasErrors(['email', 'password']);
    }
}
