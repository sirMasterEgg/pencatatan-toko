# Tugas 46: Tambah, Ubah, dan Detail Barang di React

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, lalu `00b-aturan-react-offline.md`
Prasyarat: tugas 01 sampai 45 selesai.

## Tujuan

Memindahkan tiga halaman barang yang tersisa ke React:

| Halaman | URL | Komponen React |
|---|---|---|
| Tambah barang | `/products/create` | `products/create` |
| Ubah barang | `/products/{product}/edit` | `products/edit` |
| Detail barang (riwayat harga, tambah harga baru, tandai sudah diperiksa, transaksi terakhir) | `/products/{product}` | `products/show` |

Perilaku dan teks sama seperti versi Blade (tugas 04, 11, 13, 14, 33):

- "Simpan" kembali ke daftar barang, "Simpan dan tambah lagi" kembali ke form kosong dengan pesan sukses.
- Nama tampil huruf besar saat diketik (kelas `uppercase`), disimpan huruf besar oleh server.
- Kolom uang memakai titik ribuan saat diketik (`RupiahInput`).
- Tag memakai `ChipInput` dari tugas 45. Teks yang belum menjadi chip ikut tersimpan.
- Harga jual dan modal hanya di form tambah. Status (Aktif/Nonaktif) hanya di form ubah, dan tidak tampil untuk barang "Perlu dirapikan".
- Detail barang: kolom "Harga modal" pada "Tambah harga baru" terisi harga modal saat ini. Setelah harga tersimpan, form kembali kosong.
- Nomor transaksi di "Transaksi terakhir" kini berupa tautan ke detail transaksi.

Controller hanya mengganti `view()` menjadi `Inertia::render()`. Validasi, `store`, `update`, `markReviewed`, dan `ProductPriceController` tidak diubah.

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 04, view barang | `products/create`, `edit`, `show`, `_form`, `_tags`, `_badge` (Blade) | Dihapus. Diganti halaman React dan komponen `ProductFormFields` |
| 33, `chip-input.js` | Dipakai form barang Blade | Tidak dipakai halaman mana pun lagi. File dibiarkan, dihapus di tugas 59 |

### Tes lama yang diubah

Pengecualian yang diizinkan:

- `tests/Feature/ProductTagTest.php` (2 tes)
- `tests/Feature/ProductTest.php` (4 tes). Yang diperiksa lewat HTML (tombol "Simpan dan tambah lagi", kelas huruf besar, kolom harga modal "12.000") pindah ke tes e2e baru `barang-react.spec.js`.
- `tests/e2e/tag-chip.spec.js`: menunggu pesan sukses setelah "Simpan dan tambah lagi", karena form React tetap di alamat yang sama.

## Yang dibuat

- `resources/js/components/product-form-fields.tsx`
- `resources/js/pages/products/create.tsx`
- `resources/js/pages/products/edit.tsx`
- `resources/js/pages/products/show.tsx`
- `tests/Feature/ProductPagesTest.php`
- `tests/e2e/barang-react.spec.js`

## Yang diubah

- `app/Support/Props.php`
- `app/Http/Controllers/ProductController.php`
- `resources/js/types/index.ts`
- tes yang disebut di atas
- `README.md` di akar proyek

## Yang dihapus

- `resources/views/products/show.blade.php`
- `resources/views/products/create.blade.php`
- `resources/views/products/edit.blade.php`
- `resources/views/products/_form.blade.php`
- `resources/views/products/_tags.blade.php`
- `resources/views/products/_badge.blade.php`

## Langkah

### 1. Props

Tambahkan tiga `use` di bagian atas `app/Support/Props.php` dan tiga method baru (`product`, `productPrice`, `productSale`) di akhir kelas, sehingga seluruh file menjadi:

```php
<?php

namespace App\Support;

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
}
```

### 2. Controller

Di `app/Http/Controllers/ProductController.php`, hapus baris `use Illuminate\View\View;` (tidak dipakai lagi), lalu ganti method `create`, `show`, dan `edit` sehingga menjadi persis seperti ini:

```php
    public function create(): Response
    {
        return Inertia::render('products/create', [
            'units' => config('shop.units'),
            'tagOptions' => $this->tagOptions(),
        ]);
    }
```

