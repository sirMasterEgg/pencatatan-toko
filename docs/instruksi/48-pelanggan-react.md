# Tugas 48: Pelanggan dan Harga Pelanggan di React

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, lalu `00b-aturan-react-offline.md`
Prasyarat: tugas 01 sampai 47 selesai.

## Tujuan

Memindahkan semua halaman pelanggan ke React:

| Halaman | URL | Komponen React |
|---|---|---|
| Daftar pelanggan (cari nama atau nomor HP, tekan Enter) | `/customers` | `customers/index` |
| Tambah pelanggan ("Simpan" dan "Simpan dan tambah lagi") | `/customers/create` | `customers/create` |
| Ubah pelanggan | `/customers/{customer}/edit` | `customers/edit` |
| Detail pelanggan: data, harga khusus (tambah dan hentikan), riwayat harga khusus, transaksi terakhir, tombol Hapus | `/customers/{customer}` | `customers/show` |

Perilaku dan teks sama seperti tugas 05, 11, 17, 24, 34, dan 35:

- Nama dan alamat tampil huruf besar saat diketik (kelas `uppercase`), disimpan huruf besar oleh server.
- Pelanggan ditampilkan sebagai "NAMA - ALAMAT" (`display_name` dari `Customer::displayName()`).
- Konfirmasi tetap `window.confirm`: "Hapus pelanggan ini?" dan "Hentikan harga khusus barang ini?".
- Transaksi yang diarsipkan tidak tampil di "Transaksi terakhir".

`store`, `update`, `destroy`, `validated`, `CustomerPriceController`, dan `CustomerPriceService` tidak diubah.

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 05, view pelanggan | `resources/views/customers/*.blade.php` | Dihapus. Diganti halaman React dan komponen `CustomerFormFields` |
| 17, form harga khusus | Pilihan barang dari `selectableProducts` (model) | Dikirim sebagai array `{ id, name, unit, sell_price }` |

### Tes lama yang diubah

Pengecualian yang diizinkan:

- `tests/Feature/CustomerNameTest.php` (2 tes)
- `tests/Feature/CustomerPriceTest.php` (2 tes)
- `tests/Feature/CustomerTest.php` (1 tes)
- `tests/Feature/SaleTypeTest.php` (2 baris)

Tes e2e lama tidak diubah dan harus tetap lulus.

## Yang dibuat

- `resources/js/components/customer-form-fields.tsx`
- `resources/js/pages/customers/index.tsx`
- `resources/js/pages/customers/create.tsx`
- `resources/js/pages/customers/edit.tsx`
- `resources/js/pages/customers/show.tsx`
- `tests/Feature/CustomerPagesTest.php`
- `tests/e2e/pelanggan-react.spec.js`

## Yang diubah

- `app/Support/Props.php`
- `app/Http/Controllers/CustomerController.php`
- `resources/js/types/index.ts`
- tes yang disebut di atas
- `README.md` di akar proyek

## Yang dihapus

- seluruh folder `resources/views/customers` (`index`, `create`, `edit`, `show`, `_form`)

## Langkah

### 1. Props

Tambahkan `use App\Enums\SaleType;`, `use App\Models\Customer;`, `use App\Models\CustomerPrice;`, dan empat method baru (`customer`, `customerPrice`, `customerTransaction`, `saleTypes`), sehingga seluruh `app/Support/Props.php` menjadi:

