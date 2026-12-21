# Tugas 47: Ubah Harga Massal di React

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, lalu `00b-aturan-react-offline.md`
Prasyarat: tugas 01 sampai 46 selesai.

## Tujuan

Memindahkan halaman ubah harga massal (`/products/bulk-price`) dan pratinjaunya ke React. Perilaku sama seperti tugas 19 dan 31:

| Bagian | Perilaku |
|---|---|
| Kolom cari | Menyaring daftar di browser tanpa permintaan ke server. Barang tampil jika setiap kata yang diketik ada di nama atau kode (huruf kecil). `?q=` di URL hanya mengisi kolom cari |
| Centang | Tidak hilang saat mencari. "Pilih semua (N)" hanya mengenai barang yang tampil. Penanda "N barang dipilih" (`data-selected-count`) dan saklar "Tampilkan hanya yang dipilih" |
| Isian | Arah perubahan, Perubahan harga jual, Perubahan harga modal (opsional), Berlaku mulai, "Ubah juga harga pelanggan" (bawaan tercentang) |
| Pratinjau | Komponen `products/bulk-price-preview`. Belum menyimpan apa pun. "Simpan perubahan harga (N barang)" mengirim isian yang sama ke `/products/bulk-price`. "Batal" kembali |
| Galat | Pesan galat `product_ids` tampil di atas. Centang dan isian tetap ada setelah galat |

`BulkPriceService` dan method `store` / `validated` di `BulkPriceController` tidak diubah.

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 19 dan 31, view | `products/bulk-price.blade.php`, `bulk-price-preview.blade.php`, `bulk-price-filter.js`, `check-all.js` | Halaman React. Penyaringan ditulis di dalam komponen. `bulk-price-filter.js` dan `check-all.js` tidak dipakai lagi, dibiarkan sampai tugas 59 |
| 19, centang setelah galat | Diisi ulang dari `old('product_ids')` | Disimpan di state React (Inertia mempertahankan state saat ada galat validasi) |

Setelah tugas ini folder `resources/views/products` kosong dan dihapus.

### Tes lama yang diubah

Pengecualian yang diizinkan: `tests/Feature/BulkPriceTest.php` (6 tes). Tes e2e lama tidak diubah dan harus tetap lulus.

## Yang dibuat

- `resources/js/pages/products/bulk-price.tsx`
- `resources/js/pages/products/bulk-price-preview.tsx`
- `tests/Feature/BulkPricePageTest.php`

## Yang diubah

- `app/Http/Controllers/BulkPriceController.php`
- `tests/Feature/BulkPriceTest.php`
- `README.md` di akar proyek

## Yang dihapus

- `resources/views/products/bulk-price.blade.php`
- `resources/views/products/bulk-price-preview.blade.php`
- folder `resources/views/products` (kosong)

## Langkah

### 1. Controller

Di `app/Http/Controllers/BulkPriceController.php`, ganti baris:

```php
use Illuminate\View\View;
```

dengan:

```php
use Inertia\Inertia;
use Inertia\Response;
```

Lalu ganti method `create` dan `preview` sehingga menjadi persis seperti ini:

```php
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
```

```php
    public function preview(Request $request): Response
    {
        $input = $this->validated($request);
        $rows = $this->bulk->preview(...$input);

        if ($rows === []) {
            throw ValidationException::withMessages(['product_ids' => 'Barang terpilih belum punya harga.']);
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
                'sell_amount' => (string) $request->input('sell_amount'),
                'cost_amount' => (string) ($request->input('cost_amount') ?? ''),
                'effective_from' => $request->input('effective_from'),
                'include_customer_prices' => $input['includeCustomerPrices'],
            ],
            'sellChange' => $input['sellChange'],
            'costChange' => $input['costChange'],
            'effectiveFrom' => $effectiveFrom->format('d/m/Y H:i'),
        ]);
    }
```

Method `store` dan `validated` tidak diubah. Hasil akhir seluruh file:

