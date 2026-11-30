# Tugas 28: Cari Barang Tahan Salah Ketik

Baca dulu: `00-aturan-umum.md`
Prasyarat: tugas 01 sampai 27 selesai.

## Tujuan

Cari barang sekarang memakai `LIKE '%kata%'`. Salah ketik sedikit saja (`gual` untuk GULA, `minyk` untuk MINYAK) membuat barang tidak ketemu, lalu pemilik cenderung membuat barang baru yang sebenarnya sudah ada.

Setelah tugas ini, cari barang di form transaksi DAN di halaman daftar barang memakai satu kelas baru, `App\Services\ProductSearchService`, yang tahan salah ketik. Semua dikerjakan di PHP, tanpa paket, tanpa layanan luar, dan tanpa SQL khusus satu database. Ini cukup cepat untuk toko dengan katalog di bawah 2.000 barang (diukur: paling lama sekitar 70 ms).

Keputusan pemilik yang sudah diambil: TIDAK memakai Algolia, Meilisearch, Typesense, Laravel Scout, atau FTS database. Jangan memasang paket apa pun.

### Aturan pencarian

| Hal | Aturan |
|---|---|
| Pemecahan kata | Kata kunci dan nama barang diubah ke huruf besar, lalu dipecah menjadi kata. Selain huruf dan angka dianggap pemisah. `gula-pasir 1/2` menjadi `GULA`, `PASIR`, `1`, `2` |
| Cocok persis | Setiap kata kunci ada di dalam salah satu kata barang (`gul pas` cocok dengan GULA PASIR, urutan kata bebas), ATAU kata kunci tanpa spasi ada di dalam nama tanpa spasi (`gulapasir` cocok dengan GULA PASIR) |
| Cocok mirip (salah ketik) | Setiap kata kunci mirip dengan salah satu kata barang, atau dengan awal kata barang (karena pengguna bisa belum selesai mengetik) |
| Batas salah ketik per kata kunci | 1 sampai 3 huruf: 0 salah. 4 sampai 7 huruf: 1 salah. 8 huruf atau lebih: 2 salah |
| Yang dihitung satu salah | Satu huruf ditambah, dihapus, diganti, atau dua huruf bersebelahan tertukar (`GUAL` ke `GULA` = 1) |
| Persis atau mirip | Jika ada barang yang cocok persis, HANYA barang itu yang dikembalikan. Barang mirip baru dipakai jika tidak ada satu pun yang cocok persis. Contoh: ada KOPI BUBUK dan TOPI, mengetik `kopi` hanya menampilkan KOPI BUBUK |
| Urutan hasil persis | Nama A-Z |
| Urutan hasil mirip | Jumlah salah paling sedikit dulu, lalu nama A-Z |
| Kode barang | Ikut dicari HANYA di halaman daftar barang (seperti sebelumnya, `Cari nama atau kode`). Di form transaksi hanya nama |

### Di mana dipakai

| Tempat | Aturan lama | Aturan baru |
|---|---|---|
| Form transaksi, hasil cari dan "Barang yang mirip" | 20 barang pertama menurut nama yang cocok `LIKE`, lalu dikelompokkan per satuan | 20 barang pertama menurut urutan `ProductSearchService`, lalu dikelompokkan per satuan dan urut nama di dalam kelompok seperti tugas 23 |
| Halaman daftar barang (`/products?q=...`) | `name LIKE` atau `code LIKE` | Id dari `ProductSearchService` (nama dan kode), lalu filter lain, urutan pilihan pengguna, dan pagination tetap berjalan seperti sekarang |
| Halaman daftar barang, cara mengirim | Tombol "Cari" | Tetap tombol "Cari". JANGAN dibuat kirim otomatis |
| Cari pelanggan di form transaksi | `LIKE` | Tidak berubah. Pelanggan TIDAK memakai pencarian tahan salah ketik |

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 04/22, `ProductController::index` | Filter `q` dengan `LIKE` di awal query | Filter `q` lewat `ProductSearchService`, diletakkan SETELAH filter satuan, kategori, dan harga |
| 23, `TransactionForm::searchProducts` | `where('name', 'like', ...)->orderBy('name')->limit(20)` | Id dari `ProductSearchService`, ambil 20 pertama, lalu urutkan per satuan seperti sebelumnya |
| 23, keputusan "20 barang pertama yang cocok menurut nama A-Z" | Berlaku | Untuk hasil cocok persis tetap sama (nama A-Z). Untuk hasil mirip, 20 pertama diambil menurut jumlah salah paling sedikit |
| 27 | Pencarian jalan sejak huruf pertama | Tetap. Kata 1 sampai 3 huruf tidak mendapat toleransi salah ketik, jadi huruf pertama tetap memakai cocok persis |

