<?php

namespace App\Http\Controllers;

use App\Services\SyncService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Titik sinkronisasi untuk database lokal di perangkat (tugas 51). Satu-satunya rute JSON di aplikasi.
 */
class SyncController extends Controller
{
    public function pull(Request $request, SyncService $sync): JsonResponse
    {
        $data = $request->validate(['since' => ['nullable', 'date_format:Y-m-d H:i:s']]);

        $since = empty($data['since']) ? null : Carbon::createFromFormat('Y-m-d H:i:s', $data['since']);

        return response()->json($sync->pull($since));
    }

    public function push(Request $request, SyncService $sync): JsonResponse
    {
        $data = $request->validate([
            'operations' => ['present', 'array', 'max:'.SyncService::MAX_OPERATIONS],
            'operations.*.id' => ['required', 'string', 'size:36'],
            'operations.*.type' => ['required', Rule::in(SyncService::OPERATION_TYPES)],
            'operations.*.payload' => ['present', 'array'],
        ]);

        return response()->json(['results' => $sync->push($data['operations'])]);
    }
}