```php
    public function show(Product $product): Response
    {
        $product->load('currentPrice', 'tags');

        $recentItems = TransactionItem::query()
            ->where('product_id', $product->id)
            ->whereHas('transaction', fn ($q) => $q->where('status', TransactionStatus::Confirmed))
            ->with('transaction')
            ->latest('id')
            ->limit(10)
            ->get();

        return Inertia::render('products/show', [
            'product' => Props::product($product),
            'prices' => $product->prices()->orderByDesc('effective_from')->orderByDesc('id')->get()
                ->map(fn (ProductPrice $price) => Props::productPrice($price))->all(),
            'recentItems' => $recentItems->map(fn (TransactionItem $item) => Props::productSale($item))->all(),
        ]);
    }
```

```php
    public function edit(Product $product): Response
    {
        $product->load('currentPrice', 'tags');

        return Inertia::render('products/edit', [
            'product' => Props::product($product),
            'units' => config('shop.units'),
            'tagOptions' => $this->tagOptions(),
        ]);
    }
```

Method lain tidak diubah.

### 3. Tipe data

Tambahkan tipe `Product` di akhir `resources/js/types/index.ts`:

```ts
/** Barang dari App\Support\Props::product() (tugas 46). */
export type Product = {
    id: number;
    name: string;
    unit: string;
    code: string | null;
    status: 'active' | 'needs_review' | 'merged' | 'inactive';
    status_label: string;
    tags: string[];
    sell_price: number | null;
    cost_price: number | null;
};
```

### 4. Komponen isian form

Buat `resources/js/components/product-form-fields.tsx`:

```tsx
import { ChipInput } from '@/components/chip-input';
import { Field } from '@/components/field';
import { RupiahInput } from '@/components/rupiah-input';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';

export type ProductFormData = {
    name: string;
    unit: string;
    tags: string[];
    code: string;
    sell_price: string;
    cost_price: string;
    status: string;
};

// Isian form tambah dan ubah barang (padanan products/_form.blade.php, React sejak tugas 46).
// Harga jual dan harga modal hanya tampil saat menambah. Status hanya saat mengubah barang yang bukan "Perlu dirapikan".
export function ProductFormFields({
    data,
    setData,
    errors,
    units,
    tagOptions,
    tagDraft,
    setTagDraft,
    mode,
    showStatus = false,
}: {
    data: ProductFormData;
    setData: <K extends keyof ProductFormData>(key: K, value: ProductFormData[K]) => void;
    errors: Partial<Record<string, string>>;
    units: string[];
    tagOptions: string[];
    tagDraft: string;
    setTagDraft: (draft: string) => void;
    mode: 'create' | 'edit';
    showStatus?: boolean;
}) {
    const tagError = errors.tags ?? Object.entries(errors).find(([key]) => key.startsWith('tags.'))?.[1];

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
            <Field id="unit" label="Satuan" error={errors.unit}>
                <NativeSelect id="unit" value={data.unit} onChange={(e) => setData('unit', e.target.value)} aria-invalid={!!errors.unit} required>
                    <option value="">Pilih satuan</option>
                    {units.map((unit) => (
                        <option key={unit} value={unit}>
                            {unit}
                        </option>
                    ))}
                </NativeSelect>
            </Field>
            <Field id="tag-input" label="Tag" error={tagError} hint="Bisa lebih dari satu. Tekan Enter atau koma setelah mengetik satu tag.">
                <ChipInput
                    id="tag-input"
                    tags={data.tags}
                    onTagsChange={(tags) => setData('tags', tags)}
                    draft={tagDraft}
                    onDraftChange={setTagDraft}
                    options={tagOptions}
                    invalid={!!tagError}
                />
            </Field>
            <Field id="code" label="Kode" error={errors.code}>
                <Input id="code" value={data.code} onChange={(e) => setData('code', e.target.value)} aria-invalid={!!errors.code} />
            </Field>
            {mode === 'create' && (
                <>
                    <Field id="sell_price" label="Harga jual" error={errors.sell_price}>
                        <RupiahInput
                            id="sell_price"
                            value={data.sell_price}
                            onValueChange={(value) => setData('sell_price', value)}
                            aria-invalid={!!errors.sell_price}
                            required
                        />
                    </Field>
                    <Field id="cost_price" label="Harga modal" error={errors.cost_price}>
                        <RupiahInput
                            id="cost_price"
                            value={data.cost_price}
                            onValueChange={(value) => setData('cost_price', value)}
                            aria-invalid={!!errors.cost_price}
                        />
                    </Field>
                </>
            )}
            {showStatus && (
                <Field id="status" label="Status" error={errors.status}>
                    <NativeSelect id="status" value={data.status} onChange={(e) => setData('status', e.target.value)}>
                        <option value="active">Aktif</option>
                        <option value="inactive">Nonaktif</option>
                    </NativeSelect>
                </Field>
            )}
        </>
    );
}
```

