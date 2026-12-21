# Tugas 45: Daftar Barang di React (Filter, Chip Tag, Aksi Massal)

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, lalu `00b-aturan-react-offline.md`
Prasyarat: tugas 01 sampai 44 selesai.

## Tujuan

Memindahkan halaman daftar barang (`/products`) ke React. Perilakunya sama seperti versi Blade dari tugas 04, 22, 28, 33, dan 42:

| Bagian | Perilaku |
|---|---|
| Cari dan filter | Kolom "Cari nama atau kode", Status, Urutkan, lalu "Filter lainnya" (Satuan, chip Tag, Harga minimal, Harga maksimal). Tombol "Cari" dan tautan "Reset" |
| Panel "Filter lainnya" | Terbuka sendiri jika satuan, tag, atau harga sedang dipakai (`filtersOpen`) |
| Baris barang | Kotak centang, nama, satuan, "Terjual N" (urutan Paling laku), chip tag, harga, lencana status. Klik baris membuka detail barang |
| Aksi massal | Sama seperti tugas 42: "Pilih semua di halaman ini", "Pilih semua N barang hasil filter", pilihan aksi, isian sesuai aksi, konfirmasi `window.confirm` dengan teks "<Aksi> untuk N barang?" |
| Halaman berikutnya | Tombol "‹ Sebelumnya", "Berikutnya ›", dan tulisan "Halaman X dari Y" (menggantikan nomor halaman Bootstrap) |

Server tidak berubah perilakunya: `ProductController::filteredQuery()`, `bulkAction()`, `ProductBulkService`, dan `ProductSearchService` tidak diubah. Hanya `index()` yang kini memanggil `Inertia::render()`.

Tugas ini juga membuat komponen `ChipInput` (padanan `chip-input.js`) yang dipakai lagi di form barang pada tugas 46.

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 22 dan 42, daftar barang | `resources/views/products/index.blade.php`, `product-bulk.js`, `check-all.js` | `resources/js/pages/products/index.tsx` |
| 33, chip tag | `chip-input.js` dengan `data-chip-input` | Di halaman React: komponen `ChipInput`. Chip tetap bertanda `data-chip`, tombol hapus tetap "Hapus tag X". `chip-input.js` tetap ada untuk form barang Blade sampai tugas 46 |
| 04, `_tags` dan `_badge` | Partial Blade | Komponen `TagList` dan `ProductStatusBadge`. Partial Blade tetap ada untuk detail barang Blade sampai tugas 46 |

### Tes lama yang diubah

Pengecualian yang diizinkan, karena daftar barang tidak lagi berupa HTML Blade:

- `tests/Feature/AppTitleTest.php` (1 tes)
- `tests/Feature/BulkPriceTest.php` (1 tes)
- `tests/Feature/ProductBulkActionTest.php` (2 tes)
- `tests/Feature/ProductListFilterTest.php` (4 tes)
- `tests/Feature/ProductTagTest.php` (1 baris)
- `tests/e2e/filter-barang.spec.js`: penanda `.list-group-item .fw-semibold` diganti `[data-product-row] [data-product-name]`, dan dua penantian ditambah
- `tests/e2e/aksi-massal-barang.spec.js`: penanda `.list-group-item` diganti `[data-product-row]`
- `tests/e2e/tag-chip.spec.js`: menunggu judul halaman detail setelah mengklik nama barang

Tes lain di `ProductListFilterTest.php` yang memakai `assertSee('GULA')` atau `assertSeeInOrder([...])` tetap lulus tanpa diubah, karena nama barang ikut terkirim di data halaman. Jangan mengubahnya.

### Tentang penantian di tes e2e

Pindah halaman lewat Inertia tidak memuat ulang browser, jadi Playwright tidak otomatis menunggu. Setelah klik yang membuka halaman lain, tes harus menunggu sesuatu yang hanya ada di halaman tujuan (`toHaveURL`, judul `h1`, atau `toHaveText` yang mengulang sampai cocok). Aturan ini berlaku untuk semua tes e2e baru mulai tugas ini.

## Yang dibuat

- `resources/js/components/chip-input.tsx`
- `resources/js/components/product-status-badge.tsx`
- `resources/js/components/tag-list.tsx`
- `resources/js/components/pagination.tsx`
- `resources/js/pages/products/index.tsx`
- `tests/Feature/ProductIndexPageTest.php`

## Yang diubah

- `app/Support/Props.php`
- `app/Http/Controllers/ProductController.php`
- `resources/js/types/index.ts`
- tes yang disebut di atas
- `README.md` di akar proyek

## Yang dihapus

- `resources/views/products/index.blade.php`

`resources/js/product-bulk.js` dan `resources/js/check-all.js` tidak dihapus di tugas ini. `product-bulk.js` tidak menemukan formnya lagi lalu diam; `check-all.js` masih dipakai halaman ubah harga massal. Keduanya dihapus di tugas 59.

## Langkah

### 1. Props

Ganti seluruh isi `app/Support/Props.php` dengan isi berikut. Yang baru: method `paginated()`, `options()`, dan `productRow()`:

```php
<?php

namespace App\Support;

use App\Models\Product;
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
}
```

### 2. Controller

Di `app/Http/Controllers/ProductController.php`:

1. Di bagian `use`, ganti baris `use App\Support\Parse;` dengan tiga baris:

   ```php
   use App\Support\Format;
   use App\Support\Parse;
   use App\Support\Props;
   ```

