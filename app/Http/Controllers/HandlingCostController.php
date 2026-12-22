<?php

namespace App\Http\Controllers;

use App\Models\HandlingCost;
use App\Models\Product;
use App\Support\Parse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Halaman ongkos kirim + bongkar umum. Nilainya dipakai barang yang menyalakan "Tambahkan ongkos kirim + bongkar"
 * dan tidak punya ongkos khusus, jadi harga modal tidak perlu ditambah ongkir lagi.
 */
class HandlingCostController extends Controller
{
    public function edit(): Response
    {
        return Inertia::render('products/handling-costs', [
            'amount' => HandlingCost::current()->amount,
            'productCount' => Product::query()->where('include_handling_cost', true)->count(),
            'overrideCount' => Product::query()->where('include_handling_cost', true)->whereNotNull('handling_cost_override')->count(),
        ]);
    }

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

        return redirect()->route('products.handling-costs.edit')->with('success', 'Ongkos kirim + bongkar disimpan.');
    }
}
