# Tugas 100: Daftar Memakai Item, Empty, dan Pagination Resmi

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, `00f-aturan-tanpa-offline.md`, `00g-aturan-tema-dan-hp-kecil.md`, lalu `00h-aturan-shadcn-resmi.md`.
Prasyarat: tugas 01 sampai 99 selesai.

## Tujuan

| Bagian | Sebelum | Sesudah |
|---|---|---|
| Daftar barang, pelanggan, transaksi, log harga massal | `ResponsiveList` buatan sendiri (kartu di HP, tabel di laptop) | `ItemGroup` + `Item variant="outline" size="sm"` di semua ukuran, dua kolom di tablet. Baris pelanggan, transaksi, dan log berupa tautan (`Item asChild`). Baris barang: kotak centang di `ItemMedia`, nama barang tautan di `ItemTitle` |
| Hasil kosong | Paragraf abu-abu | `Empty` resmi (teks sama) |
| Navigasi halaman | Dua tombol + teks | `Pagination` resmi, tautannya `Button asChild` berisi `Link` Inertia ("Sebelumnya", "Berikutnya") |
| Transaksi singkat di beranda dan laporan | Grid buatan sendiri | `ItemGroup` + `ItemSeparator` |
| Ringkasan laporan | Empat kartu kecil dengan padding diubah | Satu `Card` resmi berisi empat angka (empat kartu resmi tidak muat di HP 320px) |
| Tag barang | Span bulat buatan sendiri | `Badge variant="outline"` |

`components/responsive-list.tsx` dihapus.

### Tes lama yang diubah atau dihapus

Tidak ada.

## Yang dibuat

- Tidak ada

## Yang diubah

- `resources/js/components/pagination.tsx`
- `resources/js/components/report-summary.tsx`
- `resources/js/components/tag-list.tsx`
- `resources/js/components/transaction-list.tsx`
- `resources/js/pages/customers/index.tsx`
- `resources/js/pages/dashboard.tsx`
- `resources/js/pages/products/bulk-price-logs.tsx`
- `resources/js/pages/products/index.tsx`
- `resources/js/pages/reports/daily.tsx`
- `resources/js/pages/transactions/index.tsx`
- `tests/e2e/shadcn-resmi.spec.js`

## Komponen resmi dari CLI

Jangan ditulis atau diubah dengan tangan (`00h` bagian 3).

- `resources/js/components/ui/empty.tsx` (baru)
- `resources/js/components/ui/pagination.tsx` (baru)

## Yang dihapus

- `resources/js/components/responsive-list.tsx`

## Langkah

### 1. Pasang komponen resmi

```bash
npx shadcn@4.24.1 add pagination empty --overwrite -y
node scripts/shadcn-perbaiki-cn.mjs
npm uninstall cn
```

CLI ikut menimpa `button` dengan versi resmi yang sama. Periksa: `grep -rn 'from "cn"' resources/js` harus kosong.

### 2. Ubahan kode

Terapkan berurutan, file demi file (`00h` bagian 8).

#### `resources/js/components/pagination.tsx`

Ganti seluruh isi file dengan:

```tsx
import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Pagination as PaginationRoot, PaginationContent, PaginationItem } from '@/components/ui/pagination';

// Navigasi halaman untuk hasil Props::paginated() (tugas 45). Tidak tampil jika hanya satu halaman.
// Sejak tugas 100 disusun dari Pagination resmi shadcn. Tautannya Button resmi berisi Link Inertia (bukan PaginationPrevious
// yang bertulisan "Previous"), agar teks tetap bahasa Indonesia dan pindah halaman tanpa muat ulang.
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
        <PaginationRoot aria-label="Halaman" className="mt-3">
            <PaginationContent className="w-full justify-between">
                <PaginationItem>
                    {prevUrl && (
                        <Button asChild variant="ghost">
                            <Link href={prevUrl} preserveScroll={false}>
                                <ChevronLeft />
                                Sebelumnya
                            </Link>
                        </Button>
                    )}
                </PaginationItem>
                <PaginationItem className="text-sm text-muted-foreground">
                    Halaman {currentPage} dari {lastPage}
                </PaginationItem>
                <PaginationItem>
                    {nextUrl && (
                        <Button asChild variant="ghost">
                            <Link href={nextUrl}>
                                Berikutnya
                                <ChevronRight />
                            </Link>
                        </Button>
                    )}
                </PaginationItem>
            </PaginationContent>
        </PaginationRoot>
    );
}
```