Bentuk data `results` di form transaksi tidak berubah (`id`, `name`, `unit`, `price`). Tidak ada rute, kolom, tabel, migrasi, paket, atau JavaScript baru.

Tes e2e dijalankan seperti di tugas 11. Lihat bagian "Tentang tes e2e" di `11-alur-tambah-barang-dan-pelanggan.md`.

## Yang dibuat

- `app/Services/ProductSearchService.php`
- `tests/Feature/ProductSearchTest.php`
- `tests/e2e/cari-barang-salah-ketik.spec.js`

## Yang diubah

- `app/Livewire/TransactionForm.php` (hanya `use` dan method `searchProducts`)
- `app/Http/Controllers/ProductController.php` (hanya `use` dan method `index`)

## Langkah

### 1. ProductSearchService

Buat `app/Services/ProductSearchService.php` dengan isi persis ini:

```php
<?php

namespace App\Services;

use Illuminate\Database\Eloquent\Builder;

/**
 * Pencarian barang yang tahan salah ketik, dijalankan di PHP tanpa paket tambahan.
 *
 * Aturan:
 * 1. Kata kunci dan nama barang dipecah menjadi kata (huruf dan angka saja), huruf besar.
 * 2. Cocok persis: setiap kata kunci ada di dalam nama (atau kode), atau kata kunci
 *    tanpa spasi ada di dalam nama tanpa spasi ("gulapasir" cocok dengan "GULA PASIR").
 * 3. Jika ada barang yang cocok persis, hanya barang itu yang dikembalikan, urut nama.
 * 4. Jika tidak ada, dipakai cocok mirip: setiap kata kunci boleh salah ketik
 *    (0 salah untuk 1-3 huruf, 1 salah untuk 4-7 huruf, 2 salah untuk 8 huruf atau lebih),
 *    diurutkan dari yang paling sedikit salahnya, lalu nama.
 */
class ProductSearchService
{
    /**
     * Id barang yang cocok dengan kata kunci, sudah diurutkan.
     *
     * @param  Builder  $query  query barang yang sudah difilter (status, dll.)
     * @return list<int>
     */
    public function matchingIds(Builder $query, string $term, bool $includeCode = false): array
    {
        $words = self::words($term);

        if ($words === []) {
            return [];
        }

        $columns = $includeCode ? ['id', 'name', 'code'] : ['id', 'name'];
        $candidates = (clone $query)->toBase()->get($columns)
            ->map(function ($row) use ($includeCode) {
                $text = $row->name.($includeCode && $row->code !== null ? ' '.$row->code : '');

                return [
                    'id' => (int) $row->id,
                    'name' => (string) $row->name,
                    'words' => self::words($text),
                    'compact' => implode('', self::words($text)),
                ];
            });

        $compactTerm = implode('', $words);

        $exact = $candidates
            ->filter(fn (array $c) => str_contains($c['compact'], $compactTerm)
                || collect($words)->every(fn (string $w) => collect($c['words'])->contains(fn (string $cw) => str_contains($cw, $w))))
            ->sortBy('name', SORT_STRING)
            ->pluck('id')
            ->values()
            ->all();

        if ($exact !== []) {
            return $exact;
        }

        return $candidates
            ->map(function (array $c) use ($words) {
                $total = 0;

                foreach ($words as $word) {
                    $best = $this->bestDistance($word, $c['words']);

                    if ($best === null) {
                        return null;
                    }

                    $total += $best;
                }

                return ['id' => $c['id'], 'name' => $c['name'], 'distance' => $total];
            })
            ->filter()
            ->sortBy([['distance', 'asc'], ['name', 'asc']])
            ->pluck('id')
            ->values()
            ->all();
    }

    /**
     * Kata-kata huruf besar dari sebuah teks. Tanda baca dan spasi menjadi pemisah.
     *
     * @return list<string>
     */
    public static function words(?string $text): array
    {
        $parts = preg_split('/[^\p{L}\p{N}]+/u', mb_strtoupper(trim((string) $text)), -1, PREG_SPLIT_NO_EMPTY);

        return array_values($parts ?: []);
    }

    /**
     * Jumlah salah ketik yang dibolehkan untuk satu kata kunci.
     */
    public static function allowedTypos(string $word): int
    {
        $length = mb_strlen($word);

        return match (true) {
            $length >= 8 => 2,
            $length >= 4 => 1,
            default => 0,
        };
    }

    /**
     * Jarak terkecil antara kata kunci dan kata-kata barang, atau null jika
     * melebihi batas salah ketik. Kata barang juga dibandingkan dengan awalannya,
     * karena pengguna bisa saja belum selesai mengetik ("MINY" untuk "MINYAK").
     *
     * @param  list<string>  $candidateWords
     */
    private function bestDistance(string $word, array $candidateWords): ?int
    {
        $allowed = self::allowedTypos($word);

        if ($allowed === 0) {
            return null;
        }

        $length = mb_strlen($word);
        $best = null;

        foreach ($candidateWords as $candidate) {
            $options = [$candidate];

            foreach ([$length - 1, $length, $length + 1] as $prefixLength) {
                if ($prefixLength > 0 && $prefixLength < mb_strlen($candidate)) {
                    $options[] = mb_substr($candidate, 0, $prefixLength);
                }
            }

            foreach ($options as $option) {
                if (abs(mb_strlen($option) - $length) > $allowed) {
                    continue;
                }

                $distance = self::distance($word, $option);

                if ($distance <= $allowed && ($best === null || $distance < $best)) {
                    $best = $distance;
                }
            }
        }

        return $best;
    }

    /**
     * Jarak salah ketik antara dua kata: jumlah huruf yang ditambah, dihapus,
     * diganti, atau ditukar dengan huruf sebelahnya ("GUAL" ke "GULA" = 1).
     */
    public static function distance(string $a, string $b): int
    {
        $a = mb_str_split($a);
        $b = mb_str_split($b);
        $lenA = count($a);
        $lenB = count($b);

        $d = [];
        for ($i = 0; $i <= $lenA; $i++) {
            $d[$i] = [$i];
        }
        for ($j = 0; $j <= $lenB; $j++) {
            $d[0][$j] = $j;
        }

        for ($i = 1; $i <= $lenA; $i++) {
            for ($j = 1; $j <= $lenB; $j++) {
                $cost = $a[$i - 1] === $b[$j - 1] ? 0 : 1;
                $d[$i][$j] = min(
                    $d[$i - 1][$j] + 1,
                    $d[$i][$j - 1] + 1,
                    $d[$i - 1][$j - 1] + $cost,
                );

                if ($i > 1 && $j > 1 && $a[$i - 1] === $b[$j - 2] && $a[$i - 2] === $b[$j - 1]) {
                    $d[$i][$j] = min($d[$i][$j], $d[$i - 2][$j - 2] + 1);
                }
            }
        }

        return $d[$lenA][$lenB];
    }
}
```

