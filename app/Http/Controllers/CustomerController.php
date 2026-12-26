<?php

namespace App\Http\Controllers;

use App\Enums\Permission;
use App\Enums\SaleType;
use App\Enums\TransactionStatus;
use App\Models\Customer;
use App\Models\Product;
use App\Services\CustomerPriceService;
use App\Services\CustomerService;
use App\Support\Phone;
use App\Support\Props;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CustomerController extends Controller
{
    public function index(Request $request): Response
    {
        $q = trim((string) $request->query('q', ''));
        $query = Customer::query();

        if ($q !== '') {
            $query->where(function ($query) use ($q) {
                $query->where('name', 'like', '%'.$q.'%')->orWhere('phone', 'like', '%'.$q.'%');

                if (preg_match('/^[\d\s\-+().]+$/', $q)) {
                    $normalized = Phone::normalize($q);
                    if ($normalized !== null) {
                        $query->orWhere('phone', 'like', '%'.$normalized.'%');
                    }
                }
            });
        }

        return Inertia::render('customers/index', [
            'customers' => Props::paginated(
                $query->orderBy('name')->paginate(20)->withQueryString(),
                fn (Customer $customer) => Props::customer($customer),
            ),
            'q' => $q,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('customers/create', ['saleTypes' => Props::saleTypes()]);
    }

    public function store(Request $request): RedirectResponse
    {
        Customer::create($this->validated($request));

        $route = $request->input('after_save') === 'add_another' ? 'customers.create' : 'customers.index';

        return redirect()->route($route)->with('success', 'Pelanggan berhasil ditambahkan.');
    }

    public function show(Request $request, Customer $customer, CustomerPriceService $prices): Response
    {
        $confirmed = $customer->transactions()->where('status', TransactionStatus::Confirmed);
        $specialPrices = $prices->activeForCustomer($customer->id);
        $can = fn (Permission $permission) => (bool) $request->user()?->hasPermission($permission);

        return Inertia::render('customers/show', [
            'customer' => Props::customer($customer),
            'transactionCount' => (clone $confirmed)->count(),
            // null: tanpa hak "Lihat omzet, piutang, dan laporan".
            'totalSpent' => $can(Permission::ViewReports) ? (int) (clone $confirmed)->sum('total') : null,
            'transactions' => ! $can(Permission::RecordTransactions) ? [] : $customer->transactions()->notArchived()->latest('transacted_at')->latest('id')->limit(20)->get()
                ->map(fn ($transaction) => Props::customerTransaction($transaction))->all(),
            // Harga khusus yang berlaku: barang, harga umum saat ini, dan harga pelanggan.
            'specialPrices' => Product::with('currentPrice')->whereKey(array_keys($specialPrices))->orderBy('name')->get()
                ->map(fn (Product $product) => [
                    'product_id' => $product->id,
                    'name' => $product->name,
                    'unit' => $product->unit,
                    'general_price' => $product->currentPrice?->sell_price,
                    'customer_price' => $specialPrices[$product->id],
                ])->all(),
            'selectableProducts' => ! $can(Permission::ManageCustomerPrices) ? [] : Product::selectable()->with('currentPrice')->orderBy('name')->get()
                ->map(fn (Product $product) => [
                    'id' => $product->id,
                    'name' => $product->name,
                    'unit' => $product->unit,
                    // Kode ikut dicari di kolom cari barang (tugas 80).
                    'code' => $product->code,
                    'sell_price' => $product->currentPrice?->sell_price,
                ])->all(),
            'priceHistory' => $customer->prices()->with('product')->latest('effective_from')->latest('id')->limit(20)->get()
                ->map(fn ($price) => Props::customerPrice($price))->all(),
        ]);
    }

    public function edit(Customer $customer): Response
    {
        return Inertia::render('customers/edit', [
            'customer' => Props::customer($customer),
            'saleTypes' => Props::saleTypes(),
        ]);
    }

    public function update(Request $request, Customer $customer): RedirectResponse
    {
        $customer->update($this->validated($request, $customer));

        return redirect()->route('customers.show', $customer)->with('success', 'Pelanggan berhasil diperbarui.');
    }

    public function destroy(Customer $customer): RedirectResponse
    {
        if ($customer->transactions()->exists()) {
            return back()->with('error', 'Pelanggan tidak bisa dihapus karena sudah punya transaksi.');
        }

        $customer->delete();

        return redirect()->route('customers.index')->with('success', 'Pelanggan berhasil dihapus.');
    }

    private function validated(Request $request, ?Customer $customer = null): array
    {
        $request->merge(['phone' => Phone::normalize($request->input('phone'))]);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:20', Rule::unique('customers', 'phone')->ignore($customer?->id)],
            'address' => ['nullable', 'string', 'max:255'],
            'note' => ['nullable', 'string', 'max:255'],
            'sale_type' => ['nullable', Rule::enum(SaleType::class)],
        ], [
            'phone.unique' => 'Nomor HP ini sudah dipakai pelanggan lain.',
        ]);

        $data['name'] = CustomerService::normalizeText($data['name']);
        $data['address'] = CustomerService::normalizeText($data['address'] ?? null);
        $data['sale_type'] = $data['sale_type'] ?? SaleType::Retail->value;

        return $data;
    }
}
