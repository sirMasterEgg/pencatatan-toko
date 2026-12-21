<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Product;
use App\Models\Transaction;
use App\Models\User;
use App\Services\ProductService;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Tests\TestCase;

/** Tugas 85: sinkronisasi dan database lokal sudah dicopot, data toko tetap utuh. */
class SyncRemovedTest extends TestCase
{
    use RefreshDatabase;

    private const MIGRATION = 'migrations/2026_12_22_000001_drop_sync_columns_and_tables.php';

    public function test_tables_columns_routes_and_packages_are_removed(): void
    {
        foreach (['sync_deletions', 'sync_operations', 'sync_aliases'] as $table) {
            $this->assertFalse(Schema::hasTable($table), $table);
        }
        $this->assertFalse(Schema::hasColumn('products', 'uuid') || Schema::hasColumn('products', 'version'));
        $this->assertFalse(Schema::hasColumn('customers', 'uuid') || Schema::hasColumn('customers', 'version'));
        $this->assertTrue(Schema::hasColumns('transactions', ['uuid', 'version']));

        $this->actingAs(User::factory()->create());
        $this->get('/sync/pull')->assertNotFound();
        $this->post('/sync/push')->assertNotFound();

        $packages = (string) file_get_contents(base_path('package.json'));
        $this->assertStringNotContainsString('dexie', $packages);
        $this->assertStringNotContainsString('fake-indexeddb', $packages);
    }

    public function test_migration_keeps_existing_data(): void
    {
        $migration = require database_path(self::MIGRATION);
        $migration->down();
        DB::table('products')->insert(['name' => 'GULA', 'unit' => 'kg', 'status' => 'active', 'uuid' => (string) Str::uuid(), 'version' => 3]);
        DB::table('customers')->insert(['name' => 'BU SARI', 'phone' => '62812', 'uuid' => (string) Str::uuid(), 'version' => 2]);

        $migration->up();

        $this->assertSame('GULA', Product::sole()->name);
        $this->assertSame('62812', Customer::sole()->phone);
    }

    public function test_transactions_still_get_uuid_and_version(): void
    {
        $product = app(ProductService::class)->create('GULA', 'kg', 18000);
        $transaction = app(TransactionService::class)->create([
            'transacted_at' => now()->format('Y-m-d H:i:s'),
            'payment_status' => 'unpaid',
            'items' => [['product_id' => $product->id, 'quantity' => 1, 'unit_price' => 18000]],
        ])->fresh();

        $this->assertTrue(Str::isUuid($transaction->getAttribute('uuid')));
        $version = $transaction->getAttribute('version');

        $transaction->update(['note' => 'ubah']);

        $this->assertSame($version + 1, Transaction::sole()->getAttribute('version'));
    }
}