Penjelasan:

- `matchingIds` menerima query barang yang SUDAH difilter (misalnya `Product::selectable()`), lalu mengambil kolom `id`, `name` (dan `code`) ke PHP. Query asli tidak diubah karena memakai `clone`.
- `toBase()->get($columns)` mengambil baris mentah tanpa membuat model Eloquent, jadi lebih ringan.
- `distance` adalah jarak Damerau-Levenshtein (versi "optimal string alignment"). Fungsi `levenshtein()` bawaan PHP TIDAK dipakai, karena tidak menghitung huruf tertukar sebagai satu salah dan tidak aman untuk huruf non-ASCII.
- Hasil cocok persis dikembalikan lebih dulu dan langsung berhenti. Perhitungan jarak hanya jalan jika tidak ada yang cocok persis, jadi pencarian biasa tetap cepat.
- `bestDistance` mengembalikan `null` untuk kata 1 sampai 3 huruf, karena batas salahnya 0 dan kecocokan tanpa salah sudah ditangani bagian cocok persis.

### 2. TransactionForm::searchProducts

Di `app/Livewire/TransactionForm.php`, tambahkan `use` ini di antara `use App\Services\CustomerPriceService;` dan `use App\Services\TransactionService;`:

```php
use App\Services\ProductSearchService;
```

