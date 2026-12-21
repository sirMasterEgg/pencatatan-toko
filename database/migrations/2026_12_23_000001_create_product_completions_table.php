<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Halaman sementara "Lengkapi data barang": barang yang dilewati atau disimpan sebagai draf.
 * Satu baris per barang. Draf berisi isian form apa adanya (JSON) dan belum mengubah barang.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_completions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->unique()->constrained()->cascadeOnDelete();
            $table->json('draft')->nullable();
            $table->timestamp('skipped_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_completions');
    }
};
