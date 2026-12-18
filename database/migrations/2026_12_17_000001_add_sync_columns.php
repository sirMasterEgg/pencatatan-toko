<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

/**
 * Sinkronisasi offline-first (tugas 51).
 * - uuid: kunci yang dibuat perangkat untuk data baru saat offline. Data lama diberi uuid di sini.
 * - version: naik setiap kali baris diubah. Dipakai untuk mendeteksi konflik antar perangkat.
 * - sync_deletions: catatan baris yang dihapus, agar perangkat ikut menghapusnya.
 * - sync_operations: operasi dari perangkat yang sudah diproses, agar kiriman ulang tidak diproses dua kali.
 * - sync_aliases: uuid perangkat yang ternyata menunjuk data yang sudah ada (barang atau pelanggan kembar).
 */
return new class extends Migration
{
    private const TABLES = ['products', 'customers', 'transactions'];

    public function up(): void
    {
        foreach (self::TABLES as $table) {
            Schema::table($table, function (Blueprint $table) {
                $table->string('uuid', 36)->nullable()->unique();
                $table->unsignedInteger('version')->default(1);
            });

            DB::table($table)->whereNull('uuid')->orderBy('id')->select('id')->each(function ($row) use ($table) {
                DB::table($table)->where('id', $row->id)->update(['uuid' => (string) Str::uuid()]);
            });
        }

        Schema::create('sync_deletions', function (Blueprint $table) {
            $table->id();
            $table->string('entity', 30);
            $table->string('uuid', 36);
            $table->dateTime('deleted_at')->index();
        });

        Schema::create('sync_operations', function (Blueprint $table) {
            $table->id();
            $table->string('op_id', 36)->unique();
            $table->string('type', 40);
            $table->string('status', 20);
            $table->text('response');
            $table->timestamps();
        });

        Schema::create('sync_aliases', function (Blueprint $table) {
            $table->id();
            $table->string('entity', 30);
            $table->string('device_uuid', 36)->unique();
            $table->string('uuid', 36);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sync_aliases');
        Schema::dropIfExists('sync_operations');
        Schema::dropIfExists('sync_deletions');

        foreach (self::TABLES as $table) {
            Schema::table($table, function (Blueprint $table) {
                $table->dropUnique(['uuid']);
                $table->dropColumn(['uuid', 'version']);
            });
        }
    }
};