Lalu ganti seluruh method `searchProducts` (termasuk komentar di atasnya) dengan:

```php
    /**
     * Maksimal 20 barang yang cocok menurut ProductSearchService (tahan salah ketik),
     * dikelompokkan per satuan (urutan satuan mengikuti config('shop.units')),
     * lalu urut nama di dalam kelompok.
     */
    private function searchProducts(string $term): array
    {
        $unitOrder = array_flip(config('shop.units'));
        $ids = array_slice(app(ProductSearchService::class)->matchingIds(Product::selectable(), $term), 0, 20);

        return Product::query()
            ->with('currentPrice')
            ->whereIn('id', $ids)
            ->get()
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
    }
```

Penjelasan:

- `array_slice(..., 0, 20)` memotong SEBELUM pengelompokan, sama seperti `limit(20)` di tugas 23.
- `Product::selectable()` tetap dipakai sebagai query awal, jadi barang nonaktif dan digabung tetap tidak muncul.
- Method `searchCustomers` TIDAK diubah.

### 3. ProductController::index

Di `app/Http/Controllers/ProductController.php`, tambahkan `use` ini di atas `use App\Services\ProductService;`:

```php
use App\Services\ProductSearchService;
```

Ubah tanda tangan method `index` menjadi:

```php
    public function index(Request $request, ProductSearchService $productSearch): View
```

Hapus blok ini (ada tepat setelah filter status):

```php
        if (! empty($validated['q'])) {
            $term = '%'.$validated['q'].'%';
            $query->where(fn ($q) => $q->where('name', 'like', $term)->orWhere('code', 'like', $term));
        }

```

Lalu tambahkan blok ini tepat SETELAH blok filter `max_price` dan SEBELUM baris `$sort = $validated['sort'] ?? 'name_asc';`:

```php
        if (! empty($validated['q'])) {
            $query->whereIn('products.id', $productSearch->matchingIds($query, $validated['q'], includeCode: true));
        }

```

Penjelasan:

- Blok dipindah ke bawah agar pencarian berjalan pada barang yang sudah lolos filter status, satuan, kategori, dan harga. Jadi aturan "mirip hanya jika tidak ada yang persis" dihitung dari barang yang memang tampil.
- `matchingIds` meng-`clone` query, jadi `$query` tidak rusak dan bisa langsung diberi `whereIn`.
- Urutan dari pilihan pengguna (`sort`) dan `paginate` di bawahnya TIDAK diubah.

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
use App\Services\ProductSearchService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use Tests\TestCase;

class ProductSearchTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    private function product(string $name, string $unit = 'pcs', array $extra = []): Product
    {
        $product = Product::factory()->create(array_merge(['name' => $name, 'unit' => $unit], $extra));
        ProductPrice::factory()->for($product)->create(['sell_price' => 1000]);

        return $product;
    }

    /** @return list<string> */
    private function names(string $term): array
    {
        $ids = app(ProductSearchService::class)->matchingIds(Product::selectable(), $term);

        return array_map(fn (int $id) => Product::find($id)->name, $ids);
    }

    public function test_distance_counts_typos_including_swapped_letters(): void
    {
        $this->assertSame(0, ProductSearchService::distance('KOPI', 'KOPI'));
        $this->assertSame(1, ProductSearchService::distance('GUAL', 'GULA'));
        $this->assertSame(1, ProductSearchService::distance('MINYK', 'MINYAK'));
        $this->assertSame(1, ProductSearchService::distance('BERAS', 'BERAZ'));
        $this->assertSame(1, ProductSearchService::distance('SABNU', 'SABUN'));
        $this->assertSame(2, ProductSearchService::distance('SABUT', 'SABNU'));
    }

    public function test_allowed_typos_depend_on_word_length(): void
    {
        $this->assertSame(0, ProductSearchService::allowedTypos('TEH'));
        $this->assertSame(1, ProductSearchService::allowedTypos('GULA'));
        $this->assertSame(1, ProductSearchService::allowedTypos('MENTEGA'));
        $this->assertSame(2, ProductSearchService::allowedTypos('MARGARIN'));
    }

    public function test_exact_matches_are_sorted_by_name(): void
    {
        $this->product('GULA PASIR');
        $this->product('GULA MERAH');
        $this->product('KOPI');

        $this->assertSame(['GULA MERAH', 'GULA PASIR'], $this->names('gula'));
    }

    public function test_every_word_must_match_in_any_order(): void
    {
        $this->product('GULA PASIR');
        $this->product('GULA MERAH');

        $this->assertSame(['GULA PASIR'], $this->names('pasir gula'));
        $this->assertSame(['GULA PASIR'], $this->names('gul pas'));
    }

    public function test_search_without_spaces_matches_name_with_spaces(): void
    {
        $this->product('GULA PASIR');

        $this->assertSame(['GULA PASIR'], $this->names('gulapasir'));
    }

    public function test_typo_finds_product_when_nothing_matches_exactly(): void
    {
        $this->product('GULA PASIR');
        $this->product('MINYAK GORENG');
        $this->product('MARGARIN');

        $this->assertSame(['GULA PASIR'], $this->names('gual'));
        $this->assertSame(['MINYAK GORENG'], $this->names('minyk goreng'));
        $this->assertSame(['MINYAK GORENG'], $this->names('mnyak'));
        $this->assertSame(['MARGARIN'], $this->names('margarn'));
        $this->assertSame([], $this->names('margrn'));
    }

    public function test_similar_products_are_hidden_when_exact_match_exists(): void
    {
        $this->product('KOPI BUBUK');
        $this->product('TOPI');

        $this->assertSame(['KOPI BUBUK'], $this->names('kopi'));
    }

    public function test_short_words_get_no_typo_tolerance(): void
    {
        $this->product('TEH CELUP');

        $this->assertSame([], $this->names('tek'));
    }

    public function test_typo_results_are_sorted_by_fewest_typos_then_name(): void
    {
        $this->product('DETERGEN');
        $this->product('DETERJEN');

        $this->assertSame(['DETERJEN', 'DETERGEN'], $this->names('deterjem'));
        $this->assertSame(['DETERGEN', 'DETERJEN'], $this->names('detergan'));
    }

    public function test_empty_term_returns_nothing(): void
    {
        $this->product('GULA PASIR');

        $this->assertSame([], $this->names('   '));
        $this->assertSame([], $this->names('-'));
    }

    public function test_transaction_form_search_tolerates_typo_and_skips_inactive(): void
    {
        $this->product('GULA PASIR', 'kg');
        $this->product('GULA BATU', 'pak', ['status' => ProductStatus::Inactive]);

        $results = Livewire::test(TransactionForm::class)->set('items.0.search', 'gual')->get('items.0.results');

        $this->assertSame(['GULA PASIR'], array_column($results, 'name'));
    }

    public function test_product_list_search_tolerates_typo_and_matches_code(): void
    {
        $this->product('GULA PASIR', 'kg', ['code' => 'GP-01']);
        $this->product('KOPI BUBUK');

        $this->get('/products?q=gual')->assertOk()->assertSee('GULA PASIR')->assertDontSee('KOPI BUBUK');
        $this->get('/products?q=gp-01')->assertOk()->assertSee('GULA PASIR')->assertDontSee('KOPI BUBUK');
    }

    public function test_product_list_search_respects_other_filters(): void
    {
        $this->product('GULA PASIR', 'kg');
        $this->product('GULA SACHET', 'pcs');

        $this->get('/products?q=gula&unit=kg')->assertOk()->assertSee('GULA PASIR')->assertDontSee('GULA SACHET');
    }
}
```

Buat `tests/e2e/cari-barang-salah-ketik.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

