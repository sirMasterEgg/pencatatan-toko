<?php

namespace App\Http\Middleware;

use App\Models\Unit;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * View Blade pembungkus halaman React (tugas 43).
     */
    protected $rootView = 'inertia';

    /**
     * Data yang tersedia di semua halaman React lewat usePage().props.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'appName' => config('shop.name'),
            // Daftar satuan untuk form React (tugas 55), diatur di halaman Pengaturan.
            'shop' => fn () => [
                'units' => Unit::names(),
                'decimal_units' => Unit::decimalNames(),
                'unit_colors' => (object) Unit::colors(),
            ],
            'auth' => [
                'user' => $request->user()?->only('id', 'name'),
                // Hak akses yang berlaku, untuk menyembunyikan menu dan tombol. Penolakannya tetap di server (routes/web.php).
                'permissions' => fn () => $request->user()?->permissionValues() ?? [],
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
        ];
    }
}
