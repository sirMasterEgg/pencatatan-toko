<?php

namespace App\Services;

use App\Enums\ProductStatus;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\Unit;
use App\Support\Format;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Ekspor dan impor barang lewat CSV.
 *
 * Barang dicocokkan lewat nama dan satuan, bukan id, agar file dari server lain (misalnya situs uji) tidak salah sasaran.
 * Sel kosong dan kolom yang tidak ada berarti "tidak diubah". Baris yang bermasalah dilewati, baris lain tetap disimpan.
 *
 * @phpstan-type Change array{label: string, from: string, to: string}
 * @phpstan-type PlanRow array{line: int, type: 'create'|'update'|'unchanged'|'error', name: string, unit: string, changes: list<Change>, errors: list<string>, product: ?Product, values: array<string, mixed>}
 * @phpstan-type Plan array{rows: list<PlanRow>, ignored: list<string>}
 */
class ProductCsvService
{
    public const MAX_ROWS = 2000;

    public const PRICE_NOTE = 'Impor CSV';

    /**
     * Kolom CSV: kunci => judul kolom. Urutan ini dipakai di file ekspor.
     */
    public const COLUMNS = [
        'name' => 'Nama',
        'unit' => 'Satuan',
        'code' => 'Kode',
        'sell_price' => 'Harga jual',
        'cost_price' => 'Harga modal',
        'tags' => 'Tag',
        'status' => 'Status',
        'include_handling_cost' => 'Tambahkan ongkos',
        'handling_cost_override' => 'Ongkos khusus',
    ];

    private const STATUSES = [ProductStatus::Active, ProductStatus::NeedsReview, ProductStatus::Inactive];

    /** @var list<string>|null */
    private ?array $units = null;

    public function __construct(private ProductService $products) {}

    /**
     * Daftar satuan, dibaca sekali untuk seluruh baris file.
     *
     * @return list<string>
     */
    private function units(): array
    {
        return $this->units ??= Unit::names();
    }

    /**
     * Isi file CSV. BOM di awal membuat Excel membaca huruf non-ASCII dengan benar.
     *
     * @param  iterable<Product>  $products  dengan relasi currentPrice dan tags
     */
    public function export(iterable $products): string
    {
        $lines = [array_values(self::COLUMNS)];

        foreach ($products as $product) {
            $lines[] = array_map(self::escapeFormula(...), [
                $product->name,
                $product->unit,
                (string) $product->code,
                (string) self::price($product)?->sell_price,
                (string) self::price($product)?->cost_price,
                $product->tags->pluck('name')->implode(', '),
                self::status($product)->label(),
                $product->include_handling_cost ? 'Ya' : 'Tidak',
                (string) $product->handling_cost_override,
            ]);
        }

        $stream = fopen('php://temp', 'r+') ?: throw new \RuntimeException('Tidak bisa membuat file sementara.');
        foreach ($lines as $line) {
            fputcsv($stream, $line, ',', '"', '', "\r\n");
        }
        rewind($stream);
        $csv = (string) stream_get_contents($stream);
        fclose($stream);

        return "\u{FEFF}".$csv;
    }

    /**
     * Ubah isi file unggahan menjadi UTF-8 tanpa BOM.
     */
    public static function toUtf8(string $content): string
    {
        if (str_starts_with($content, "\xFF\xFE") || str_starts_with($content, "\xFE\xFF")) {
            $content = (string) mb_convert_encoding($content, 'UTF-8', 'UTF-16');
        } elseif (! mb_check_encoding($content, 'UTF-8')) {
            $content = (string) mb_convert_encoding($content, 'UTF-8', 'Windows-1252');
        }

        return str_starts_with($content, "\u{FEFF}") ? substr($content, 3) : $content;
    }