```php
<?php

namespace App\Support;

use App\Enums\SaleType;
use App\Models\Customer;
use App\Models\CustomerPrice;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\TransactionItem;
use App\Models\Transaction;
use Illuminate\Pagination\LengthAwarePaginator;

/**
 * Mengubah model menjadi array sederhana untuk halaman React (sejak tugas 44).
 *
 * Aturan: tanggal sudah diformat di sini (zona Asia/Jakarta), uang dikirim sebagai bilangan bulat
 * dan diformat di React dengan rupiah() dari resources/js/lib/format.ts.
 * Jangan mengirim model Eloquent langsung ke Inertia::render().
 */
class Props
{
    /**
     * Ringkasan transaksi untuk daftar (beranda, laporan, peringatan belum lunas).
     */
    public static function transactionSummary(Transaction $transaction): array
    {
        return [
            'id' => $transaction->id,
            'number' => $transaction->number,
            'total' => $transaction->total,
            'remaining' => $transaction->remainingAmount(),
            'date' => $transaction->transacted_at->format('d/m/Y'),
            'time' => $transaction->transacted_at->format('H:i'),
            'customer_name' => $transaction->customer?->displayName(),
            'payment_status' => $transaction->payment_status->value,
            'payment_status_label' => $transaction->payment_status->label(),
        ];
    }

    /**
     * Hasil DailyReportService::forDate() untuk React.
     */
    public static function dailyReport(array $report): array
    {
        return [
            'date' => $report['date']->format('Y-m-d'),
            'date_label' => $report['date']->format('d/m/Y'),
            'revenue' => $report['revenue'],
            'transaction_count' => $report['transaction_count'],
            'average' => $report['average'],
            'unpaid_total' => $report['unpaid_total'],
            'unpaid_count' => $report['unpaid_count'],
            'cancelled_count' => $report['cancelled_count'],
            'new_products_count' => $report['new_products_count'],
            'top_products_retail' => $report['top_products_retail'],
            'top_products_wholesale' => $report['top_products_wholesale'],
            'transactions' => $report['transactions']->map(fn (Transaction $t) => self::transactionSummary($t))->values()->all(),
        ];
    }

    /**
     * Hasil DailyReportService::outstanding() untuk React (peringatan belum lunas, tugas 36).
     */
    public static function outstanding(array $outstanding): array
    {
        return [
            'count' => $outstanding['count'],
            'total' => $outstanding['total'],
            'transactions' => $outstanding['transactions']->map(fn (Transaction $t) => self::transactionSummary($t))->values()->all(),
        ];
    }

    /**
     * Hasil paginate() untuk React: data per halaman lewat $map, ditambah info halaman (tugas 45).
     */
    public static function paginated(LengthAwarePaginator $paginator, callable $map): array
    {
        return [
            'data' => collect($paginator->items())->map($map)->values()->all(),
            'current_page' => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'total' => $paginator->total(),
            'prev_page_url' => $paginator->previousPageUrl(),
            'next_page_url' => $paginator->nextPageUrl(),
        ];
    }

    /**
     * Pilihan <select> dari array nilai => label (tugas 45).
     *
     * @param  array<string, string>  $labels
     */
    public static function options(array $labels): array
    {
        return collect($labels)->map(fn ($label, $value) => ['value' => (string) $value, 'label' => $label])->values()->all();
    }

    /**
     * Satu baris daftar barang (tugas 45). Butuh relasi currentPrice dan tags sudah dimuat.
     */
    public static function productRow(Product $product): array
    {
        return [
            'id' => $product->id,
            'name' => $product->name,
            'unit' => $product->unit,
            'status' => $product->status->value,
            'status_label' => $product->status->label(),
            'sell_price' => $product->currentPrice?->sell_price,
            'tags' => $product->tags->pluck('name')->all(),
            'sold_quantity' => isset($product->sold_quantity) ? (float) $product->sold_quantity : null,
        ];
    }

    /**
     * Barang untuk halaman detail dan form ubah (tugas 46). Butuh relasi currentPrice dan tags sudah dimuat.
     */
    public static function product(Product $product): array
    {
        return [
            'id' => $product->id,
            'name' => $product->name,
            'unit' => $product->unit,
            'code' => $product->code,
            'status' => $product->status->value,
            'status_label' => $product->status->label(),
            'tags' => $product->tags->pluck('name')->all(),
            'sell_price' => $product->currentPrice?->sell_price,
            'cost_price' => $product->currentPrice?->cost_price,
        ];
    }

    /**
     * Satu baris riwayat harga barang (tugas 46).
     */
    public static function productPrice(ProductPrice $price): array
    {
        return [
            'id' => $price->id,
            'effective_from' => $price->effective_from->format('d/m/Y H:i'),
            'sell_price' => $price->sell_price,
            'cost_price' => $price->cost_price,
            'note' => $price->note,
        ];
    }

    /**
     * Satu item transaksi untuk "Transaksi terakhir" di detail barang (tugas 46). Butuh relasi transaction.
     */
    public static function productSale(TransactionItem $item): array
    {
        return [
            'id' => $item->id,
            'transaction_id' => $item->transaction_id,
            'date' => $item->transaction->transacted_at->format('d/m/Y H:i'),
            'number' => $item->transaction->number,
            'quantity' => (float) $item->quantity,
            'unit' => $item->unit,
            'unit_price' => $item->unit_price,
        ];
    }

    /**
     * Pelanggan untuk daftar, detail, dan form ubah (tugas 48).
     */
    public static function customer(Customer $customer): array
    {
        return [
            'id' => $customer->id,
            'name' => $customer->name,
            'display_name' => $customer->displayName(),
            'phone' => $customer->phone,
            'address' => $customer->address,
            'note' => $customer->note,
            'sale_type' => $customer->sale_type->value,
            'sale_type_label' => $customer->sale_type->label(),
        ];
    }

    /**
     * Satu baris riwayat harga pelanggan (tugas 48). Butuh relasi product. sell_price null berarti dihentikan.
     */
    public static function customerPrice(CustomerPrice $price): array
    {
        return [
            'id' => $price->id,
            'effective_from' => $price->effective_from->format('d/m/Y H:i'),
            'product_name' => $price->product->name,
            'sell_price' => $price->sell_price,
            'note' => $price->note,
        ];
    }

    /**
     * Transaksi di halaman pelanggan (tugas 48): tanggal, nomor, total, status transaksi.
     */
    public static function customerTransaction(Transaction $transaction): array
    {
        return [
            'id' => $transaction->id,
            'number' => $transaction->number,
            'transacted_at' => $transaction->transacted_at->format('d/m/Y H:i'),
            'total' => $transaction->total,
            'status' => $transaction->status->value,
            'status_label' => $transaction->status->label(),
        ];
    }

    /**
     * Pilihan jenis penjualan (Eceran, Grosir) untuk <select> (tugas 48).
     */
    public static function saleTypes(): array
    {
        return collect(SaleType::cases())->map(fn (SaleType $type) => ['value' => $type->value, 'label' => $type->label()])->all();
    }
}
```

