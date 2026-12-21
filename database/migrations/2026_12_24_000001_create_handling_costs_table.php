<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Ongkos bongkar dan ongkos kendaraan per satuan barang, satu baris untuk seluruh toko.
 * Barang yang menyalakan "include_handling_cost" menambahkan keduanya ke harga modal.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('handling_costs', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('unloading_cost')->default(0);
            $table->unsignedBigInteger('vehicle_cost')->default(0);
            $table->timestamps();
        });

        Schema::table('products', function (Blueprint $table) {
            $table->boolean('include_handling_cost')->default(false);
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropColumn('include_handling_cost');
        });

        Schema::dropIfExists('handling_costs');
    }
};
