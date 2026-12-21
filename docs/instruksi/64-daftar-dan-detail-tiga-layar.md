# Tugas 64: Daftar dan Detail untuk Tiga Layar

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, lalu `00c-aturan-tampilan-tiga-layar.md`
Prasyarat: tugas 01 sampai 63 selesai.

## Tujuan

Menyusun ulang semua halaman lain untuk tiga layar.

| Halaman | HP | Tablet | Laptop |
|---|---|---|---|
| Daftar transaksi, barang, pelanggan | Satu kartu berisi baris bergaris pemisah (seperti dulu) | Kartu kecil dua kolom | Satu tabel dengan baris judul kolom |
| Daftar barang | Filter, aksi massal, daftar | Filter, aksi massal, kartu dua kolom | Filter menempel di kolom kiri (selalu terbuka, tanpa tombol "Filter lainnya"). Aksi massal dan tabel di kanan |
| Filter daftar transaksi | 2 kolom | 4 kolom | 6 kolom |
| Detail transaksi | Satu kolom | Kiri: daftar barang dan total. Kanan: data transaksi dan tombol aksi | Sama seperti tablet |
| Detail barang, detail pelanggan | Satu kolom | Satu kolom | Dua kolom |
| Tambah/ubah barang dan pelanggan | Selebar layar | Paling lebar 42rem | Paling lebar 42rem |
| Ubah harga massal | Satu kolom | Kiri: daftar barang. Kanan: isian perubahan, menempel saat digulir | Sama seperti tablet |
| Mode offline | Navbar gelap, menu satu kolom | Navbar terang, menu dua kolom | Navbar terang, menu tiga kolom |

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 45, daftar barang | Satu kartu bergaris pemisah di semua layar. Filter tambahan dibuka dengan "Filter lainnya" | Tiga tampilan lewat `ResponsiveList`. Di laptop filter tambahan selalu tampil dan "Filter lainnya" disembunyikan (`xl:hidden`) |
| 48, 49, daftar pelanggan dan transaksi | Satu kartu bergaris pemisah | Tiga tampilan lewat `ResponsiveList` |
| 45, 48, 49, halaman detail | Satu kolom | Dua kolom (lihat tabel tujuan) |
| 46, 48, form tambah/ubah | Kartu selebar isi halaman (`max-w-5xl`) | Kartu paling lebar `max-w-2xl` mulai tablet |
| 47, ubah harga massal | Satu kolom | Dua kolom mulai tablet |
| 57, mode offline | Navbar gelap `max-w-5xl` | Navbar terang mulai tablet (status sinkron di atas latar terang, sama seperti tugas 61), lebar `max-w-7xl` |

Penanda `data-product-row`, `data-product-name`, `data-transaction-row`, `data-customer-row`, dan `data-transaction-item` tetap ada di elemen yang sama. Tidak ada tes yang diubah.

## Yang dibuat

- `resources/js/components/responsive-list.tsx`

## Yang diubah

- `resources/js/pages/transactions/index.tsx`
- `resources/js/pages/customers/index.tsx`
- `resources/js/pages/products/index.tsx`
- `resources/js/pages/transactions/show.tsx`
- `resources/js/pages/products/show.tsx`
- `resources/js/pages/customers/show.tsx`
- `resources/js/pages/products/create.tsx`, `products/edit.tsx`, `customers/create.tsx`, `customers/edit.tsx` (satu baris masing-masing)
- `resources/js/pages/products/bulk-price.tsx`
- `resources/js/pages/offline.tsx`

## Langkah

### 1. Komponen daftar tiga tampilan

Buat `resources/js/components/responsive-list.tsx` dengan isi persis ini:

```tsx
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

// Daftar tiga tampilan (tugas 64).
// HP: satu kartu berisi baris-baris bergaris pemisah.
// Tablet: kartu kecil dua kolom.
// Laptop: satu kartu berbentuk tabel, dengan baris judul kolom. Lebar kolom ditentukan halaman lewat `columns`
// (kelas xl:grid-cols-[...]) yang dipakai sama persis di judul dan di setiap baris (lewat listRowClass).
export function ResponsiveList({ columns, header, children }: { columns: string; header: ReactNode; children: ReactNode }) {
    return (
        <div className="mb-3 divide-y overflow-hidden rounded-xl border bg-card md:grid md:grid-cols-2 md:gap-3 md:divide-y-0 md:overflow-visible md:border-0 md:bg-transparent xl:block xl:divide-y xl:overflow-hidden xl:border xl:bg-card">
            <div className={cn('hidden gap-3 bg-muted/60 px-4 py-2 text-xs font-medium text-muted-foreground xl:grid', columns)}>{header}</div>
            {children}
        </div>
    );
}

// Kelas untuk setiap baris di dalam ResponsiveList.
export function listRowClass(columns: string, className?: string): string {
    return cn('block p-3 md:rounded-xl md:border md:bg-card xl:grid xl:items-center xl:gap-3 xl:rounded-none xl:border-0 xl:bg-transparent xl:px-4 xl:py-2.5', columns, className);
}
```

Cara pakai: setiap halaman menulis satu konstanta `COLUMNS` berisi kelas `xl:grid-cols-[...]`. Konstanta yang sama dipakai di `columns` milik `ResponsiveList` (baris judul) dan di `listRowClass(COLUMNS, ...)` setiap baris, agar kolom judul dan isi lurus.

### 2. Daftar transaksi

Ganti seluruh isi `resources/js/pages/transactions/index.tsx` dengan kode ini:

