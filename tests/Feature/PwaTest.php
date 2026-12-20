<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 52: PWA dan halaman offline.
class PwaTest extends TestCase
{
    use RefreshDatabase;

    public function test_offline_page_is_a_react_page_behind_login(): void
    {
        $this->get('/offline')->assertRedirect('/login');

        $this->actingAs(User::factory()->create())
            ->get('/offline')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('offline')->where('appName', 'Catatan Toko'));
    }

    public function test_pages_link_the_manifest(): void
    {
        $this->get('/login')
            ->assertSee('<link rel="manifest" href="/manifest.webmanifest">', false)
            ->assertSee('<meta name="theme-color" content="#f8fafc">', false);

        $this->actingAs(User::factory()->create())
            ->get('/transactions/bulk')
            ->assertSee('<link rel="manifest" href="/manifest.webmanifest">', false);
    }

    public function test_icons_and_offline_shell_exist(): void
    {
        foreach (['icon-192.png', 'icon-512.png', 'icon-maskable-512.png'] as $icon) {
            $this->assertFileExists(public_path("icons/{$icon}"));
        }

        $shell = file_get_contents(resource_path('offline.html'));
        $this->assertStringContainsString('"component":"offline"', $shell);
        $this->assertStringContainsString('<div id="app"></div>', $shell);
    }
}