### 2. Controller

Ganti seluruh isi `app/Http/Controllers/CustomerController.php` dengan isi berikut. Yang berubah hanya `use`, `index`, `create`, `show`, dan `edit`; `store`, `update`, `destroy`, dan `validated` sama persis seperti sebelumnya:

```php
<?php

namespace App\Http\Controllers;

use App\Enums\SaleType;
use App\Enums\TransactionStatus;
use App\Models\Customer;
use App\Models\Product;
use App\Services\CustomerService;
use App\Services\CustomerPriceService;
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

    public function show(Customer $customer, CustomerPriceService $prices): Response
    {
        $confirmed = $customer->transactions()->where('status', TransactionStatus::Confirmed);
        $specialPrices = $prices->activeForCustomer($customer->id);

        return Inertia::render('customers/show', [
            'customer' => Props::customer($customer),
            'transactionCount' => (clone $confirmed)->count(),
            'totalSpent' => (int) (clone $confirmed)->sum('total'),
            'transactions' => $customer->transactions()->notArchived()->latest('transacted_at')->latest('id')->limit(20)->get()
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
            'selectableProducts' => Product::selectable()->with('currentPrice')->orderBy('name')->get()
                ->map(fn (Product $product) => [
                    'id' => $product->id,
                    'name' => $product->name,
                    'unit' => $product->unit,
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
```

### 3. Tipe data

Tambahkan tipe `Customer` di akhir `resources/js/types/index.ts`:

```ts
/** Pelanggan dari App\Support\Props::customer() (tugas 48). */
export type Customer = {
    id: number;
    name: string;
    display_name: string;
    phone: string | null;
    address: string | null;
    note: string | null;
    sale_type: 'retail' | 'wholesale';
    sale_type_label: string;
};
```

### 4. Komponen dan halaman

Buat `resources/js/components/customer-form-fields.tsx`:

```tsx
import { Field } from '@/components/field';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import type { Option } from '@/types';

export type CustomerFormData = {
    name: string;
    phone: string;
    address: string;
    sale_type: string;
    note: string;
};

// Isian form tambah dan ubah pelanggan (padanan customers/_form.blade.php, React sejak tugas 48).
export function CustomerFormFields({
    data,
    setData,
    errors,
    saleTypes,
}: {
    data: CustomerFormData;
    setData: <K extends keyof CustomerFormData>(key: K, value: CustomerFormData[K]) => void;
    errors: Partial<Record<string, string>>;
    saleTypes: Option[];
}) {
    return (
        <>
            <Field id="name" label="Nama" error={errors.name}>
                <Input
                    id="name"
                    className="uppercase"
                    autoCapitalize="characters"
                    value={data.name}
                    onChange={(e) => setData('name', e.target.value)}
                    aria-invalid={!!errors.name}
                    required
                />
            </Field>
            <Field id="phone" label="Nomor HP" error={errors.phone} hint="Contoh: 0812-3456-7890. Disimpan dalam format 62812...">
                <Input
                    id="phone"
                    type="tel"
                    inputMode="tel"
                    value={data.phone}
                    onChange={(e) => setData('phone', e.target.value)}
                    aria-invalid={!!errors.phone}
                />
            </Field>
            <Field id="address" label="Alamat" error={errors.address}>
                <Input
                    id="address"
                    className="uppercase"
                    autoCapitalize="characters"
                    value={data.address}
                    onChange={(e) => setData('address', e.target.value)}
                    aria-invalid={!!errors.address}
                />
            </Field>
            <Field
                id="sale_type"
                label="Jenis penjualan bawaan"
                error={errors.sale_type}
                hint="Otomatis dipilih di form transaksi saat pelanggan ini dipilih. Tetap bisa diganti per nota."
            >
                <NativeSelect id="sale_type" value={data.sale_type} onChange={(e) => setData('sale_type', e.target.value)}>
                    {saleTypes.map((type) => (
                        <option key={type.value} value={type.value}>
                            {type.label}
                        </option>
                    ))}
                </NativeSelect>
            </Field>
            <Field id="note" label="Catatan" error={errors.note}>
                <Input id="note" value={data.note} onChange={(e) => setData('note', e.target.value)} aria-invalid={!!errors.note} />
            </Field>
        </>
    );
}
```