    /**
     * Hitung apa yang akan terjadi pada setiap baris, tanpa menyimpan apa pun.
     *
     * @return Plan
     *
     * @throws ValidationException jika filenya sendiri tidak bisa dipakai
     */
    public function plan(string $csv): array
    {
        [$records, $ignored] = $this->parse($csv);

        $byKey = [];
        $byCode = [];
        foreach (Product::query()->with('currentPrice', 'tags')->orderBy('id')->get() as $product) {
            if ($product->code !== null) {
                $byCode[mb_strtolower($product->code)] = $product->id;
            }
            if (self::status($product) === ProductStatus::Merged) {
                continue;
            }
            // Barang nonaktif kalah oleh barang aktif bernama dan bersatuan sama.
            $key = self::key($product->name, $product->unit);
            if (! isset($byKey[$key]) || self::status($byKey[$key]) === ProductStatus::Inactive) {
                $byKey[$key] = $product;
            }
        }

        $rows = [];
        $seen = [];
        $codesInFile = [];

        foreach ($records as $line => $cells) {
            [$values, $errors] = $this->values($cells);
            $name = $values['name'] ?? '';
            $unit = $values['unit'] ?? '';
            $key = self::key($name, $unit);
            $product = $byKey[$key] ?? null;

            if ($name !== '' && $unit !== '') {
                if (isset($seen[$key])) {
                    $errors[] = "Nama dan satuan sama dengan baris {$seen[$key]}.";
                }
                $seen[$key] ??= $line;
            }

            if (isset($values['code'])) {
                $code = mb_strtolower($values['code']);
                if (isset($byCode[$code]) && $byCode[$code] !== $product?->id) {
                    $errors[] = "Kode \"{$values['code']}\" sudah dipakai barang lain.";
                } elseif (isset($codesInFile[$code])) {
                    $errors[] = "Kode \"{$values['code']}\" sama dengan baris {$codesInFile[$code]}.";
                }
                $codesInFile[$code] ??= $line;
            }

            if (! isset($values['sell_price']) && ($product === null || self::price($product) === null)
                && ($product === null || isset($values['cost_price'])) && ! isset($errors['sell_price'])) {
                $errors[] = 'Harga jual wajib diisi karena barang ini belum punya harga.';
            }

            $changes = $errors === [] ? $this->changes($product, $values) : [];

            $rows[] = [
                'line' => $line,
                'type' => match (true) {
                    $errors !== [] => 'error',
                    $product === null => 'create',
                    $changes === [] => 'unchanged',
                    default => 'update',
                },
                'name' => $name,
                'unit' => $unit,
                'changes' => $changes,
                'errors' => array_values($errors),
                'product' => $product,
                'values' => $values,
            ];
        }

        return ['rows' => $rows, 'ignored' => $ignored];
    }

    /**
     * Simpan baris yang bisa dipakai dalam satu transaksi database. Harga yang berubah menambah riwayat harga.
     *
     * @return array{created: int, updated: int, skipped: int}
     */
    public function import(string $csv): array
    {
        return DB::transaction(function () use ($csv) {
            $result = ['created' => 0, 'updated' => 0, 'skipped' => 0];

            foreach ($this->plan($csv)['rows'] as $row) {
                if ($row['type'] === 'create') {
                    $this->create($row['values']);
                    $result['created']++;
                } elseif ($row['type'] === 'update' && $row['product'] !== null) {
                    $this->update($row['product'], $row['values']);
                    $result['updated']++;
                } elseif ($row['type'] === 'error') {
                    $result['skipped']++;
                }
            }

            return $result;
        });
    }

    /**
     * @param  array<string, mixed>  $values
     */
    private function create(array $values): void
    {
        $this->products->create(
            name: $values['name'],
            unit: $values['unit'],
            sellPrice: $values['sell_price'],
            costPrice: $values['cost_price'] ?? null,
            status: $values['status'] ?? ProductStatus::Active,
            tags: $values['tags'] ?? [],
            code: $values['code'] ?? null,
            includeHandlingCost: $values['include_handling_cost'] ?? false,
            handlingCostOverride: $values['handling_cost_override'] ?? null,
        );
    }

    /**
     * @param  array<string, mixed>  $values
     */
    private function update(Product $product, array $values): void
    {
        $product->update(array_intersect_key($values, array_flip(['code', 'status', 'include_handling_cost', 'handling_cost_override'])));

        if (isset($values['tags'])) {
            $this->products->syncTags($product, $values['tags']);
        }

        $current = self::price($product);
        $sellPrice = $values['sell_price'] ?? $current?->sell_price;
        $costPrice = $values['cost_price'] ?? $current?->cost_price;

        if ($sellPrice !== null && ($sellPrice !== $current?->sell_price || $costPrice !== $current->cost_price)) {
            $this->products->addPrice($product, $sellPrice, $costPrice, self::PRICE_NOTE);
        }
    }