```php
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
     * (bulk-price-filter.js), jadi centang tidak hilang saat mencari. ?q= hanya mengisi kolom cari.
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
            throw ValidationException::withMessages(['product_ids' => 'Barang terpilih belum punya harga.']);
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
                'sell_amount' => (string) $request->input('sell_amount'),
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
            throw ValidationException::withMessages(['product_ids' => 'Barang terpilih belum punya harga.']);
        }

        $message = $input['effectiveFrom']->isFuture()
            ? "Harga {$count} barang akan berubah mulai {$input['effectiveFrom']->format('d/m/Y H:i')}."
            : "Harga {$count} barang berhasil diubah.";

        return redirect()->route('products.index')->with('success', $message);
    }

    /**
     * @return array{productIds: array<int>, sellChange: int, costChange: ?int, effectiveFrom: Carbon, includeCustomerPrices: bool}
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
            'sell_amount' => ['required', 'integer', 'min:1'],
            'cost_amount' => ['nullable', 'integer', 'min:1'],
            'effective_from' => ['required', 'date'],
            'include_customer_prices' => ['boolean'],
        ], [
            'product_ids.required' => 'Pilih minimal satu barang.',
        ], [
            'sell_amount' => 'perubahan harga jual',
            'cost_amount' => 'perubahan harga modal',
            'effective_from' => 'berlaku mulai',
        ]);

        $sign = $data['direction'] === 'down' ? -1 : 1;

        return [
            'productIds' => array_map('intval', $data['product_ids']),
            'sellChange' => $sign * (int) $data['sell_amount'],
            'costChange' => isset($data['cost_amount']) ? $sign * (int) $data['cost_amount'] : null,
            'effectiveFrom' => Carbon::parse($data['effective_from']),
            'includeCustomerPrices' => (bool) ($data['include_customer_prices'] ?? false),
        ];
    }
}
```

### 2. Halaman

Buat `resources/js/pages/products/bulk-price.tsx`:

```tsx
import { Head, useForm, usePage } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Field } from '@/components/field';
import { RupiahInput } from '@/components/rupiah-input';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { rupiah } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { SharedProps } from '@/types';

type BulkPriceProduct = { id: number; name: string; unit: string; sell_price: number; filter_text: string };

const words = (text: string) => text.toLowerCase().split(/\s+/).filter(Boolean);

// Ubah harga massal: pilih barang (tugas 19 dan 31, React sejak tugas 47).
// Pencarian menyaring daftar di browser, jadi centang tidak hilang. "Pilih semua" hanya untuk barang yang tampil.
export default function BulkPrice({ products, q, now }: { products: BulkPriceProduct[]; q: string; now: string }) {
    const { errors } = usePage<SharedProps>().props;
    const [search, setSearch] = useState(q);
    const [onlySelected, setOnlySelected] = useState(false);
    const form = useForm({
        product_ids: [] as number[],
        direction: 'up',
        sell_amount: '',
        cost_amount: '',
        effective_from: now,
        include_customer_prices: true,
    });

    const selected = new Set(form.data.product_ids);
    const terms = words(search);
    const visible = products.filter(
        (product) => terms.every((term) => product.filter_text.includes(term)) && (!onlySelected || selected.has(product.id)),
    );
    const visibleIds = visible.map((product) => product.id);
    const checkedVisible = visibleIds.filter((id) => selected.has(id)).length;
    const allVisibleChecked = visibleIds.length > 0 && checkedVisible === visibleIds.length;

    function toggle(id: number) {
        form.setData('product_ids', selected.has(id) ? form.data.product_ids.filter((x) => x !== id) : [...form.data.product_ids, id]);
    }

    function toggleVisible() {
        const others = form.data.product_ids.filter((id) => !visibleIds.includes(id));
        form.setData('product_ids', allVisibleChecked ? others : [...others, ...visibleIds]);
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post('/products/bulk-price/preview');
    }

    const productErrors = Object.entries(errors)
        .filter(([key]) => key === 'product_ids' || key.startsWith('product_ids.'))
        .map(([, message]) => message);

    return (
        <AppLayout>
            <Head title="Ubah harga massal" />
            <h1 className="mb-3 text-2xl font-semibold">Ubah harga massal</h1>

            {productErrors.length > 0 && (
                <Alert variant="destructive" className="mb-3">
                    {productErrors.map((message) => (
                        <div key={message}>{message}</div>
                    ))}
                </Alert>
            )}

            {products.length === 0 ? (
                <p className="text-muted-foreground">Belum ada barang yang punya harga.</p>
            ) : (
                <>
                    {/* Di luar form: Enter di kolom cari tidak mengirim form pratinjau. */}
                    <Input
                        type="search"
                        className="mb-3"
                        placeholder="Cari nama atau kode"
                        aria-label="Cari"
                        autoComplete="off"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />

                    <form onSubmit={submit}>
                        <Card className="mb-3">
                            <CardContent>
                                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <Checkbox
                                            id="check-all"
                                            checked={allVisibleChecked}
                                            ref={(el) => {
                                                if (el) el.indeterminate = checkedVisible > 0 && !allVisibleChecked;
                                            }}
                                            onChange={toggleVisible}
                                        />
                                        <Label htmlFor="check-all" className="font-semibold">
                                            Pilih semua ({visible.length})
                                        </Label>
                                    </div>
                                    <Badge data-selected-count>{selected.size} barang dipilih</Badge>
                                </div>
                                <div className="mb-2 flex items-center gap-2">
                                    <Checkbox
                                        id="only-selected"
                                        role="switch"
                                        checked={onlySelected}
                                        onChange={(e) => setOnlySelected(e.target.checked)}
                                    />
                                    <Label htmlFor="only-selected">Tampilkan hanya yang dipilih</Label>
                                </div>
                                <div className="divide-y rounded-md border">
                                    {products.map((product) => (
                                        <label
                                            key={product.id}
                                            className={cn('flex items-start gap-2 p-2', !visibleIds.includes(product.id) && 'hidden')}
                                        >
                                            <Checkbox
                                                className="mt-1"
                                                name="product_ids[]"
                                                value={product.id}
                                                checked={selected.has(product.id)}
                                                onChange={() => toggle(product.id)}
                                            />
                                            <span className="flex-1">
                                                <span className="font-semibold">{product.name}</span>{' '}
                                                <small className="text-muted-foreground">({product.unit})</small>
                                            </span>
                                            <span>{rupiah(product.sell_price)}</span>
                                        </label>
                                    ))}
                                </div>
                                {visible.length === 0 && <p className="mt-2 text-muted-foreground">Tidak ada barang yang cocok.</p>}
                            </CardContent>
                        </Card>

                        <Card className="mb-3">
                            <CardContent className="grid gap-3">
                                <Field id="direction" label="Arah perubahan" error={form.errors.direction}>
                                    <NativeSelect id="direction" value={form.data.direction} onChange={(e) => form.setData('direction', e.target.value)}>
                                        <option value="up">Naik</option>
                                        <option value="down">Turun</option>
                                    </NativeSelect>
                                </Field>
                                <Field id="sell_amount" label="Perubahan harga jual" error={form.errors.sell_amount}>
                                    <RupiahInput
                                        id="sell_amount"
                                        value={form.data.sell_amount}
                                        onValueChange={(value) => form.setData('sell_amount', value)}
                                        aria-invalid={!!form.errors.sell_amount}
                                        required
                                    />
                                </Field>
                                <Field id="cost_amount" label="Perubahan harga modal" error={form.errors.cost_amount} hint="Kosongkan jika harga modal tetap.">
                                    <RupiahInput id="cost_amount" value={form.data.cost_amount} onValueChange={(value) => form.setData('cost_amount', value)} />
                                </Field>
                                <Field id="effective_from" label="Berlaku mulai" error={form.errors.effective_from}>
                                    <Input
                                        id="effective_from"
                                        type="datetime-local"
                                        value={form.data.effective_from}
                                        onChange={(e) => form.setData('effective_from', e.target.value)}
                                        required
                                    />
                                </Field>
                                <div className="flex items-center gap-2">
                                    <Checkbox
                                        id="include_customer_prices"
                                        checked={form.data.include_customer_prices}
                                        onChange={(e) => form.setData('include_customer_prices', e.target.checked)}
                                    />
                                    <Label htmlFor="include_customer_prices">Ubah juga harga pelanggan</Label>
                                </div>
                                <Button type="submit" disabled={form.processing}>
                                    Lihat pratinjau
                                </Button>
                            </CardContent>
                        </Card>
                    </form>
                </>
            )}
        </AppLayout>
    );
}
```

