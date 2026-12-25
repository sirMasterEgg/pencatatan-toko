<?php

namespace App\Http\Controllers;

use App\Models\Unit;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Tambah, ubah, dan hapus satuan dari halaman Pengaturan.
 * Nama satuan tidak bisa diubah, karena sudah tersalin di barang dan nota lama.
 */
class UnitController extends Controller
{
    private const COLOR_RULES = ['nullable', 'string', 'regex:/^#[0-9a-f]{6}$/D'];

    private const COLOR_MESSAGE = 'Warna tidak dikenali. Pilih lagi warnanya.';

    public function store(Request $request): RedirectResponse
    {
        // Impor CSV mencocokkan satuan dalam huruf kecil, jadi nama satuan selalu huruf kecil.
        $request->merge(['name' => mb_strtolower(trim((string) $request->string('name')))]);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:20', Rule::unique('units', 'name')],
            'allows_decimal' => ['nullable', 'boolean'],
            'color' => self::COLOR_RULES,
        ], [
            'name.unique' => 'Satuan ini sudah ada.',
            'color.regex' => self::COLOR_MESSAGE,
        ], [
            'name' => 'nama satuan',
        ]);

        $unit = Unit::create([
            'name' => $data['name'],
            'allows_decimal' => $data['allows_decimal'] ?? false,
            'color' => $data['color'] ?? null,
        ]);

        return redirect()->route('settings')->with('success', "Satuan {$unit->name} ditambahkan.");
    }

    public function update(Request $request, Unit $unit): RedirectResponse
    {
        // Desimal dan warna diubah terpisah di layar, jadi cukup salah satu yang dikirim.
        $data = $request->validate([
            'allows_decimal' => [Rule::requiredIf(! $request->has('color')), 'boolean'],
            'color' => self::COLOR_RULES,
        ], ['color.regex' => self::COLOR_MESSAGE]);
        $unit->update($data);

        if (! array_key_exists('allows_decimal', $data)) {
            return redirect()->route('settings')->with('success', "Warna satuan {$unit->name} disimpan.");
        }

        return redirect()->route('settings')->with('success', $unit->allows_decimal
            ? "Jumlah untuk satuan {$unit->name} sekarang boleh desimal."
            : "Jumlah untuk satuan {$unit->name} sekarang harus bilangan bulat.");
    }

    public function destroy(Unit $unit): RedirectResponse
    {
        if ($unit->products()->exists()) {
            return redirect()->route('settings')->with('error', "Satuan {$unit->name} masih dipakai barang, jadi tidak bisa dihapus.");
        }

        if (Unit::query()->count() === 1) {
            return redirect()->route('settings')->with('error', 'Harus ada minimal satu satuan.');
        }

        $unit->delete();

        return redirect()->route('settings')->with('success', "Satuan {$unit->name} dihapus.");
    }
}
