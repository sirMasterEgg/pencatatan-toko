<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

// Tugas 52: aplikasi bisa dipasang di layar utama HP. Sejak tugas 82 tanpa mode offline dan service worker.
class PwaTest extends TestCase
{
    use RefreshDatabase;

    public function test_pages_link_the_manifest(): void
    {
        $this->get('/login')
            ->assertSee('<link rel="manifest" href="/manifest.webmanifest">', false)
            ->assertSee('<meta name="theme-color" content="#ffffff">', false);

        $this->actingAs(User::factory()->create())
            ->get('/transactions/bulk')
            ->assertSee('<link rel="manifest" href="/manifest.webmanifest">', false);
    }

    public function test_icons_exist(): void
    {
        foreach (['icon-192.png', 'icon-512.png', 'icon-maskable-512.png'] as $icon) {
            $this->assertFileExists(public_path("icons/{$icon}"));
        }
    }

    public function test_offline_page_and_service_worker_are_removed(): void
    {
        $this->actingAs(User::factory()->create())->get('/offline')->assertNotFound();

        $this->assertFileDoesNotExist(resource_path('offline.html'));
        $this->assertFileDoesNotExist(resource_path('js/pages/offline.tsx'));
        $this->assertStringNotContainsString('vite-plugin-pwa', (string) file_get_contents(base_path('package.json')));
    }
}