Buat `resources/js/pages/products/bulk-price-preview.tsx`:

```tsx
import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { rupiah } from '@/lib/format';

type Row = {
    product_id: number;
    name: string;
    unit: string;
    old_sell: number;
    new_sell: number;
    old_cost: number | null;
    new_cost: number | null;
    customer_price_count: number;
};

type Input = {
    product_ids: number[];
    direction: string;
    sell_amount: string;
    cost_amount: string;
    effective_from: string;
    include_customer_prices: boolean;
};

const change = (amount: number) => `${amount >= 0 ? 'naik' : 'turun'} ${rupiah(Math.abs(amount))}`;

// Pratinjau ubah harga massal (tugas 19, React sejak tugas 47). Belum ada yang tersimpan sampai tombol Simpan ditekan.
export default function BulkPricePreview({
    rows,
    input,
    sellChange,
    costChange,
    effectiveFrom,
}: {
    rows: Row[];
    input: Input;
    sellChange: number;
    costChange: number | null;
    effectiveFrom: string;
}) {
    const [saving, setSaving] = useState(false);

    function save() {
        router.post('/products/bulk-price', input, {
            onStart: () => setSaving(true),
            onFinish: () => setSaving(false),
        });
    }

    return (
        <AppLayout>
            <Head title="Pratinjau perubahan harga" />
            <h1 className="mb-3 text-2xl font-semibold">Pratinjau perubahan harga</h1>

            <Alert className="mb-3">
                Harga jual {change(sellChange)}. {costChange === null ? 'Harga modal tetap.' : `Harga modal ${change(costChange)}.`} Berlaku mulai{' '}
                {effectiveFrom}.
            </Alert>

            <ul className="mb-3 divide-y rounded-xl border bg-card">
                {rows.map((row) => (
                    <li key={row.product_id} className="p-3">
                        <div className="font-semibold">
                            {row.name} <small className="font-normal text-muted-foreground">({row.unit})</small>
                        </div>
                        <div>
                            Harga jual: {rupiah(row.old_sell)} → <strong>{rupiah(row.new_sell)}</strong>
                        </div>
                        {row.old_cost !== null && (
                            <div className="text-sm text-muted-foreground">
                                Harga modal: {rupiah(row.old_cost)} → {rupiah(row.new_cost)}
                            </div>
                        )}
                        {row.customer_price_count > 0 && (
                            <div className="text-sm text-muted-foreground">Harga pelanggan ikut berubah: {row.customer_price_count} pelanggan</div>
                        )}
                    </li>
                ))}
            </ul>

            <div className="grid gap-2">
                <Button type="button" onClick={save} disabled={saving}>
                    Simpan perubahan harga ({rows.length} barang)
                </Button>
                <Button asChild variant="outline">
                    <Link href="/products/bulk-price">Batal</Link>
                </Button>
            </div>
        </AppLayout>
    );
}
```

### 3. Hapus view Blade

Hapus dua file di bagian "Yang dihapus", lalu folder `resources/views/products` yang sudah kosong.

