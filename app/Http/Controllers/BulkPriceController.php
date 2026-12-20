<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Services\BulkPriceService;
use App\Support\Parse;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class BulkPriceController extends Controller
{
    public function __construct(private BulkPriceService $bulk) {}

    /**
     * Semua barang yang punya harga dimuat sekaligus. Pencarian menyaring daftar di browser
     * (resources/js/pages/products/bulk-price.tsx), jadi centang tidak hilang saat mencari. ?q= hanya mengisi kolom cari.
     */
    public function create(Request $request): Response
    {
        $products = Product::selectable()->with('currentPrice')->has('currentPrice')->orderBy('name')->get();

        return Inertia::render('products/bulk-price', [
            'products' => $products->map(fn (Product $product) => [
                'id' => $product->id,
                'name' => $product->name,
                'unit' => $product->unit,
                'sell_price' => $product->currentPrice->sell_price,
                // Teks yang dicocokkan kolom cari di browser: nama dan kode, huruf kecil (tugas 31).
                'filter_text' => mb_strtolower(trim($product->name.' '.$product->code)),
            ])->all(),
            'q' => trim((string) $request->query('q', '')),
            'now' => now()->format('Y-m-d\TH:i'),
        ]);
    }

    public function preview(Request $request): Response
    {
        $input = $this->validated($request);
        $rows = $this->bulk->preview(...$input);

        if ($rows === []) {
            throw ValidationException::withMessages(['product_ids' => 'Tidak ada harga barang terpilih yang berubah.']);
        }

        $this->bulk->assertValid($rows);

        $effectiveFrom = $input['effectiveFrom']->isPast() ? now() : $input['effectiveFrom'];

        return Inertia::render('products/bulk-price-preview', [
            'rows' => collect($rows)->map(fn (array $row) => [
                'product_id' => $row['product']->id,
                'name' => $row['product']->name,
                'unit' => $row['product']->unit,
                'old_sell' => $row['old_sell'],
                'new_sell' => $row['new_sell'],
                'old_cost' => $row['old_cost'],
                'new_cost' => $row['new_cost'],
                'customer_price_count' => count($row['customer_prices']),
            ])->values()->all(),
            // Isian form untuk dikirim ulang saat "Simpan perubahan harga".
            'input' => [
                'product_ids' => $input['productIds'],
                'direction' => $request->input('direction'),
                'sell_amount' => (string) ($request->input('sell_amount') ?? ''),
                'cost_amount' => (string) ($request->input('cost_amount') ?? ''),
                'effective_from' => $request->input('effective_from'),
                'include_customer_prices' => $input['includeCustomerPrices'],
            ],
            'sellChange' => $input['sellChange'],
            'costChange' => $input['costChange'],
            'effectiveFrom' => $effectiveFrom->format('d/m/Y H:i'),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $input = $this->validated($request);
        $count = $this->bulk->apply(...$input);

        if ($count === 0) {
            throw ValidationException::withMessages(['product_ids' => 'Tidak ada harga barang terpilih yang berubah.']);
        }

        $message = $input['effectiveFrom']->isFuture()
            ? "Harga {$count} barang akan berubah mulai {$input['effectiveFrom']->format('d/m/Y H:i')}."
            : "Harga {$count} barang berhasil diubah.";

        return redirect()->route('products.index')->with('success', $message);
    }

    /**
     * @return array{productIds: array<int>, sellChange: ?int, costChange: ?int, effectiveFrom: Carbon, includeCustomerPrices: bool}
     */
    private function validated(Request $request): array
    {
        $request->merge([
            'sell_amount' => Parse::rupiah($request->input('sell_amount')),
            'cost_amount' => Parse::rupiah($request->input('cost_amount')),
        ]);

        $data = $request->validate([
            'product_ids' => ['required', 'array', 'min:1'],
            'product_ids.*' => ['integer', 'distinct', 'exists:products,id'],
            'direction' => ['required', 'in:up,down'],
            // Harga jual boleh kosong jika harga modal diisi (tugas 76).
            'sell_amount' => ['nullable', 'required_without:cost_amount', 'integer', 'min:1', 'max:'.config('shop.max_price')],
            'cost_amount' => ['nullable', 'integer', 'min:1', 'max:'.config('shop.max_price')],
            'effective_from' => ['required', 'date'],
            'include_customer_prices' => ['boolean'],
        ], [
            'product_ids.required' => 'Pilih minimal satu barang.',
            'sell_amount.required_without' => 'Isi perubahan harga jual atau perubahan harga modal.',
        ], [
            'sell_amount' => 'perubahan harga jual',
            'cost_amount' => 'perubahan harga modal',
            'effective_from' => 'berlaku mulai',
        ]);

        $sign = $data['direction'] === 'down' ? -1 : 1;

        return [
            'productIds' => array_map('intval', $data['product_ids']),
            'sellChange' => isset($data['sell_amount']) ? $sign * (int) $data['sell_amount'] : null,
            'costChange' => isset($data['cost_amount']) ? $sign * (int) $data['cost_amount'] : null,
            'effectiveFrom' => Carbon::parse($data['effective_from']),
            'includeCustomerPrices' => (bool) ($data['include_customer_prices'] ?? false),
        ];
    }
}
