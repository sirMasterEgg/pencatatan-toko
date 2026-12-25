<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Warna lencana satuan, diatur di halaman Pengaturan. Null berarti abu-abu.
 */
return new class extends Migration
{
    private const DEFAULTS = ['kg' => '#ea580c', 'sak' => '#2563eb', 'dus' => '#9333ea', 'pak' => '#db2777'];

    public function up(): void
    {
        Schema::table('units', function (Blueprint $table) {
            $table->string('color', 7)->nullable()->after('allows_decimal');
        });

        foreach (self::DEFAULTS as $name => $color) {
            DB::table('units')->where('name', $name)->update(['color' => $color]);
        }
    }

    public function down(): void
    {
        Schema::table('units', function (Blueprint $table) {
            $table->dropColumn('color');
        });
    }
};
