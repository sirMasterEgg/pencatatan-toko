<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Pembatalan perubahan harga massal per barang (tugas 79).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('bulk_price_change_items', function (Blueprint $table) {
            $table->dateTime('cancelled_at')->nullable();
            $table->string('cancel_note')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('bulk_price_change_items', function (Blueprint $table) {
            $table->dropColumn(['cancelled_at', 'cancel_note']);
        });
    }
};