test('cari barang tahan salah ketik di form transaksi dan daftar barang', async ({ page }) => {
    const tag = `Q${Date.now()}`;
    const name = `Kerupuk Udang ${tag}`;

    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await page.getByLabel('Satuan').selectOption('pak');
    await page.getByLabel('Harga jual').fill('12000');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);

    await page.goto('/transactions/create');
    await page.getByPlaceholder('Ketik nama barang').fill(`krupuk udnag ${tag}`);
    const result = page.getByRole('button', { name: new RegExp(`KERUPUK UDANG ${tag}`) });
    await expect(result).toBeVisible();
    await result.click();
    await expect(page.getByLabel('Harga satuan')).toHaveValue('12.000');

    await page.goto('/products');
    await page.getByPlaceholder('Cari nama atau kode').fill(`kerupk ${tag}`);
    await page.getByRole('button', { name: 'Cari', exact: true }).click();
    await expect(page.getByText(`KERUPUK UDANG ${tag}`)).toBeVisible();
});
```

Tes lama tidak perlu diubah dan harus tetap lulus, termasuk dua tes cari barang dari tugas 23, tes `/products?q=gula` dari tugas 04, dan empat tes dari tugas 27.

## Kriteria selesai

- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua. Jumlah tes bertambah 13.
- [ ] `npm run test:e2e` lulus semua. Jumlah tes bertambah 1.
- [ ] `composer.json` dan `package.json` tidak berubah.
- [ ] Di browser HP, form transaksi: mengetik `gual` menampilkan barang GULA. Mengetik `kopi` tidak menampilkan barang yang hanya mirip (misalnya TOPI) jika ada barang KOPI.
- [ ] Hasil cari tetap dikelompokkan per satuan seperti tugas 23.
- [ ] Halaman daftar barang: `gual` lalu tekan "Cari" menampilkan barang GULA. Mencari kode barang tetap bisa. Filter satuan dan urutan tetap bekerja bersama pencarian.

Pada laporan selesai, tambahkan baris `Hasil npm run test:e2e: <jumlah lulus dan gagal, atau "tidak dijalankan" beserta alasannya>` di bawah `Hasil npm run build`.

## Jangan lakukan

- Jangan memasang paket apa pun (Laravel Scout, Algolia, Meilisearch, Typesense, TNTSearch, dan lain-lain).
- Jangan memakai fungsi `levenshtein()`, `similar_text()`, `soundex()`, atau `metaphone()` bawaan PHP. Pakai `ProductSearchService::distance`.
- Jangan menulis SQL khusus satu database (FTS5, `MATCH ... AGAINST`, `SOUNDEX`, `REPLACE` di SQL).
- Jangan menambah kolom, indeks, tabel, atau cache untuk pencarian.
- Jangan mengubah `searchCustomers` atau pencarian di halaman daftar pelanggan.
- Jangan membuat halaman daftar barang mengirim form otomatis.
- Jangan menulis logika pencarian barang di luar `ProductSearchService`.
- Jangan menghapus atau melemahkan tes agar lulus.