### 4. README proyek

Perbarui `README.md` di akar proyek: pada baris `Status`, ganti `Tugas 01 sampai 46` menjadi `Tugas 01 sampai 47`.

## Tes yang wajib ada

### Tes lama yang diubah

Di `tests/Feature/BulkPriceTest.php`, `use Inertia\Testing\AssertableInertia as Assert;` sudah ada sejak tugas 45. Lalu:

Di `tests/Feature/BulkPriceTest.php`, ganti:

```php
        $this->get('/products/bulk-price')
            ->assertOk()
            ->assertSee('GULA')
            ->assertSee('Rp18.000')
            ->assertSee('data-check-all', false)
            ->assertDontSee('TANPA HARGA')
            ->assertDontSee('LAMA');
```

dengan:

```php
        // Halaman React (sejak tugas 47): hanya barang aktif yang punya harga.
        $this->get('/products/bulk-price')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('products/bulk-price')
                ->has('products', 1)
                ->where('products.0.name', 'GULA')
                ->where('products.0.sell_price', 18000));
```

Masih di file itu, ganti:

```php
        $this->get('/products/bulk-price?q=gula')
            ->assertOk()
            ->assertSee('GULA PASIR')
            ->assertSee('KOPI')
            ->assertSee('value="gula"', false)
            ->assertSee('data-filter-list="#bulk-price-list"', false)
            ->assertDontSee('>Cari</button>', false);
```

dengan:

```php
        $this->get('/products/bulk-price?q=gula')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('products', 2)
                ->where('products.0.name', 'GULA PASIR')
                ->where('products.1.name', 'KOPI')
                ->where('q', 'gula'));
```

Masih di file itu, ganti:

```php
        $this->get('/products/bulk-price')
            ->assertOk()
            ->assertSee('data-filter-text="gula pasir gp-01"', false)
            ->assertSee('data-selected-count', false)
            ->assertSee('Tampilkan hanya yang dipilih')
            ->assertSee('Tidak ada barang yang cocok.');
```

dengan:

```php
        // Penanda jumlah terpilih, saklar "Tampilkan hanya yang dipilih", dan pesan "Tidak ada barang yang cocok."
        // ada di pages/products/bulk-price.tsx (diperiksa di tes e2e harga-massal-centang.spec.js).
        $this->get('/products/bulk-price')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('products.0.filter_text', 'gula pasir gp-01'));
```

Masih di file itu, ganti:

```php
        $this->get('/products/bulk-price')
            ->assertOk()
            ->assertSee('Belum ada barang yang punya harga.')
            ->assertDontSee('data-filter-list', false);
```

dengan:

```php
        $this->get('/products/bulk-price')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('products', 0));
```

Masih di file itu, ganti:

```php
        $this->from('/products/bulk-price?q=kopi')
            ->post('/products/bulk-price/preview', $this->form([$gula->id, $kopi->id], ['sell_amount' => '']))
            ->assertRedirect('/products/bulk-price?q=kopi');

        $this->get('/products/bulk-price?q=kopi')
            ->assertSee('value="'.$gula->id.'" checked', false)
            ->assertSee('value="'.$kopi->id.'" checked', false);
```

dengan:

```php
        // Centang disimpan di React dan tidak hilang saat galat validasi (diperiksa di tes e2e harga-massal.spec.js).
        $this->from('/products/bulk-price?q=kopi')
            ->post('/products/bulk-price/preview', $this->form([$gula->id, $kopi->id], ['sell_amount' => '']))
            ->assertRedirect('/products/bulk-price?q=kopi')
            ->assertSessionHasErrors('sell_amount');
```

Masih di file itu, ganti:

```php
            ->assertOk()
            ->assertSee('Harga jual naik Rp1.500.')
            ->assertSee('Harga modal naik Rp1.000.')
            ->assertSee('Rp19.500')
            ->assertSee('Rp16.000')
            ->assertSee('Rp3.500')
            ->assertSee('Simpan perubahan harga (2 barang)');
```

