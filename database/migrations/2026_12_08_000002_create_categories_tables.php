<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Tugas 33: satu barang boleh punya banyak kategori (chip).
 * Isi kolom lama products.category dipindah ke tabel categories, lalu kolomnya dihapus.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('categories', function (Blueprint $table) {
            $table->id();
            $table->string('name', 50)->unique();
            $table->timestamps();
        });

        Schema::create('category_product', function (Blueprint $table) {
            $table->foreignId('category_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->primary(['category_id', 'product_id']);
        });

        $ids = [];
        $rows = DB::table('products')->whereNotNull('category')->orderBy('id')->get(['id', 'category']);

        foreach ($rows as $row) {
            $name = mb_substr(trim(preg_replace('/\s+/u', ' ', (string) $row->category)), 0, 50);

            if ($name === '') {
                continue;
            }

            $key = mb_strtolower($name);
            $ids[$key] ??= DB::table('categories')->insertGetId(['name' => $name, 'created_at' => now(), 'updated_at' => now()]);

            DB::table('category_product')->insert(['category_id' => $ids[$key], 'product_id' => $row->id]);
        }

        Schema::table('products', function (Blueprint $table) {
            $table->dropColumn('category');
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->string('category')->nullable();
        });

        $rows = DB::table('category_product')
            ->join('categories', 'categories.id', '=', 'category_product.category_id')
            ->orderBy('categories.name')
            ->get(['category_product.product_id', 'categories.name']);

        foreach ($rows->groupBy('product_id') as $productId => $group) {
            DB::table('products')->where('id', $productId)->update(['category' => $group->first()->name]);
        }

        Schema::dropIfExists('category_product');
        Schema::dropIfExists('categories');
    }
};