2. Di bawah baris `use Illuminate\View\View;` tambahkan:

   ```php
   use Inertia\Inertia;
   use Inertia\Response;
   ```

3. Ganti tanda tangan method `index`:

   ```php
       public function index(Request $request, ProductSearchService $productSearch): View
   ```

   menjadi:

   ```php
       public function index(Request $request, ProductSearchService $productSearch): Response
   ```

4. Di akhir method `index`, ganti seluruh bagian `return view('products.index', [ ... ]);` dengan:

   ```php
           $statuses = [ProductStatus::Active, ProductStatus::NeedsReview, ProductStatus::Inactive];

           return Inertia::render('products/index', [
               'products' => Props::paginated(
                   $query->paginate(20)->withQueryString(),
                   fn (Product $product) => Props::productRow($product),
               ),
               'filters' => [
                   'q' => $validated['q'] ?? '',
                   'status' => $validated['status'] ?? '',
                   'unit' => $validated['unit'] ?? '',
                   'tags' => $selectedTags,
                   'min_price' => Format::thousands($validated['min_price'] ?? null),
                   'max_price' => Format::thousands($validated['max_price'] ?? null),
                   'sort' => $sort,
               ],
               // Filter saat ini dalam bentuk query string, dikirim balik oleh aksi massal (tugas 42).
               'filterQuery' => http_build_query($request->except('page')),
               'statuses' => collect($statuses)->map(fn (ProductStatus $s) => ['value' => $s->value, 'label' => $s->label()])->all(),
               'units' => config('shop.units'),
               'tags' => Tag::query()->has('products')->orderBy('name')->pluck('name')->all(),
               'sorts' => Props::options(self::SORTS),
               'bulkActions' => Props::options(ProductBulkService::ACTIONS),
               'filtersOpen' => $filtersOpen,
           ]);
       }
   ```

Bagian lain di `index` (validasi, `filteredQuery`, urutan, `$filtersOpen`) dan semua method lain tidak diubah. Method `create`, `show`, dan `edit` masih mengembalikan view Blade sampai tugas 46.

Hasil akhir method `index` harus seperti ini:

```php
    public function index(Request $request, ProductSearchService $productSearch): Response
    {
        $request->merge([
            'min_price' => Parse::rupiah($request->query('min_price')),
            'max_price' => Parse::rupiah($request->query('max_price')),
        ]);

        $validated = $request->validate(array_merge(self::filterRules(), [
            'sort' => ['nullable', Rule::in(array_keys(self::SORTS))],
        ]));

        $selectedTags = self::selectedTags($validated);
        $query = $this->filteredQuery($validated, $productSearch)->with('currentPrice', 'tags');

        $sort = $validated['sort'] ?? 'name_asc';
        $currentSellPrice = ProductPrice::query()
            ->select('sell_price')
            ->whereColumn('product_id', 'products.id')
            ->where('effective_from', '<=', now())
            ->orderByDesc('effective_from')
            ->orderByDesc('id')
            ->limit(1);
        $soldQuantity = TransactionItem::query()
            ->selectRaw('COALESCE(SUM(quantity), 0)')
            ->whereColumn('product_id', 'products.id')
            ->whereHas('transaction', fn ($q) => $q->where('status', TransactionStatus::Confirmed));

        match ($sort) {
            'name_desc' => $query->orderByDesc('name'),
            'price_asc' => $query->orderBy($currentSellPrice),
            'price_desc' => $query->orderByDesc($currentSellPrice),
            'newest' => $query->orderByDesc('created_at')->orderByDesc('id'),
            'oldest' => $query->orderBy('created_at')->orderBy('id'),
            'best_selling' => $query->addSelect(['sold_quantity' => $soldQuantity])->orderByDesc($soldQuantity),
            default => $query->orderBy('name'),
        };

        if ($sort !== 'name_asc' && $sort !== 'name_desc') {
            $query->orderBy('name');
        }

        $filtersOpen = ! empty($validated['unit']) || $selectedTags !== []
            || isset($validated['min_price']) || isset($validated['max_price']);

        $statuses = [ProductStatus::Active, ProductStatus::NeedsReview, ProductStatus::Inactive];

        return Inertia::render('products/index', [
            'products' => Props::paginated(
                $query->paginate(20)->withQueryString(),
                fn (Product $product) => Props::productRow($product),
            ),
            'filters' => [
                'q' => $validated['q'] ?? '',
                'status' => $validated['status'] ?? '',
                'unit' => $validated['unit'] ?? '',
                'tags' => $selectedTags,
                'min_price' => Format::thousands($validated['min_price'] ?? null),
                'max_price' => Format::thousands($validated['max_price'] ?? null),
                'sort' => $sort,
            ],
            // Filter saat ini dalam bentuk query string, dikirim balik oleh aksi massal (tugas 42).
            'filterQuery' => http_build_query($request->except('page')),
            'statuses' => collect($statuses)->map(fn (ProductStatus $s) => ['value' => $s->value, 'label' => $s->label()])->all(),
            'units' => config('shop.units'),
            'tags' => Tag::query()->has('products')->orderBy('name')->pluck('name')->all(),
            'sorts' => Props::options(self::SORTS),
            'bulkActions' => Props::options(ProductBulkService::ACTIONS),
            'filtersOpen' => $filtersOpen,
        ]);
    }
```

### 3. Tipe data

Tambahkan tipe `ProductRow` di akhir `resources/js/types/index.ts`:

```ts
/** Satu baris daftar barang dari App\Support\Props::productRow() (tugas 45). */
export type ProductRow = {
    id: number;
    name: string;
    unit: string;
    status: 'active' | 'needs_review' | 'merged' | 'inactive';
    status_label: string;
    sell_price: number | null;
    tags: string[];
    sold_quantity: number | null;
};
```

### 4. Komponen

Buat `resources/js/components/product-status-badge.tsx`:

```tsx
import { Badge } from '@/components/ui/badge';

// Lencana status barang (padanan products/_badge.blade.php).
export function ProductStatusBadge({ status, label }: { status: string; label: string }) {
    const variant = status === 'active' ? 'success' : status === 'needs_review' ? 'warning' : 'secondary';

    return <Badge variant={variant}>{label}</Badge>;
}
```

Buat `resources/js/components/tag-list.tsx`:

```tsx
// Chip tag barang untuk dibaca saja (padanan products/_tags.blade.php).
export function TagList({ tags }: { tags: string[] }) {
    return (
        <span className="flex flex-wrap gap-1">
            {tags.map((tag) => (
                <span key={tag} className="rounded-full border bg-background px-2 py-0.5 text-xs">
                    {tag}
                </span>
            ))}
        </span>
    );
}
```

Buat `resources/js/components/pagination.tsx`:

```tsx
import { Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';

// Navigasi halaman untuk hasil Props::paginated() (tugas 45). Tidak tampil jika hanya satu halaman.
export function Pagination({
    currentPage,
    lastPage,
    prevUrl,
    nextUrl,
}: {
    currentPage: number;
    lastPage: number;
    prevUrl: string | null;
    nextUrl: string | null;
}) {
    if (lastPage <= 1) {
        return null;
    }

    return (
        <nav aria-label="Halaman" className="flex items-center justify-between gap-2">
            {prevUrl ? (
                <Button asChild variant="outline" size="sm">
                    <Link href={prevUrl} preserveScroll={false}>
                        ‹ Sebelumnya
                    </Link>
                </Button>
            ) : (
                <span />
            )}
            <span className="text-sm text-muted-foreground">
                Halaman {currentPage} dari {lastPage}
            </span>
            {nextUrl ? (
                <Button asChild variant="outline" size="sm">
                    <Link href={nextUrl}>Berikutnya ›</Link>
                </Button>
            ) : (
                <span />
            )}
        </nav>
    );
}
```

Buat `resources/js/components/chip-input.tsx`. Fungsi `addTag` dan `withDraft` ikut diekspor dan dipakai halaman yang mengirim tag:

```tsx
import { useId, useRef, type ChangeEvent, type KeyboardEvent } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

// Kolom tag berbentuk chip (tugas 33, React sejak tugas 45). Padanan chip-input.js:
// - Enter atau koma: teks menjadi chip (nama ganda tanpa beda huruf besar/kecil diabaikan).
// - Memilih saran dari datalist langsung menjadi chip.
// - Backspace di kolom kosong menghapus chip terakhir. Tombol x menghapus chip itu.
// - Teks yang belum menjadi chip disimpan di "draft". Saat form dikirim, pakai withDraft(tags, draft).

const clean = (text: string) => text.replace(/\s+/g, ' ').trim();

/** Tambah satu nama ke daftar chip, kecuali kosong atau sudah ada (tanpa beda huruf besar/kecil). */
export function addTag(tags: string[], text: string): string[] {
    const name = clean(text);

    if (name === '' || tags.some((tag) => tag.toLowerCase() === name.toLowerCase())) {
        return tags;
    }

    return [...tags, name];
}

/** Daftar chip ditambah teks yang belum menjadi chip. Dipakai saat form dikirim. */
export function withDraft(tags: string[], draft: string): string[] {
    return draft.split(',').reduce(addTag, tags);
}

export function ChipInput({
    id,
    tags,
    onTagsChange,
    draft,
    onDraftChange,
    options,
    invalid = false,
}: {
    id: string;
    tags: string[];
    onTagsChange: (tags: string[]) => void;
    draft: string;
    onDraftChange: (draft: string) => void;
    options: string[];
    invalid?: boolean;
}) {
    const listId = useId();
    const inputRef = useRef<HTMLInputElement>(null);

    function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key === 'Enter' || event.key === ',') {
            event.preventDefault();
            onTagsChange(addTag(tags, draft));
            onDraftChange('');
        } else if (event.key === 'Backspace' && draft === '' && tags.length > 0) {
            onTagsChange(tags.slice(0, -1));
        }
    }

    function handleChange(event: ChangeEvent<HTMLInputElement>) {
        const value = event.target.value;
        const native = event.nativeEvent as InputEvent;

        // Saran dari datalist dipilih.
        if (native.inputType === 'insertReplacementText') {
            onTagsChange(addTag(tags, value));
            onDraftChange('');

            return;
        }

        // Keyboard HP sering tidak mengirim keydown untuk koma, jadi koma juga diperiksa di sini.
        if (value.includes(',')) {
            const parts = value.split(',');
            const last = parts.pop() ?? '';
            onTagsChange(parts.reduce(addTag, tags));
            onDraftChange(last.trimStart());

            return;
        }

        onDraftChange(value);
    }

    return (
        <div
            className={cn(
                'flex min-h-9 w-full cursor-text flex-wrap items-center gap-1 rounded-md border border-input bg-background px-2 py-1 shadow-xs',
                'focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50',
                invalid && 'border-destructive',
            )}
            onClick={(event) => {
                if (event.target === event.currentTarget) {
                    inputRef.current?.focus();
                }
            }}
        >
            {tags.map((tag) => (
                <span key={tag.toLowerCase()} className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-sm" data-chip>
                    <span>{tag}</span>
                    <button
                        type="button"
                        className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                        aria-label={`Hapus tag ${tag}`}
                        onClick={() => onTagsChange(tags.filter((t) => t !== tag))}
                    >
                        <X className="size-3" />
                    </button>
                </span>
            ))}
            <input
                ref={inputRef}
                id={id}
                type="text"
                list={listId}
                autoComplete="off"
                enterKeyHint="enter"
                placeholder="Ketik lalu Enter"
                className="min-w-32 flex-1 border-0 bg-transparent p-0 text-base outline-none md:text-sm"
                value={draft}
                onKeyDown={handleKeyDown}
                onChange={handleChange}
            />
            <datalist id={listId}>
                {options.map((option) => (
                    <option key={option} value={option} />
                ))}
            </datalist>
        </div>
    );
}
```

