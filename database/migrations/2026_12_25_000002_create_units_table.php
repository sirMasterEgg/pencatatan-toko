<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Daftar satuan pindah dari config/shop.php ke database, agar bisa diatur di halaman Pengaturan.
 * Satuan lama yang tidak dipakai tidak ikut dipindah. Satuan yang ternyata masih dipakai barang tetap ikut,
 * supaya barangnya tetap bisa disaring dan diubah.
 */
return new class extends Migration
{
    private const KEPT = ['pcs', 'dus', 'pak', 'kg', 'sak'];

    private const DECIMAL = ['kg', 'gram', 'liter', 'meter'];

    public function up(): void
    {
        Schema::create('units', function (Blueprint $table) {
            $table->id();
            $table->string('name', 20)->unique();
            $table->boolean('allows_decimal')->default(false);
            $table->timestamps();
        });

        $used = DB::table('products')->distinct()->orderBy('unit')->pluck('unit')->all();

        foreach (array_unique([...self::KEPT, ...$used]) as $name) {
            DB::table('units')->insert([
                'name' => $name,
                'allows_decimal' => in_array($name, self::DECIMAL, true),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('units');
    }
};
