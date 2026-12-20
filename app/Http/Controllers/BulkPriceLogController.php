<?php

namespace App\Http\Controllers;

use App\Models\BulkPriceChange;
use App\Models\BulkPriceChangeItem;
use App\Support\Props;
use Inertia\Inertia;
use Inertia\Response;

// Log ubah harga massal (tugas 78).
class BulkPriceLogController extends Controller
{
    public function index(): Response
    {
        $logs = BulkPriceChange::query()->with('items')->latest('id')->paginate(20)->withQueryString();

        return Inertia::render('products/bulk-price-logs', [
            'logs' => Props::paginated($logs, fn (BulkPriceChange $change) => Props::bulkPriceChange($change)),
        ]);
    }

    public function show(BulkPriceChange $bulkPriceChange): Response
    {
        $bulkPriceChange->load('items.product');

        $items = $bulkPriceChange->items
            // Urut kelompok, lalu nama barang.
            ->sortBy(fn (BulkPriceChangeItem $item) => sprintf('%03d %s', $item->group_number, $item->product->name))
            ->values();

        return Inertia::render('products/bulk-price-log', [
            'log' => Props::bulkPriceChange($bulkPriceChange),
            'items' => $items->map(fn (BulkPriceChangeItem $item) => Props::bulkPriceChangeItem($item))->all(),
        ]);
    }
}
