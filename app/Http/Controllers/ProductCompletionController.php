<?php

namespace App\Http\Controllers;

use App\Enums\ProductStatus;
use App\Models\Product;
use App\Models\Tag;
use App\Models\Unit;
use App\Services\ProductCompletionService;
use App\Services\ProductService;
use App\Support\Parse;
use App\Support\Props;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Halaman sementara "Lengkapi data barang": satu barang per layar, bisa dilewati, disimpan sebagai draf, atau disimpan.
 */
class ProductCompletionController extends Controller
{
    public function __construct(private ProductCompletionService $completion) {}

    public function show(Request $request): Response
    {
        // ?product=ID: buka barang tertentu (dari daftar draf). Tanpa itu: barang berikutnya di antrean.
        $id = $request->integer('product');
        $product = ($id > 0 ? $this->completion->find($id) : null) ?? $this->completion->next();

        return Inertia::render('products/complete', [
            'product' => $product ? Props::productCompletion($product) : null,
            'counts' => $this->completion->counts(),
            'units' => Unit::names(),
            'tagOptions' => Tag::query()->has('products')->orderBy('name')->pluck('name')->all(),
        ]);
    }

    public function drafts(): Response
    {
        return Inertia::render('products/complete-drafts', [
            'drafts' => $this->completion->drafts(),
        ]);
    }

    public function skip(Product $product): RedirectResponse
    {
        abort_if($product->status === ProductStatus::Merged, 404);
        $this->completion->skip($product);

        return redirect()->route('products.complete.show');
    }

    public function draft(Request $request, Product $product): RedirectResponse
    {
        abort_if($product->status === ProductStatus::Merged, 404);

        $data = $request->validate([
            'name' => ['nullable', 'string', 'max:255'],
            'unit' => ['nullable', 'string', 'max:20'],
            'code' => ['nullable', 'string', 'max:255'],
            'tags' => ['nullable', 'array', 'max:10'],
            'tags.*' => ['nullable', 'string', 'max:50'],
            'cost_price' => ['nullable', 'string', 'max:20'],
            'include_handling_cost' => ['nullable', 'boolean'],
            'handling_cost_override' => ['nullable', 'string', 'max:20'],
        ], ProductController::TAG_MESSAGES);

        $this->completion->saveDraft($product, $data);

        return redirect()->route('products.complete.show')->with('success', 'Draf disimpan. Barang ini akan muncul lagi nanti.');
    }

    public function update(Request $request, Product $product): RedirectResponse
    {
        abort_if($product->status === ProductStatus::Merged, 404);

        $request->merge([
            'tags' => ProductService::normalizeTags((array) $request->input('tags', [])),
            'cost_price' => Parse::rupiah($request->input('cost_price')),
        ]);
        if ($request->has('handling_cost_override')) {
            $request->merge(['handling_cost_override' => Parse::rupiah($request->input('handling_cost_override'))]);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'unit' => ['required', Rule::in(Unit::names())],
            'tags' => ['required', 'array', 'min:1', 'max:10'],
            'tags.*' => ['string', 'max:50'],
            'code' => ['nullable', 'string', 'max:255', Rule::unique('products', 'code')->ignore($product->id)],
            'cost_price' => ['nullable', 'integer', 'min:0', 'max:'.config('shop.max_price')],
            'include_handling_cost' => ['nullable', 'boolean'],
            'handling_cost_override' => ['nullable', 'integer', 'min:0', 'max:'.config('shop.max_price')],
        ], array_merge(ProductController::TAG_MESSAGES, [
            'tags.required' => 'Isi minimal satu tag.',
            'tags.min' => 'Isi minimal satu tag.',
        ]));

        $this->completion->complete($product, $data);

        return redirect()->route('products.complete.show')->with('success', 'Barang '.ProductService::normalizeName($data['name']).' disimpan.');
    }
}