### 5. Halaman

Buat `resources/js/pages/products/index.tsx`:

```tsx
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { ChipInput, withDraft } from '@/components/chip-input';
import { Field } from '@/components/field';
import { Pagination } from '@/components/pagination';
import { ProductStatusBadge } from '@/components/product-status-badge';
import { RupiahInput } from '@/components/rupiah-input';
import { TagList } from '@/components/tag-list';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { quantity, rupiah } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Option, Paginated, ProductRow, SharedProps } from '@/types';

type Filters = {
    q: string;
    status: string;
    unit: string;
    tags: string[];
    min_price: string;
    max_price: string;
    sort: string;
};

type Props = {
    products: Paginated<ProductRow>;
    filters: Filters;
    filterQuery: string;
    statuses: Option[];
    units: string[];
    tags: string[];
    sorts: Option[];
    bulkActions: Option[];
    filtersOpen: boolean;
};

// Kunci galat aksi massal, ditampilkan satu yang pertama (tugas 42).
const BULK_ERROR_KEYS = ['action', 'scope', 'product_ids', 'tags', 'new_status', 'new_unit'];

function FilterForm({ filters, statuses, units, tags, sorts, filtersOpen }: Omit<Props, 'products' | 'filterQuery' | 'bulkActions'>) {
    const { errors } = usePage<SharedProps>().props;
    const [values, setValues] = useState<Filters>(filters);
    const [open, setOpen] = useState(filtersOpen);

    const set = <K extends keyof Filters>(key: K, value: Filters[K]) => setValues((current) => ({ ...current, [key]: value }));

    function toggleTag(tag: string) {
        set('tags', values.tags.includes(tag) ? values.tags.filter((t) => t !== tag) : [...values.tags, tag]);
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        // Kolom kosong tidak ikut dikirim, agar URL tetap pendek seperti form GET biasa.
        const query = Object.fromEntries(
            Object.entries(values).filter(([, value]) => (Array.isArray(value) ? value.length > 0 : value !== '')),
        );
        router.get('/products', query);
    }

    return (
        <Card className="mb-3">
            <CardContent>
                <form onSubmit={submit} className="grid gap-2">
                    <Input
                        value={values.q}
                        onChange={(e) => set('q', e.target.value)}
                        placeholder="Cari nama atau kode"
                        aria-label="Cari"
                    />
                    <div className="grid grid-cols-2 gap-2">
                        <NativeSelect value={values.status} onChange={(e) => set('status', e.target.value)} aria-label="Status">
                            <option value="">Semua</option>
                            {statuses.map((status) => (
                                <option key={status.value} value={status.value}>
                                    {status.label}
                                </option>
                            ))}
                        </NativeSelect>
                        <NativeSelect value={values.sort} onChange={(e) => set('sort', e.target.value)} aria-label="Urutkan">
                            {sorts.map((sort) => (
                                <option key={sort.value} value={sort.value}>
                                    {sort.label}
                                </option>
                            ))}
                        </NativeSelect>
                    </div>

                    <div id="productFilters" className={cn('grid grid-cols-2 gap-2', !open && 'hidden')}>
                        <Field id="filter-unit" label="Satuan" className="col-span-1">
                            <NativeSelect id="filter-unit" value={values.unit} onChange={(e) => set('unit', e.target.value)}>
                                <option value="">Semua satuan</option>
                                {units.map((unit) => (
                                    <option key={unit} value={unit}>
                                        {unit}
                                    </option>
                                ))}
                            </NativeSelect>
                        </Field>
                        <div className="col-span-2">
                            <div className="mb-1 text-sm font-medium">
                                Tag <span className="font-normal text-muted-foreground">(pilih satu atau lebih)</span>
                            </div>
                            <div className="flex flex-wrap gap-1">
                                {tags.length === 0 && <span className="text-sm text-muted-foreground">Belum ada tag.</span>}
                                {tags.map((tag, index) => (
                                    <span key={tag}>
                                        <input
                                            type="checkbox"
                                            id={`filter-tag-${index}`}
                                            className="peer sr-only"
                                            checked={values.tags.includes(tag)}
                                            onChange={() => toggleTag(tag)}
                                        />
                                        <label
                                            htmlFor={`filter-tag-${index}`}
                                            className="inline-block cursor-pointer rounded-full border px-3 py-1 text-sm peer-checked:bg-primary peer-checked:text-primary-foreground"
                                        >
                                            {tag}
                                        </label>
                                    </span>
                                ))}
                            </div>
                        </div>
                        <Field id="filter-min-price" label="Harga minimal" error={errors.min_price}>
                            <RupiahInput id="filter-min-price" value={values.min_price} onValueChange={(v) => set('min_price', v)} />
                        </Field>
                        <Field id="filter-max-price" label="Harga maksimal" error={errors.max_price}>
                            <RupiahInput id="filter-max-price" value={values.max_price} onValueChange={(v) => set('max_price', v)} />
                        </Field>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button type="submit" variant="outline">
                            Cari
                        </Button>
                        <Button type="button" variant="link" className="px-0" aria-expanded={open} aria-controls="productFilters" onClick={() => setOpen(!open)}>
                            Filter lainnya
                        </Button>
                        <Link href="/products" className="ml-auto text-sm underline">
                            Reset
                        </Link>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}

// Daftar barang (tugas 04, 22, 33, 42; React sejak tugas 45).
export default function ProductIndex(props: Props) {
    const { products, filterQuery, units, tags, bulkActions, filters } = props;
    const { errors } = usePage<SharedProps>().props;
    const form = useForm({
        action: '',
        scope: 'selected' as 'selected' | 'filtered',
        product_ids: [] as number[],
        filter_query: '',
        tags: [] as string[],
        new_status: 'active',
        new_unit: units[0] ?? '',
    });
    const [tagDraft, setTagDraft] = useState('');

    const filtered = form.data.scope === 'filtered';
    const pageIds = products.data.map((product) => product.id);
    const allPageChecked = pageIds.length > 0 && pageIds.every((id) => form.data.product_ids.includes(id));
    const selectedCount = filtered ? products.total : form.data.product_ids.length;
    const bulkError = BULK_ERROR_KEYS.map((key) => errors[key]).find(Boolean) ?? Object.entries(errors).find(([key]) => key.startsWith('tags.'))?.[1];

    function toggleProduct(id: number) {
        const ids = form.data.product_ids;
        form.setData('product_ids', ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
    }

    function togglePage() {
        form.setData('product_ids', allPageChecked ? [] : pageIds);
    }

    function submitBulk(event: FormEvent) {
        event.preventDefault();
        const label = bulkActions.find((action) => action.value === form.data.action)?.label ?? '';

        if (!window.confirm(`${label} untuk ${selectedCount} barang?`)) {
            return;
        }

        // Filter terbaru ikut dikirim agar server kembali ke daftar yang sama.
        form.transform((data) => ({ ...data, filter_query: filterQuery, tags: withDraft(data.tags, tagDraft) }));
        form.post('/products/bulk-action', {
            preserveScroll: true,
            onSuccess: () => {
                form.reset('product_ids', 'tags', 'scope');
                setTagDraft('');
            },
        });
    }

    return (
        <AppLayout>
            <Head title="Barang" />
            <div className="mb-3 flex items-center justify-between gap-2">
                <h1 className="text-2xl font-semibold">Barang</h1>
                <div className="flex gap-2">
                    <Button asChild variant="outline" size="sm">
                        <Link href="/products/bulk-price">Ubah harga massal</Link>
                    </Button>
                    <Button asChild size="sm">
                        <Link href="/products/create">Tambah barang</Link>
                    </Button>
                </div>
            </div>

            <FilterForm key={filterQuery} {...props} />

            {products.data.length === 0 ? (
                <p className="text-muted-foreground">Belum ada barang.</p>
            ) : (
                <>
                    {/* Aksi massal (tugas 42). */}
                    <Card className="mb-3">
                        <CardContent>
                            <form onSubmit={submitBulk} className="grid gap-2">
                                <div className="flex items-center justify-between">
                                    <h2 className="font-semibold">Aksi massal</h2>
                                    <span className="text-sm text-muted-foreground">{selectedCount} barang dipilih</span>
                                </div>
                                {bulkError && (
                                    <Alert variant="destructive" className="py-2">
                                        {bulkError}
                                    </Alert>
                                )}
                                <div className="flex items-center gap-2">
                                    <Checkbox id="bulk-check-page" checked={allPageChecked} disabled={filtered} onChange={togglePage} />
                                    <Label htmlFor="bulk-check-page">Pilih semua di halaman ini</Label>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Checkbox
                                        id="bulk-scope-filtered"
                                        checked={filtered}
                                        onChange={(e) => form.setData('scope', e.target.checked ? 'filtered' : 'selected')}
                                    />
                                    <Label htmlFor="bulk-scope-filtered">Pilih semua {products.total} barang hasil filter</Label>
                                </div>
                                <div className="grid gap-2 md:grid-cols-3">
                                    <Field id="bulk-action" label="Aksi">
                                        <NativeSelect id="bulk-action" value={form.data.action} onChange={(e) => form.setData('action', e.target.value)}>
                                            <option value="">Pilih aksi</option>
                                            {bulkActions.map((action) => (
                                                <option key={action.value} value={action.value}>
                                                    {action.label}
                                                </option>
                                            ))}
                                        </NativeSelect>
                                    </Field>
                                    {(form.data.action === 'add_tags' || form.data.action === 'remove_tags') && (
                                        <Field id="bulk-tag-input" label="Tag" className="md:col-span-2">
                                            <ChipInput
                                                id="bulk-tag-input"
                                                tags={form.data.tags}
                                                onTagsChange={(value) => form.setData('tags', value)}
                                                draft={tagDraft}
                                                onDraftChange={setTagDraft}
                                                options={tags}
                                            />
                                        </Field>
                                    )}
                                    {form.data.action === 'set_status' && (
                                        <Field id="bulk-status" label="Status baru" className="md:col-span-2">
                                            <NativeSelect id="bulk-status" value={form.data.new_status} onChange={(e) => form.setData('new_status', e.target.value)}>
                                                <option value="active">Aktif</option>
                                                <option value="inactive">Nonaktif</option>
                                            </NativeSelect>
                                        </Field>
                                    )}
                                    {form.data.action === 'set_unit' && (
                                        <Field id="bulk-unit" label="Satuan baru" hint="Barang yang sudah dipakai di transaksi dilewati." className="md:col-span-2">
                                            <NativeSelect id="bulk-unit" value={form.data.new_unit} onChange={(e) => form.setData('new_unit', e.target.value)}>
                                                {units.map((unit) => (
                                                    <option key={unit} value={unit}>
                                                        {unit}
                                                    </option>
                                                ))}
                                            </NativeSelect>
                                        </Field>
                                    )}
                                </div>
                                <Button type="submit" className="w-fit" disabled={selectedCount === 0 || form.data.action === '' || form.processing}>
                                    Terapkan
                                </Button>
                            </form>
                        </CardContent>
                    </Card>

                    <div className="mb-3 divide-y rounded-xl border bg-card">
                        {products.data.map((product) => (
                            <div key={product.id} className="flex items-start gap-2 p-3" data-product-row>
                                <Checkbox
                                    className="mt-1"
                                    checked={filtered || form.data.product_ids.includes(product.id)}
                                    disabled={filtered}
                                    onChange={() => toggleProduct(product.id)}
                                    aria-label={`Pilih ${product.name}`}
                                />
                                <Link href={`/products/${product.id}`} className="flex flex-1 items-start justify-between gap-2">
                                    <div>
                                        <div className="font-semibold" data-product-name>
                                            {product.name}
                                        </div>
                                        <small className="text-muted-foreground">{product.unit}</small>
                                        {filters.sort === 'best_selling' && (
                                            <small className="text-muted-foreground"> · Terjual {quantity(product.sold_quantity)}</small>
                                        )}
                                        {product.tags.length > 0 && (
                                            <div className="mt-1">
                                                <TagList tags={product.tags} />
                                            </div>
                                        )}
                                    </div>
                                    <div className="text-right">
                                        <div>{product.sell_price === null ? '-' : rupiah(product.sell_price)}</div>
                                        <ProductStatusBadge status={product.status} label={product.status_label} />
                                    </div>
                                </Link>
                            </div>
                        ))}
                    </div>
                    <Pagination
                        currentPage={products.current_page}
                        lastPage={products.last_page}
                        prevUrl={products.prev_page_url}
                        nextUrl={products.next_page_url}
                    />
                </>
            )}
        </AppLayout>
    );
}
```

