<?php

namespace App\Http\Controllers;

use App\Models\HandlingCost;
use App\Support\Parse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

/**
 * Menyimpan ongkos kirim + bongkar umum dari halaman Pengaturan. Nilainya dipakai barang yang menyalakan "Tambahkan ongkos kirim + bongkar"
 * dan tidak punya ongkos khusus, jadi harga modal tidak perlu ditambah ongkir lagi.
 */
class HandlingCostController extends Controller
{
    public function update(Request $request): RedirectResponse
    {
        $request->merge([
            'amount' => Parse::rupiah($request->input('amount')) ?? 0,
        ]);

        $data = $request->validate([
            'amount' => ['required', 'integer', 'min:0', 'max:'.config('shop.max_price')],
        ], [], [
            'amount' => 'ongkos kirim + bongkar',
        ]);

        $costs = HandlingCost::query()->orderBy('id')->first() ?? new HandlingCost;
        $costs->fill($data)->save();

        return redirect()->route('settings')->with('success', 'Ongkos kirim + bongkar disimpan.');
    }
}
