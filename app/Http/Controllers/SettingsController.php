<?php

namespace App\Http\Controllers;

use App\Models\Unit;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Halaman Pengaturan. Isinya daftar satuan barang.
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
        ]);
    }
}