Buat `resources/js/pages/customers/index.tsx`:

```tsx
import { Head, Link, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Pagination } from '@/components/pagination';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { Customer, Paginated } from '@/types';

// Daftar pelanggan (tugas 05, React sejak tugas 48). Cari nama atau nomor HP, tekan Enter.
export default function CustomerIndex({ customers, q }: { customers: Paginated<Customer>; q: string }) {
    const [search, setSearch] = useState(q);

    function submit(event: FormEvent) {
        event.preventDefault();
        router.get('/customers', search.trim() === '' ? {} : { q: search });
    }

    return (
        <AppLayout>
            <Head title="Pelanggan" />
            <div className="mb-3 flex items-center justify-between">
                <h1 className="text-2xl font-semibold">Pelanggan</h1>
                <Button asChild size="sm">
                    <Link href="/customers/create">Tambah pelanggan</Link>
                </Button>
            </div>

            <form onSubmit={submit} className="mb-3">
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama atau nomor HP" aria-label="Cari" />
            </form>

            {customers.data.length === 0 ? (
                <p className="text-muted-foreground">Belum ada pelanggan.</p>
            ) : (
                <>
                    <div className="mb-3 divide-y rounded-xl border bg-card">
                        {customers.data.map((customer) => (
                            <Link key={customer.id} href={`/customers/${customer.id}`} className="block p-3 hover:bg-accent" data-customer-row>
                                <div className="font-semibold">{customer.display_name}</div>
                                <small className="text-muted-foreground">{customer.phone || 'Tanpa nomor HP'}</small>
                            </Link>
                        ))}
                    </div>
                    <Pagination
                        currentPage={customers.current_page}
                        lastPage={customers.last_page}
                        prevUrl={customers.prev_page_url}
                        nextUrl={customers.next_page_url}
                    />
                </>
            )}
        </AppLayout>
    );
}
```

Buat `resources/js/pages/customers/create.tsx`:

```tsx
import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { CustomerFormFields, type CustomerFormData } from '@/components/customer-form-fields';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { Option } from '@/types';

const empty: CustomerFormData = { name: '', phone: '', address: '', sale_type: 'retail', note: '' };

// Tambah pelanggan (tugas 05 dan 11, React sejak tugas 48).
export default function CustomerCreate({ saleTypes }: { saleTypes: Option[] }) {
    const form = useForm(empty);

    function save(afterSave: 'index' | 'add_another') {
        form.transform((data) => ({ ...data, after_save: afterSave }));
        form.post('/customers', { onSuccess: () => form.reset() });
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        save('index');
    }

    return (
        <AppLayout>
            <Head title="Tambah Pelanggan" />
            <h1 className="mb-3 text-2xl font-semibold">Tambah pelanggan</h1>
            <Card>
                <CardContent>
                    <form onSubmit={submit} className="grid gap-4">
                        <CustomerFormFields data={form.data} setData={form.setData} errors={form.errors} saleTypes={saleTypes} />
                        <div className="grid gap-2">
                            <Button type="submit" disabled={form.processing}>
                                Simpan
                            </Button>
                            <Button type="button" variant="outline" disabled={form.processing} onClick={() => save('add_another')}>
                                Simpan dan tambah lagi
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </AppLayout>
    );
}
```

Buat `resources/js/pages/customers/edit.tsx`:

```tsx
import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { CustomerFormFields, type CustomerFormData } from '@/components/customer-form-fields';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { Customer, Option } from '@/types';

// Ubah pelanggan (tugas 05, React sejak tugas 48).
export default function CustomerEdit({ customer, saleTypes }: { customer: Customer; saleTypes: Option[] }) {
    const form = useForm<CustomerFormData>({
        name: customer.name,
        phone: customer.phone ?? '',
        address: customer.address ?? '',
        sale_type: customer.sale_type,
        note: customer.note ?? '',
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.put(`/customers/${customer.id}`);
    }

    return (
        <AppLayout>
            <Head title="Ubah Pelanggan" />
            <h1 className="mb-3 text-2xl font-semibold">Ubah pelanggan</h1>
            <Card>
                <CardContent>
                    <form onSubmit={submit} className="grid gap-4">
                        <CustomerFormFields data={form.data} setData={form.setData} errors={form.errors} saleTypes={saleTypes} />
                        <Button type="submit" disabled={form.processing}>
                            Simpan
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </AppLayout>
    );
}
```

Buat `resources/js/pages/customers/show.tsx`:

