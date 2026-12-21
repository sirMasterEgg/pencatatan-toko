<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Product;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

/** Semua rute selain login wajib login, dan percobaan masuk dibatasi. */
class AccessAndLoginTest extends TestCase
{
    use RefreshDatabase;

    public function test_every_app_route_except_login_requires_login(): void
    {
        $checked = 0;

        foreach (Route::getRoutes() as $route) {
            $name = (string) $route->getName();

            if (! str_starts_with($route->getActionName(), 'App\\')) {
                continue;
            }

            if (in_array($name, ['login', 'login.store'], true)) {
                continue;
            }

            $this->assertContains('auth', $route->gatherMiddleware(), "Rute {$route->uri()} tanpa middleware auth");
            $checked++;
        }

        $this->assertGreaterThan(35, $checked);
    }

    public function test_guest_requests_are_redirected_and_change_nothing(): void
    {
        $customer = Customer::factory()->create();

        $this->delete("/customers/{$customer->id}")->assertRedirect('/login');
        $this->post('/products', ['name' => 'GULA', 'unit' => 'kg', 'sell_price' => '1'])->assertRedirect('/login');
        $this->post('/transactions/bulk', ['complete' => true, 'notas' => []])->assertRedirect('/login');
        $this->delete('/transactions/bulk/draft')->assertRedirect('/login');

        $this->assertModelExists($customer);
        $this->assertSame(0, Product::count());
        $this->assertSame(0, Transaction::count());
    }

    public function test_login_is_blocked_after_five_attempts_in_a_minute(): void
    {
        $user = User::factory()->create(['password' => 'benar-123']);

        for ($i = 0; $i < 5; $i++) {
            $this->post('/login', ['email' => $user->email, 'password' => 'salah'])->assertSessionHasErrors('email');
        }

        $this->post('/login', ['email' => $user->email, 'password' => 'benar-123'])->assertTooManyRequests();
        $this->assertGuest();

        $this->travel(61)->seconds();
        $this->post('/login', ['email' => $user->email, 'password' => 'benar-123'])->assertRedirect('/');
        $this->assertAuthenticated();
    }

    public function test_login_returns_to_the_page_that_was_requested(): void
    {
        $user = User::factory()->create(['password' => 'benar-123']);

        $this->get('/reports/daily?date=2026-12-01')->assertRedirect('/login');
        $this->post('/login', ['email' => $user->email, 'password' => 'benar-123'])
            ->assertRedirect('/reports/daily?date=2026-12-01');
    }
}