#### `resources/js/components/report-summary.tsx`

Ganti seluruh isi file dengan:

```tsx
import { Card, CardContent } from '@/components/ui/card';
import { rupiah } from '@/lib/format';
import type { DailyReport } from '@/types';

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
    return (
        <div className="min-w-0">
            <div className="text-sm text-muted-foreground">{label}</div>
            <div className="text-lg font-semibold wrap-anywhere md:text-xl xl:text-2xl">{value}</div>
            {note && <div className="text-sm text-muted-foreground">{note}</div>}
        </div>
    );
}

// Empat angka ringkasan laporan harian (padanan reports/_summary.blade.php).
// Sejak tugas 100: satu Card resmi berisi empat angka, 2 x 2 di HP dan tablet, satu baris di laptop.
// Empat Card terpisah tidak muat di HP 320px karena isi Card resmi berjarak 24px.
export function ReportSummary({ report }: { report: DailyReport }) {
    return (
        <>
            <Card className="mb-3">
                <CardContent className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                    <Stat label="Omzet" value={rupiah(report.revenue)} />
                    <Stat label="Transaksi" value={String(report.transaction_count)} />
                    <Stat label="Rata-rata nota" value={rupiah(report.average)} />
                    <Stat
                        label="Belum lunas"
                        value={rupiah(report.unpaid_total)}
                        note={`${report.unpaid_count} transaksi`}
                    />
                </CardContent>
            </Card>
            {report.cancelled_count > 0 && (
                <p className="mb-3 text-sm text-muted-foreground">{report.cancelled_count} transaksi dibatalkan</p>
            )}
        </>
    );
}
```

#### `resources/js/components/tag-list.tsx`

Ganti seluruh isi file dengan:

```tsx
import { Badge } from '@/components/ui/badge';

// Chip tag barang untuk dibaca saja (padanan products/_tags.blade.php). Sejak tugas 100: Badge resmi varian outline.
export function TagList({ tags }: { tags: string[] }) {
    return (
        <span className="flex flex-wrap gap-1">
            {tags.map((tag) => (
                <Badge key={tag} variant="outline" className="max-w-full">
                    <span className="truncate">{tag}</span>
                </Badge>
            ))}
        </span>
    );
}
```

#### `resources/js/components/transaction-list.tsx`

Ganti seluruh isi file dengan:

```tsx
import { Link } from '@inertiajs/react';
import { Fragment } from 'react';
import {
    Item,
    ItemActions,
    ItemContent,
    ItemDescription,
    ItemGroup,
    ItemSeparator,
    ItemTitle,
} from '@/components/ui/item';
import { rupiah } from '@/lib/format';
import type { TransactionSummary } from '@/types';

// Daftar transaksi singkat: nomor, total, jam, pelanggan (beranda dan laporan harian, tugas 44).
// Sejak tugas 100: ItemGroup resmi shadcn, setiap transaksi satu Item berupa tautan, dipisah ItemSeparator.
export function TransactionList({ transactions }: { transactions: TransactionSummary[] }) {
    return (
        <ItemGroup>
            {transactions.map((transaction, index) => (
                <Fragment key={transaction.id}>
                    {index > 0 && <ItemSeparator />}
                    <Item asChild size="sm" className="px-0">
                        <Link href={`/transactions/${transaction.id}`}>
                            <ItemContent className="min-w-0">
                                <ItemTitle>{transaction.number}</ItemTitle>
                                <ItemDescription className="wrap-anywhere">
                                    {transaction.time} · {transaction.customer_name ?? 'Pembeli umum'}
                                </ItemDescription>
                            </ItemContent>
                            <ItemActions>
                                <span className="text-sm font-semibold whitespace-nowrap">
                                    {rupiah(transaction.total)}
                                </span>
                            </ItemActions>
                        </Link>
                    </Item>
                </Fragment>
            ))}
        </ItemGroup>
    );
}
```