dengan:

```php
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('products/bulk-price-preview')
                ->where('sellChange', 1500)
                ->where('costChange', 1000)
                ->has('rows', 2)
                ->where('rows.0.name', 'GULA')
                ->where('rows.0.new_sell', 19500)
                ->where('rows.0.new_cost', 16000)
                ->where('rows.1.name', 'KOPI')
                ->where('rows.1.new_sell', 3500)
                ->where('rows.1.old_cost', null)
                ->where('input.product_ids', [$gula->id, $kopi->id])
                ->where('input.sell_amount', '1500')
                ->where('input.include_customer_prices', true));
```

### Tes baru

Buat `tests/Feature/BulkPricePageTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 47: ubah harga massal sebagai halaman React.
class BulkPricePageTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    public function test_input_from_preview_can_be_sent_to_store_as_is(): void
    {
        $gula = Product::factory()->create(['name' => 'GULA']);
        ProductPrice::factory()->for($gula)->create(['sell_price' => 18000, 'cost_price' => null, 'effective_from' => now()->subDay()]);

        $input = $this->post('/products/bulk-price/preview', [
            'product_ids' => [(string) $gula->id],
            'direction' => 'down',
            'sell_amount' => '2.000',
            'cost_amount' => '',
            'effective_from' => now()->format('Y-m-d\TH:i'),
            'include_customer_prices' => false,
        ])->assertOk()->inertiaProps('input');

        $this->assertSame('', $input['cost_amount']);
        $this->assertFalse($input['include_customer_prices']);

        // Halaman pratinjau mengirim ulang "input" persis seperti yang diterimanya.
        $this->post('/products/bulk-price', $input)
            ->assertRedirect('/products')
            ->assertSessionHas('success', 'Harga 1 barang berhasil diubah.');

        $this->assertSame(16000, $gula->fresh()->currentPrice->sell_price);
    }

    public function test_create_page_sends_current_time_for_effective_from(): void
    {
        $this->travelTo(now()->setTime(9, 30));

        $this->get('/products/bulk-price')->assertInertia(fn (Assert $page) => $page
            ->where('now', now()->format('Y-m-d\TH:i'))
            ->where('q', ''));
    }

    public function test_preview_shows_future_effective_date(): void
    {
        $gula = Product::factory()->create(['name' => 'GULA']);
        ProductPrice::factory()->for($gula)->create(['sell_price' => 18000, 'effective_from' => now()->subDay()]);
        $future = now()->addDays(2)->setTime(8, 0);

        $this->post('/products/bulk-price/preview', [
            'product_ids' => [$gula->id],
            'direction' => 'up',
            'sell_amount' => '500',
            'effective_from' => $future->format('Y-m-d\TH:i'),
        ])->assertInertia(fn (Assert $page) => $page->where('effectiveFrom', $future->format('d/m/Y H:i')));
    }

    public function test_old_blade_views_are_removed(): void
    {
        $this->assertDirectoryDoesNotExist(resource_path('views/products'));
    }
}
```

## Kriteria selesai

- [ ] `npm run typecheck` berhasil.
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua: 411 tes (bertambah 4).
- [ ] `npm run test:e2e` lulus semua: 58 tes (tidak bertambah). `harga-massal.spec.js` dan `harga-massal-centang.spec.js` lulus tanpa diubah.
- [ ] Folder `resources/views/products` sudah tidak ada.
- [ ] `README.md` proyek sudah diperbarui.

## Jangan lakukan

- Jangan mengirim permintaan ke server saat mengetik di kolom cari. Penyaringan tetap di browser (tugas 31).
- Jangan mengubah `BulkPriceService`, `store`, atau `validated`.
- Jangan menyimpan apa pun saat pratinjau.
- Jangan menghapus atau melemahkan tes selain perubahan yang disebut di atas.