Lalu hapus `resources/views/products/index.blade.php`.

### 6. README proyek

Perbarui `README.md` di akar proyek: pada baris `Status`, ganti `Tugas 01 sampai 44` menjadi `Tugas 01 sampai 45`.

## Tes yang wajib ada

### Tes lama yang diubah

Di `tests/Feature/AppTitleTest.php`, ganti:

```php
            ->get('/products')
            ->assertOk()
            ->assertSee('<title>Barang - Catatan Toko</title>', false);
```

dengan:

```php
            ->get('/products')
            ->assertOk()
            // Daftar barang React (sejak tugas 45). Judul "Barang - Catatan Toko" diperiksa di tes e2e.
            ->assertInertia(fn (Assert $page) => $page->component('products/index')->where('appName', 'Catatan Toko'));
```

Di `tests/Feature/BulkPriceTest.php`, ganti:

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
        $this->get('/products')->assertOk()->assertSee('Ubah harga massal');
```

dengan:

```php
        // Tombol "Ubah harga massal" ada di resources/js/pages/products/index.tsx (diperiksa di tes e2e).
        $this->get('/products')->assertOk()->assertInertia(fn (Assert $page) => $page->component('products/index'));
```

Di `tests/Feature/ProductBulkActionTest.php`, ganti:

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
        $this->get('/products')
            ->assertOk()
            ->assertSee('id="product-bulk-form"', false)
            ->assertSee('name="product_ids[]" value="'.$gula->id.'" form="product-bulk-form"', false)
            ->assertSee('Pilih semua di halaman ini')
            ->assertSee('Pilih semua 1 barang hasil filter')
            ->assertSeeInOrder(['Tambah tag', 'Hapus tag', 'Ubah status', 'Tandai sudah diperiksa', 'Ubah satuan']);
```