#### `resources/js/pages/customers/index.tsx`

Ganti seluruh isi file dengan:

```tsx
import { Head, Link, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Pagination } from '@/components/pagination';
import { Button } from '@/components/ui/button';
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from '@/components/ui/item';
import type { Customer, Paginated } from '@/types';

// Daftar pelanggan (tugas 05, React sejak tugas 48). Cari nama atau nomor HP, tekan Enter.
// Sejak tugas 100: Item resmi di semua ukuran layar, dua kolom di tablet.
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

            {/* Sejak tugas 99: InputGroup resmi shadcn dengan ikon cari. */}
            <form onSubmit={submit} className="mb-3 md:max-w-md">
                <InputGroup>
                    <InputGroupInput
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Cari nama atau nomor HP"
                        aria-label="Cari"
                    />
                    <InputGroupAddon>
                        <Search />
                    </InputGroupAddon>
                </InputGroup>
            </form>

            {customers.data.length === 0 ? (
                <Empty className="border">
                    <EmptyHeader>
                        <EmptyTitle>Belum ada pelanggan.</EmptyTitle>
                    </EmptyHeader>
                </Empty>
            ) : (
                <>
                    {/* Sejak tugas 100: ItemGroup dan Item resmi shadcn, setiap baris tautan ke detail pelanggan. */}
                    <ItemGroup className="gap-2 md:grid md:grid-cols-2 xl:grid-cols-1">
                        {customers.data.map((customer) => (
                            <Item key={customer.id} asChild variant="outline" size="sm">
                                <Link href={`/customers/${customer.id}`} data-customer-row>
                                    <ItemContent className="min-w-0">
                                        <ItemTitle className="wrap-anywhere">{customer.display_name}</ItemTitle>
                                        <ItemDescription>{customer.phone || 'Tanpa nomor HP'}</ItemDescription>
                                    </ItemContent>
                                    <ItemActions>
                                        <ChevronRight className="size-4" />
                                    </ItemActions>
                                </Link>
                            </Item>
                        ))}
                    </ItemGroup>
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

#### `resources/js/pages/dashboard.tsx`

Ganti (1 dari 2):

```tsx
import { StatusAlert } from '@/components/status-alert';
import { AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { DailyReport, Outstanding } from '@/types';

type Props = {
```

menjadi:

```tsx
import { StatusAlert } from '@/components/status-alert';
import { AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { DailyReport, Outstanding } from '@/types';

type Props = {
```

Ganti (2 dari 2):

```tsx

                <div className="md:col-start-1">
                    <Card className="mb-3">
                        <CardContent>
                            <h2 className="mb-2 font-semibold">Transaksi terakhir hari ini</h2>
                            {report.transactions.length === 0 ? (
                                <p className="text-muted-foreground">Belum ada transaksi.</p>
                            ) : (
                                <TransactionList transactions={report.transactions.slice(0, 5)} />
                            )}
```

menjadi:

```tsx

                <div className="md:col-start-1">
                    <Card className="mb-3">
                        <CardHeader>
                            <CardTitle>
                                <h2>Transaksi terakhir hari ini</h2>
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {report.transactions.length === 0 ? (
                                <p className="text-sm text-muted-foreground">Belum ada transaksi.</p>
                            ) : (
                                <TransactionList transactions={report.transactions.slice(0, 5)} />
                            )}
```

#### `resources/js/pages/products/bulk-price-logs.tsx`

Ganti seluruh isi file dengan:

```tsx
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Pagination } from '@/components/pagination';
import { StatusBadge } from '@/components/status-badge';
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from '@/components/ui/item';
import { groupChange, statusVariant, type BulkPriceLog } from '@/lib/bulk-price-log';
import type { Paginated } from '@/types';

// Daftar log ubah harga massal, terbaru di atas (tugas 78).
export default function BulkPriceLogs({ logs }: { logs: Paginated<BulkPriceLog> }) {
    return (
        <AppLayout>
            <Head title="Log ubah harga massal" />
            <h1 className="mb-3 text-2xl font-semibold">Log ubah harga massal</h1>

            {logs.data.length === 0 ? (
                <Empty className="border">
                    <EmptyHeader>
                        <EmptyTitle>Belum ada perubahan harga massal.</EmptyTitle>
                    </EmptyHeader>
                </Empty>
            ) : (
                <>
                    {/* Sejak tugas 100: ItemGroup dan Item resmi shadcn. */}
                    <ItemGroup className="gap-2">
                        {logs.data.map((log) => (
                            <Item key={log.id} asChild variant="outline" size="sm" className="items-start">
                                <Link href={`/products/bulk-price/logs/${log.id}`} data-bulk-price-log>
                                    <ItemContent className="min-w-0">
                                        <ItemTitle>#{log.id}</ItemTitle>
                                        <ItemDescription>
                                            Disimpan {log.created_at} · Berlaku {log.effective_from} ·{' '}
                                            {log.product_count} barang
                                        </ItemDescription>
                                        <div className="text-sm">
                                            {log.groups.map((group) => (
                                                <span key={group.number} className="block">
                                                    Kelompok {group.number}: {groupChange(group)}
                                                </span>
                                            ))}
                                        </div>
                                    </ItemContent>
                                    <ItemActions>
                                        <StatusBadge variant={statusVariant(log.status)}>
                                            {log.status_label}
                                        </StatusBadge>
                                    </ItemActions>
                                </Link>
                            </Item>
                        ))}
                    </ItemGroup>
                    <Pagination
                        currentPage={logs.current_page}
                        lastPage={logs.last_page}
                        prevUrl={logs.prev_page_url}
                        nextUrl={logs.next_page_url}
                    />
                </>
            )}
        </AppLayout>
    );
}
```

#### `resources/js/pages/products/index.tsx`

Ganti (1 dari 5):

```tsx
import { Field } from '@/components/field';
import { Pagination } from '@/components/pagination';
import { ProductStatusBadge } from '@/components/product-status-badge';
import { ResponsiveList, listRowClass } from '@/components/responsive-list';
import { RupiahInput } from '@/components/rupiah-input';
import { TagList } from '@/components/tag-list';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
    FieldDescription,
    FieldGroup,
```

menjadi:

```tsx
import { Field } from '@/components/field';
import { Pagination } from '@/components/pagination';
import { ProductStatusBadge } from '@/components/product-status-badge';
import { RupiahInput } from '@/components/rupiah-input';
import { TagList } from '@/components/tag-list';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import {
    FieldDescription,
    FieldGroup,
```

Ganti (2 dari 5):

```tsx
    FieldSet,
} from '@/components/ui/field';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { NativeSelect } from '@/components/ui/native-select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { quantity, rupiah } from '@/lib/format';
```

menjadi:

```tsx
    FieldSet,
} from '@/components/ui/field';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from '@/components/ui/item';
import { NativeSelect } from '@/components/ui/native-select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { quantity, rupiah } from '@/lib/format';
```

Ganti (3 dari 5):

```tsx
    filtersOpen: boolean;
};

// Kolom tabel di laptop (tugas 64): centang, nama, satuan, harga, tag, status.
const COLUMNS = 'xl:grid-cols-[1.5rem_minmax(0,2fr)_5rem_7.5rem_minmax(0,1.5fr)_8rem]';

// Kunci galat aksi massal, ditampilkan satu yang pertama (tugas 42).
const BULK_ERROR_KEYS = ['action', 'scope', 'product_ids', 'tags', 'new_status', 'new_unit'];
```

menjadi:

```tsx
    filtersOpen: boolean;
};

