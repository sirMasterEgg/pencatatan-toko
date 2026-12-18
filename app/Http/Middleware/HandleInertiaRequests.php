<?php

namespace App\Http\Middleware;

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
            // Daftar satuan untuk form React (tugas 55). Saat offline, form memakai salinan dari /sync/pull.
            'shop' => [
                'units' => config('shop.units'),
                'decimal_units' => config('shop.decimal_units'),
            ],
            'auth' => [
                'user' => $request->user()?->only('id', 'name'),
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
        ];
    }
}
