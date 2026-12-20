<?php

namespace App\Http\Controllers;

use App\Models\BulkPriceChange;
use App\Models\BulkPriceChangeItem;
use App\Services\BulkPriceService;
use App\Support\Props;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

// Log ubah harga massal (tugas 78) dan pembatalannya (tugas 79).
class BulkPriceLogController extends Controller
{
    public function __construct(private BulkPriceService $bulk) {}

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
            'items' => $items->map(fn (BulkPriceChangeItem $item) => Props::bulkPriceChangeItem($item) + [
                // null berarti tombol "Batalkan" tampil (tugas 79).
                'cancel_blocker' => $this->bulk->cancelBlocker($item),
            ])->all(),
        ]);
    }

    public function cancel(BulkPriceChange $bulkPriceChange): RedirectResponse
    {
        $result = $this->bulk->cancelAll($bulkPriceChange);
        $skipped = $result['skipped'] === [] ? '' : ' Dilewati: '.implode(' ', array_map(fn (string $reason) => rtrim($reason, '.').'.', $result['skipped']));

        if ($result['cancelled'] === 0) {
            return back()->with('error', 'Tidak ada barang yang dibatalkan.'.$skipped);
        }

        return back()->with('success', "{$result['cancelled']} barang dibatalkan.".$skipped);
    }

    public function cancelItem(BulkPriceChange $bulkPriceChange, BulkPriceChangeItem $bulkPriceChangeItem): RedirectResponse
    {
        abort_unless((int) $bulkPriceChangeItem->bulk_price_change_id === $bulkPriceChange->id, 404);

        $bulkPriceChangeItem->setRelation('bulkPriceChange', $bulkPriceChange);
        $blocker = $this->bulk->cancelBlocker($bulkPriceChangeItem);

        if ($blocker !== null) {
            return back()->with('error', $blocker);
        }

        $this->bulk->cancelItem($bulkPriceChangeItem);

        return back()->with('success', "Perubahan harga {$bulkPriceChangeItem->product->name} dibatalkan.");
    }
}
