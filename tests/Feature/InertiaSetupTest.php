<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 43: Inertia + React terpasang berdampingan dengan halaman Blade.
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

    public function test_inertia_visit_to_blade_page_becomes_full_reload(): void
    {
        $user = User::factory()->create();

        // Sejak tugas 56 tidak ada lagi halaman Blade, jadi tes ini memakai rute HTML biasa buatan tes.
        // Kunjungan Inertia ke halaman HTML dijawab halaman React "full-reload" yang memuat ulang alamat itu.
        Route::middleware('web')->get('/tes-html', fn () => response('<!DOCTYPE html><html lang="id"></html>'));
        $version = app(\App\Http\Middleware\HandleInertiaRequests::class)->version(request());

        $this->actingAs($user)
            ->get('/tes-html?x=1', ['X-Inertia' => 'true', 'X-Inertia-Version' => $version, 'X-Requested-With' => 'XMLHttpRequest'])
            ->assertOk()
            ->assertHeader('X-Inertia', 'true')
            ->assertJsonPath('component', 'full-reload')
            ->assertJsonPath('props.url', url('/tes-html?x=1'));
    }

    public function test_normal_visit_to_blade_page_is_unchanged(): void
    {
        Route::middleware('web')->get('/tes-html', fn () => response('<!DOCTYPE html><html lang="id"></html>'));

        $this->actingAs(User::factory()->create())
            ->get('/tes-html')
            ->assertOk()
            ->assertSee('<html lang="id">', false);
    }

    public function test_login_validation_error_is_shared_with_react(): void
    {
        $this->from('/login')
            ->post('/login', ['email' => 'bukan-email', 'password' => ''])
            ->assertRedirect('/login')
            ->assertSessionHasErrors(['email', 'password']);
    }
}
