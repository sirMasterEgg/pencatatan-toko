<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Sinkronisasi perangkat dihapus (tugas 85).
 * transactions.uuid (cegah simpan ganda) dan transactions.version (cegah saling timpa) tetap dipakai.
 */
return new class extends Migration
{
    private const TABLES = ['products', 'customers'];

    public function up(): void
    {
        Schema::dropIfExists('sync_aliases');
        Schema::dropIfExists('sync_operations');
        Schema::dropIfExists('sync_deletions');

        foreach (self::TABLES as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->dropUnique(['uuid']);
                $table->dropColumn(['uuid', 'version']);
            });
        }
    }

    /**
     * Mengembalikan bentuk tabel dari tugas 51. Isinya (uuid lama dan catatan sinkron) tidak bisa dikembalikan.
     */
    public function down(): void
    {
        foreach (self::TABLES as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->string('uuid', 36)->nullable()->unique();
                $table->unsignedInteger('version')->default(1);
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
};
