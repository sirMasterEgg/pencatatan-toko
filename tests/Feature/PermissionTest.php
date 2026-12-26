<?php

namespace Tests\Feature;

use App\Enums\Permission;
use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\Transaction;
use App\Models\User;
use App\Models\UserGroup;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

/** Hak akses per grup dan per orang, diperiksa di server. */
class PermissionTest extends TestCase
{
    use RefreshDatabase;

    private function product(int $sell = 10000, ?int $cost = 7000): Product
    {
        $product = Product::factory()->create(['name' => 'GULA', 'unit' => 'pcs']);
        ProductPrice::factory()->for($product)->create(['sell_price' => $sell, 'cost_price' => $cost, 'effective_from' => now()->subDay()]);

        return $product;
    }

    /** @param  array<string, bool>  $overrides */
    private function cashier(array $overrides = []): User
    {
        return User::factory()->inGroup('Kasir')->create(['permission_overrides' => $overrides ?: null]);
    }

    /** @param  array<string, mixed>  $item */
    private function payload(array $item, ?int $customerId = null): array
    {
        return [
            'uuid' => (string) Str::uuid(),
            'status' => 'confirmed',
            'payment_status' => 'unpaid',
            'customer' => $customerId ? ['id' => $customerId] : null,
            'items' => [['quantity' => '1', 'unit_price' => 10000, 'discount' => 0, 'price_mode' => 'this_only', ...$item]],
        ];
    }

    public function test_every_app_route_checks_a_permission(): void
    {
        $open = ['login', 'login.store', 'logout', 'dashboard', 'account', 'account.update', 'account.password'];

        foreach (Route::getRoutes() as $route) {
            if (! str_starts_with($route->getActionName(), 'App\\') || in_array($route->getName(), $open, true)) {
                continue;
            }

            $this->assertNotEmpty(
                array_filter($route->gatherMiddleware(), fn ($m) => is_string($m) && str_starts_with($m, 'can:')),
                "Rute {$route->uri()} tanpa hak akses",
            );
        }
    }

    public function test_default_groups_match_the_agreed_table(): void
    {
        $this->assertSame(['Pemilik', 'Admin', 'Kasir'], UserGroup::query()->orderBy('id')->pluck('name')->all());

        $admin = User::factory()->inGroup('Admin')->create();
        $this->assertSame(array_column(Permission::cases(), 'value'), $admin->permissionValues());
        $this->assertSame(
            ['transactions.record', 'transactions.prices', 'products.view', 'customers.manage'],
            $this->cashier()->permissionValues(),
        );
        $this->assertContains('users.manage', User::factory()->create()->permissionValues());
    }

    public function test_cashier_can_open_only_allowed_pages(): void
    {
        $product = $this->product();
        $customer = Customer::factory()->create();
        $this->actingAs($this->cashier());

        foreach (['/', '/account', '/transactions', '/transactions/create', '/products', "/products/{$product->id}", '/customers', "/customers/{$customer->id}", '/customers/create'] as $url) {
            $this->get($url)->assertOk();
        }

        foreach (['/reports/daily', '/transactions/bulk', '/products/create', "/products/{$product->id}/edit", '/products/bulk-price', '/products/bulk-price/logs', '/products/export', '/products/import', '/products/complete', '/settings', '/users', '/users/create', '/groups'] as $url) {
            $this->get($url)->assertForbidden();
        }

        $this->delete("/customers/{$customer->id}")->assertForbidden();
        $this->assertModelExists($customer);
    }

    public function test_admin_can_open_everything_except_user_management(): void
    {
        $this->actingAs(User::factory()->inGroup('Admin')->create());

        foreach (['/reports/daily', '/transactions/bulk', '/products/create', '/products/bulk-price', '/products/export', '/settings'] as $url) {
            $this->get($url)->assertOk();
        }

        $this->get('/users')->assertForbidden();
        $this->get('/groups')->assertForbidden();
        $this->post('/users', ['name' => 'X', 'username' => 'xxx', 'password' => 'rahasia-1', 'user_group_id' => UserGroup::owner()->id])->assertForbidden();
    }