```tsx
import { Head, Link, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Field } from '@/components/field';
import { RupiahInput } from '@/components/rupiah-input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { rupiah } from '@/lib/format';
import type { Customer } from '@/types';

type SpecialPrice = { product_id: number; name: string; unit: string; general_price: number | null; customer_price: number };
type SelectableProduct = { id: number; name: string; unit: string; sell_price: number | null };
type PriceHistoryRow = { id: number; effective_from: string; product_name: string; sell_price: number | null; note: string | null };
type CustomerTransaction = { id: number; number: string; transacted_at: string; total: number; status: string; status_label: string };

type Props = {
    customer: Customer;
    transactionCount: number;
    totalSpent: number;
    transactions: CustomerTransaction[];
    specialPrices: SpecialPrice[];
    selectableProducts: SelectableProduct[];
    priceHistory: PriceHistoryRow[];
};

function SpecialPriceForm({ customer, products }: { customer: Customer; products: SelectableProduct[] }) {
    const form = useForm({ product_id: '', sell_price: '', note: '' });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post(`/customers/${customer.id}/prices`, { preserveScroll: true, onSuccess: () => form.reset() });
    }

    return (
        <form onSubmit={submit} className="grid gap-3">
            <Field id="product_id" label="Barang" error={form.errors.product_id}>
                <NativeSelect
                    id="product_id"
                    value={form.data.product_id}
                    onChange={(e) => form.setData('product_id', e.target.value)}
                    aria-invalid={!!form.errors.product_id}
                    required
                >
                    <option value="">Pilih barang</option>
                    {products.map((product) => (
                        <option key={product.id} value={product.id}>
                            {product.name} ({product.unit}){product.sell_price === null ? '' : ` - ${rupiah(product.sell_price)}`}
                        </option>
                    ))}
                </NativeSelect>
            </Field>
            <Field id="special_sell_price" label="Harga pelanggan" error={form.errors.sell_price}>
                <RupiahInput
                    id="special_sell_price"
                    value={form.data.sell_price}
                    onValueChange={(value) => form.setData('sell_price', value)}
                    aria-invalid={!!form.errors.sell_price}
                    required
                />
            </Field>
            <Field
                id="special_note"
                label="Catatan"
                error={form.errors.note}
                hint="Jika barang sudah punya harga khusus, harga lama diganti mulai sekarang."
            >
                <Input id="special_note" value={form.data.note} onChange={(e) => form.setData('note', e.target.value)} />
            </Field>
            <Button type="submit" disabled={form.processing}>
                Simpan harga khusus
            </Button>
        </form>
    );
}

function statusVariant(status: string) {
    return status === 'confirmed' ? 'success' : status === 'cancelled' ? 'destructive' : 'secondary';
}

// Detail pelanggan dan harga khusus (tugas 05, 17, 34; React sejak tugas 48).
export default function CustomerShow({ customer, transactionCount, totalSpent, transactions, specialPrices, selectableProducts, priceHistory }: Props) {
    function destroy() {
        if (window.confirm('Hapus pelanggan ini?')) {
            router.delete(`/customers/${customer.id}`);
        }
    }

    function stop(productId: number) {
        if (window.confirm('Hentikan harga khusus barang ini?')) {
            router.post(`/customers/${customer.id}/prices/${productId}/stop`, {}, { preserveScroll: true });
        }
    }

    return (
        <AppLayout>
            <Head title={customer.display_name} />
            <div className="mb-3 flex items-start justify-between gap-2">
                <h1 className="text-2xl font-semibold">{customer.display_name}</h1>
                <div className="flex gap-2">
                    <Button asChild variant="outline" size="sm">
                        <Link href={`/customers/${customer.id}/edit`}>Ubah</Link>
                    </Button>
                    <Button type="button" variant="outline" size="sm" className="text-destructive" onClick={destroy}>
                        Hapus
                    </Button>
                </div>
            </div>

            <Card className="mb-3">
                <CardContent>
                    <dl className="grid grid-cols-[2fr_3fr] gap-y-2">
                        <dt className="font-medium">Nomor HP</dt>
                        <dd>{customer.phone || '-'}</dd>
                        <dt className="font-medium">Alamat</dt>
                        <dd>{customer.address || '-'}</dd>
                        <dt className="font-medium">Jenis penjualan bawaan</dt>
                        <dd>{customer.sale_type_label}</dd>
                        <dt className="font-medium">Catatan</dt>
                        <dd>{customer.note || '-'}</dd>
                        <dt className="font-medium">Jumlah transaksi</dt>
                        <dd>{transactionCount}</dd>
                        <dt className="font-medium">Total belanja</dt>
                        <dd>{rupiah(totalSpent)}</dd>
                    </dl>
                </CardContent>
            </Card>

            <Card className="mb-3">
                <CardContent>
                    <h2 className="mb-2 font-semibold">Harga khusus</h2>
                    {specialPrices.length === 0 ? (
                        <p className="mb-3 text-muted-foreground">Belum ada harga khusus.</p>
                    ) : (
                        <ul className="mb-3 divide-y rounded-md border">
                            {specialPrices.map((price) => (
                                <li key={price.product_id} className="flex items-center justify-between gap-2 p-2" data-special-price>
                                    <div>
                                        <Link href={`/products/${price.product_id}`} className="font-semibold underline">
                                            {price.name}
                                        </Link>{' '}
                                        <small className="text-muted-foreground">({price.unit})</small>
                                        <div className="text-sm text-muted-foreground">
                                            Harga umum: {price.general_price === null ? '-' : rupiah(price.general_price)}
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <div className="font-semibold">{rupiah(price.customer_price)}</div>
                                        <Button type="button" variant="link" size="sm" className="h-auto p-0 text-destructive" onClick={() => stop(price.product_id)}>
                                            Hentikan
                                        </Button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                    {/* key: form kembali kosong setelah harga tersimpan. */}
                    <SpecialPriceForm key={priceHistory.length} customer={customer} products={selectableProducts} />
                </CardContent>
            </Card>

            {priceHistory.length > 0 && (
                <>
                    <h2 className="mb-2 font-semibold">Riwayat harga khusus</h2>
                    <div className="mb-3 overflow-x-auto rounded-xl border bg-card">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b text-left">
                                    <th className="p-2">Berlaku sejak</th>
                                    <th className="p-2">Barang</th>
                                    <th className="p-2">Harga</th>
                                    <th className="p-2">Catatan</th>
                                </tr>
                            </thead>
                            <tbody>
                                {priceHistory.map((row) => (
                                    <tr key={row.id} className="border-b last:border-0">
                                        <td className="p-2">{row.effective_from}</td>
                                        <td className="p-2">{row.product_name}</td>
                                        <td className="p-2">{row.sell_price === null ? 'Dihentikan' : rupiah(row.sell_price)}</td>
                                        <td className="p-2">{row.note || '-'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}

            <h2 className="mb-2 font-semibold">Transaksi terakhir</h2>
            {transactions.length === 0 ? (
                <p className="text-muted-foreground">Belum ada transaksi.</p>
            ) : (
                <div className="overflow-x-auto rounded-xl border bg-card">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b text-left">
                                <th className="p-2">Tanggal</th>
                                <th className="p-2">Nomor</th>
                                <th className="p-2">Total</th>
                                <th className="p-2">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {transactions.map((transaction) => (
                                <tr key={transaction.id} className="border-b last:border-0">
                                    <td className="p-2">{transaction.transacted_at}</td>
                                    <td className="p-2">
                                        <Link href={`/transactions/${transaction.id}`} className="underline">
                                            {transaction.number}
                                        </Link>
                                    </td>
                                    <td className="p-2">{rupiah(transaction.total)}</td>
                                    <td className="p-2">
                                        <Badge variant={statusVariant(transaction.status)}>{transaction.status_label}</Badge>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </AppLayout>
    );
}
```