dengan:

```php
        $this->get('/products')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('products.data.0.id', $gula->id)
                ->where('products.total', 1)
                ->where('bulkActions', [
                    ['value' => 'add_tags', 'label' => 'Tambah tag'],
                    ['value' => 'remove_tags', 'label' => 'Hapus tag'],
                    ['value' => 'set_status', 'label' => 'Ubah status'],
                    ['value' => 'mark_reviewed', 'label' => 'Tandai sudah diperiksa'],
                    ['value' => 'set_unit', 'label' => 'Ubah satuan'],
                ]));
```

Masih di file itu, ganti:

```php
        $this->get('/products')->assertOk()->assertSee('<div class="alert alert-danger py-2 small">Pilih satuan.</div>', false);
```

dengan:

```php
        $this->get('/products')->assertOk()->assertInertia(fn (Assert $page) => $page->where('errors.new_unit', 'Pilih satuan.'));
```

Di `tests/Feature/ProductListFilterTest.php`, ganti:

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
        $this->get('/products')
            ->assertOk()
            ->assertSee('name="tags[]" value="Kebersihan"', false)
            ->assertSee('name="tags[]" value="Minuman"', false)
            ->assertSee('name="tags[]" value="Sembako"', false);
```

dengan:

```php
        $this->get('/products')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('tags', ['Kebersihan', 'Minuman', 'Sembako']));
