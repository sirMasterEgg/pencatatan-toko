<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Nama tag huruf kapital semua. Tag yang namanya sama setelah dikapitalkan digabung:
 * barangnya dipindah ke tag dengan id terkecil, tag lainnya dihapus.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::transaction(function () {
            $keep = [];

            foreach (DB::table('tags')->orderBy('id')->get() as $tag) {
                $name = mb_strtoupper(trim(preg_replace('/\s+/u', ' ', (string) $tag->name)));

                if (! isset($keep[$name])) {
                    $keep[$name] = $tag->id;

                    continue;
                }

                $targetId = $keep[$name];
                $already = DB::table('product_tag')->where('tag_id', $targetId)->pluck('product_id')->all();

                DB::table('product_tag')->where('tag_id', $tag->id)->whereIn('product_id', $already)->delete();
                DB::table('product_tag')->where('tag_id', $tag->id)->update(['tag_id' => $targetId]);
                DB::table('tags')->where('id', $tag->id)->delete();
            }

            foreach ($keep as $name => $id) {
                DB::table('tags')->where('id', $id)->update(['name' => $name]);
            }
        });
    }

    public function down(): void
    {
        // Ejaan lama tidak disimpan, jadi tidak bisa dikembalikan.
    }
};
