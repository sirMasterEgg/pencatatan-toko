<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Tugas 32: saluran WhatsApp dan Telepon dihapus. Transaksi lama dipindah ke saluran Toko.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::table('transactions')->where('channel', '!=', 'store')->update(['channel' => 'store']);
    }

    /**
     * Tidak bisa dikembalikan: saluran asli tidak disimpan.
     */
    public function down(): void
    {
        //
    }
};
