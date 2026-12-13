<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Tugas 39: isian tabel input transaksi terlewat bisa disimpan sebagai draf untuk dilanjutkan nanti.
 * Hanya ada satu draf (satu baris). Isian disimpan apa adanya sebagai JSON.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bulk_transaction_drafts', function (Blueprint $table) {
            $table->id();
            $table->json('rows');
            $table->string('default_payment_status', 20)->default('paid');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bulk_transaction_drafts');
    }
};