// Kunci galat aksi massal, ditampilkan satu yang pertama (tugas 42).
const BULK_ERROR_KEYS = ['action', 'scope', 'product_ids', 'tags', 'new_status', 'new_unit'];
```

Ganti (4 dari 5):

```tsx
                <FilterForm key={filterQuery} {...props} />

                {products.data.length === 0 ? (
                    <p className="text-muted-foreground">Belum ada barang.</p>
                ) : (
                    <>
                        {/* Aksi massal (tugas 42). */}
```

menjadi:

```tsx
                <FilterForm key={filterQuery} {...props} />

                {products.data.length === 0 ? (
                    <Empty className="border">
                        <EmptyHeader>
                            <EmptyTitle>Belum ada barang.</EmptyTitle>
                        </EmptyHeader>
                    </Empty>
                ) : (
                    <>
                        {/* Aksi massal (tugas 42). */}
```

Ganti (5 dari 5):

```tsx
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
                                <div
                                    key={product.id}
                                    className={listRowClass(COLUMNS, 'flex items-start gap-2')}
                                    data-product-row
                                >
                                    <Checkbox
                                        className="mt-1 xl:mt-0"
                                        checked={filtered || form.data.product_ids.includes(product.id)}
                                        disabled={filtered}
                                        onCheckedChange={() => toggleProduct(product.id)}
                                        aria-label={`Pilih ${product.name}`}
                                    />
                                    <Link
                                        href={`/products/${product.id}`}
                                        className="flex min-w-0 flex-1 items-start justify-between gap-2 xl:contents"
                                    >
                                        <div className="min-w-0 wrap-anywhere xl:contents">
                                            <div
                                                className="font-semibold xl:col-start-2 xl:row-start-1"
                                                data-product-name
                                            >
                                                {product.name}
                                            </div>
                                            <small className="text-muted-foreground xl:col-start-3 xl:row-start-1 xl:text-sm">
                                                {product.unit}
                                                {filters.sort === 'best_selling' && (
                                                    <> · Terjual {quantity(product.sold_quantity)}</>
                                                )}
                                            </small>
                                            <div
                                                className={cn(
                                                    'xl:col-start-5 xl:row-start-1',
                                                    product.tags.length > 0 ? 'mt-1 xl:mt-0' : 'hidden xl:block',
                                                )}
                                            >
                                                {product.tags.length > 0 && <TagList tags={product.tags} />}
                                            </div>
                                        </div>
                                        <div className="shrink-0 text-right xl:contents">
                                            <div className="xl:col-start-4 xl:row-start-1 xl:font-semibold">
                                                {product.sell_price === null ? '-' : rupiah(product.sell_price)}
                                            </div>
                                            <div className="xl:col-start-6 xl:row-start-1 xl:text-left">
                                                <ProductStatusBadge
                                                    status={product.status}
                                                    label={product.status_label}
                                                />
                                            </div>
                                        </div>
                                    </Link>
                                </div>
                            ))}
                        </ResponsiveList>
                        <Pagination
                            currentPage={products.current_page}
                            lastPage={products.last_page}
```

menjadi:

```tsx
                            </CardContent>
                        </Card>

                        {/* Sejak tugas 100: ItemGroup dan Item resmi shadcn di semua ukuran layar (dua kolom di tablet). */}
                        <ItemGroup className="gap-2 md:grid md:grid-cols-2 xl:grid-cols-1">
                            {products.data.map((product) => (
                                <Item
                                    key={product.id}
                                    variant="outline"
                                    size="sm"
                                    className="items-start"
                                    data-product-row
                                >
                                    <ItemMedia>
                                        <Checkbox
                                            checked={filtered || form.data.product_ids.includes(product.id)}
                                            disabled={filtered}
                                            onCheckedChange={() => toggleProduct(product.id)}
                                            aria-label={`Pilih ${product.name}`}
                                        />
                                    </ItemMedia>
                                    <ItemContent className="min-w-0">
                                        <ItemTitle className="wrap-anywhere" data-product-name>
                                            <Link href={`/products/${product.id}`}>{product.name}</Link>
                                        </ItemTitle>
                                        <ItemDescription>
                                            {product.unit}
                                            {filters.sort === 'best_selling' && (
                                                <> · Terjual {quantity(product.sold_quantity)}</>
                                            )}
                                        </ItemDescription>
                                        {product.tags.length > 0 && <TagList tags={product.tags} />}
                                    </ItemContent>
                                    <ItemActions className="flex-col items-end gap-1">
                                        <span className="text-sm font-semibold whitespace-nowrap">
                                            {product.sell_price === null ? '-' : rupiah(product.sell_price)}
                                        </span>
                                        <ProductStatusBadge status={product.status} label={product.status_label} />
                                    </ItemActions>
                                </Item>
                            ))}
                        </ItemGroup>
                        <Pagination
                            currentPage={products.current_page}
                            lastPage={products.last_page}
```

#### `resources/js/pages/reports/daily.tsx`

Ganti (1 dari 2):

```tsx
import { StatusAlert } from '@/components/status-alert';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { quantity, rupiah } from '@/lib/format';
```

menjadi:

```tsx
import { StatusAlert } from '@/components/status-alert';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { quantity, rupiah } from '@/lib/format';
```

Ganti (2 dari 2):

```tsx
                </div>

                <Card className="mb-3 md:col-start-1 md:row-start-1">
                    <CardContent>
                        <h2 className="mb-2 font-semibold">Transaksi</h2>
                        {report.transactions.length === 0 ? (
                            <p className="text-muted-foreground">Belum ada transaksi pada tanggal ini.</p>
                        ) : (
                            <TransactionList transactions={report.transactions} />
                        )}
```

menjadi:

```tsx
                </div>

                <Card className="mb-3 md:col-start-1 md:row-start-1">
                    <CardHeader>
                        <CardTitle>
                            <h2>Transaksi</h2>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {report.transactions.length === 0 ? (
                            <p className="text-sm text-muted-foreground">Belum ada transaksi pada tanggal ini.</p>
                        ) : (
                            <TransactionList transactions={report.transactions} />
                        )}
```

#### `resources/js/pages/transactions/index.tsx`

Ganti (1 dari 3):

```tsx
import { Field } from '@/components/field';
import { Pagination } from '@/components/pagination';
import { PaymentBadge } from '@/components/payment-badge';
import { ResponsiveList, listRowClass } from '@/components/responsive-list';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FieldGroup, Field as FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { NativeSelect } from '@/components/ui/native-select';
import { rupiah } from '@/lib/format';
import { cn } from '@/lib/utils';
```

menjadi:

```tsx
import { Field } from '@/components/field';
import { Pagination } from '@/components/pagination';
import { PaymentBadge } from '@/components/payment-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { FieldGroup, Field as FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from '@/components/ui/item';
import { NativeSelect } from '@/components/ui/native-select';
import { rupiah } from '@/lib/format';
import { cn } from '@/lib/utils';
```

Ganti (2 dari 3):

```tsx

type Filters = { q: string; from: string; to: string; status: string; payment_status: string };

// Kolom tabel di laptop (tugas 64): nomor, tanggal, pelanggan, status, total.
const COLUMNS = 'xl:grid-cols-[minmax(0,11rem)_9rem_minmax(0,1fr)_minmax(0,1.2fr)_8rem]';

// Daftar transaksi (tugas 08 dan 35, React sejak tugas 49). Arsip hanya tampil dengan status "Arsip".
// Tiga tampilan sejak tugas 64: kartu di HP, dua kolom di tablet, tabel di laptop.
export default function TransactionIndex({
    transactions,
    filters,
```

menjadi:

```tsx

type Filters = { q: string; from: string; to: string; status: string; payment_status: string };

// Daftar transaksi (tugas 08 dan 35, React sejak tugas 49). Arsip hanya tampil dengan status "Arsip".
// Sejak tugas 100: Item resmi di semua ukuran layar, dua kolom di tablet.
export default function TransactionIndex({
    transactions,
    filters,
```

Ganti (3 dari 3):

```tsx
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
                                    <div className="flex justify-between gap-2 xl:contents">
                                        <span className="font-semibold xl:col-start-1 xl:row-start-1">
                                            {transaction.number}
                                        </span>
                                        <span
                                            className={cn(
                                                'xl:col-start-5 xl:row-start-1 xl:text-right xl:font-semibold',
                                                cancelled && 'line-through',
                                            )}
                                        >
                                            {rupiah(transaction.total)}
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground xl:contents">
                                        <span className="xl:col-start-2 xl:row-start-1">
                                            {transaction.transacted_at}
                                        </span>
                                        <span className="min-w-0 wrap-anywhere xl:col-start-3 xl:row-start-1 xl:truncate xl:text-foreground">
                                            {transaction.customer_name ?? 'Pembeli umum'}
                                        </span>
                                        <span className="flex flex-wrap items-center gap-2 xl:col-start-4 xl:row-start-1">
                                            {transaction.archived && <Badge className="bg-foreground">Arsip</Badge>}
                                            {cancelled && (
                                                <Badge variant="destructive">{transaction.status_label}</Badge>
                                            )}
                                            {transaction.status === 'draft' && (
                                                <Badge variant="secondary">{transaction.status_label}</Badge>
                                            )}
                                            {transaction.sale_type === 'wholesale' && (
                                                <Badge variant="outline">{transaction.sale_type_label}</Badge>
                                            )}
                                            <PaymentBadge
                                                status={transaction.payment_status}
                                                label={transaction.payment_status_label}
                                            />
                                            {transaction.payment_status === 'partial' && !cancelled && (
                                                <span>Kurang {rupiah(transaction.remaining)}</span>
                                            )}
                                        </span>
                                    </div>
                                </Link>
                            );
                        })}
                    </ResponsiveList>
                    <Pagination
                        currentPage={transactions.current_page}
                        lastPage={transactions.last_page}
```

menjadi:

```tsx
            </Card>

            {transactions.data.length === 0 ? (
                <Empty className="border">
                    <EmptyHeader>
                        <EmptyTitle>Belum ada transaksi.</EmptyTitle>
                    </EmptyHeader>
                </Empty>
            ) : (
                <>
                    {/* Sejak tugas 100: ItemGroup dan Item resmi shadcn, setiap baris tautan ke detail transaksi. */}
                    <ItemGroup className="gap-2 md:grid md:grid-cols-2 xl:grid-cols-1">
                        {transactions.data.map((transaction) => {
                            const cancelled = transaction.status === 'cancelled';

                            return (
                                <Item key={transaction.id} asChild variant="outline" size="sm" className="items-start">
                                    <Link href={`/transactions/${transaction.id}`} data-transaction-row>
                                        <ItemContent className="min-w-0">
                                            <ItemTitle>{transaction.number}</ItemTitle>
                                            <ItemDescription className="wrap-anywhere">
                                                {transaction.transacted_at} ·{' '}
                                                {transaction.customer_name ?? 'Pembeli umum'}
                                            </ItemDescription>
                                            <div className="flex flex-wrap items-center gap-1">
                                                {transaction.archived && <Badge variant="outline">Arsip</Badge>}
                                                {cancelled && (
                                                    <Badge variant="destructive">{transaction.status_label}</Badge>
                                                )}
                                                {transaction.status === 'draft' && (
                                                    <Badge variant="secondary">{transaction.status_label}</Badge>
                                                )}
                                                {transaction.sale_type === 'wholesale' && (
                                                    <Badge variant="outline">{transaction.sale_type_label}</Badge>
                                                )}
                                                <PaymentBadge
                                                    status={transaction.payment_status}
                                                    label={transaction.payment_status_label}
                                                />
                                                {transaction.payment_status === 'partial' && !cancelled && (
                                                    <span className="text-sm text-muted-foreground">
                                                        Kurang {rupiah(transaction.remaining)}
                                                    </span>
                                                )}
                                            </div>
                                        </ItemContent>
                                        <ItemActions>
                                            <span
                                                className={cn(
                                                    'text-sm font-semibold whitespace-nowrap',
                                                    cancelled && 'line-through',
                                                )}
                                            >
                                                {rupiah(transaction.total)}
                                            </span>
                                        </ItemActions>
                                    </Link>
                                </Item>
                            );
                        })}
                    </ItemGroup>
                    <Pagination
                        currentPage={transactions.current_page}
                        lastPage={transactions.last_page}
```

#### `tests/e2e/shadcn-resmi.spec.js`

Ganti (1 dari 1):

```js
    });
});

