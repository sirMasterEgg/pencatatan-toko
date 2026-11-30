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
