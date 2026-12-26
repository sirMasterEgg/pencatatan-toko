<?php

namespace App\Http\Controllers;

use App\Enums\Permission;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Services\ProductService;
use App\Support\Parse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class ProductPriceController extends Controller
{
    public function store(Request $request, Product $product, ProductService $products): RedirectResponse
    {
        $request->merge([
            'sell_price' => Parse::rupiah($request->input('sell_price')),
            'cost_price' => Parse::rupiah($request->input('cost_price')),
        ]);

        $data = $request->validate([
            'sell_price' => ['nullable', 'integer', 'min:0', 'max:'.config('shop.max_price')],
            'cost_price' => ['nullable', 'integer', 'min:0', 'max:'.config('shop.max_price')],
            'note' => ['nullable', 'string', 'max:255'],
        ]);

        $costPrice = isset($data['cost_price']) ? (int) $data['cost_price'] : null;

        // Tanpa hak "Lihat harga modal", isian harga modal diabaikan dan harga modal yang berlaku tetap dipakai.
        $canSetCost = (bool) $request->user()?->hasPermission(Permission::ViewCost);

        $products->addPrice(
            $product,
            isset($data['sell_price']) ? (int) $data['sell_price'] : $this->currentSellPrice($product, $canSetCost ? $costPrice : null),
            $canSetCost ? $costPrice : $this->currentPrice($product)?->cost_price,
            $data['note'] ?? null,
        );

        return redirect()->route('products.show', $product)->with('success', 'Harga baru berhasil disimpan.');
    }

    private function currentPrice(Product $product): ?ProductPrice
    {
        /** @var ProductPrice|null $current */
        $current = $product->currentPrice;

        return $current;
    }

    /**
     * Harga jual kosong berarti hanya harga modal yang berubah: harga jual yang berlaku sekarang dipakai lagi.
     *
     * @throws ValidationException
     */
    private function currentSellPrice(Product $product, ?int $costPrice): int
    {
        $current = $this->currentPrice($product);

        $message = match (true) {
            $costPrice === null => 'Isi harga jual atau harga modal.',
            $current === null => 'Isi harga jual karena barang ini belum punya harga.',
            $costPrice === $current->cost_price => 'Isi harga jual atau ubah harga modal.',
            default => null,
        };

        if ($message !== null) {
            throw ValidationException::withMessages(['sell_price' => $message]);
        }

        return $current->sell_price;
    }
}
