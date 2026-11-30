# Tugas 27: Pencarian Barang Full-Text dan Tahan Salah Ketik

Baca dulu: `00-aturan-umum.md`
Prasyarat: tugas 01 sampai 26 selesai.

## Tujuan

Pencarian barang sekarang memakai `LIKE '%teks%'`. Akibatnya:

- "pasir gula" tidak menemukan "GULA PASIR" (urutan kata harus sama persis).
- Salah ketik seperti "gual" tidak menemukan "GULA".
- Barang yang paling cocok tidak selalu di atas.
- Pencarian `LIKE '%...%'` makin lambat jika barangnya ribuan.

Setelah tugas ini, semua pencarian barang memakai satu layanan baru, `App\Services\ProductSearch`:

| Hal | Perilaku |
|---|---|
| Urutan kata | Bebas. "pasir gula" menemukan "GULA PASIR" |
| Awal kata | Cukup. "gul pas" menemukan "GULA PASIR" |
| Semua kata wajib | Setiap kata yang diketik harus ada di nama atau kode barang |
| Yang dicari | Nama dan kode barang |
| Urutan hasil | Nama yang diawali kata pertama di atas, lalu skor kecocokan full-text, lalu nama A-Z |
| Salah ketik | Jika full-text tidak menemukan apa pun, dicari nama yang mirip. Kata 1-3 huruf harus tepat (boleh awal kata), kata 4-6 huruf boleh salah 1 huruf, kata 7 huruf atau lebih boleh salah 2 huruf. Menukar dua huruf bersebelahan ("gual" untuk "gula") dihitung 1 salah |
| Tanda salah ketik | Hasil dari pencocokan salah ketik diberi keterangan "Tidak ada yang cocok persis. Mungkin maksud Anda:" |

Tempat yang memakai pencarian baru:

| Tempat | Catatan |
|---|---|
| Form transaksi, kolom "Ketik nama barang" | Tetap maksimal 20 hasil dan tetap dikelompokkan per satuan (tugas 23). 20 hasil yang diambil adalah 20 yang paling cocok |
| Daftar barang, kolom "Cari nama atau kode" | Saat mencari, urutan bawaan menjadi pilihan baru "Paling cocok". Urutan lain dari tugas 22 tetap bisa dipilih |
| Ubah harga massal, kolom cari | Tetap urut nama |

Pencarian pelanggan, nomor transaksi, dan pencarian barang yang sama persis untuk mencegah duplikat (`ProductService::findByNameAndUnit`) TIDAK berubah.

## Cara kerja per database

Produksi memakai MySQL. Pengembangan lokal dan semua tes memakai SQLite. Full-text di keduanya berbeda, jadi `ProductSearch` punya dua jalur dengan hasil yang sama:

| Database | Full-text | Catatan |
|---|---|---|
| MySQL / MariaDB | Indeks `FULLTEXT` pada `products(name, code)`, dicari dengan `MATCH ... AGAINST (... IN BOOLEAN MODE)` memakai `+kata*` | Kata kurang dari 3 huruf tidak masuk indeks FULLTEXT (`innodb_ft_min_token_size` = 3), jadi kata pendek seperti "mi" dicari dengan `LIKE`. Daftar stopword bahasa Inggris dimatikan saat membuat indeks |
| SQLite | Tabel virtual FTS5 `products_fts`, diselaraskan dengan tabel `products` lewat trigger | Urutan memakai `bm25` |
| Database lain | Setiap kata dicari dengan `LIKE` | Cadangan, bukan full-text |

Pencocokan salah ketik ditulis di PHP, jadi sama di semua database.

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| `00-aturan-umum.md`, "Jangan menulis SQL khusus satu database" | Berlaku di semua kode | Tetap berlaku, KECUALI di `app/Services/ProductSearch.php` dan migrasi `2026_11_30_000001_add_product_search_index.php`. Hanya dua file itu yang boleh berisi SQL khusus MySQL atau SQLite |
| 07 dan 23, `searchProducts` | `where('name', 'like', ...)` | Memakai `ProductSearch`, lalu tetap dikelompokkan per satuan |
| 22, daftar barang | `q` dicari dengan `LIKE` di nama dan kode | Memakai `ProductSearch`. Pilihan urutan baru `relevance` ("Paling cocok"), menjadi bawaan saat `q` diisi |
| 19, ubah harga massal | `q` dicari dengan `LIKE` | Memakai `ProductSearch` |

Tidak ada paket baru. Tidak ada JavaScript baru. Tidak ada rute baru.

