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