test.describe('Tugas 99: form memakai FieldGroup, InputGroup, dan ToggleGroup', () => {
    test('form barang, kolom tag, dan filter tag memakai komponen resmi', async ({ page }) => {
        const suffix = Date.now();
```

menjadi:

```js
    });
});

test.describe('Tugas 100: daftar memakai Item, Empty, dan Pagination resmi', () => {
    test('daftar pelanggan dan barang berupa Item, hasil kosong berupa Empty', async ({ page }) => {
        const suffix = Date.now();
        await page.goto('/customers/create');
        await page.getByLabel('Nama').fill(`Pelanggan Item ${suffix}`);
        await page.getByRole('button', { name: 'Simpan', exact: true }).click();
        await page.waitForURL(/\/customers$/);

        await page.goto(`/customers?q=${suffix}`);
        const row = page.locator('[data-customer-row]');
        await expect(row).toHaveCount(1);
        await expect(row).toHaveAttribute('data-slot', 'item');
        await row.click();
        await expect(page).toHaveURL(/\/customers\/\d+$/);

        await page.goto(`/customers?q=TidakAdaPelanggan${suffix}`);
        await expect(page.locator('[data-slot="empty"]')).toContainText('Belum ada pelanggan.');

        await page.goto('/');
        // Ringkasan laporan: satu Card berisi empat angka.
        await expect(page.locator('[data-slot="card"]').filter({ hasText: 'Rata-rata nota' })).toHaveCount(1);
    });
});