    public function test_forbidden_page_is_an_app_page_with_the_menu(): void
    {
        $this->actingAs($this->cashier())->get('/reports/daily')->assertForbidden()
            ->assertInertia(fn (Assert $page) => $page->component('errors/forbidden')
                ->where('auth.permissions', ['transactions.record', 'transactions.prices', 'products.view', 'customers.manage']));
    }

    public function test_user_without_group_has_no_access(): void
    {
        $this->actingAs(User::factory()->create(['user_group_id' => null]));

        $this->get('/')->assertOk();
        $this->get('/transactions')->assertForbidden();
        $this->get('/users')->assertForbidden();
    }

    public function test_personal_permissions_win_over_the_group(): void
    {
        $this->actingAs($this->cashier(['reports.view' => true, 'customers.manage' => false]));

        $this->get('/reports/daily')->assertOk();
        $this->get('/customers')->assertForbidden();
    }

    public function test_permission_needs_its_prerequisite(): void
    {
        $user = $this->cashier(['products.view' => false, 'products.manage' => true]);

        $this->assertFalse($user->hasPermission(Permission::ManageProducts));
        $this->actingAs($user)->get('/products/create')->assertForbidden();
    }

    public function test_cost_price_is_never_sent_to_a_cashier(): void
    {
        $product = $this->product(cost: 7123);
        $product->update(['include_handling_cost' => true, 'handling_cost_override' => 456]);

        $this->actingAs($this->cashier())->get("/products/{$product->id}")->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('product.sell_price', 10000)
                ->where('product.cost_price', null)
                ->where('product.cost_with_handling', null)
                ->where('product.handling_cost', 0)
                ->where('prices.0.cost_price', null))
            ->assertDontSee('7123');
    }

    public function test_product_manager_without_cost_access_cannot_change_or_erase_cost(): void
    {
        $product = $this->product(cost: 7000);
        $product->update(['include_handling_cost' => true, 'handling_cost_override' => 456]);
        $this->actingAs($this->cashier(['products.manage' => true]));

        $this->post("/products/{$product->id}/prices", ['sell_price' => '12.000', 'cost_price' => '1'])->assertSessionHasNoErrors();
        $this->put("/products/{$product->id}", ['name' => 'GULA', 'unit' => 'pcs', 'include_handling_cost' => false])->assertSessionHasNoErrors();
        $this->post('/products', ['name' => 'KOPI', 'unit' => 'pcs', 'sell_price' => '5.000', 'cost_price' => '4.000'])->assertSessionHasNoErrors();

        $product->refresh()->load('currentPrice');
        $this->assertSame(12000, $product->currentPrice->sell_price);
        $this->assertSame(7000, $product->currentPrice->cost_price);
        $this->assertTrue($product->include_handling_cost);
        $this->assertSame(456, $product->handling_cost_override);
        $this->assertNull(Product::query()->where('name', 'KOPI')->firstOrFail()->currentPrice->cost_price);
        $this->get('/products/export')->assertForbidden();
    }

    public function test_dashboard_hides_revenue_from_a_cashier(): void
    {
        $product = $this->product();
        app(TransactionService::class)->create(['transacted_at' => now()->format('Y-m-d H:i:s'), 'payment_status' => 'unpaid', 'items' => [['product_id' => $product->id, 'quantity' => 1, 'unit_price' => 10000]]]);

        $this->actingAs($this->cashier())->get('/')->assertInertia(fn (Assert $page) => $page
            ->where('report', null)->where('outstanding', null)->has('latestTransactions', 1));
        $this->actingAs(User::factory()->create())->get('/')->assertInertia(fn (Assert $page) => $page
            ->where('report.revenue', 10000)->where('outstanding.count', 1));
    }

    public function test_customer_page_hides_total_spent_from_a_cashier(): void
    {
        $customer = Customer::factory()->create();

        $this->actingAs($this->cashier())->get("/customers/{$customer->id}")
            ->assertInertia(fn (Assert $page) => $page->where('totalSpent', null)->where('selectableProducts', []));
    }

    public function test_cashier_records_transactions_with_their_name_and_custom_price(): void
    {
        $product = $this->product();
        $cashier = $this->cashier();
        $this->actingAs($cashier)->post('/transactions', $this->payload(['product_id' => $product->id, 'unit_price' => 9000, 'discount' => 500]))->assertSessionHasNoErrors();

        $transaction = Transaction::query()->firstOrFail();
        $this->assertSame($cashier->id, $transaction->created_by);
        $this->get("/transactions/{$transaction->id}")->assertInertia(fn (Assert $page) => $page->where('transaction.created_by', $cashier->name));
        $this->post("/transactions/{$transaction->id}/cancel")->assertForbidden();
        $this->post("/transactions/{$transaction->id}/payment-status", ['payment_status' => 'paid'])->assertSessionHasNoErrors();
    }

    public function test_cashier_cannot_change_general_or_customer_price_from_a_note(): void
    {
        $product = $this->product();
        $customer = Customer::factory()->create();
        $this->actingAs($this->cashier());

        foreach (['new_price', 'customer_price'] as $mode) {
            $this->post('/transactions', $this->payload(['product_id' => $product->id, 'unit_price' => 1, 'price_mode' => $mode], $customer->id))
                ->assertSessionHasErrors('items.0.price_mode');
        }

        $this->assertSame(0, Transaction::count());
        $this->assertSame(1, $product->prices()->count());
        $this->assertSame(0, $customer->prices()->count());
    }

    public function test_cost_of_a_new_product_from_a_cashier_note_is_ignored(): void
    {
        $this->actingAs($this->cashier())->post('/transactions', $this->payload(['new_product' => ['name' => 'TEH', 'unit' => 'pcs', 'cost_price' => 100]]))->assertSessionHasNoErrors();

        $this->assertNull(Product::query()->where('name', 'TEH')->firstOrFail()->currentPrice->cost_price);
    }

    public function test_without_custom_price_access_only_current_prices_are_accepted(): void
    {
        $product = $this->product();
        $this->actingAs($this->cashier(['transactions.prices' => false]));

        $this->post('/transactions', $this->payload(['product_id' => $product->id, 'unit_price' => 9000]))->assertSessionHasErrors('items.0.unit_price');
        $this->post('/transactions', $this->payload(['product_id' => $product->id, 'discount' => 1]))->assertSessionHasErrors('items.0.discount');
        $this->post('/transactions', $this->payload(['new_product' => ['name' => 'TEH', 'unit' => 'pcs']]))->assertSessionHasErrors('items.0.new_product.name');
        $this->assertSame(0, Transaction::count());

        $this->post('/transactions', $this->payload(['product_id' => $product->id]))->assertSessionHasNoErrors();
        $this->assertSame(1, Transaction::count());
    }

    public function test_without_custom_price_access_an_existing_note_keeps_its_price(): void
    {
        $product = $this->product();
        $transaction = app(TransactionService::class)->create(['transacted_at' => now()->format('Y-m-d H:i:s'), 'payment_status' => 'unpaid', 'items' => [['product_id' => $product->id, 'quantity' => 1, 'unit_price' => 8000, 'discount' => 100]]]);
        $this->actingAs($this->cashier(['transactions.prices' => false]));

        $update = fn (array $item) => ['version' => $transaction->fresh()->version, ...$this->payload(['product_id' => $product->id, ...$item])];
        $this->put("/transactions/{$transaction->id}", $update(['unit_price' => 7000]))->assertSessionHasErrors('items.0.unit_price');
        $this->put("/transactions/{$transaction->id}", $update(['quantity' => '2', 'unit_price' => 8000, 'discount' => 100]))->assertSessionHasNoErrors();
        $this->assertSame(15900, $transaction->fresh()->total);
        $this->assertNull($transaction->fresh()->created_by);
    }
}
