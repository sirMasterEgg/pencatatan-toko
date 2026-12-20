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
    public const MAX_GROUPS = 10;

    public function __construct(private BulkPriceService $bulk) {}

    /**
     * Semua barang yang punya harga dimuat sekaligus. Pencarian menyaring daftar di browser
     * (resources/js/pages/products/bulk-price.tsx), jadi centang tidak hilang saat mencari. ?q= hanya mengisi kolom cari kelompok 1.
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
            'maxGroups' => self::MAX_GROUPS,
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
                'group' => $row['group'],
                'product_id' => $row['product']->id,
                'name' => $row['product']->name,
                'unit' => $row['product']->unit,
                'old_sell' => $row['old_sell'],
                'new_sell' => $row['new_sell'],
                'old_cost' => $row['old_cost'],
                'new_cost' => $row['new_cost'],
                'customer_price_count' => count($row['customer_prices']),
            ])->values()->all(),
            // Ringkasan per kelompok untuk judul di pratinjau (tugas 77).
            'groups' => collect($input['groups'])->values()->map(fn (array $group, int $index) => [
                'number' => $index + 1,
                'sell_change' => $group['sell_change'],
                'cost_change' => $group['cost_change'],
                'count' => collect($rows)->where('group', $index + 1)->count(),
            ])->all(),
            // Isian form untuk dikirim ulang saat "Simpan perubahan harga".
            'input' => [
                'groups' => collect((array) $request->input('groups'))->values()->map(fn (array $group) => [
                    'product_ids' => array_map('intval', $group['product_ids']),
                    'direction' => $group['direction'],
                    'sell_amount' => (string) ($group['sell_amount'] ?? ''),
                    'cost_amount' => (string) ($group['cost_amount'] ?? ''),
                ])->all(),
                'effective_from' => $request->input('effective_from'),
                'include_customer_prices' => $input['includeCustomerPrices'],
            ],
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
     * @return array{groups: array<int, array{product_ids: array<int>, sell_change: ?int, cost_change: ?int}>, effectiveFrom: Carbon, includeCustomerPrices: bool}
     */
    private function validated(Request $request): array
    {
        // Rapikan titik ribuan di setiap kelompok sebelum divalidasi.
        $groups = collect((array) $request->input('groups', []))->map(fn ($group) => is_array($group) ? array_merge($group, [
            'sell_amount' => Parse::rupiah($group['sell_amount'] ?? null),
            'cost_amount' => Parse::rupiah($group['cost_amount'] ?? null),
        ]) : $group)->all();
        $request->merge(['groups' => $groups]);

        $max = config('shop.max_price');

        $data = $request->validate([
            'groups' => ['required', 'array', 'min:1', 'max:'.self::MAX_GROUPS],
            'groups.*.product_ids' => ['required', 'array', 'min:1'],
            'groups.*.product_ids.*' => ['integer', 'exists:products,id'],
            'groups.*.direction' => ['required', 'in:up,down'],
            // Harga jual boleh kosong jika harga modal diisi (tugas 76).
            'groups.*.sell_amount' => ['nullable', 'required_without:groups.*.cost_amount', 'integer', 'min:1', 'max:'.$max],
            'groups.*.cost_amount' => ['nullable', 'integer', 'min:1', 'max:'.$max],
            'effective_from' => ['required', 'date'],
            'include_customer_prices' => ['boolean'],
        ], [
            'groups.required' => 'Tambahkan minimal satu kelompok.',
            'groups.max' => 'Paling banyak '.self::MAX_GROUPS.' kelompok.',
            'groups.*.product_ids.required' => 'Pilih minimal satu barang.',
            'groups.*.sell_amount.required_without' => 'Isi perubahan harga jual atau perubahan harga modal.',
        ], [
            'groups.*.direction' => 'arah perubahan',
            'groups.*.sell_amount' => 'perubahan harga jual',
            'groups.*.cost_amount' => 'perubahan harga modal',
            'effective_from' => 'berlaku mulai',
        ]);

        return [
            'groups' => array_map(function (array $group) {
                $sign = $group['direction'] === 'down' ? -1 : 1;

                return [
                    'product_ids' => array_map('intval', $group['product_ids']),
                    'sell_change' => isset($group['sell_amount']) ? $sign * (int) $group['sell_amount'] : null,
                    'cost_change' => isset($group['cost_amount']) ? $sign * (int) $group['cost_amount'] : null,
                ];
            }, array_values($data['groups'])),
            'effectiveFrom' => Carbon::parse($data['effective_from']),
            'includeCustomerPrices' => (bool) ($data['include_customer_prices'] ?? false),
        ];
    }
}