    /**
     * Perbedaan isi baris dengan barang sekarang, sebagai teks untuk pratinjau. Barang baru: semua isian.
     *
     * @param  array<string, mixed>  $values
     * @return list<Change>
     */
    private function changes(?Product $product, array $values): array
    {
        $current = $product === null ? [] : [
            'code' => $product->code,
            'sell_price' => self::price($product)?->sell_price,
            'cost_price' => self::price($product)?->cost_price,
            'tags' => $product->tags->pluck('name')->all(),
            'status' => self::status($product),
            'include_handling_cost' => $product->include_handling_cost,
            'handling_cost_override' => $product->handling_cost_override,
        ];

        $changes = [];
        foreach (self::COLUMNS as $column => $label) {
            if (in_array($column, ['name', 'unit'], true) || ! isset($values[$column])) {
                continue;
            }

            $from = self::display($column, $current[$column] ?? null);
            $to = self::display($column, $values[$column]);
            if ($from !== $to) {
                $changes[] = ['label' => $label, 'from' => $from, 'to' => $to];
            }
        }

        return $changes;
    }

    private static function display(string $column, mixed $value): string
    {
        if ($value === null) {
            return '';
        }

        if ($column === 'tags') {
            $tags = ProductService::normalizeTags($value);
            sort($tags);

            return implode(', ', $tags);
        }

        return match (true) {
            $value instanceof ProductStatus => $value->label(),
            is_bool($value) => $value ? 'Ya' : 'Tidak',
            is_int($value) => Format::rupiah($value),
            default => (string) $value,
        };
    }

    /**
     * Baca baris CSV. Pemisah kolom koma, titik koma (Excel Indonesia), atau tab ditebak dari baris judul.
     *
     * @return array{array<int, array<string, string>>, list<string>} isi per nomor baris, dan judul kolom yang tidak dikenal
     */
    private function parse(string $csv): array
    {
        $csv = ltrim(str_replace(["\r\n", "\r"], "\n", $csv), "\n");
        $firstLine = strtok($csv, "\n") ?: '';
        $counts = array_map(fn (string $delimiter) => substr_count($firstLine, $delimiter), [',' => ',', ';' => ';', "\t" => "\t"]);
        arsort($counts);
        $delimiter = (string) array_key_first($counts);

        $stream = fopen('php://temp', 'r+') ?: throw new \RuntimeException('Tidak bisa membuat file sementara.');
        fwrite($stream, $csv);
        rewind($stream);

        $known = [];
        foreach (self::COLUMNS as $column => $label) {
            $known[mb_strtolower($label)] = $column;
        }

        $header = [];
        $ignored = [];
        foreach (fgetcsv($stream, null, $delimiter, '"', '') ?: [] as $index => $title) {
            $title = trim((string) $title);
            $column = $known[mb_strtolower($title)] ?? null;
            if ($column !== null && ! in_array($column, $header, true)) {
                $header[$index] = $column;
            } elseif ($title !== '') {
                $ignored[] = $title;
            }
        }

        $missing = array_diff(['name', 'unit'], $header);
        if ($missing !== []) {
            $labels = implode(' dan ', array_map(fn (string $column) => self::COLUMNS[$column], $missing));
            throw ValidationException::withMessages(['file' => "Kolom {$labels} tidak ditemukan di baris pertama file."]);
        }

        $records = [];
        $line = 1;
        while (($cells = fgetcsv($stream, null, $delimiter, '"', '')) !== false) {
            $line++;
            $record = [];
            foreach ($header as $index => $column) {
                $record[$column] = self::unescapeFormula(trim((string) ($cells[$index] ?? '')));
            }
            if (implode('', $record) !== '') {
                $records[$line] = $record;
            }
        }
        fclose($stream);

        if ($records === []) {
            throw ValidationException::withMessages(['file' => 'File tidak berisi barang.']);
        }
        if (count($records) > self::MAX_ROWS) {
            throw ValidationException::withMessages(['file' => 'Paling banyak '.Format::thousands(self::MAX_ROWS).' barang dalam satu file.']);
        }

        return [$records, $ignored];
    }