### 5. Hapus view Blade

Hapus seluruh folder `resources/views/customers`.

### 6. README proyek

Perbarui `README.md` di akar proyek: pada baris `Status`, ganti `Tugas 01 sampai 47` menjadi `Tugas 01 sampai 48`.

## Tes yang wajib ada

### Tes lama yang diubah

`tests/Feature/CustomerNameTest.php` sudah punya `use Inertia\Testing\AssertableInertia as Assert;` sejak tugas 44. Untuk tiga file lain, baris `use` itu ditambahkan seperti di bawah.

Di `tests/Feature/CustomerNameTest.php`, ganti:

```php
        $this->get('/customers?q=sari')->assertOk()->assertSee('BU SARI - JL. MAWAR 1');
        $this->get("/customers/{$customer->id}")->assertOk()->assertSee('<h1 class="h4 mb-0">BU SARI - JL. MAWAR 1</h1>', false);
```

dengan:

```php
        // Halaman pelanggan React (sejak tugas 48).
        $this->get('/customers?q=sari')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('customers.data.0.display_name', 'BU SARI - JL. MAWAR 1'));
        $this->get("/customers/{$customer->id}")->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('customer.display_name', 'BU SARI - JL. MAWAR 1'));
```

Masih di file itu, ganti:

```php
        $this->get('/customers/create')
            ->assertOk()
            ->assertSee('id="name" name="name" value="" class="form-control text-uppercase', false)
            ->assertSee('id="address" name="address" value="" class="form-control text-uppercase', false);
```

dengan:

```php
        // Kolom nama dan alamat berkelas "uppercase" di customer-form-fields.tsx (diperiksa di tes e2e pelanggan-react.spec.js).
        $this->get('/customers/create')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('customers/create'));
```

Di `tests/Feature/CustomerPriceTest.php`, ganti:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
```

dengan:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
```

Masih di file itu, ganti:

