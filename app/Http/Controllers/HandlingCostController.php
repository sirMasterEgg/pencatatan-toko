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
 * Halaman ongkos bongkar dan ongkos kendaraan. Nilainya dipakai barang yang menyalakan
 * "Tambahkan ongkos ke harga modal", jadi harga modal tidak perlu ditambah ongkir lagi.
 */
class HandlingCostController extends Controller
{
    public function edit(): Response
    {
        $costs = HandlingCost::current();

        return Inertia::render('products/handling-costs', [
            'unloadingCost' => $costs->unloading_cost,
            'vehicleCost' => $costs->vehicle_cost,
            'productCount' => Product::query()->where('include_handling_cost', true)->count(),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $request->merge([
            'unloading_cost' => Parse::rupiah($request->input('unloading_cost')) ?? 0,
            'vehicle_cost' => Parse::rupiah($request->input('vehicle_cost')) ?? 0,
        ]);

        $max = config('shop.max_price');
        $data = $request->validate([
            'unloading_cost' => ['required', 'integer', 'min:0', 'max:'.$max],
            'vehicle_cost' => ['required', 'integer', 'min:0', 'max:'.$max],
        ], [], [
            'unloading_cost' => 'ongkos bongkar',
            'vehicle_cost' => 'ongkos kendaraan',
        ]);

        $costs = HandlingCost::query()->orderBy('id')->first() ?? new HandlingCost;
        $costs->fill($data)->save();

        return redirect()->route('products.handling-costs.edit')->with('success', 'Ongkos bongkar dan kendaraan disimpan.');
    }
}