Tes e2e dijalankan seperti di tugas 11. Lihat bagian "Tentang tes e2e" di `11-alur-tambah-barang-dan-pelanggan.md`.

## Yang dibuat

- `database/migrations/2026_11_30_000001_add_product_search_index.php`
- `app/Services/ProductSearch.php`
- `tests/Feature/ProductSearchTest.php`
- `tests/e2e/cari-barang-full-text.spec.js`

## Yang diubah

- `app/Livewire/TransactionForm.php`
- `resources/views/livewire/_product-results.blade.php`
- `resources/views/livewire/transaction-form.blade.php`
- `app/Http/Controllers/ProductController.php`
- `resources/views/products/index.blade.php`
- `app/Http/Controllers/BulkPriceController.php`
- `resources/views/products/bulk-price.blade.php`

## Langkah

### 1. Migrasi

Buat `database/migrations/2026_11_30_000001_add_product_search_index.php` dengan isi persis ini, lalu jalankan `php artisan migrate`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Tugas 27: indeks full-text untuk pencarian barang (kolom name dan code).
     * MySQL/MariaDB memakai indeks FULLTEXT. SQLite memakai tabel virtual FTS5
     * yang diselaraskan dengan tabel products lewat trigger.
     */
    public function up(): void
    {
        $driver = DB::connection()->getDriverName();

        if (in_array($driver, ['mysql', 'mariadb'], true)) {
            // Tanpa daftar stopword bahasa Inggris, agar kata seperti "in" atau "the" tetap bisa dicari.
            DB::statement('SET SESSION innodb_ft_enable_stopword = OFF');

            Schema::table('products', function (Blueprint $table) {
                $table->fullText(['name', 'code'], 'products_name_code_fulltext');
            });

            return;
        }

        if ($driver === 'sqlite') {
            DB::statement("CREATE VIRTUAL TABLE products_fts USING fts5(name, code, content='products', content_rowid='id', tokenize='unicode61')");
            DB::statement('CREATE TRIGGER products_fts_insert AFTER INSERT ON products BEGIN
                INSERT INTO products_fts(rowid, name, code) VALUES (new.id, new.name, new.code);
            END');
            DB::statement("CREATE TRIGGER products_fts_delete AFTER DELETE ON products BEGIN
                INSERT INTO products_fts(products_fts, rowid, name, code) VALUES ('delete', old.id, old.name, old.code);
            END");
            DB::statement("CREATE TRIGGER products_fts_update AFTER UPDATE ON products BEGIN
                INSERT INTO products_fts(products_fts, rowid, name, code) VALUES ('delete', old.id, old.name, old.code);
                INSERT INTO products_fts(rowid, name, code) VALUES (new.id, new.name, new.code);
            END");
            DB::statement("INSERT INTO products_fts(products_fts) VALUES ('rebuild')");
        }
    }

    public function down(): void
    {
        $driver = DB::connection()->getDriverName();

        if (in_array($driver, ['mysql', 'mariadb'], true)) {
            Schema::table('products', function (Blueprint $table) {
                $table->dropFullText('products_name_code_fulltext');
            });

            return;
        }

        if ($driver === 'sqlite') {
            DB::statement('DROP TRIGGER IF EXISTS products_fts_insert');
            DB::statement('DROP TRIGGER IF EXISTS products_fts_delete');
            DB::statement('DROP TRIGGER IF EXISTS products_fts_update');
            DB::statement('DROP TABLE IF EXISTS products_fts');
        }
    }
};
```

Penjelasan:

- Trigger SQLite menjaga `products_fts` selalu sama dengan `products`, termasuk saat nama barang diubah atau barang baru dibuat dari form transaksi. Jangan menulis kode PHP untuk menyelaraskannya.
- `rebuild` mengisi indeks dari barang yang sudah ada.
- `php artisan migrate:fresh` (dipakai tes e2e) menghapus dan membuat ulang semuanya dengan benar.

### 2. ProductSearch

Buat `app/Services/ProductSearch.php` dengan isi persis ini:

```php
<?php

namespace App\Services;

use App\Models\Product;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

/**
 * Pencarian barang berdasarkan nama dan kode.
 *
 * 1. Full-text: setiap kata cari harus ada di nama atau kode, urutan kata bebas,
 *    dan cukup awal kata ("gul pas" menemukan "GULA PASIR"). Hasil paling cocok di atas.
 * 2. Typo: jika full-text tidak menemukan apa pun, dicari nama yang mirip
 *    (salah 1 huruf untuk kata 4-6 huruf, salah 2 huruf untuk kata 7 huruf atau lebih).
 *
 * Ini SATU-SATUNYA kelas yang boleh memakai SQL khusus per database (MySQL/MariaDB dan SQLite).
 */
class ProductSearch
{
    public const MAX_RESULTS = 200;

    /**
     * @return array{ids: array<int, int>, fuzzy: bool} id barang urut dari paling cocok
     */
    public function search(string $term, int $limit = self::MAX_RESULTS): array
    {
        $words = self::words($term);

        if ($words === []) {
            return ['ids' => [], 'fuzzy' => false];
        }

        $ids = $this->fullText($words, $limit);

        if ($ids !== []) {
            return ['ids' => $ids, 'fuzzy' => false];
        }

        return ['ids' => $this->fuzzy($words, $limit), 'fuzzy' => true];
    }

    /**
     * Urutkan query sesuai urutan id hasil pencarian (paling cocok di atas).
     */
    public static function orderByIds(Builder $query, array $ids): void
    {
        if ($ids === []) {
            return;
        }

        $cases = implode(' ', array_fill(0, count($ids), 'WHEN ? THEN ?'));
        $bindings = [];
        foreach (array_values($ids) as $position => $id) {
            $bindings[] = $id;
            $bindings[] = $position;
        }

        $query->orderByRaw("CASE products.id {$cases} END", $bindings);
    }

    /**
     * Kata-kata pencarian: huruf kecil, hanya huruf dan angka, tanpa duplikat.
     *
     * @return array<int, string>
     */
    public static function words(string $text): array
    {
        preg_match_all('/[\p{L}\p{N}]+/u', mb_strtolower($text), $matches);

        return array_values(array_unique($matches[0]));
    }

    /**
     * Jumlah salah huruf yang masih diterima untuk satu kata cari.
     */
    public static function allowedTypos(string $word): int
    {
        $length = mb_strlen($word);

        return match (true) {
            $length <= 3 => 0,
            $length <= 6 => 1,
            default => 2,
        };
    }

    /**
     * Jarak salah ketik antara dua kata (Damerau-Levenshtein versi sederhana):
     * tambah, hapus, ganti, atau tukar dua huruf bersebelahan dihitung satu.
     */
    public static function distance(string $a, string $b): int
    {
        $a = mb_str_split($a);
        $b = mb_str_split($b);
        $lengthA = count($a);
        $lengthB = count($b);
        $d = [];

        for ($i = 0; $i <= $lengthA; $i++) {
            $d[$i][0] = $i;
        }
        for ($j = 0; $j <= $lengthB; $j++) {
            $d[0][$j] = $j;
        }

        for ($i = 1; $i <= $lengthA; $i++) {
            for ($j = 1; $j <= $lengthB; $j++) {
                $cost = $a[$i - 1] === $b[$j - 1] ? 0 : 1;
                $d[$i][$j] = min($d[$i - 1][$j] + 1, $d[$i][$j - 1] + 1, $d[$i - 1][$j - 1] + $cost);

                if ($i > 1 && $j > 1 && $a[$i - 1] === $b[$j - 2] && $a[$i - 2] === $b[$j - 1]) {
                    $d[$i][$j] = min($d[$i][$j], $d[$i - 2][$j - 2] + 1);
                }
            }
        }

        return $d[$lengthA][$lengthB];
    }

    /**
     * Total salah huruf jika SETIAP kata cari mirip dengan salah satu kata di teks
     * (utuh, atau awal katanya). Null jika ada kata cari yang tidak mirip.
     */
    public static function fuzzyScore(array $words, string $text): ?int
    {
        $targets = self::words($text);
        $total = 0;

        foreach ($words as $word) {
            $best = null;

            foreach ($targets as $target) {
                $prefix = mb_substr($target, 0, mb_strlen($word));
                $distance = min(self::distance($word, $target), self::distance($word, $prefix));
                $best = $best === null ? $distance : min($best, $distance);
            }

            if ($best === null || $best > self::allowedTypos($word)) {
                return null;
            }

            $total += $best;
        }

        return $total;
    }

    /**
     * @param  array<int, string>  $words
     * @return array<int, int>
     */
    private function fullText(array $words, int $limit): array
    {
        return match (DB::connection()->getDriverName()) {
            'mysql', 'mariadb' => $this->mysql($words, $limit),
            'sqlite' => $this->sqlite($words, $limit),
            default => $this->like($words, $limit),
        };
    }

    /**
     * MySQL/MariaDB: MATCH ... AGAINST dalam BOOLEAN MODE, "+kata*" untuk setiap kata.
     * Kata yang lebih pendek dari 3 huruf tidak masuk indeks FULLTEXT,
     * jadi kata itu dicari dengan LIKE.
     */
    private function mysql(array $words, int $limit): array
    {
        $long = array_values(array_filter($words, fn (string $word) => mb_strlen($word) >= 3));
        $short = array_values(array_filter($words, fn (string $word) => mb_strlen($word) < 3));

        $query = Product::query()->select('products.id');

        if ($long !== []) {
            $boolean = implode(' ', array_map(fn (string $word) => '+'.$word.'*', $long));
            $query->whereRaw('MATCH(name, code) AGAINST (? IN BOOLEAN MODE)', [$boolean])
                ->orderByRaw('(LOWER(name) LIKE ?) DESC', [$words[0].'%'])
                ->orderByRaw('MATCH(name, code) AGAINST (? IN BOOLEAN MODE) DESC', [$boolean]);
        } else {
            $query->orderByRaw('(LOWER(name) LIKE ?) DESC', [$words[0].'%']);
        }

        foreach ($short as $word) {
            $query->where(fn ($q) => $q->where('name', 'like', '%'.$word.'%')->orWhere('code', 'like', '%'.$word.'%'));
        }

        return $query->orderBy('name')->limit($limit)->pluck('products.id')->all();
    }

    /**
     * SQLite: tabel virtual FTS5 products_fts, "kata"* untuk setiap kata, urut bm25.
     */
    private function sqlite(array $words, int $limit): array
    {
        $match = implode(' ', array_map(fn (string $word) => '"'.$word.'"*', $words));

        $rows = DB::select(
            'SELECT products.id FROM products_fts
             JOIN products ON products.id = products_fts.rowid
             WHERE products_fts MATCH ?
             ORDER BY (LOWER(products.name) LIKE ?) DESC, bm25(products_fts), products.name
             LIMIT ?',
            [$match, $words[0].'%', $limit],
        );

        return array_map(fn ($row) => (int) $row->id, $rows);
    }

    /**
     * Database lain: setiap kata harus ada di nama atau kode (LIKE). Tidak ada full-text.
     */
    private function like(array $words, int $limit): array
    {
        $query = Product::query()->select('id');

        foreach ($words as $word) {
            $query->where(fn ($q) => $q->where('name', 'like', '%'.$word.'%')->orWhere('code', 'like', '%'.$word.'%'));
        }

        return $query->orderBy('name')->limit($limit)->pluck('id')->all();
    }

    /**
     * Pencarian toleran typo di PHP. Hanya dipakai jika full-text tidak menemukan apa pun.
     */
    private function fuzzy(array $words, int $limit): array
    {
        $scored = [];

        Product::query()->select(['id', 'name', 'code'])->orderBy('id')->chunk(500, function ($products) use ($words, &$scored) {
            foreach ($products as $product) {
                $score = self::fuzzyScore($words, $product->name.' '.($product->code ?? ''));

                if ($score !== null) {
                    $scored[] = ['id' => $product->id, 'score' => $score, 'name' => $product->name];
                }
            }
        });

        usort($scored, fn (array $a, array $b) => [$a['score'], $a['name']] <=> [$b['score'], $b['name']]);

        return array_map(fn (array $row) => $row['id'], array_slice($scored, 0, $limit));
    }
}
```

Penjelasan:

- `words()` hanya mengambil huruf dan angka, jadi tanda kutip, bintang, atau tanda baca dari pengguna tidak bisa merusak query full-text.
- Jalur salah ketik membaca semua barang dalam potongan 500 baris. Jalur ini hanya berjalan jika full-text tidak menemukan apa pun, jadi pencarian biasa tetap cepat.
- `search()` mengembalikan id barang dari SEMUA status. Pemanggil yang menyaring status (misalnya hanya barang aktif di form transaksi).
- `orderByIds()` memakai `CASE products.id WHEN ? THEN ? ... END`, yang berlaku di semua database.

### 3. Form transaksi

Di `app/Livewire/TransactionForm.php`:

Tambahkan `use App\Services\ProductSearch;` di bagian atas.

Di dua tempat yang berisi `'results' => [],` (di `emptyRow()` dan di `selectProduct`), tambahkan baris `'fuzzy' => false,` tepat di bawahnya.

Di `updated()`, ganti baris `$this->items[$index]['results'] = ...` dengan:

```php
[$results, $fuzzy] = mb_strlen($value) < 2 ? [[], false] : $this->searchProducts($value);
$this->items[$index]['results'] = $results;
$this->items[$index]['fuzzy'] = $fuzzy;
```

Ganti method `searchProducts` (beserta docblock-nya) dengan:

```php
/**
 * Maksimal 20 barang paling cocok menurut ProductSearch (full-text, atau mirip jika typo),
 * dikelompokkan per satuan (urutan config('shop.units')), lalu urut nama di dalam kelompok.
 *
 * @return array{0: array<int, array>, 1: bool} [hasil, true jika hasil dari pencocokan typo]
 */
private function searchProducts(string $term): array
{
    $found = app(ProductSearch::class)->search($term);
    $rank = array_flip($found['ids']);
    $unitOrder = array_flip(config('shop.units'));

    $results = Product::selectable()
        ->with('currentPrice')
        ->whereIn('id', $found['ids'])
        ->get()
        ->sortBy(fn (Product $p) => $rank[$p->id])
        ->take(20)
        ->sortBy([
            fn (Product $a, Product $b) => ($unitOrder[$a->unit] ?? PHP_INT_MAX) <=> ($unitOrder[$b->unit] ?? PHP_INT_MAX),
            fn (Product $a, Product $b) => strcmp($a->name, $b->name),
        ])
        ->values()
        ->map(fn (Product $p) => [
            'id' => $p->id,
            'name' => $p->name,
            'unit' => $p->unit,
            'price' => $p->currentPrice?->sell_price,
        ])
        ->all();

    return [$results, $found['fuzzy']];
}
```

Pengelompokan per satuan dari tugas 23 tetap sama. Yang berubah hanya cara memilih 20 barang: sekarang 20 yang paling cocok, bukan 20 pertama menurut nama.

Ganti isi `resources/views/livewire/_product-results.blade.php` dengan:

```blade
{{-- Hasil cari barang, sudah diurutkan per satuan lalu nama oleh TransactionForm::searchProducts. --}}
@if ($fuzzy)
    <div class="small text-muted mt-2">Tidak ada yang cocok persis. Mungkin maksud Anda:</div>
@endif
<div class="list-group mt-2">
    @php($currentUnit = null)
    @foreach ($results as $r)
        @if ($r['unit'] !== $currentUnit)
            @php($currentUnit = $r['unit'])
            <div class="list-group-item list-group-item-secondary py-1 small fw-semibold" wire:key="{{ $keyPrefix }}-unit-{{ $r['unit'] }}">{{ $r['unit'] }}</div>
        @endif
        <button type="button" class="list-group-item list-group-item-action d-flex justify-content-between" wire:key="{{ $keyPrefix }}-{{ $r['id'] }}" wire:click="selectProduct({{ $i }}, {{ $r['id'] }})">
            <span>{{ $r['name'] }}</span>
            <small class="text-muted">{{ \App\Support\Format::rupiah($r['price']) }}</small>
        </button>
    @endforeach
</div>
```

Di `resources/views/livewire/transaction-form.blade.php`, kedua `@include('livewire._product-results', [...])` diberi parameter tambahan `'fuzzy' => $row['fuzzy']`:

```blade
@include('livewire._product-results', ['results' => $row['results'], 'fuzzy' => $row['fuzzy'], 'i' => $i, 'keyPrefix' => 'res-'.$row['key']])
```

```blade
@include('livewire._product-results', ['results' => $row['results'], 'fuzzy' => $row['fuzzy'], 'i' => $i, 'keyPrefix' => 'sim-'.$row['key']])
```

### 4. Daftar barang

Di `app/Http/Controllers/ProductController.php`:

- Tambahkan `use App\Services\ProductSearch;` di bagian atas.
- Tambahkan pilihan baru di akhir konstanta `SORTS`:

  ```php
  'relevance' => 'Paling cocok',
  ```

- Ganti blok pencarian `q` (yang memakai `'like'`) dengan:

  ```php
  $found = null;
  if (! empty($validated['q'])) {
      $found = app(ProductSearch::class)->search($validated['q']);
      $query->whereIn('products.id', $found['ids']);
  }
  ```

- Ganti baris `$sort = ...` dengan:

  ```php
  $sort = $validated['sort'] ?? ($found !== null ? 'relevance' : 'name_asc');
  ```

- Di `match ($sort)`, tambahkan satu cabang tepat di bawah cabang `'best_selling'`:

  ```php
  'relevance' => ProductSearch::orderByIds($query, $found['ids'] ?? []),
  ```

- Di array data view, tambahkan:

  ```php
  'fuzzy' => $found['fuzzy'] ?? false,
  ```

Di `resources/views/products/index.blade.php`, tepat di atas `@if ($products->isEmpty())`, tambahkan:

```blade
@if ($fuzzy && $products->isNotEmpty())
    <div class="alert alert-info py-2">Tidak ada yang cocok persis dengan "{{ request('q') }}". Mungkin maksud Anda:</div>
@endif
```

Urutan "Paling cocok" tanpa `q` sama dengan "Nama A-Z", karena baris `orderBy('name')` setelah `match` tetap berjalan.

### 5. Ubah harga massal

Di `app/Http/Controllers/BulkPriceController.php`, tambahkan `use App\Services\ProductSearch;` di bagian atas. Di method `create`, ganti blok `if ($q !== '') { ... }` dan `return view(...)` dengan:

```php
$fuzzy = false;
if ($q !== '') {
    $found = app(ProductSearch::class)->search($q);
    $query->whereIn('products.id', $found['ids']);
    $fuzzy = $found['fuzzy'];
}

return view('products.bulk-price', [
    'products' => $query->orderBy('name')->get(),
    'fuzzy' => $fuzzy,
]);
```

Di `resources/views/products/bulk-price.blade.php`, tepat di atas `@if ($products->isEmpty())`, tambahkan blok keterangan yang sama dengan langkah 4.

## Tes yang wajib ada

Buat `tests/Feature/ProductSearchTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Enums\ProductStatus;
use App\Livewire\TransactionForm;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\User;
use App\Services\ProductSearch;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Livewire\Livewire;
use Tests\TestCase;

/**
 * Memakai DatabaseMigrations, bukan RefreshDatabase. Di MySQL/MariaDB, indeks FULLTEXT
 * baru memuat baris setelah transaksi di-commit, sedangkan RefreshDatabase membungkus
 * setiap tes dalam transaksi yang tidak pernah di-commit.
 */
class ProductSearchTest extends TestCase
{
    use DatabaseMigrations;

    private ProductSearch $search;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
        $this->search = app(ProductSearch::class);
    }

    private function product(string $name, string $unit = 'kg', ?string $code = null, int $price = 1000): Product
    {
        $product = Product::factory()->create(['name' => $name, 'unit' => $unit, 'code' => $code]);
        ProductPrice::factory()->for($product)->create(['sell_price' => $price, 'effective_from' => now()->subDay()]);

        return $product;
    }

    private function names(array $ids): array
    {
        $names = Product::whereIn('id', $ids)->pluck('name', 'id');

        return array_map(fn (int $id) => $names[$id], $ids);
    }

    // --- Bagian murni

    public function test_words(): void
    {
        $this->assertSame(['gula', 'pasir'], ProductSearch::words('  Gula, PASIR!! gula '));
        $this->assertSame([], ProductSearch::words(' -*" '));
    }

    public function test_distance_counts_swap_as_one(): void
    {
        $this->assertSame(0, ProductSearch::distance('gula', 'gula'));
        $this->assertSame(1, ProductSearch::distance('gual', 'gula'));
        $this->assertSame(1, ProductSearch::distance('gla', 'gula'));
        $this->assertSame(1, ProductSearch::distance('gulaa', 'gula'));
        $this->assertSame(4, ProductSearch::distance('kopi', 'gula'));
    }

    public function test_allowed_typos_depend_on_word_length(): void
    {
        $this->assertSame(0, ProductSearch::allowedTypos('teh'));
        $this->assertSame(1, ProductSearch::allowedTypos('gula'));
        $this->assertSame(1, ProductSearch::allowedTypos('minyak'));
        $this->assertSame(2, ProductSearch::allowedTypos('detergen'));
    }

    public function test_fuzzy_score(): void
    {
        $this->assertSame(2, ProductSearch::fuzzyScore(['gual', 'pasri'], 'GULA PASIR'));
        $this->assertSame(0, ProductSearch::fuzzyScore(['gul'], 'GULA PASIR'));
        $this->assertNull(ProductSearch::fuzzyScore(['gual'], 'KOPI HITAM'));
        $this->assertNull(ProductSearch::fuzzyScore(['tah'], 'TEH CELUP'));
    }

    // --- Full-text

    public function test_word_order_does_not_matter(): void
    {
        $gula = $this->product('GULA PASIR');
        $this->product('GULA MERAH');

        $result = $this->search->search('pasir gula');

        $this->assertSame([$gula->id], $result['ids']);
        $this->assertFalse($result['fuzzy']);
    }

    public function test_start_of_each_word_is_enough(): void
    {
        $gula = $this->product('GULA PASIR');
        $this->product('KOPI BUBUK');

        $this->assertSame([$gula->id], $this->search->search('gul pas')['ids']);
    }

    public function test_short_words_are_found(): void
    {
        $mi = $this->product('MI INSTAN GORENG', 'dus');
        $this->product('MINYAK GORENG', 'liter');

        $this->assertSame([$mi->id], $this->search->search('mi instan')['ids']);
        $this->assertContains($mi->id, $this->search->search('mi')['ids']);
    }

    public function test_search_by_code(): void
    {
        $sabun = $this->product('SABUN MANDI', 'pcs', 'SBN123');

        $this->assertSame([$sabun->id], $this->search->search('sbn123')['ids']);
    }

    public function test_names_starting_with_first_word_come_first(): void
    {
        $this->product('KECAP MANIS GULA AREN');
        $this->product('GULA PASIR');

        $this->assertSame(['GULA PASIR', 'KECAP MANIS GULA AREN'], $this->names($this->search->search('gula')['ids']));
    }

    public function test_index_follows_insert_update_and_delete(): void
    {
        $product = $this->product('TEH CELUP');
        $this->assertSame([$product->id], $this->search->search('teh')['ids']);

        $product->update(['name' => 'KOPI SACHET']);
        $this->assertSame([], $this->search->search('celup')['ids']);
        $this->assertSame([$product->id], $this->search->search('sachet')['ids']);

        $product->prices()->getQuery()->toBase()->delete();
        $product->delete();
        $this->assertSame([], $this->search->search('sachet')['ids']);
    }

    // --- Typo

    public function test_typo_falls_back_to_similar_names(): void
    {
        $gula = $this->product('GULA PASIR');
        $this->product('KOPI BUBUK');

        $result = $this->search->search('gual pasri');

        $this->assertSame([$gula->id], $result['ids']);
        $this->assertTrue($result['fuzzy']);
    }

    public function test_typo_results_are_ordered_by_fewest_mistakes(): void
    {
        $this->product('MINYAK GORENG');
        $this->product('MINYAK TANAH');

        $this->assertSame(['MINYAK TANAH'], $this->names($this->search->search('minyka tanha')['ids']));
        $this->assertSame(['MINYAK GORENG', 'MINYAK TANAH'], $this->names($this->search->search('minyka')['ids']));
    }

    public function test_no_match_returns_empty(): void
    {
        $this->product('GULA PASIR');

        $result = $this->search->search('detergen');

        $this->assertSame([], $result['ids']);
        $this->assertTrue($result['fuzzy']);
    }

    // --- Pemakai

    public function test_transaction_form_uses_full_text_and_shows_typo_hint(): void
    {
        $this->product('GULA PASIR');
        $this->product('GULA MERAH');

        Livewire::test(TransactionForm::class)
            ->set('items.0.search', 'pasir gula')
            ->assertSet('items.0.fuzzy', false)
            ->assertSee('GULA PASIR')
            ->assertDontSee('GULA MERAH')
            ->assertDontSee('Mungkin maksud Anda')
            ->set('items.0.search', 'gual merha')
            ->assertSet('items.0.fuzzy', true)
            ->assertSee('Tidak ada yang cocok persis. Mungkin maksud Anda:')
            ->assertSee('GULA MERAH');
    }

    public function test_transaction_form_hides_inactive_products(): void
    {
        $this->product('GULA PASIR');
        Product::factory()->create(['name' => 'GULA LAMA', 'status' => ProductStatus::Inactive]);

        $results = Livewire::test(TransactionForm::class)->set('items.0.search', 'gula')->get('items.0.results');

        $this->assertSame(['GULA PASIR'], array_column($results, 'name'));
    }

    public function test_product_list_orders_by_relevance_when_searching(): void
    {
        $this->product('KECAP MANIS GULA AREN');
        $this->product('GULA PASIR');
        $this->product('KOPI');

        $this->get('/products?q=gula')
            ->assertOk()
            ->assertSeeInOrder(['GULA PASIR', 'KECAP MANIS GULA AREN'])
            ->assertDontSee('>KOPI<', false)
            ->assertSee('<option value="relevance" selected', false);

        $this->get('/products?q=gula&sort=name_desc')->assertSeeInOrder(['KECAP MANIS GULA AREN', 'GULA PASIR']);
    }

    public function test_product_list_and_bulk_page_show_typo_notice(): void
    {
        $this->product('GULA PASIR');

        $this->get('/products?q=gual')->assertOk()->assertSee('GULA PASIR')->assertSee('Mungkin maksud Anda');
        $this->get('/products?q=gula')->assertOk()->assertDontSee('Mungkin maksud Anda');
        $this->get('/products/bulk-price?q=gual')->assertOk()->assertSee('GULA PASIR')->assertSee('Mungkin maksud Anda');
    }
}
```

PENTING: tes ini memakai `DatabaseMigrations`, BUKAN `RefreshDatabase`. Di MySQL/MariaDB, indeks FULLTEXT baru memuat baris setelah transaksi database di-commit. `RefreshDatabase` membungkus setiap tes dalam transaksi yang tidak pernah di-commit, sehingga full-text tidak menemukan apa pun dan tes diam-diam hanya menguji jalur salah ketik. Jangan menggantinya.

Buat `tests/e2e/cari-barang-full-text.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

async function newProduct(page, name, unit, price) {
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await page.getByLabel('Satuan').selectOption(unit);
    await page.getByLabel('Harga jual').fill(price);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
}

test('cari barang: urutan kata bebas, awal kata, dan salah ketik', async ({ page }) => {
    const code = `Z${Date.now()}`;
    await newProduct(page, `Kacang Tanah Kupas ${code}`, 'kg', '30000');

    await page.goto('/transactions/create');
    const search = page.getByPlaceholder('Ketik nama barang');

    // Urutan kata bebas dan cukup awal kata.
    await search.fill(`kup tan ${code}`);
    await expect(page.getByRole('button', { name: new RegExp(`KACANG TANAH KUPAS ${code}`) })).toBeVisible();
    await expect(page.getByText('Mungkin maksud Anda')).toHaveCount(0);

    // Salah ketik: tetap ketemu, dengan keterangan.
    await search.fill(`kacnag tnaah ${code}`);
    await expect(page.getByText('Tidak ada yang cocok persis. Mungkin maksud Anda:')).toBeVisible();
    await page.getByRole('button', { name: new RegExp(`KACANG TANAH KUPAS ${code}`) }).click();
    await expect(page.getByLabel('Harga satuan')).toHaveValue('30.000');

    // Daftar barang memakai pencarian yang sama.
    await page.goto(`/products?q=${encodeURIComponent(`tanah kacang ${code}`)}`);
    await expect(page.getByText(`KACANG TANAH KUPAS ${code}`)).toBeVisible();
});
```

Tes lama tidak perlu diubah dan harus tetap lulus.

## Menguji di MySQL (dianjurkan, tidak wajib)

Semua tes berjalan di SQLite. Jika server MySQL atau MariaDB tersedia, jalankan juga seluruh tes di sana untuk memeriksa jalur produksi. Buat database kosong (misalnya `toko_test`), lalu:

```bash
DB_CONNECTION=mysql DB_HOST=127.0.0.1 DB_PORT=3306 DB_DATABASE=toko_test DB_USERNAME=<user> DB_PASSWORD=<sandi> php artisan test
```

Untuk MariaDB, pakai `DB_CONNECTION=mariadb`. Variabel di baris perintah mengalahkan isi `phpunit.xml`. Jika tidak ada server MySQL, tulis di laporan bahwa langkah ini tidak dijalankan.

## Kriteria selesai

- [ ] `php artisan migrate` berhasil.
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua. Jumlah tes bertambah 17.
- [ ] `npm run test:e2e` lulus semua. Jumlah tes bertambah 1.
- [ ] Jika MySQL/MariaDB tersedia: `php artisan test` dengan koneksi MySQL juga lulus semua.
- [ ] Di browser HP: "pasir gula" menemukan "GULA PASIR", "gul pas" juga, dan "gual" menampilkan "Mungkin maksud Anda" dengan GULA.
- [ ] Di daftar barang, mencari menampilkan pilihan urutan "Paling cocok".
- [ ] Barang baru atau barang yang diganti namanya langsung bisa dicari.

Pada laporan selesai, tambahkan dua baris di bawah `Hasil npm run build`:

```
Hasil npm run test:e2e: <jumlah lulus dan gagal, atau "tidak dijalankan" beserta alasannya>
Hasil php artisan test di MySQL: <jumlah lulus dan gagal, atau "tidak dijalankan" beserta alasannya>
```

## Jangan lakukan

- Jangan memasang Laravel Scout, Meilisearch, Elasticsearch, atau paket pencarian lain.
- Jangan menulis SQL khusus database di luar `ProductSearch` dan migrasi tugas ini.
- Jangan memakai `whereFullText()` bawaan Laravel. Fungsi itu tidak mendukung SQLite.
- Jangan mengubah pencarian pelanggan atau nomor transaksi.
- Jangan mengubah `ProductService::findByNameAndUnit`. Pencegahan duplikat harus tetap pencocokan persis.
- Jangan mengganti `DatabaseMigrations` di `ProductSearchTest` dengan `RefreshDatabase`.
- Jangan menghapus atau melemahkan tes agar lulus.