### 5. Halaman

Buat `resources/js/pages/products/create.tsx`:

```tsx
import { Head, useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { withDraft } from '@/components/chip-input';
import { ProductFormFields, type ProductFormData } from '@/components/product-form-fields';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

const empty: ProductFormData = { name: '', unit: '', tags: [], code: '', sell_price: '', cost_price: '', status: 'active' };

// Tambah barang (tugas 04 dan 11, React sejak tugas 46).
// "Simpan" kembali ke daftar barang, "Simpan dan tambah lagi" membuka form kosong lagi.
export default function ProductCreate({ units, tagOptions }: { units: string[]; tagOptions: string[] }) {
    const form = useForm(empty);
    const [tagDraft, setTagDraft] = useState('');

    function save(afterSave: 'index' | 'add_another') {
        form.transform((data) => ({
            name: data.name,
            unit: data.unit,
            tags: withDraft(data.tags, tagDraft),
            code: data.code,
            sell_price: data.sell_price,
            cost_price: data.cost_price,
            after_save: afterSave,
        }));
        form.post('/products', {
            onSuccess: () => {
                form.reset();
                setTagDraft('');
            },
        });
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        save('index');
    }

    return (
        <AppLayout>
            <Head title="Tambah Barang" />
            <h1 className="mb-3 text-2xl font-semibold">Tambah barang</h1>
            <Card>
                <CardContent>
                    <form onSubmit={submit} className="grid gap-4">
                        <ProductFormFields
                            data={form.data}
                            setData={form.setData}
                            errors={form.errors}
                            units={units}
                            tagOptions={tagOptions}
                            tagDraft={tagDraft}
                            setTagDraft={setTagDraft}
                            mode="create"
                        />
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

Buat `resources/js/pages/products/edit.tsx`:

```tsx
import { Head, useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { withDraft } from '@/components/chip-input';
import { ProductFormFields, type ProductFormData } from '@/components/product-form-fields';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { Product } from '@/types';

// Ubah barang (tugas 04, React sejak tugas 46). Harga diubah lewat "Tambah harga baru" di halaman detail.
export default function ProductEdit({ product, units, tagOptions }: { product: Product; units: string[]; tagOptions: string[] }) {
    const form = useForm<ProductFormData>({
        name: product.name,
        unit: product.unit,
        tags: product.tags,
        code: product.code ?? '',
        sell_price: '',
        cost_price: '',
        status: product.status === 'inactive' ? 'inactive' : 'active',
    });
    const [tagDraft, setTagDraft] = useState('');
    const showStatus = product.status !== 'needs_review';

    function submit(event: FormEvent) {
        event.preventDefault();
        form.transform((data) => ({
            name: data.name,
            unit: data.unit,
            tags: withDraft(data.tags, tagDraft),
            code: data.code,
            ...(showStatus ? { status: data.status } : {}),
        }));
        form.put(`/products/${product.id}`);
    }

    return (
        <AppLayout>
            <Head title="Ubah Barang" />
            <h1 className="mb-3 text-2xl font-semibold">Ubah barang</h1>
            <Card>
                <CardContent>
                    <form onSubmit={submit} className="grid gap-4">
                        <ProductFormFields
                            data={form.data}
                            setData={form.setData}
                            errors={form.errors}
                            units={units}
                            tagOptions={tagOptions}
                            tagDraft={tagDraft}
                            setTagDraft={setTagDraft}
                            mode="edit"
                            showStatus={showStatus}
                        />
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

Buat `resources/js/pages/products/show.tsx`:

```tsx
import { Head, Link, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Field } from '@/components/field';
import { ProductStatusBadge } from '@/components/product-status-badge';
import { RupiahInput } from '@/components/rupiah-input';
import { TagList } from '@/components/tag-list';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { quantity, rupiah, thousands } from '@/lib/format';
import type { Product } from '@/types';

type Price = { id: number; effective_from: string; sell_price: number; cost_price: number | null; note: string | null };
type Sale = { id: number; transaction_id: number; date: string; number: string; quantity: number; unit: string; unit_price: number };

function NewPriceForm({ product }: { product: Product }) {
    const form = useForm({ sell_price: '', cost_price: thousands(product.cost_price), note: '' });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post(`/products/${product.id}/prices`, { preserveScroll: true });
    }

    return (
        <form onSubmit={submit} className="grid gap-3">
            <Field id="sell_price" label="Harga jual" error={form.errors.sell_price}>
                <RupiahInput
                    id="sell_price"
                    value={form.data.sell_price}
                    onValueChange={(value) => form.setData('sell_price', value)}
                    aria-invalid={!!form.errors.sell_price}
                    required
                />
            </Field>
            <Field id="cost_price" label="Harga modal" error={form.errors.cost_price}>
                <RupiahInput id="cost_price" value={form.data.cost_price} onValueChange={(value) => form.setData('cost_price', value)} />
            </Field>
            <Field id="note" label="Catatan" error={form.errors.note}>
                <Input id="note" value={form.data.note} onChange={(e) => form.setData('note', e.target.value)} />
            </Field>
            <Button type="submit" disabled={form.processing}>
                Simpan harga
            </Button>
        </form>
    );
}

// Detail barang (tugas 04, React sejak tugas 46).
export default function ProductShow({ product, prices, recentItems }: { product: Product; prices: Price[]; recentItems: Sale[] }) {
    return (
        <AppLayout>
            <Head title={product.name} />
            <div className="mb-3 flex items-start justify-between gap-2">
                <div>
                    <h1 className="mb-1 text-2xl font-semibold">{product.name}</h1>
                    <ProductStatusBadge status={product.status} label={product.status_label} />
                </div>
                <Button asChild variant="outline" size="sm">
                    <Link href={`/products/${product.id}/edit`}>Ubah</Link>
                </Button>
            </div>

            <Card className="mb-3">
                <CardContent>
                    <dl className="grid grid-cols-[2fr_3fr] gap-y-2">
                        <dt className="font-medium">Satuan</dt>
                        <dd>{product.unit}</dd>
                        <dt className="font-medium">Tag</dt>
                        <dd>{product.tags.length === 0 ? '-' : <TagList tags={product.tags} />}</dd>
                        <dt className="font-medium">Kode</dt>
                        <dd>{product.code || '-'}</dd>
                        <dt className="font-medium">Harga jual saat ini</dt>
                        <dd>{product.sell_price === null ? '-' : rupiah(product.sell_price)}</dd>
                    </dl>
                    {product.status === 'needs_review' && (
                        <Button
                            type="button"
                            className="mt-3 w-full bg-warning text-black hover:bg-warning/90"
                            onClick={() => router.post(`/products/${product.id}/mark-reviewed`, {}, { preserveScroll: true })}
                        >
                            Tandai sudah diperiksa
                        </Button>
                    )}
                </CardContent>
            </Card>

            <Card className="mb-3">
                <CardContent>
                    <h2 className="mb-2 font-semibold">Tambah harga baru</h2>
                    {/* key: form kembali kosong setelah harga baru tersimpan. */}
                    <NewPriceForm key={prices.length} product={product} />
                </CardContent>
            </Card>

            <h2 className="mb-2 font-semibold">Riwayat harga</h2>
            <div className="mb-3 overflow-x-auto rounded-xl border bg-card">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b text-left">
                            <th className="p-2">Berlaku sejak</th>
                            <th className="p-2">Harga jual</th>
                            <th className="p-2">Harga modal</th>
                            <th className="p-2">Catatan</th>
                        </tr>
                    </thead>
                    <tbody>
                        {prices.length === 0 && (
                            <tr>
                                <td colSpan={4} className="p-2 text-muted-foreground">
                                    Belum ada harga.
                                </td>
                            </tr>
                        )}
                        {prices.map((price) => (
                            <tr key={price.id} className="border-b last:border-0">
                                <td className="p-2">{price.effective_from}</td>
                                <td className="p-2">{rupiah(price.sell_price)}</td>
                                <td className="p-2">{price.cost_price === null ? '-' : rupiah(price.cost_price)}</td>
                                <td className="p-2">{price.note || '-'}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <h2 className="mb-2 font-semibold">Transaksi terakhir</h2>
            {recentItems.length === 0 ? (
                <p className="text-muted-foreground">Belum ada transaksi.</p>
            ) : (
                <div className="overflow-x-auto rounded-xl border bg-card">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b text-left">
                                <th className="p-2">Tanggal</th>
                                <th className="p-2">Nomor</th>
                                <th className="p-2">Jumlah</th>
                                <th className="p-2">Harga satuan</th>
                            </tr>
                        </thead>
                        <tbody>
                            {recentItems.map((item) => (
                                <tr key={item.id} className="border-b last:border-0">
                                    <td className="p-2">{item.date}</td>
                                    <td className="p-2">
                                        <Link href={`/transactions/${item.transaction_id}`} className="underline">
                                            {item.number}
                                        </Link>
                                    </td>
                                    <td className="p-2">
                                        {quantity(item.quantity)} {item.unit}
                                    </td>
                                    <td className="p-2">{rupiah(item.unit_price)}</td>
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

### 6. Hapus view Blade

Hapus enam file di bagian "Yang dihapus". Folder `resources/views/products` tetap ada karena masih berisi `bulk-price.blade.php` dan `bulk-price-preview.blade.php`.

### 7. README proyek

Perbarui `README.md` di akar proyek: pada baris `Status`, ganti `Tugas 01 sampai 45` menjadi `Tugas 01 sampai 46`.

## Tes yang wajib ada

### Tes lama yang diubah

Di `tests/Feature/ProductTagTest.php`, ganti:

```php
        $this->get('/products/create')
            ->assertOk()
            ->assertSee('data-chip-input="tags[]"', false)
            ->assertSee('<option value="Minuman"></option>', false)
            ->assertSee('<option value="Sembako"></option>', false);

        $this->get('/products/'.$product->id.'/edit')
            ->assertOk()
            ->assertSee('<input type="hidden" name="tags[]" value="Sembako">', false)
            ->assertSee('Hapus tag Sembako');
```

dengan:

```php
        // Form barang React (sejak tugas 46): saran tag dan chip terisi dikirim sebagai props.
        $this->get('/products/create')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('products/create')->where('tagOptions', ['Minuman', 'Sembako']));

        $this->get('/products/'.$product->id.'/edit')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('products/edit')->where('product.tags', ['Sembako']));
```

Masih di file itu, ganti:

```php
        $this->get('/products/'.$product->id)->assertOk()->assertSeeInOrder(['Tag', 'Dapur', 'Sembako']);
```

dengan:

```php
        $this->get('/products/'.$product->id)->assertOk()->assertInertia(fn (Assert $page) => $page->where('product.tags', ['Dapur', 'Sembako']));
```

Di `tests/Feature/ProductTest.php`, ganti:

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
        $this->get("/products/{$product->id}")
            ->assertOk()
            ->assertSee('Riwayat harga')
            ->assertSee('Rp15.000')
            ->assertSee('Belum ada transaksi.');
```

dengan:

```php
        $this->get("/products/{$product->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('products/show')
                ->where('product.sell_price', 15000)
                ->has('prices', 1)
                ->where('prices.0.sell_price', 15000)
                ->has('recentItems', 0));
```

Masih di file itu, ganti:

```php
        $this->get('/products/create')->assertOk()->assertSee('Simpan dan tambah lagi');
        $this->get("/products/{$product->id}/edit")->assertOk()->assertDontSee('Simpan dan tambah lagi');
```

dengan:

```php
        // Tombol ada di pages/products/create.tsx dan tidak ada di edit.tsx (diperiksa di tes e2e).
        $this->get('/products/create')->assertOk()->assertInertia(fn (Assert $page) => $page->component('products/create'));
        $this->get("/products/{$product->id}/edit")->assertOk()->assertInertia(fn (Assert $page) => $page->component('products/edit'));
```

Masih di file itu, ganti:

```php
        $this->get("/products/{$product->id}")
            ->assertOk()
            ->assertSee('value="12.000"', false)
            ->assertSee('data-rupiah', false);
```

dengan:

```php
        // Harga modal dikirim sebagai angka; halaman mengisinya ke kolom sebagai "12.000" (diperiksa di tes e2e).
        $this->get("/products/{$product->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('product.cost_price', 12000));
```

Masih di file itu, ganti:

```php
        $this->get('/products/create')->assertOk()->assertSee('text-uppercase', false);
```

dengan:

```php
        // Kolom nama berkelas "uppercase" di product-form-fields.tsx (diperiksa di tes e2e).
        $this->get('/products/create')->assertOk()->assertInertia(fn (Assert $page) => $page->where('units', config('shop.units')));
```

Di `tests/e2e/tag-chip.spec.js`, ganti:

```js
    await page.getByRole('button', { name: 'Simpan dan tambah lagi' }).click();
    await page.waitForURL(/\/products\/create$/);
```

dengan:

```js
    await page.getByRole('button', { name: 'Simpan dan tambah lagi' }).click();
    await page.waitForURL(/\/products\/create$/);
    // Form React (sejak tugas 46) tetap di alamat yang sama: tunggu pesan sukses sebelum mengisi lagi.
    await expect(page.getByText('Barang berhasil ditambahkan.')).toBeVisible();
```

### Tes baru

Buat `tests/Feature/ProductPagesTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Enums\ProductStatus;
use App\Models\User;
use App\Services\ProductService;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 46: tambah, ubah, dan detail barang sebagai halaman React.
class ProductPagesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    public function test_show_page_props(): void
    {
        $service = app(ProductService::class);
        $product = $service->create('Gula', 'kg', 15000, 12000, tags: ['Sembako'], code: 'G01');
        $this->travel(1)->minutes();
        $service->addPrice($product, 16000, 12500, 'naik');

        $transaction = app(TransactionService::class)->create([
            'transacted_at' => now()->format('Y-m-d H:i'),
            'payment_status' => 'paid',
            'customer' => null,
            'items' => [['product_id' => $product->id, 'quantity' => '1,5', 'unit_price' => 16000]],
        ]);

        $this->get("/products/{$product->id}")->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('products/show')
            ->where('product', [
                'id' => $product->id,
                'name' => 'GULA',
                'unit' => 'kg',
                'code' => 'G01',
                'status' => 'active',
                'status_label' => 'Aktif',
                'tags' => ['Sembako'],
                'sell_price' => 16000,
                'cost_price' => 12500,
            ])
            ->has('prices', 2)
            ->where('prices.0.sell_price', 16000)
            ->where('prices.0.note', 'naik')
            ->where('prices.1.sell_price', 15000)
            ->where('recentItems.0.number', $transaction->number)
            ->where('recentItems.0.transaction_id', $transaction->id)
            ->where('recentItems.0.quantity', 1.5)
            ->where('recentItems.0.unit_price', 16000));
    }

    public function test_edit_page_props(): void
    {
        $product = app(ProductService::class)->create('Kopi', 'pcs', 2000, status: ProductStatus::NeedsReview);

        $this->get("/products/{$product->id}/edit")->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('products/edit')
            ->where('product.status', 'needs_review')
            ->where('units', config('shop.units')));
    }

    public function test_store_with_add_another_goes_back_to_create_page(): void
    {
        $this->post('/products', ['name' => 'Teh', 'unit' => 'pak', 'sell_price' => '8.000', 'after_save' => 'add_another'])
            ->assertRedirect('/products/create')
            ->assertSessionHas('success', 'Barang berhasil ditambahkan.');
    }

    public function test_old_blade_views_are_removed(): void
    {
        foreach (['show', 'create', 'edit', '_form', '_tags', '_badge'] as $view) {
            $this->assertFileDoesNotExist(resource_path("views/products/{$view}.blade.php"));
        }
    }
}
```

Buat `tests/e2e/barang-react.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

// Tugas 46: form tambah, ubah, dan detail barang sebagai halaman React.
test('barang React: form tambah, detail, harga baru, dan ubah', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const suffix = Date.now();
    const name = `react barang ${suffix}`;

    await page.goto('/products/create');
    await expect(page).toHaveTitle('Tambah Barang - Catatan Toko');
    // Nama tampil huruf besar saat diketik (tugas 14).
    expect(await page.getByLabel('Nama').evaluate((el) => getComputedStyle(el).textTransform)).toBe('uppercase');

    await page.getByLabel('Nama').fill(name);
    await page.getByLabel('Satuan').selectOption('kg');
    await page.getByLabel('Harga jual').fill('15000');
    await expect(page.getByLabel('Harga jual')).toHaveValue('15.000');
    await page.getByLabel('Harga modal').fill('12000');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
    await expect(page.getByText('Barang berhasil ditambahkan.')).toBeVisible();

    // Nama dan satuan kembar: galat dari server tampil tanpa menghapus isian.
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await page.getByLabel('Satuan').selectOption('kg');
    await page.getByLabel('Harga jual').fill('1000');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await expect(page.getByText('Barang dengan nama dan satuan ini sudah ada.')).toBeVisible();
    await expect(page.getByLabel('Nama')).toHaveValue(name);
    await expect(page.getByLabel('Harga jual')).toHaveValue('1.000');

    await page.goto(`/products?q=${encodeURIComponent(name)}`);
    await page.getByRole('link', { name: new RegExp(name.toUpperCase()) }).click();
    await expect(page.getByRole('heading', { name: name.toUpperCase(), level: 1 })).toBeVisible();
    await expect(page).toHaveTitle(`${name.toUpperCase()} - Catatan Toko`);

    // Harga modal saat ini sudah terisi dengan titik ribuan. Harga baru menambah riwayat.
    await expect(page.getByLabel('Harga modal')).toHaveValue('12.000');
    await page.getByLabel('Harga jual').fill('16500');
    await page.getByLabel('Catatan').fill('naik');
    await page.getByRole('button', { name: 'Simpan harga' }).click();
    await expect(page.getByText('Harga baru berhasil disimpan.')).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Rp16.500' })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Rp15.000' })).toBeVisible();
    await expect(page.getByLabel('Harga jual')).toHaveValue('');

    // Ubah: tidak ada tombol "Simpan dan tambah lagi", status bisa diganti.
    await page.getByRole('link', { name: 'Ubah' }).click();
    await expect(page.getByRole('heading', { name: 'Ubah barang' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Simpan dan tambah lagi' })).toHaveCount(0);
    await page.getByLabel('Status').selectOption('inactive');
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await expect(page.getByText('Barang berhasil diperbarui.')).toBeVisible();
    await expect(page.getByText('Nonaktif')).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);
});
```

## Kriteria selesai

- [ ] `npm run typecheck` berhasil.
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua: 407 tes (bertambah 4).
- [ ] `npm run test:e2e` lulus semua: 58 tes (bertambah 1).
- [ ] Di browser: tambah barang dengan tag, "Simpan dan tambah lagi", ubah barang, tambah harga baru, dan "Tandai sudah diperiksa" berjalan seperti sebelumnya.
- [ ] Enam file Blade di bagian "Yang dihapus" sudah tidak ada.
- [ ] `README.md` proyek sudah diperbarui.

## Jangan lakukan

- Jangan mengubah validasi atau logika di `store`, `update`, `markReviewed`, atau `ProductPriceController`.
- Jangan menampilkan kolom harga di form ubah. Harga diubah lewat "Tambah harga baru".
- Jangan menghapus `chip-input.js` di tugas ini.
- Jangan menghapus atau melemahkan tes selain perubahan yang disebut di atas.
