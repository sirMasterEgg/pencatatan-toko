<?php

namespace App\Support;

class Parse
{
    /**
     * Ubah isian jumlah dari form menjadi angka bertitik desimal.
     *
     * "0,5" dan "0.5" menjadi "0.5", "2" menjadi "2", kosong menjadi null.
     * Isian yang bukan angka dikembalikan apa adanya agar ditolak validasi.
     */
    public static function quantity(mixed $value): mixed
    {
        if ($value === null || is_int($value) || is_float($value)) {
            return $value === null ? null : (string) $value;
        }

        $text = str_replace([' ', ','], ['', '.'], trim((string) $value));

        if ($text === '') {
            return null;
        }

        return preg_match('/^\d+(\.\d+)?$/', $text) === 1 ? $text : $value;
    }

    /**
     * Ubah isian uang dari form menjadi bilangan bulat rupiah.
     *
     * "15.000" menjadi 15000, "15000" menjadi 15000, kosong menjadi null.
     * Isian yang bukan angka dikembalikan apa adanya agar ditolak validasi.
     * Angka yang tidak muat di integer menjadi PHP_INT_MAX, agar ditolak batas harga (tugas 68).
     */
    public static function rupiah(mixed $value): mixed
    {
        if ($value === null || is_int($value)) {
            return $value;
        }

        $text = str_replace(['.', ' '], '', trim((string) $value));

        if ($text === '') {
            return null;
        }

        if (! ctype_digit($text)) {
            return $value;
        }

        return strlen(ltrim($text, '0')) > 18 ? PHP_INT_MAX : (int) $text;
    }
}