```php
        $this->get("/customers/{$customer->id}")
            ->assertOk()
            ->assertSee('Harga khusus')
            ->assertSee('GULA')
            ->assertSee('Harga umum: Rp18.000')
            ->assertSee('Rp17.000')
            ->assertSee('Riwayat harga khusus')
            ->assertSee('Langganan')
            ->assertSee('Simpan harga khusus');
```

dengan:

```php
        $this->get("/customers/{$customer->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('customers/show')
                ->where('specialPrices', [[
                    'product_id' => $gula->id,
                    'name' => 'GULA',
                    'unit' => $gula->unit,
                    'general_price' => 18000,
                    'customer_price' => 17000,
                ]])
                ->has('priceHistory', 1)
                ->where('priceHistory.0.product_name', 'GULA')
                ->where('priceHistory.0.sell_price', 17000)
                ->where('priceHistory.0.note', 'Langganan')
                ->where('selectableProducts.0.id', $gula->id));
```

Masih di file itu, ganti:

```php
        $this->get("/customers/{$customer->id}")
            ->assertOk()
            ->assertSee('Belum ada harga khusus.')
            ->assertDontSee('Riwayat harga khusus');
```

dengan:

```php
        $this->get("/customers/{$customer->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('specialPrices', 0)->has('priceHistory', 0));
```

Di `tests/Feature/CustomerTest.php`, ganti:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
```

dengan:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
```

Masih di file itu, ganti:

```php
        $this->get('/customers/create')->assertOk()->assertSee('Simpan dan tambah lagi');
        $this->get("/customers/{$customer->id}/edit")->assertOk()->assertDontSee('Simpan dan tambah lagi');
```

dengan:

```php
        // Tombol ada di pages/customers/create.tsx dan tidak ada di edit.tsx (diperiksa di tes e2e).
        $this->get('/customers/create')->assertOk()->assertInertia(fn (Assert $page) => $page->component('customers/create'));
        $this->get("/customers/{$customer->id}/edit")->assertOk()->assertInertia(fn (Assert $page) => $page->component('customers/edit'));
```

Di `tests/Feature/SaleTypeTest.php`, ganti:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
```

dengan:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
```

Masih di file itu, ganti:

```php
        $this->get('/customers/'.$customer->id)->assertOk()->assertSeeInOrder(['Jenis penjualan bawaan', 'Grosir']);
        $this->get('/customers/'.$customer->id.'/edit')->assertOk()->assertSee('<option value="wholesale" selected>Grosir</option>', false);
```

dengan:

```php
        $this->get('/customers/'.$customer->id)->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('customer.sale_type', 'wholesale')
            ->where('customer.sale_type_label', 'Grosir'));
        $this->get('/customers/'.$customer->id.'/edit')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('customer.sale_type', 'wholesale')
            ->where('saleTypes', [['value' => 'retail', 'label' => 'Eceran'], ['value' => 'wholesale', 'label' => 'Grosir']]));
```

### Tes baru

Buat `tests/Feature/CustomerPagesTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\User;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 48: halaman pelanggan sebagai halaman React.
class CustomerPagesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    public function test_customer_props_shape(): void
    {
        $customer = Customer::factory()->create([
            'name' => 'BU SARI', 'address' => 'JL. MAWAR', 'phone' => '6281234', 'note' => 'langganan', 'sale_type' => 'wholesale',
        ]);

        $this->get('/customers')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('customers/index')
            ->where('q', '')
            ->where('customers.data.0', [
                'id' => $customer->id,
                'name' => 'BU SARI',
                'display_name' => 'BU SARI - JL. MAWAR',
                'phone' => '6281234',
                'address' => 'JL. MAWAR',
                'note' => 'langganan',
                'sale_type' => 'wholesale',
                'sale_type_label' => 'Grosir',
            ]));
    }

    public function test_show_page_lists_transactions_without_archive(): void
    {
        $customer = Customer::factory()->create();
        $product = Product::factory()->create();
        ProductPrice::factory()->for($product)->create(['sell_price' => 5000, 'effective_from' => now()->subDay()]);
        $service = app(TransactionService::class);
        $make = fn () => $service->create([
            'transacted_at' => now()->subHour()->format('Y-m-d H:i'),
            'payment_status' => 'paid',
            'customer' => ['id' => $customer->id],
            'items' => [['product_id' => $product->id, 'quantity' => 2, 'unit_price' => 5000]],
        ]);

        $kept = $make();
        $archived = $make();
        $service->cancel($archived);
        $service->archive($archived->fresh());

        $this->get("/customers/{$customer->id}")->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('transactionCount', 1)
            ->where('totalSpent', 10000)
            ->has('transactions', 1)
            ->where('transactions.0', [
                'id' => $kept->id,
                'number' => $kept->number,
                'transacted_at' => $kept->transacted_at->format('d/m/Y H:i'),
                'total' => 10000,
                'status' => 'confirmed',
                'status_label' => 'Dikonfirmasi',
            ]));
    }

    public function test_deleting_customer_with_transactions_shows_error_on_show_page(): void
    {
        $customer = Customer::factory()->create();
        $product = Product::factory()->create();
        ProductPrice::factory()->for($product)->create(['sell_price' => 5000, 'effective_from' => now()->subDay()]);
        app(TransactionService::class)->create([
            'transacted_at' => now()->subHour()->format('Y-m-d H:i'),
            'payment_status' => 'paid',
            'customer' => ['id' => $customer->id],
            'items' => [['product_id' => $product->id, 'quantity' => 1, 'unit_price' => 5000]],
        ]);

        $this->from("/customers/{$customer->id}")
            ->delete("/customers/{$customer->id}")
            ->assertRedirect("/customers/{$customer->id}");

        $this->get("/customers/{$customer->id}")->assertInertia(fn (Assert $page) => $page
            ->where('flash.error', 'Pelanggan tidak bisa dihapus karena sudah punya transaksi.'));
    }

    public function test_old_blade_views_are_removed(): void
    {
        $this->assertDirectoryDoesNotExist(resource_path('views/customers'));
    }
}
```