```

Masih di file itu, ganti:

```php
            ->assertDontSee('TANPA HARGA')
            ->assertSee('value="10.000"', false);
```

dengan:

```php
            ->assertDontSee('TANPA HARGA')
            ->assertInertia(fn (Assert $page) => $page->where('filters.min_price', '10.000')->where('filters.max_price', '50.000'));
```

Masih di file itu, ganti:

```php
        $this->get('/products?sort=best_selling')
            ->assertOk()
            ->assertSeeInOrder(['KOPI', 'Terjual 3', 'GULA', 'Terjual 2,5', 'TEH', 'Terjual 0']);
```

dengan:

```php
        $this->get('/products?sort=best_selling')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('products.data.0.name', 'KOPI')
                ->where('products.data.0.sold_quantity', 3)
                ->where('products.data.1.name', 'GULA')
                ->where('products.data.1.sold_quantity', 2.5)
                ->where('products.data.2.name', 'TEH')
                ->where('products.data.2.sold_quantity', 0));
```

Masih di file itu, ganti:

```php
        $this->get('/products')->assertOk()->assertDontSee('collapse show', false);
        $this->get('/products?unit=kg')->assertOk()->assertSee('collapse show', false);
```

dengan:

```php
        $this->get('/products')->assertOk()->assertInertia(fn (Assert $page) => $page->where('filtersOpen', false));
        $this->get('/products?unit=kg')->assertOk()->assertInertia(fn (Assert $page) => $page->where('filtersOpen', true));
```

Di `tests/Feature/ProductTagTest.php`, ganti:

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
        $this->get('/products')->assertOk()->assertSee('rounded-pill text-bg-light border fw-normal">Sembako', false);
```

dengan:

```php
        $this->get('/products')->assertOk()->assertInertia(fn (Assert $page) => $page->where('products.data.0.tags', ['Dapur', 'Sembako']));
```

Di `tests/e2e/filter-barang.spec.js`, ganti:

```js
    const names = await page.locator('.list-group-item .fw-semibold').allTextContents();
```

dengan:

```js
    // Daftar barang React (sejak tugas 45): baris ditandai data-product-row, nama data-product-name.
    const names = await page.locator('[data-product-row] [data-product-name]').allTextContents();
```

Di `tests/e2e/aksi-massal-barang.spec.js`, ganti:

```js
    await expect(page.locator('.list-group-item').getByText(`Promo ${suffix}`, { exact: true })).toHaveCount(2);
```

dengan:

```js
    await expect(page.locator('[data-product-row]').getByText(`Promo ${suffix}`, { exact: true })).toHaveCount(2);
```

Masih di file itu, ganti:

```js
    await expect(page.locator('.list-group-item').getByText('Nonaktif')).toHaveCount(0);
```

dengan:

```js
    await expect(page.locator('[data-product-row]').getByText('Nonaktif')).toHaveCount(0);
```

Masih di file itu, ganti:

```js
    await expect(page.locator('.list-group-item').getByText('Nonaktif')).toHaveCount(3);
```

dengan:

```js
    await expect(page.locator('[data-product-row]').getByText('Nonaktif')).toHaveCount(3);
```

Di `tests/e2e/filter-barang.spec.js`, ganti:

```js
    // Daftar barang React (sejak tugas 45): baris ditandai data-product-row, nama data-product-name.
    const names = await page.locator('[data-product-row] [data-product-name]').allTextContents();
    expect(names).toEqual([`FILTER GULA ${suffix}`, `FILTER BERAS ${suffix}`, `FILTER SABUN ${suffix}`]);
```

dengan:

```js
    // Daftar barang React (sejak tugas 45): baris ditandai data-product-row, nama data-product-name.
    // toHaveText menunggu sampai hasil pencarian Inertia tampil.
    await expect(page.locator('[data-product-row] [data-product-name]')).toHaveText([
        `FILTER GULA ${suffix}`,
        `FILTER BERAS ${suffix}`,
        `FILTER SABUN ${suffix}`,
    ]);
```

Di `tests/e2e/tag-chip.spec.js`, ganti:

```js
    await page.getByText(name.toUpperCase()).click();
    await expect(page.getByText(sembako, { exact: true })).toBeVisible();
```

dengan:

```js
    await page.getByText(name.toUpperCase()).click();
    // Pindah halaman lewat Inertia tidak langsung: tunggu judul halaman detail.
    await expect(page.getByRole('heading', { name: name.toUpperCase(), level: 1 })).toBeVisible();
    await expect(page.getByText(sembako, { exact: true })).toBeVisible();
```

Di `tests/e2e/filter-barang.spec.js`, ganti:

```js
    await page.getByRole('link', { name: 'Reset' }).click();
```

