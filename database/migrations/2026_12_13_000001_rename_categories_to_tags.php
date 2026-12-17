<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Tugas 41: "kategori" diganti "tag". Tabel categories menjadi tags dan category_product menjadi product_tag.
 * Tabel baru dibuat lalu datanya disalin (id tetap sama), agar jalan sama di SQLite dan MySQL.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tags', function (Blueprint $table) {
            $table->id();
            $table->string('name', 50)->unique();
            $table->timestamps();
        });

        Schema::create('product_tag', function (Blueprint $table) {
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->foreignId('tag_id')->constrained()->cascadeOnDelete();
            $table->primary(['product_id', 'tag_id']);
        });

        foreach (DB::table('categories')->orderBy('id')->get() as $row) {
            DB::table('tags')->insert([
                'id' => $row->id,
                'name' => $row->name,
                'created_at' => $row->created_at,
                'updated_at' => $row->updated_at,
            ]);
        }

        foreach (DB::table('category_product')->orderBy('product_id')->orderBy('category_id')->get() as $row) {
            DB::table('product_tag')->insert(['product_id' => $row->product_id, 'tag_id' => $row->category_id]);
        }

        Schema::dropIfExists('category_product');
        Schema::dropIfExists('categories');
    }

    public function down(): void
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

        foreach (DB::table('tags')->orderBy('id')->get() as $row) {
            DB::table('categories')->insert([
                'id' => $row->id,
                'name' => $row->name,
                'created_at' => $row->created_at,
                'updated_at' => $row->updated_at,
            ]);
        }

        foreach (DB::table('product_tag')->orderBy('tag_id')->orderBy('product_id')->get() as $row) {
            DB::table('category_product')->insert(['category_id' => $row->tag_id, 'product_id' => $row->product_id]);
        }

        Schema::dropIfExists('product_tag');
        Schema::dropIfExists('tags');
    }
};
