<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Log ubah harga massal (tugas 78): satu baris per kali simpan, dan satu baris per barang yang harganya diubah.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bulk_price_changes', function (Blueprint $table) {
            $table->id();
            $table->dateTime('effective_from');
            $table->boolean('include_customer_prices');
            $table->unsignedInteger('product_count');
            $table->timestamps();
        });

        Schema::create('bulk_price_change_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('bulk_price_change_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->constrained()->restrictOnDelete();
            $table->unsignedTinyInteger('group_number');
            $table->integer('sell_change')->nullable();
            $table->integer('cost_change')->nullable();
            $table->unsignedBigInteger('old_sell');
            $table->unsignedBigInteger('new_sell');
            $table->unsignedBigInteger('old_cost')->nullable();
            $table->unsignedBigInteger('new_cost')->nullable();
            // Baris product_prices yang dibuat. Sengaja tanpa foreign key: baris itu dihapus jika
            // perubahan yang belum berlaku dibatalkan (tugas 79).
            $table->unsignedBigInteger('product_price_id')->index();
            // Harga pelanggan yang ikut diubah: [{customer_id, customer_price_id, old, new}, ...].
            $table->json('customer_prices');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bulk_price_change_items');
        Schema::dropIfExists('bulk_price_changes');
    }
};
