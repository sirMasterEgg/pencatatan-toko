<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

/**
 * Sementara, selama halaman Blade dan React masih bercampur (tugas 43 sampai 59).
 *
 * Jika <Link> atau router Inertia membuka halaman yang masih Blade, server membalas HTML biasa,
 * bukan data Inertia. Middleware ini mengganti balasan itu dengan halaman React kecil "full-reload"
 * yang langsung memuat ulang alamat itu secara penuh, sehingga browser membuka halaman Blade seperti biasa.
 * (Sengaja tidak memakai Inertia::location() / status 409, karena browser mencatatnya sebagai galat konsol.)
 */
class FullReloadForBladePages
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        if ($request->header('X-Inertia')
            && ! $response->headers->has('X-Inertia')
            && $response->getStatusCode() === 200
            && str_contains((string) $response->headers->get('Content-Type'), 'text/html')) {
            return Inertia::render('full-reload', ['url' => $request->fullUrl()])->toResponse($request);
        }

        return $response;
    }
}