dengan:

```js
    await page.getByRole('link', { name: 'Reset' }).click();
    // Tunggu daftar tanpa filter tampil (Inertia) sebelum mengetik lagi.
    await expect(page).toHaveURL(/\/products$/);
```

### Tes baru

Buat `tests/Feature/ProductIndexPageTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Enums\ProductStatus;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\User;
use App\Services\ProductService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 45: daftar barang sebagai halaman React.
class ProductIndexPageTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    private function product(string $name, ?int $price = 1000, ProductStatus $status = ProductStatus::Active): Product
    {
        $product = Product::factory()->create(['name' => $name, 'unit' => 'pcs', 'status' => $status]);

        if ($price !== null) {
            ProductPrice::factory()->for($product)->create(['sell_price' => $price, 'effective_from' => now()->subDay()]);
        }

        return $product;
    }

    public function test_row_shape(): void
    {
        $gula = $this->product('GULA', 18000, ProductStatus::NeedsReview);
        app(ProductService::class)->syncTags($gula, ['Sembako']);

        $this->get('/products')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('products/index')
            ->where('products.data.0', [
                'id' => $gula->id,
                'name' => 'GULA',
                'unit' => 'pcs',
                'status' => 'needs_review',
                'status_label' => 'Perlu dirapikan',
                'sell_price' => 18000,
                'tags' => ['Sembako'],
                'sold_quantity' => null,
            ]));
    }

    public function test_product_without_price_has_null_price(): void
    {
        $this->product('TANPA HARGA', null);

        $this->get('/products')->assertInertia(fn (Assert $page) => $page->where('products.data.0.sell_price', null));
    }

    public function test_filters_and_options_are_sent(): void
    {
        $this->get('/products?q=gul&unit=kg&min_price=1000&sort=price_desc&tags[]=Sembako')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters', [
                    'q' => 'gul',
                    'status' => '',
                    'unit' => 'kg',
                    'tags' => ['Sembako'],
                    'min_price' => '1.000',
                    'max_price' => '',
                    'sort' => 'price_desc',
                ])
                ->where('filterQuery', 'q=gul&unit=kg&min_price=1000&sort=price_desc&tags%5B0%5D=Sembako')
                ->where('units', config('shop.units'))
                ->where('statuses.0', ['value' => 'active', 'label' => 'Aktif'])
                ->has('statuses', 3)
                ->where('sorts.0', ['value' => 'name_asc', 'label' => 'Nama A-Z'])
                ->has('sorts', 7)
                ->where('filtersOpen', true));
    }

    public function test_pagination_props_keep_query_string(): void
    {
        foreach (range(1, 21) as $i) {
            $this->product(sprintf('BARANG %02d', $i));
        }

        $this->get('/products?sort=name_desc')->assertInertia(fn (Assert $page) => $page
            ->has('products.data', 20)
            ->where('products.current_page', 1)
            ->where('products.last_page', 2)
            ->where('products.total', 21)
            ->where('products.prev_page_url', null)
            ->where('products.next_page_url', url('/products?sort=name_desc&page=2')));

        $this->get('/products?sort=name_desc&page=2')->assertInertia(fn (Assert $page) => $page
            ->has('products.data', 1)
            ->where('products.data.0.name', 'BARANG 01')
            ->where('filterQuery', 'sort=name_desc'));
    }

    public function test_merged_products_are_hidden(): void
    {
        $this->product('LAMA', status: ProductStatus::Merged);

        $this->get('/products')->assertInertia(fn (Assert $page) => $page->where('products.total', 0));
    }

    public function test_bulk_action_redirects_back_to_filtered_list_with_message(): void
    {
        $gula = $this->product('GULA');

        $this->post('/products/bulk-action', [
            'action' => 'add_tags',
            'scope' => 'selected',
            'product_ids' => [$gula->id],
            'tags' => ['Promo'],
            'filter_query' => 'q=gula&page=3',
        ])->assertRedirect('/products?q=gula');

        $this->get('/products?q=gula')->assertInertia(fn (Assert $page) => $page
            ->where('products.data.0.tags', ['Promo']));
    }

    public function test_old_blade_view_is_removed(): void
    {
        $this->assertFileDoesNotExist(resource_path('views/products/index.blade.php'));
    }
}
```

## Kriteria selesai

- [ ] `npm run typecheck` berhasil.
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua: 403 tes (bertambah 7).
- [ ] `npm run test:e2e` lulus semua: 57 tes (tidak bertambah).
- [ ] Di browser: cari, filter tag (chip), filter harga dengan titik ribuan, urutan, dan aksi massal berjalan seperti sebelumnya.
- [ ] Klik nama barang membuka halaman detail barang (masih Blade) tanpa galat konsol.
- [ ] `resources/views/products/index.blade.php` sudah tidak ada.
- [ ] `README.md` proyek sudah diperbarui.

## Jangan lakukan

- Jangan mengubah `filteredQuery()`, `bulkAction()`, `ProductBulkService`, atau `ProductSearchService`.
- Jangan menyaring atau mengurutkan barang di React. Semua filter tetap di server.
- Jangan memakai `innerHTML` atau `dangerouslySetInnerHTML` untuk chip.
- Jangan menghapus `chip-input.js`, `product-bulk.js`, `check-all.js`, `_tags.blade.php`, atau `_badge.blade.php` di tugas ini.
- Jangan menghapus atau melemahkan tes selain perubahan yang disebut di atas.
