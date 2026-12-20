<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

// Tugas 54: daftar satuan ikut dikirim /sync/pull untuk form offline.
class SyncSettingsTest extends TestCase
{
    use RefreshDatabase;

    public function test_pull_sends_shop_units(): void
    {
        $this->actingAs(User::factory()->create())
            ->getJson('/sync/pull')
            ->assertOk()
            ->assertJsonPath('settings.units', config('shop.units'))
            ->assertJsonPath('settings.decimal_units', config('shop.decimal_units'));
    }
}
