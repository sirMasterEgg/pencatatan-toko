<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Tugas 34: jenis penjualan Eceran/Grosir. Pelanggan dan transaksi lama menjadi Eceran.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('customers', function (Blueprint $table) {
            $table->string('sale_type', 20)->default('retail');
        });

        Schema::table('transactions', function (Blueprint $table) {
            $table->string('sale_type', 20)->default('retail')->index();
        });
    }

    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dropIndex(['sale_type']);
            $table->dropColumn('sale_type');
        });

        Schema::table('customers', function (Blueprint $table) {
            $table->dropColumn('sale_type');
        });
    }
};