```tsx
import { Head, Link, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Field } from '@/components/field';
import { Pagination } from '@/components/pagination';
import { PaymentBadge } from '@/components/payment-badge';
import { ResponsiveList, listRowClass } from '@/components/responsive-list';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { rupiah } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Option, Paginated, TransactionRow } from '@/types';

type Filters = { q: string; from: string; to: string; status: string; payment_status: string };

// Kolom tabel di laptop (tugas 64): nomor, tanggal, pelanggan, status, total.
const COLUMNS = 'xl:grid-cols-[minmax(0,11rem)_9rem_minmax(0,1fr)_minmax(0,1.2fr)_8rem]';

// Daftar transaksi (tugas 08 dan 35, React sejak tugas 49). Arsip hanya tampil dengan status "Arsip".
// Tiga tampilan sejak tugas 64: kartu di HP, dua kolom di tablet, tabel di laptop.
export default function TransactionIndex({
    transactions,
    filters,
    statuses,
    paymentStatuses,
}: {
    transactions: Paginated<TransactionRow>;
    filters: Filters;
    statuses: Option[];
    paymentStatuses: Option[];
}) {
    const [values, setValues] = useState<Filters>(filters);
    const set = (key: keyof Filters, value: string) => setValues((current) => ({ ...current, [key]: value }));

    function submit(event: FormEvent) {
        event.preventDefault();
        router.get('/transactions', Object.fromEntries(Object.entries(values).filter(([, value]) => value !== '')));
    }

    return (
        <AppLayout>
            <Head title="Transaksi" />
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-2xl font-semibold">Transaksi</h1>
                <div className="flex gap-2">
                    <Button asChild variant="outline" size="sm">
                        <Link href="/transactions/bulk">Input terlewat</Link>
                    </Button>
                    <Button asChild size="sm">
                        <Link href="/transactions/create">Transaksi baru</Link>
                    </Button>
                </div>
            </div>

            <Card className="mb-3">
                <CardContent>
                    <form key={JSON.stringify(filters)} onSubmit={submit} className="grid grid-cols-2 items-end gap-2 md:grid-cols-4 xl:grid-cols-6">
                        <Input
                            className="col-span-2 md:col-span-4 xl:col-span-2"
                            value={values.q}
                            onChange={(e) => set('q', e.target.value)}
                            placeholder="Cari nomor atau nama pelanggan"
                            aria-label="Cari"
                        />
                        <Field id="from" label="Dari">
                            <Input id="from" type="date" value={values.from} onChange={(e) => set('from', e.target.value)} />
                        </Field>
                        <Field id="to" label="Sampai">
                            <Input id="to" type="date" value={values.to} onChange={(e) => set('to', e.target.value)} />
                        </Field>
                        <NativeSelect value={values.status} onChange={(e) => set('status', e.target.value)} aria-label="Status">
                            <option value="">Semua status</option>
                            {statuses.map((status) => (
                                <option key={status.value} value={status.value}>
                                    {status.label}
                                </option>
                            ))}
                        </NativeSelect>
                        <NativeSelect value={values.payment_status} onChange={(e) => set('payment_status', e.target.value)} aria-label="Status bayar">
                            <option value="">Semua status bayar</option>
                            {paymentStatuses.map((status) => (
                                <option key={status.value} value={status.value}>
                                    {status.label}
                                </option>
                            ))}
                        </NativeSelect>
                        <div className="col-span-2 flex items-center gap-2 md:col-span-4 xl:col-span-6">
                            <Button type="submit" variant="outline">
                                Terapkan
                            </Button>
                            <Link href="/transactions" className="text-sm underline">
                                Reset
                            </Link>
                        </div>
                    </form>
                </CardContent>
            </Card>

            {transactions.data.length === 0 ? (
                <p className="text-muted-foreground">Belum ada transaksi.</p>
            ) : (
                <>
                    <ResponsiveList
                        columns={COLUMNS}
                        header={
                            <>
                                <span>Nomor</span>
                                <span>Tanggal</span>
                                <span>Pelanggan</span>
                                <span>Status</span>
                                <span className="text-right">Total</span>
                            </>
                        }
                    >
                        {transactions.data.map((transaction) => {
                            const cancelled = transaction.status === 'cancelled';

                            return (
                                <Link
                                    key={transaction.id}
                                    href={`/transactions/${transaction.id}`}
                                    className={listRowClass(COLUMNS, 'hover:bg-accent')}
                                    data-transaction-row
                                >
                                    <div className="flex justify-between xl:contents">
                                        <span className="font-semibold xl:col-start-1 xl:row-start-1">{transaction.number}</span>
                                        <span className={cn('xl:col-start-5 xl:row-start-1 xl:text-right xl:font-semibold', cancelled && 'line-through')}>
                                            {rupiah(transaction.total)}
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground xl:contents">
                                        <span className="xl:col-start-2 xl:row-start-1">{transaction.transacted_at}</span>
                                        <span className="xl:col-start-3 xl:row-start-1 xl:truncate xl:text-foreground">
                                            {transaction.customer_name ?? 'Pembeli umum'}
                                        </span>
                                        <span className="flex flex-wrap items-center gap-2 xl:col-start-4 xl:row-start-1">
                                            {transaction.archived && <Badge className="bg-foreground">Arsip</Badge>}
                                            {cancelled && <Badge variant="destructive">{transaction.status_label}</Badge>}
                                            {transaction.status === 'draft' && <Badge variant="secondary">{transaction.status_label}</Badge>}
                                            {transaction.sale_type === 'wholesale' && <Badge variant="outline">{transaction.sale_type_label}</Badge>}
                                            <PaymentBadge status={transaction.payment_status} label={transaction.payment_status_label} />
                                            {transaction.payment_status === 'partial' && !cancelled && <span>Kurang {rupiah(transaction.remaining)}</span>}
                                        </span>
                                    </div>
                                </Link>
                            );
                        })}
                    </ResponsiveList>
                    <Pagination
                        currentPage={transactions.current_page}
                        lastPage={transactions.last_page}
                        prevUrl={transactions.prev_page_url}
                        nextUrl={transactions.next_page_url}
                    />
                </>
            )}
        </AppLayout>
    );
}
```

### 3. Daftar pelanggan

Ganti seluruh isi `resources/js/pages/customers/index.tsx` dengan kode ini:

```tsx
import { Head, Link, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Pagination } from '@/components/pagination';
import { ResponsiveList, listRowClass } from '@/components/responsive-list';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { Customer, Paginated } from '@/types';

// Kolom tabel di laptop (tugas 64): nama dan alamat, nomor HP.
const COLUMNS = 'xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]';

// Daftar pelanggan (tugas 05, React sejak tugas 48). Cari nama atau nomor HP, tekan Enter.
// Tiga tampilan sejak tugas 64: kartu di HP, dua kolom di tablet, tabel di laptop.
export default function CustomerIndex({ customers, q }: { customers: Paginated<Customer>; q: string }) {
    const [search, setSearch] = useState(q);

    function submit(event: FormEvent) {
        event.preventDefault();
        router.get('/customers', search.trim() === '' ? {} : { q: search });
    }

    return (
        <AppLayout>
            <Head title="Pelanggan" />
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-2xl font-semibold">Pelanggan</h1>
                <Button asChild size="sm">
                    <Link href="/customers/create">Tambah pelanggan</Link>
                </Button>
            </div>

            <form onSubmit={submit} className="mb-3 md:max-w-md">
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama atau nomor HP" aria-label="Cari" />
            </form>

            {customers.data.length === 0 ? (
                <p className="text-muted-foreground">Belum ada pelanggan.</p>
            ) : (
                <>
                    <ResponsiveList
                        columns={COLUMNS}
                        header={
                            <>
                                <span>Nama</span>
                                <span>Nomor HP</span>
                            </>
                        }
                    >
                        {customers.data.map((customer) => (
                            <Link key={customer.id} href={`/customers/${customer.id}`} className={listRowClass(COLUMNS, 'hover:bg-accent')} data-customer-row>
                                <div className="font-semibold">{customer.display_name}</div>
                                <small className="text-muted-foreground xl:text-sm">{customer.phone || 'Tanpa nomor HP'}</small>
                            </Link>
                        ))}
                    </ResponsiveList>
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

### 4. Daftar barang

Ganti seluruh isi `resources/js/pages/products/index.tsx` dengan kode ini:

```tsx
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { ChipInput, withDraft } from '@/components/chip-input';
import { Field } from '@/components/field';
import { Pagination } from '@/components/pagination';
import { ProductStatusBadge } from '@/components/product-status-badge';
import { ResponsiveList, listRowClass } from '@/components/responsive-list';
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

