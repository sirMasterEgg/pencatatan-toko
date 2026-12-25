<?php

namespace App\Http\Controllers;

use App\Models\HandlingCost;
use App\Models\Product;
use App\Models\Unit;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Halaman Pengaturan. Isinya ongkos kirim + bongkar umum dan daftar satuan barang.
 */
class SettingsController extends Controller
{
    public function __invoke(): Response
    {
        return Inertia::render('settings', [
            'units' => Unit::query()->withCount('products')->orderBy('id')->get()->map(fn (Unit $unit) => [
                'id' => $unit->id,
                'name' => $unit->name,
                'allows_decimal' => $unit->allows_decimal,
                'color' => $unit->color,
                'product_count' => (int) $unit->getAttribute('products_count'),
            ])->all(),
            'handlingCost' => [
                'amount' => HandlingCost::current()->amount,
                'product_count' => Product::query()->where('include_handling_cost', true)->count(),
                'override_count' => Product::query()->where('include_handling_cost', true)->whereNotNull('handling_cost_override')->count(),
            ],
        ]);
    }
}