Buat `tests/e2e/pelanggan-react.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

// Tugas 48: halaman pelanggan sebagai halaman React.
test('pelanggan React: tambah, cari, harga khusus, dan hentikan', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const suffix = Date.now();
    const name = `react pelanggan ${suffix}`;

    const product = `Barang Khusus ${suffix}`;
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(product);
    await page.getByLabel('Satuan').selectOption('pcs');
    await page.getByLabel('Harga jual').fill('5000');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);

    await page.goto('/customers/create');
    await expect(page).toHaveTitle('Tambah Pelanggan - Catatan Toko');
    // Nama dan alamat tampil huruf besar saat diketik (tugas 24).
    expect(await page.getByLabel('Nama').evaluate((el) => getComputedStyle(el).textTransform)).toBe('uppercase');
    expect(await page.getByLabel('Alamat').evaluate((el) => getComputedStyle(el).textTransform)).toBe('uppercase');

    await page.getByLabel('Nama').fill(name);
    await page.getByLabel('Alamat').fill('jl. react');
    await page.getByLabel('Jenis penjualan bawaan').selectOption('wholesale');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/customers$/);
    await expect(page.getByText('Pelanggan berhasil ditambahkan.')).toBeVisible();

    // Cari lewat Enter.
    await page.getByPlaceholder('Cari nama atau nomor HP').fill(String(suffix));
    await page.getByPlaceholder('Cari nama atau nomor HP').press('Enter');
    await expect(page).toHaveURL(new RegExp(`q=${suffix}`));
    await page.getByRole('link', { name: `${name.toUpperCase()} - JL. REACT` }).click();
    await expect(page.getByRole('heading', { name: `${name.toUpperCase()} - JL. REACT`, level: 1 })).toBeVisible();
    await expect(page.getByText('Grosir', { exact: true })).toBeVisible();
    await expect(page.getByText('Belum ada harga khusus.')).toBeVisible();

    // Harga khusus untuk barang tadi, lalu dihentikan.
    await page.getByLabel('Barang', { exact: true }).selectOption({ label: `${product.toUpperCase()} (pcs) - Rp5.000` });
    await page.getByLabel('Harga pelanggan').fill('4321');
    await expect(page.getByLabel('Harga pelanggan')).toHaveValue('4.321');
    await page.getByRole('button', { name: 'Simpan harga khusus' }).click();
    await expect(page.getByText('Harga khusus berhasil disimpan.')).toBeVisible();
    await expect(page.locator('[data-special-price]')).toHaveCount(1);
    await expect(page.getByLabel('Harga pelanggan')).toHaveValue('');

    page.once('dialog', (dialog) => {
        expect(dialog.message()).toBe('Hentikan harga khusus barang ini?');
        dialog.accept();
    });
    await page.getByRole('button', { name: 'Hentikan' }).click();
    await expect(page.getByText('Harga khusus dihentikan.')).toBeVisible();
    await expect(page.locator('[data-special-price]')).toHaveCount(0);
    await expect(page.getByRole('cell', { name: 'Dihentikan', exact: true })).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);
});
```

## Kriteria selesai

- [ ] `npm run typecheck` berhasil.
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua: 415 tes (bertambah 4).
- [ ] `npm run test:e2e` lulus semua: 59 tes (bertambah 1).
- [ ] Folder `resources/views/customers` sudah tidak ada.
- [ ] `README.md` proyek sudah diperbarui.

## Jangan lakukan

- Jangan mengubah `store`, `update`, `destroy`, `validated`, `CustomerPriceController`, atau `CustomerPriceService`.
- Jangan menampilkan transaksi arsip di halaman pelanggan.
- Jangan menghapus atau melemahkan tes selain perubahan yang disebut di atas.