test.describe('Tugas 99: form memakai FieldGroup, InputGroup, dan ToggleGroup', () => {
    test('form barang, kolom tag, dan filter tag memakai komponen resmi', async ({ page }) => {
        const suffix = Date.now();
```


### 3. Hapus file

```bash
git rm resources/js/components/responsive-list.tsx
```

### 4. Rapikan format

```bash
npx vp fmt resources/js/components/pagination.tsx resources/js/components/report-summary.tsx resources/js/components/tag-list.tsx resources/js/components/transaction-list.tsx resources/js/pages/customers/index.tsx resources/js/pages/dashboard.tsx resources/js/pages/products/bulk-price-logs.tsx resources/js/pages/products/index.tsx resources/js/pages/reports/daily.tsx resources/js/pages/transactions/index.tsx tests/e2e/shadcn-resmi.spec.js
```

## Pemeriksaan manual

Daftar barang, pelanggan, dan transaksi di HP 320px, tablet, dan laptop. Cari pelanggan yang tidak ada: kotak "Belum ada pelanggan." tampil. Beranda: ringkasan empat angka di satu kartu.

## Kriteria selesai

- [ ] `grep -rn "ResponsiveList\|listRowClass" resources/js` kosong.
- [ ] `npm run check` tanpa galat, peringatan tidak lebih dari 12.
- [ ] `npm run typecheck` lulus.
- [ ] `npm run test:unit` lulus (77 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus (393 tes).
- [ ] `npm run test:e2e` lulus (112 tes termasuk `setup`).

## Jangan lakukan

- Jangan membuat tampilan tabel terpisah untuk laptop (dua salinan isi halaman).
- Jangan memakai `PaginationPrevious`/`PaginationNext` (teksnya bahasa Inggris).
