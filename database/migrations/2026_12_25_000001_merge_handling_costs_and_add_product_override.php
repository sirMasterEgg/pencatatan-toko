<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Ongkos bongkar dan ongkos kendaraan dijadikan satu angka (dijumlahkan), dan tiap barang bisa punya ongkos khusus.
 * products.handling_cost_override null berarti barang memakai ongkos umum toko.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('handling_costs', function (Blueprint $table) {
            $table->unsignedBigInteger('amount')->default(0);
        });

        DB::table('handling_costs')->update(['amount' => DB::raw('unloading_cost + vehicle_cost')]);

        Schema::table('handling_costs', function (Blueprint $table) {
            $table->dropColumn(['unloading_cost', 'vehicle_cost']);
        });

        Schema::table('products', function (Blueprint $table) {
            $table->unsignedBigInteger('handling_cost_override')->nullable();
        });
    }

    /**
     * Rincian bongkar dan kendaraan tidak bisa dipisah lagi: seluruhnya masuk ke ongkos bongkar.
     */
    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropColumn('handling_cost_override');
        });

        Schema::table('handling_costs', function (Blueprint $table) {
            $table->unsignedBigInteger('unloading_cost')->default(0);
            $table->unsignedBigInteger('vehicle_cost')->default(0);
        });

        DB::table('handling_costs')->update(['unloading_cost' => DB::raw('amount')]);

        Schema::table('handling_costs', function (Blueprint $table) {
            $table->dropColumn('amount');
        });
    }
};