    /**
     * Ubah teks sel menjadi nilai. Sel kosong tidak ikut di hasil.
     *
     * @param  array<string, string>  $cells
     * @return array{array<string, mixed>, array<int|string, string>} nilai dan pesan galat
     */
    private function values(array $cells): array
    {
        $values = [];
        $errors = [];

        foreach ($cells as $column => $text) {
            if ($text === '') {
                continue;
            }

            $label = self::COLUMNS[$column];
            switch ($column) {
                case 'name':
                    $values[$column] = ProductService::normalizeName($text);
                    if (mb_strlen($text) > 255) {
                        $errors[$column] = 'Nama paling banyak 255 huruf.';
                    }
                    break;
                case 'unit':
                    $values[$column] = mb_strtolower($text);
                    if (! in_array($values[$column], $this->units(), true)) {
                        $errors[$column] = "Satuan \"{$text}\" tidak dikenal. Pilihan: ".implode(', ', $this->units()).'.';
                    }
                    break;
                case 'code':
                    if (preg_match('/^\d+([.,]\d+)?E\+?\d+$/i', $text) === 1) {
                        // Barcode panjang yang dibulatkan Excel, contoh 8,99E+12. Angka aslinya sudah hilang.
                        $errors[$column] = "Kode \"{$text}\" sudah diubah oleh Excel. Ubah format kolom Kode menjadi Teks, lalu isi ulang kodenya.";
                    } elseif (mb_strlen($text) > 255) {
                        $errors[$column] = 'Kode paling banyak 255 huruf.';
                    } else {
                        $values[$column] = $text;
                    }
                    break;
                case 'tags':
                    $tags = ProductService::normalizeTags(preg_split('/[,;]/', $text) ?: []);
                    if (count($tags) > ProductBulkService::MAX_TAGS) {
                        $errors[$column] = 'Tag paling banyak '.ProductBulkService::MAX_TAGS.'.';
                    } elseif (array_filter($tags, fn (string $tag) => mb_strlen($tag) > 50) !== []) {
                        $errors[$column] = 'Nama tag paling banyak 50 huruf.';
                    } elseif ($tags !== []) {
                        $values[$column] = $tags;
                    }
                    break;
                case 'status':
                    foreach (self::STATUSES as $status) {
                        if (mb_strtolower($text) === mb_strtolower($status->label())) {
                            $values[$column] = $status;
                        }
                    }
                    if (! isset($values[$column])) {
                        $errors[$column] = "Status \"{$text}\" tidak dikenal. Pilihan: "
                            .implode(', ', array_map(fn (ProductStatus $status) => $status->label(), self::STATUSES)).'.';
                    }
                    break;
                case 'include_handling_cost':
                    $answer = ['ya' => true, 'tidak' => false][mb_strtolower($text)] ?? null;
                    if ($answer === null) {
                        $errors[$column] = "{$label} diisi Ya atau Tidak.";
                    } else {
                        $values[$column] = $answer;
                    }
                    break;
                default:
                    $amount = self::money($text);
                    if ($amount === null) {
                        $errors[$column] = "{$label} \"{$text}\" bukan angka rupiah yang benar.";
                    } elseif ($amount > config('shop.max_price')) {
                        $errors[$column] = "{$label} tidak boleh lebih dari ".Format::rupiah(config('shop.max_price')).'.';
                    } else {
                        $values[$column] = $amount;
                    }
            }
        }

        foreach (['name', 'unit'] as $column) {
            if (! isset($values[$column])) {
                $errors[$column] = self::COLUMNS[$column].' wajib diisi.';
            }
        }

        return [$values, $errors];
    }

    /**
     * Uang dari aplikasi spreadsheet: "15000", "15.000", "15,000", "Rp15.000", "15.000,00", atau "15000.00".
     * Lebih ketat dari Parse::rupiah(), yang membaca "15000.00" sebagai 1500000. Null jika bukan rupiah bulat.
     */
    private static function money(string $text): ?int
    {
        $text = (string) preg_replace('/^Rp\.?|[\s\x{00A0}]/iu', '', $text);
        $text = (string) preg_replace('/[.,]00?$/', '', $text);

        if (preg_match('/^(\d+|\d{1,3}(\.\d{3})+|\d{1,3}(,\d{3})+)$/', $text) !== 1) {
            return null;
        }

        $digits = ltrim(str_replace(['.', ','], '', $text), '0');

        return strlen($digits) > 18 ? PHP_INT_MAX : (int) $digits;
    }

    private static function price(Product $product): ?ProductPrice
    {
        $price = $product->currentPrice;

        return $price instanceof ProductPrice ? $price : null;
    }

    private static function status(Product $product): ProductStatus
    {
        /** @var ProductStatus $status */
        $status = $product->getAttribute('status');

        return $status;
    }

    private static function key(string $name, string $unit): string
    {
        return mb_strtolower(trim($name)).'|'.$unit;
    }

    /**
     * Teks berawalan =, +, -, atau @ dijalankan spreadsheet sebagai rumus. Diberi tanda petik, dan dibuang lagi saat impor.
     */
    private static function escapeFormula(string $text): string
    {
        return preg_match('/^[=+\-@]/', $text) === 1 ? "'".$text : $text;
    }

    private static function unescapeFormula(string $text): string
    {
        return preg_match('/^\'[=+\-@]/', $text) === 1 ? substr($text, 1) : $text;
    }
}