// Kolom tabel di laptop (tugas 64): centang, nama, satuan, harga, tag, status.
const COLUMNS = 'xl:grid-cols-[1.5rem_minmax(0,2fr)_5rem_7.5rem_minmax(0,1.5fr)_8rem]';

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
        <Card className="mb-3 xl:sticky xl:top-16 xl:row-span-4">
            <CardContent>
                <form onSubmit={submit} className="grid gap-2">
                    <h2 className="hidden font-semibold xl:block">Filter</h2>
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

                    <div id="productFilters" className={cn('grid grid-cols-2 gap-2 xl:grid', !open && 'hidden')}>
                        <Field id="filter-unit" label="Satuan" className="col-span-1 xl:col-span-2">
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
                        <Button
                            type="button"
                            variant="link"
                            className="px-0 xl:hidden"
                            aria-expanded={open}
                            aria-controls="productFilters"
                            onClick={() => setOpen(!open)}
                        >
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
// Tiga tampilan sejak tugas 64. HP: filter, aksi massal, lalu kartu barang. Tablet: kartu barang dua kolom.
// Laptop: filter menempel di kolom kiri; aksi massal dan tabel barang di kolom kanan.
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
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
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

            <div className="xl:grid xl:grid-cols-[17rem_minmax(0,1fr)] xl:grid-rows-[auto_auto_auto_1fr] xl:items-start xl:gap-x-6 xl:[&>*:not(:first-child)]:col-start-2">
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
                                    <div className="grid gap-2 md:grid-cols-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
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

                        <ResponsiveList
                            columns={COLUMNS}
                            header={
                                <>
                                    <span />
                                    <span>Nama</span>
                                    <span>Satuan</span>
                                    <span className="text-right">Harga jual</span>
                                    <span>Tag</span>
                                    <span>Status</span>
                                </>
                            }
                        >
                            {products.data.map((product) => (
                                <div key={product.id} className={listRowClass(COLUMNS, 'flex items-start gap-2')} data-product-row>
                                    <Checkbox
                                        className="mt-1 xl:mt-0"
                                        checked={filtered || form.data.product_ids.includes(product.id)}
                                        disabled={filtered}
                                        onChange={() => toggleProduct(product.id)}
                                        aria-label={`Pilih ${product.name}`}
                                    />
                                    <Link href={`/products/${product.id}`} className="flex flex-1 items-start justify-between gap-2 xl:contents">
                                        <div className="xl:contents">
                                            <div className="font-semibold xl:col-start-2 xl:row-start-1" data-product-name>
                                                {product.name}
                                            </div>
                                            <small className="text-muted-foreground xl:col-start-3 xl:row-start-1 xl:text-sm">
                                                {product.unit}
                                                {filters.sort === 'best_selling' && <> · Terjual {quantity(product.sold_quantity)}</>}
                                            </small>
                                            <div className={cn('xl:col-start-5 xl:row-start-1', product.tags.length > 0 ? 'mt-1 xl:mt-0' : 'hidden xl:block')}>
                                                {product.tags.length > 0 && <TagList tags={product.tags} />}
                                            </div>
                                        </div>
                                        <div className="text-right xl:contents">
                                            <div className="xl:col-start-4 xl:row-start-1 xl:font-semibold">
                                                {product.sell_price === null ? '-' : rupiah(product.sell_price)}
                                            </div>
                                            <div className="xl:col-start-6 xl:row-start-1 xl:text-left">
                                                <ProductStatusBadge status={product.status} label={product.status_label} />
                                            </div>
                                        </div>
                                    </Link>
                                </div>
                            ))}
                        </ResponsiveList>
                        <Pagination
                            currentPage={products.current_page}
                            lastPage={products.last_page}
                            prevUrl={products.prev_page_url}
                            nextUrl={products.next_page_url}
                        />
                    </>
                )}
            </div>
        </AppLayout>
    );
}
```

Catatan:

- Pembungkus `xl:grid` memakai `xl:[&>*:not(:first-child)]:col-start-2`: anak pertama (kartu filter) ada di kolom kiri dan membentang empat baris (`xl:row-span-4`), semua anak lain (aksi massal, tabel, navigasi halaman, atau teks "Belum ada barang.") di kolom kanan.
- `xl:grid-rows-[auto_auto_auto_1fr]` membuat sisa tinggi kolom kiri jatuh ke baris terakhir, jadi tidak ada celah di antara aksi massal dan tabel.
- Tautan barang memakai `xl:contents` di laptop agar isinya menjadi sel tabel. Di HP dan tablet tautan tetap satu kotak seperti dulu.

### 5. Detail transaksi

Buka `resources/js/pages/transactions/show.tsx`. Hapus mulai baris `export default function TransactionShow(` **sampai akhir file**, lalu ganti dengan kode di bawah. Bagian di atas baris itu (import, tipe, dan komponen kecil seperti form) jangan diubah.

```tsx
export default function TransactionShow({ transaction, paymentStatuses }: { transaction: TransactionDetail; paymentStatuses: Option[] }) {
    const { errors } = usePage<SharedProps>().props;
    const cancelled = transaction.status === 'cancelled';
    const draft = transaction.status === 'draft';
    const errorMessages = Object.entries(errors)
        .filter(([key]) => key !== 'paid_amount')
        .map(([, message]) => message);

    function destroyDraft() {
        if (window.confirm('Hapus draf ini? Tindakan ini tidak bisa dibatalkan.')) {
            router.delete(`/transactions/${transaction.id}`);
        }
    }

    return (
        <AppLayout>
            <Head title={transaction.number} />
            <h1 className="mb-3 text-2xl font-semibold">{transaction.number}</h1>

            {draft && (
                <Alert className="mb-3">Ini draf. Draf belum masuk laporan sampai disimpan sebagai transaksi.</Alert>
            )}
            {cancelled && (
                <Alert variant="destructive" className="mb-3">
                    Dibatalkan pada {transaction.cancelled_at}
                    {transaction.cancel_reason ? `: ${transaction.cancel_reason}` : ''}
                </Alert>
            )}
            {transaction.archived && (
                <Alert className="mb-3">Diarsipkan pada {transaction.archived_at}. Transaksi ini tidak tampil di daftar transaksi.</Alert>
            )}
            {errorMessages.length > 0 && (
                <Alert variant="destructive" className="mb-3">
                    {errorMessages.map((message) => (
                        <div key={message}>{message}</div>
                    ))}
                </Alert>
            )}

            {/* Tablet dan laptop (tugas 64): daftar barang di kiri; data transaksi dan tombol aksi di kanan. */}
            <div className="md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:grid-rows-[auto_1fr] md:items-start md:gap-x-4 xl:gap-x-6">
                <Card className="mb-3 md:col-start-2 md:row-start-1">
                    <CardContent>
                        <dl className="grid grid-cols-[2fr_3fr] gap-y-2">
                            <dt className="font-medium">Tanggal</dt>
                            <dd>{transaction.transacted_at}</dd>
                            <dt className="font-medium">Jenis penjualan</dt>
                            <dd>{transaction.sale_type_label}</dd>
                            <dt className="font-medium">Status</dt>
                            <dd>{transaction.status_label}</dd>
                            <dt className="font-medium">Status bayar</dt>
                            <dd>
                                <PaymentBadge status={transaction.payment_status} label={transaction.payment_status_label} />
                            </dd>
                            {transaction.payment_status === 'partial' && (
                                <>
                                    <dt className="font-medium">Dibayar</dt>
                                    <dd>{rupiah(transaction.paid_amount)}</dd>
                                </>
                            )}
                            {transaction.payment_status !== 'paid' && !cancelled && (
                                <>
                                    <dt className="font-medium">Kurang</dt>
                                    <dd className="font-semibold text-destructive">{rupiah(transaction.remaining)}</dd>
                                </>
                            )}
                            <dt className="font-medium">Pelanggan</dt>
                            <dd>
                                {transaction.customer ? (
                                    <>
                                        <Link href={`/customers/${transaction.customer.id}`} className="underline">
                                            {transaction.customer.display_name}
                                        </Link>
                                        {transaction.customer.phone && <div className="text-sm text-muted-foreground">{transaction.customer.phone}</div>}
                                    </>
                                ) : (
                                    'Pembeli umum'
                                )}
                            </dd>
                            {transaction.note && (
                                <>
                                    <dt className="font-medium">Catatan</dt>
                                    <dd>{transaction.note}</dd>
                                </>
                            )}
                        </dl>
                    </CardContent>
                </Card>

                <ul className="mb-3 divide-y rounded-xl border bg-card md:col-start-1 md:row-span-2 md:row-start-1">
                    {transaction.items.map((item) => (
                        <li key={item.id} className="flex justify-between gap-2 p-3" data-transaction-item>
                            <div>
                                <Link href={`/products/${item.product_id}`} className="font-semibold underline">
                                    {item.product_name}
                                </Link>
                                <div>
                                    {quantity(item.quantity)} {item.unit} × {rupiah(item.unit_price)}
                                </div>
                                {item.list_price === null ? (
                                    <Badge variant="warning">Barang baru</Badge>
                                ) : item.customer_price !== null ? (
                                    <small className="text-muted-foreground">
                                        Harga pelanggan: {rupiah(item.customer_price)} · Harga umum: {rupiah(item.list_price)}
                                    </small>
                                ) : item.list_price !== item.unit_price ? (
                                    <small className="text-muted-foreground">Harga daftar: {rupiah(item.list_price)}</small>
                                ) : null}
                                {item.discount > 0 && <div className="text-sm text-muted-foreground">Diskon: {rupiah(item.discount)}</div>}
                            </div>
                            <div className="font-semibold">{rupiah(item.subtotal)}</div>
                        </li>
                    ))}
                    <li className="flex justify-between p-3">
                        <strong>Total</strong>
                        <strong>{rupiah(transaction.total)}</strong>
                    </li>
                </ul>

                <div className="md:col-start-2">
                    {transaction.editable && (
                        <Button asChild className="mb-3 w-full">
                            <Link href={`/transactions/${transaction.id}/edit`}>Ubah transaksi</Link>
                        </Button>
                    )}

                    {cancelled &&
                        (transaction.archived ? (
                            <Button
                                type="button"
                                variant="outline"
                                className="w-full"
                                onClick={() => router.post(`/transactions/${transaction.id}/unarchive`)}
                            >
                                Keluarkan dari arsip
                            </Button>
                        ) : (
                            <>
                                <Button type="button" variant="outline" className="w-full" onClick={() => router.post(`/transactions/${transaction.id}/archive`)}>
                                    Arsipkan
                                </Button>
                                <p className="mt-2 text-sm text-muted-foreground">
                                    Transaksi yang diarsipkan tidak tampil di daftar transaksi. Lihat lagi lewat status "Arsip".
                                </p>
                            </>
                        ))}

                    {draft ? (
                        <Button type="button" variant="outline" className="w-full text-destructive" onClick={destroyDraft}>
                            Hapus draf
                        </Button>
                    ) : (
                        !cancelled && (
                            <Card className="mb-3">
                                <CardContent>
                                    {/* key: isian kembali sesuai data terbaru setelah status bayar disimpan. */}
                                    <PaymentForm
                                        key={`${transaction.payment_status}-${transaction.paid_amount}`}
                                        transaction={transaction}
                                        paymentStatuses={paymentStatuses}
                                    />
                                    <CancelForm transaction={transaction} />
                                    <p className="mt-2 text-sm text-muted-foreground">
                                        {transaction.editable
                                            ? 'Transaksi ini masih bisa diubah selama status bayarnya Belum bayar.'
                                            : 'Transaksi yang sudah dibayar tidak bisa diubah. Untuk koreksi, ubah status bayar ke Belum bayar, atau batalkan lalu buat transaksi baru.'}
                                    </p>
                                </CardContent>
                            </Card>
                        )
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
```

Daftar barang `md:row-span-2` di kolom kiri, data transaksi di kanan atas, dan pembungkus tombol aksi `md:col-start-2` di kanan bawah. `md:grid-rows-[auto_1fr]` menjaga tombol aksi menempel di bawah data transaksi.

### 6. Detail barang

Buka `resources/js/pages/products/show.tsx`. Hapus mulai baris `export default function ProductShow(` **sampai akhir file**, lalu ganti dengan kode di bawah. Bagian di atas baris itu (import, tipe, dan komponen kecil seperti form) jangan diubah.

```tsx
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

            {/* Laptop (tugas 64): data barang dan tambah harga di kiri; riwayat harga dan transaksi di kanan. */}
            <div className="xl:grid xl:grid-cols-2 xl:items-start xl:gap-x-6">
                <div>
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
                </div>
                <div>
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
                </div>
            </div>
        </AppLayout>
    );
}
```

Dua kolom hanya di laptop (`xl:`). Di tablet tabel riwayat harga butuh lebar penuh.

### 7. Detail pelanggan

Buka `resources/js/pages/customers/show.tsx`. Hapus mulai baris `export default function CustomerShow(` **sampai akhir file**, lalu ganti dengan kode di bawah. Bagian di atas baris itu (import, tipe, dan komponen kecil seperti form) jangan diubah.

```tsx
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

            {/* Laptop (tugas 64): data pelanggan dan harga khusus di kiri; transaksi terakhir di kanan. */}
            <div className="xl:grid xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:items-start xl:gap-x-6">
                <div>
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
                </div>
                <div>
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
                </div>
            </div>
        </AppLayout>
    );
}
```

Dua kolom hanya di laptop (`xl:`).

### 8. Form tambah dan ubah

Lakukan perubahan yang sama di empat file: `resources/js/pages/products/create.tsx`, `resources/js/pages/products/edit.tsx`, `resources/js/pages/customers/create.tsx`, `resources/js/pages/customers/edit.tsx`. Di setiap file ada tepat satu baris ini:

```tsx
            <Card>
```

Ganti dengan:

```tsx
            {/* Tablet dan laptop (tugas 64): form tidak melebar melebihi 42rem. */}
            <Card className="md:max-w-2xl">
```

### 9. Ubah harga massal

Di `resources/js/pages/products/bulk-price.tsx`, cari:

```tsx
                        type="search"
                        className="mb-3"
```

Ganti dengan:

```tsx
                        type="search"
                        className="mb-3 md:max-w-md"
```

Di `resources/js/pages/products/bulk-price.tsx`, cari:

```tsx
                    <form onSubmit={submit}>
                        <Card className="mb-3">
```

Ganti dengan:

```tsx
                    {/* Tablet dan laptop (tugas 64): daftar barang di kiri, isian perubahan menempel di kanan. */}
                    <form
                        onSubmit={submit}
                        className="md:grid md:grid-cols-[minmax(0,1fr)_18rem] md:items-start md:gap-x-4 xl:grid-cols-[minmax(0,1fr)_21rem] xl:gap-x-6"
                    >
                        <Card className="mb-3">
```

Di `resources/js/pages/products/bulk-price.tsx`, cari:

```tsx
                        <Card className="mb-3">
                            <CardContent className="grid gap-3">
                                <Field id="direction"
```

Ganti dengan:

```tsx
                        <Card className="mb-3 md:sticky md:top-16">
                            <CardContent className="grid gap-3">
                                <Field id="direction"
```

### 10. Mode offline

Di `resources/js/pages/offline.tsx`, cari:

```tsx
                    <div className="grid gap-2">
                        <MenuButton onClick={() => nav.go({ name: 'transaction-new' })}>
```

Ganti dengan:

```tsx
                    <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                        <MenuButton onClick={() => nav.go({ name: 'transaction-new' })}>
```

Di `resources/js/pages/offline.tsx`, cari:

```tsx
            <nav className="bg-primary text-primary-foreground">
                <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-3 py-2">
                    <span className="text-lg font-semibold">{appName}</span>
                    <SyncStatus />
                </div>
            </nav>
            <main className="mx-auto w-full max-w-5xl px-3 py-3">
```

Ganti dengan:

```tsx
            {/* Di tablet dan laptop navbar berlatar terang, sama seperti AppLayout (tugas 64). */}
            <nav className="bg-primary text-primary-foreground md:border-b md:bg-background md:text-foreground">
                <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-2 px-3 py-2 md:px-6 xl:px-8">
                    <span className="text-lg font-semibold">{appName}</span>
                    <SyncStatus />
                </div>
            </nav>
            <main className="mx-auto w-full max-w-7xl px-3 py-3 md:px-6 md:py-5 xl:px-8">
```

### 11. Pemeriksaan cepat

Isi beberapa barang, pelanggan, dan transaksi, lalu buka setiap halaman di lebar 375px, 1024px, dan 1440px:

- Daftar transaksi, barang, dan pelanggan: kartu di 375px, dua kolom di 1024px, tabel dengan judul kolom yang lurus di 1440px.
- Daftar barang 1440px: filter di kiri, centang dan aksi massal tetap berfungsi.
- Detail transaksi, barang, pelanggan, dan ubah harga massal: tidak ada gulir mendatar.

Tulis hasilnya di laporan apa adanya.

## Kriteria selesai

- [ ] `npm run typecheck` berhasil.
- [ ] `npm run test:unit` lulus: 73 tes.
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua: 350 tes.
- [ ] `npm run test:e2e` lulus semua: 71 tes. Tidak ada tes yang diubah.

## Jangan lakukan

- Jangan mengubah logika aksi massal, filter, pencarian, atau props halaman.
- Jangan membuat tabel `<table>` kedua khusus laptop. Satu daftar disusun ulang dengan kelas.
- Jangan mengubah halaman detail di luar bagian yang diganti.
- Jangan memakai `sm:` atau `lg:`.
