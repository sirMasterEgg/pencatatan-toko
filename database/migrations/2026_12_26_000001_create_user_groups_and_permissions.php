<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Login multi-user: grup pengguna dengan hak akses, hak akses khusus per orang, username, dan pencatat transaksi.
 * Pengguna yang sudah ada menjadi Pemilik.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_groups', function (Blueprint $table) {
            $table->id();
            $table->string('name', 50)->unique();
            // Grup Pemilik: selalu punya semua akses dan tidak bisa diubah atau dihapus.
            $table->boolean('is_owner')->default(false);
            $table->json('permissions');
            $table->timestamps();
        });

        $cashier = ['transactions.record', 'transactions.prices', 'products.view', 'customers.manage'];
        $admin = [
            'transactions.record', 'transactions.prices', 'transactions.cancel', 'transactions.bulk',
            'products.view', 'products.cost', 'products.manage',
            'customers.manage', 'customers.prices', 'reports.view', 'settings.manage',
        ];

        foreach ([['Pemilik', true, []], ['Admin', false, $admin], ['Kasir', false, $cashier]] as [$name, $isOwner, $permissions]) {
            DB::table('user_groups')->insert([
                'name' => $name,
                'is_owner' => $isOwner,
                'permissions' => json_encode($permissions),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        // Tanpa foreign key: di SQLite itu membangun ulang tabel. Grup yang masih dipakai ditolak saat dihapus, dan
        // pengguna tidak pernah dihapus.
        Schema::table('users', function (Blueprint $table) {
            $table->string('username', 30)->nullable()->unique();
            $table->unsignedBigInteger('user_group_id')->nullable()->index();
            $table->json('permission_overrides')->nullable();
            $table->dateTime('disabled_at')->nullable();
        });
        Schema::table('users', function (Blueprint $table) {
            $table->string('email')->nullable()->change();
        });

        DB::table('users')->update(['user_group_id' => DB::table('user_groups')->where('is_owner', true)->value('id')]);

        Schema::table('transactions', function (Blueprint $table) {
            $table->unsignedBigInteger('created_by')->nullable()->index();
        });
    }

    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dropIndex(['created_by']);
            $table->dropColumn('created_by');
        });

        // email tetap boleh kosong, karena bisa sudah ada pengguna tanpa email.
        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['username']);
            $table->dropIndex(['user_group_id']);
            $table->dropColumn(['username', 'user_group_id', 'permission_overrides', 'disabled_at']);
        });

        Schema::dropIfExists('user_groups');
    }
};
