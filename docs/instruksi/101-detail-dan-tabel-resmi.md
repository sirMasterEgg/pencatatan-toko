# Tugas 101: Halaman Detail Memakai Card, Item, dan Table Resmi

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, `00f-aturan-tanpa-offline.md`, `00g-aturan-tema-dan-hp-kecil.md`, lalu `00h-aturan-shadcn-resmi.md`.
Prasyarat: tugas 01 sampai 100 selesai.

## Tujuan

| Halaman | Perubahan |
|---|---|
| Detail barang | Judul kartu di `CardHeader`. Tombol "Tandai sudah diperiksa" di `CardFooter`. Riwayat harga `Table` resmi tanpa `data-stack`. Transaksi terakhir `ItemGroup` |
| Detail pelanggan | Tombol "Hapus" `variant="destructive"`. Harga khusus `ItemGroup` (tombol "Hentikan" `variant="outline"`). Riwayat harga khusus `Table`. Transaksi terakhir `ItemGroup` |
| Detail transaksi | Isi nota menjadi `Table` resmi (Barang, Jumlah, Harga, Subtotal) dengan `TableFooter` Total. "Hapus draf" `variant="destructive"` |
| Log dan pratinjau harga massal | Daftar barang `ItemGroup` + `Item`. "Batalkan semua" `destructive`, "Batalkan" per barang `outline` |
| Ubah harga massal | Setiap barang `Item asChild` berupa `<label>` (mengetuk baris mencentang), "Hapus kelompok" `destructive` |
| Laporan harian | Barang terlaris `ItemGroup` di dalam `Card` dengan `CardHeader` |

Blok CSS tabel bertumpuk (`data-stack`) dihapus dari `tailwind.css`. Di HP 320px tabel digulir ke samping di dalam wadahnya (keputusan pemilik); halaman sendiri tidak bergulir ke samping.

### Tes lama yang diubah atau dihapus

- `tests/e2e/hp-kecil.spec.js`: describe "Tugas 90" (tabel bertumpuk) dihapus, diganti describe "Tugas 101" di `shadcn-resmi.spec.js`.

## Yang dibuat

- Tidak ada

## Yang diubah

- `resources/css/tailwind.css`
- `resources/js/pages/customers/show.tsx`
- `resources/js/pages/products/bulk-price-log.tsx`
- `resources/js/pages/products/bulk-price-preview.tsx`
- `resources/js/pages/products/bulk-price.tsx`
- `resources/js/pages/products/show.tsx`
- `resources/js/pages/reports/daily.tsx`
- `resources/js/pages/transactions/show.tsx`
- `tests/e2e/hp-kecil.spec.js`
- `tests/e2e/shadcn-resmi.spec.js`

## Langkah

### 1. Ubahan kode

Terapkan berurutan, file demi file (`00h` bagian 8).

#### `resources/css/tailwind.css`

Ganti (1 dari 1):

```css
        letter-spacing: var(--tracking-normal);
    }
}

/* Tabel bertumpuk di HP (tugas 90): <Table data-stack> dengan <TableCell data-label="...">.
   Dihapus di tugas 100 (tabel resmi shadcn digulir ke samping di HP). */
@media (width < 48rem) {
    [data-slot='table'][data-stack] thead {
        @apply sr-only;
    }
    [data-slot='table'][data-stack] tbody,
    [data-slot='table'][data-stack] tr {
        display: block;
    }
    [data-slot='table'][data-stack] tr {
        @apply px-3 py-2;
    }
    [data-slot='table'][data-stack] td {
        @apply flex items-start justify-between gap-3 px-0 py-1 text-right wrap-anywhere whitespace-normal;
    }
    [data-slot='table'][data-stack] td[data-label]::before {
        content: attr(data-label) / '';
        @apply shrink-0 text-left font-medium text-muted-foreground;
    }
}
```

menjadi:

```css
        letter-spacing: var(--tracking-normal);
    }
}
```

#### `resources/js/pages/customers/show.tsx`

Ganti (1 dari 8):

```tsx
import { RupiahInput } from '@/components/rupiah-input';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FieldGroup, Field as FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ProductPicker } from '@/components/product-picker';
import { rupiah } from '@/lib/format';
```

menjadi:

```tsx
import { RupiahInput } from '@/components/rupiah-input';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FieldGroup, Field as FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from '@/components/ui/item';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ProductPicker } from '@/components/product-picker';
import { rupiah } from '@/lib/format';
```

Ganti (2 dari 8):

```tsx
}

// Detail pelanggan dan harga khusus (tugas 05, 17, 34; React sejak tugas 48).
export default function CustomerShow({
    customer,
    transactionCount,
```

menjadi:

```tsx
}

// Detail pelanggan dan harga khusus (tugas 05, 17, 34; React sejak tugas 48).
// Sejak tugas 101: Card resmi dengan CardHeader, harga khusus dan transaksi terakhir memakai ItemGroup resmi,
// riwayat harga khusus memakai Table resmi (digulir ke samping di HP).
export default function CustomerShow({
    customer,
    transactionCount,
```

Ganti (3 dari 8):

```tsx
                    <Button asChild variant="outline" size="sm">
                        <Link href={`/customers/${customer.id}/edit`}>Ubah</Link>
                    </Button>
                    <Button type="button" variant="outline" size="sm" className="text-destructive" onClick={destroy}>
                        Hapus
                    </Button>
                </div>
```

menjadi:

```tsx
                    <Button asChild variant="outline" size="sm">
                        <Link href={`/customers/${customer.id}/edit`}>Ubah</Link>
                    </Button>
                    <Button type="button" variant="destructive" size="sm" onClick={destroy}>
                        Hapus
                    </Button>
                </div>
```

Ganti (4 dari 8):

```tsx
                <div>
                    <Card className="mb-3">
                        <CardContent>
                            <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-3 gap-y-2 [&>dd]:wrap-anywhere">
                                <dt className="font-medium">Nomor HP</dt>
                                <dd>{customer.phone || '-'}</dd>
                                <dt className="font-medium">Alamat</dt>
```

menjadi:

```tsx
                <div>
                    <Card className="mb-3">
                        <CardContent>
                            <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-3 gap-y-2 text-sm [&>dd]:wrap-anywhere">
                                <dt className="font-medium">Nomor HP</dt>
                                <dd>{customer.phone || '-'}</dd>
                                <dt className="font-medium">Alamat</dt>
```

Ganti (5 dari 8):

```tsx
                    </Card>

                    <Card className="mb-3">
                        <CardContent>
                            <h2 className="mb-2 font-semibold">Harga khusus</h2>
                            {specialPrices.length === 0 ? (
                                <p className="mb-3 text-muted-foreground">Belum ada harga khusus.</p>
                            ) : (
                                <ul className="mb-3 divide-y rounded-md border">
                                    {specialPrices.map((price) => (
                                        <li
                                            key={price.product_id}
                                            className="flex items-center justify-between gap-2 p-2"
                                            data-special-price
                                        >
                                            <div className="min-w-0 wrap-anywhere">
                                                <Link
                                                    href={`/products/${price.product_id}`}
                                                    className="font-semibold underline"
                                                >
                                                    {price.name}
                                                </Link>{' '}
                                                <small className="text-muted-foreground">({price.unit})</small>
                                                <div className="text-sm text-muted-foreground">
                                                    Harga umum:{' '}
                                                    {price.general_price === null ? '-' : rupiah(price.general_price)}
                                                </div>
                                            </div>
                                            <div className="shrink-0 text-right">
                                                <div className="font-semibold">{rupiah(price.customer_price)}</div>
                                                <Button
                                                    type="button"
                                                    variant="link"
                                                    size="sm"
                                                    className="h-auto p-0 text-destructive"
                                                    onClick={() => stop(price.product_id)}
                                                >
                                                    Hentikan
                                                </Button>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            )}
                            {/* key: form kembali kosong setelah harga tersimpan. */}
                            <SpecialPriceForm
```

menjadi:

```tsx
                    </Card>

                    <Card className="mb-3">
                        <CardHeader>
                            <CardTitle>
                                <h2>Harga khusus</h2>
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="flex flex-col gap-6">
                            {specialPrices.length === 0 ? (
                                <p className="text-sm text-muted-foreground">Belum ada harga khusus.</p>
                            ) : (
                                <ItemGroup className="gap-2">
                                    {specialPrices.map((price) => (
                                        <Item key={price.product_id} variant="outline" size="sm" data-special-price>
                                            <ItemContent className="min-w-0">
                                                <ItemTitle className="wrap-anywhere">
                                                    <Link href={`/products/${price.product_id}`}>{price.name}</Link>
                                                </ItemTitle>
                                                <ItemDescription>
                                                    {price.unit} · Harga umum:{' '}
                                                    {price.general_price === null ? '-' : rupiah(price.general_price)}
                                                </ItemDescription>
                                            </ItemContent>
                                            <ItemActions className="flex-col items-end gap-1">
                                                <span className="text-sm font-semibold whitespace-nowrap">
                                                    {rupiah(price.customer_price)}
                                                </span>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => stop(price.product_id)}
                                                >
                                                    Hentikan
                                                </Button>
                                            </ItemActions>
                                        </Item>
                                    ))}
                                </ItemGroup>
                            )}
                            {/* key: form kembali kosong setelah harga tersimpan. */}
                            <SpecialPriceForm
```

Ganti (6 dari 8):

```tsx
                    {priceHistory.length > 0 && (
                        <>
                            <h2 className="mb-2 font-semibold">Riwayat harga khusus</h2>
                            <div className="mb-3 rounded-xl border bg-card">
                                <Table data-stack>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Berlaku sejak</TableHead>
```

menjadi:

```tsx
                    {priceHistory.length > 0 && (
                        <>
                            <h2 className="mb-2 font-semibold">Riwayat harga khusus</h2>
                            <div className="mb-3 rounded-md border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Berlaku sejak</TableHead>
```

Ganti (7 dari 8):

```tsx
                                    <TableBody>
                                        {priceHistory.map((row) => (
                                            <TableRow key={row.id}>
                                                <TableCell data-label="Berlaku sejak">{row.effective_from}</TableCell>
                                                <TableCell data-label="Barang" className="md:whitespace-normal">
                                                    {row.product_name}
                                                </TableCell>
                                                <TableCell data-label="Harga">
                                                    {row.sell_price === null ? 'Dihentikan' : rupiah(row.sell_price)}
                                                </TableCell>
                                                <TableCell data-label="Catatan" className="md:whitespace-normal">
                                                    {row.note || '-'}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
```

menjadi:

```tsx
                                    <TableBody>
                                        {priceHistory.map((row) => (
                                            <TableRow key={row.id}>
                                                <TableCell>{row.effective_from}</TableCell>
                                                <TableCell>{row.product_name}</TableCell>
                                                <TableCell>
                                                    {row.sell_price === null ? 'Dihentikan' : rupiah(row.sell_price)}
                                                </TableCell>
                                                <TableCell>{row.note || '-'}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
```

Ganti (8 dari 8):

```tsx
                <div>
                    <h2 className="mb-2 font-semibold">Transaksi terakhir</h2>
                    {transactions.length === 0 ? (
                        <p className="text-muted-foreground">Belum ada transaksi.</p>
                    ) : (
                        <div className="rounded-xl border bg-card">
                            <Table data-stack>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Tanggal</TableHead>
                                        <TableHead>Nomor</TableHead>
                                        <TableHead>Total</TableHead>
                                        <TableHead>Status</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {transactions.map((transaction) => (
                                        <TableRow key={transaction.id}>
                                            <TableCell data-label="Tanggal">{transaction.transacted_at}</TableCell>
                                            <TableCell data-label="Nomor">
                                                <Link
                                                    href={`/transactions/${transaction.id}`}
                                                    className="text-primary underline"
                                                >
                                                    {transaction.number}
                                                </Link>
                                            </TableCell>
                                            <TableCell data-label="Total">{rupiah(transaction.total)}</TableCell>
                                            <TableCell data-label="Status">
                                                <StatusBadge variant={statusVariant(transaction.status)}>
                                                    {transaction.status_label}
                                                </StatusBadge>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </div>
            </div>
```

menjadi:

```tsx
                <div>
                    <h2 className="mb-2 font-semibold">Transaksi terakhir</h2>
                    {transactions.length === 0 ? (
                        <p className="text-sm text-muted-foreground">Belum ada transaksi.</p>
                    ) : (
                        <ItemGroup className="gap-2">
                            {transactions.map((transaction) => (
                                <Item key={transaction.id} asChild variant="outline" size="sm">
                                    <Link href={`/transactions/${transaction.id}`}>
                                        <ItemContent>
                                            <ItemTitle>{transaction.number}</ItemTitle>
                                            <ItemDescription>{transaction.transacted_at}</ItemDescription>
                                        </ItemContent>
                                        <ItemActions className="flex-col items-end gap-1">
                                            <span className="text-sm font-semibold whitespace-nowrap">
                                                {rupiah(transaction.total)}
                                            </span>
                                            <StatusBadge variant={statusVariant(transaction.status)}>
                                                {transaction.status_label}
                                            </StatusBadge>
                                        </ItemActions>
                                    </Link>
                                </Item>
                            ))}
                        </ItemGroup>
                    )}
                </div>
            </div>
```

#### `resources/js/pages/products/bulk-price-log.tsx`

Ganti (1 dari 5):

```tsx
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { rupiah } from '@/lib/format';
import { groupChange, statusVariant, type BulkPriceLog } from '@/lib/bulk-price-log';
```

menjadi:

```tsx
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Item, ItemGroup } from '@/components/ui/item';
import { rupiah } from '@/lib/format';
import { groupChange, statusVariant, type BulkPriceLog } from '@/lib/bulk-price-log';
```

Ganti (2 dari 5):

```tsx
                                    ? 'Perubahan ini belum berlaku. Membatalkan akan menghapus jadwal harganya.'
                                    : 'Membatalkan akan mengembalikan harga sebelum perubahan, mulai sekarang.'}
                            </p>
                            <Button type="button" variant="outline" className="text-destructive" onClick={cancelAll}>
                                Batalkan semua ({cancellable} barang)
                            </Button>
                        </div>
```

menjadi:

```tsx
                                    ? 'Perubahan ini belum berlaku. Membatalkan akan menghapus jadwal harganya.'
                                    : 'Membatalkan akan mengembalikan harga sebelum perubahan, mulai sekarang.'}
                            </p>
                            <Button type="button" variant="destructive" onClick={cancelAll}>
                                Batalkan semua ({cancellable} barang)
                            </Button>
                        </div>
```

Ganti (3 dari 5):

```tsx
                        Kelompok {group.number} <small className="font-normal">({group.count} barang)</small>
                    </h2>
                    <p className="mb-2 text-sm text-muted-foreground">{groupChange(group)}</p>
                    <ul className="divide-y rounded-xl border bg-card">
                        {items
                            .filter((item) => item.group === group.number)
                            .map((item) => (
                                <li key={item.id} className="p-3" data-log-item>
                                    <Link href={`/products/${item.product_id}`} className="font-semibold underline">
                                        {item.name}
                                    </Link>{' '}
```

menjadi:

```tsx
                        Kelompok {group.number} <small className="font-normal">({group.count} barang)</small>
                    </h2>
                    <p className="mb-2 text-sm text-muted-foreground">{groupChange(group)}</p>
                    <ItemGroup className="gap-2">
                        {items
                            .filter((item) => item.group === group.number)
                            .map((item) => (
                                <Item key={item.id} variant="outline" size="sm" className="block" data-log-item>
                                    <Link href={`/products/${item.product_id}`} className="font-semibold underline">
                                        {item.name}
                                    </Link>{' '}
```

Ganti (4 dari 5):

```tsx
                                    ) : item.cancel_blocker === null ? (
                                        <Button
                                            type="button"
                                            variant="link"
                                            size="sm"
                                            className="h-auto p-0 text-destructive"
                                            onClick={() => cancelItem(item)}
                                        >
                                            Batalkan
```

menjadi:

```tsx
                                    ) : item.cancel_blocker === null ? (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="mt-2"
                                            onClick={() => cancelItem(item)}
                                        >
                                            Batalkan
```

Ganti (5 dari 5):

```tsx
                                    ) : (
                                        <div className="mt-1 text-sm text-muted-foreground">{item.cancel_blocker}</div>
                                    )}
                                </li>
                            ))}
                    </ul>
                </section>
            ))}
        </AppLayout>
```

menjadi:

```tsx
                                    ) : (
                                        <div className="mt-1 text-sm text-muted-foreground">{item.cancel_blocker}</div>
                                    )}
                                </Item>
                            ))}
                    </ItemGroup>
                </section>
            ))}
        </AppLayout>
```

#### `resources/js/pages/products/bulk-price-preview.tsx`

Ganti (1 dari 3):

```tsx
import AppLayout from '@/layouts/app-layout';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { rupiah } from '@/lib/format';

type Row = {
```

menjadi:

```tsx
import AppLayout from '@/layouts/app-layout';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Item, ItemGroup } from '@/components/ui/item';
import { rupiah } from '@/lib/format';

type Row = {
```

Ganti (2 dari 3):

```tsx
                    {group.count === 0 ? (
                        <p className="text-muted-foreground">Tidak ada harga yang berubah di kelompok ini.</p>
                    ) : (
                        <ul className="divide-y rounded-xl border bg-card">
                            {rows
                                .filter((row) => row.group === group.number)
                                .map((row) => (
                                    <li key={row.product_id} className="p-3">
                                        <div className="font-semibold">
                                            {row.name}{' '}
                                            <small className="font-normal text-muted-foreground">({row.unit})</small>
```

menjadi:

```tsx
                    {group.count === 0 ? (
                        <p className="text-muted-foreground">Tidak ada harga yang berubah di kelompok ini.</p>
                    ) : (
                        <ItemGroup className="gap-2">
                            {rows
                                .filter((row) => row.group === group.number)
                                .map((row) => (
                                    <Item key={row.product_id} variant="outline" size="sm" className="block">
                                        <div className="font-semibold">
                                            {row.name}{' '}
                                            <small className="font-normal text-muted-foreground">({row.unit})</small>
```

Ganti (3 dari 3):

```tsx
                                                Harga pelanggan ikut berubah: {row.customer_price_count} pelanggan
                                            </div>
                                        )}
                                    </li>
                                ))}
                        </ul>
                    )}
                </section>
            ))}

            <div className="grid gap-2">
                <Button type="button" onClick={save} disabled={saving}>
                    Simpan perubahan harga ({rows.length} barang)
                </Button>
```

menjadi:

```tsx
                                                Harga pelanggan ikut berubah: {row.customer_price_count} pelanggan
                                            </div>
                                        )}
                                    </Item>
                                ))}
                        </ItemGroup>
                    )}
                </section>
            ))}

            <div className="grid grid-cols-1 gap-2 md:flex">
                <Button type="button" onClick={save} disabled={saving}>
                    Simpan perubahan harga ({rows.length} barang)
                </Button>
```

#### `resources/js/pages/products/bulk-price.tsx`

Ganti (1 dari 3):

```tsx
import { FieldGroup, FieldLabel, Field as FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { NativeSelect } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import { rupiah } from '@/lib/format';
```

menjadi:

```tsx
import { FieldGroup, FieldLabel, Field as FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from '@/components/ui/item';
import { NativeSelect } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import { rupiah } from '@/lib/format';
```

Ganti (2 dari 3):

```tsx
                <div className="mb-3 flex items-center justify-between gap-2">
                    <h2 className="font-semibold">Kelompok {number}</h2>
                    {canRemove && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="text-destructive"
                            onClick={onRemove}
                        >
                            Hapus kelompok
                        </Button>
                    )}
```

menjadi:

```tsx
                <div className="mb-3 flex items-center justify-between gap-2">
                    <h2 className="font-semibold">Kelompok {number}</h2>
                    {canRemove && (
                        <Button type="button" variant="destructive" size="sm" onClick={onRemove}>
                            Hapus kelompok
                        </Button>
                    )}
```

Ganti (3 dari 3):

```tsx
                                Tampilkan hanya yang dipilih
                            </FieldLabel>
                        </FieldRoot>
                        <div className="max-h-[60vh] divide-y overflow-y-auto rounded-md border">
                            {products.map((product) => {
                                const other = takenBy(product.id);

                                return (
                                    <label
                                        key={product.id}
                                        className={cn(
                                            'flex items-start gap-2 p-2',
                                            !visibleIds.includes(product.id) && 'hidden',
                                            other !== null && 'opacity-50',
                                        )}
                                    >
                                        <Checkbox
                                            className="mt-1"
                                            name="product_ids[]"
                                            value={product.id}
                                            checked={selected.has(product.id)}
                                            disabled={other !== null}
                                            onCheckedChange={() => toggle(product.id)}
                                        />
                                        <span className="min-w-0 flex-1 wrap-anywhere">
                                            <span className="font-semibold">{product.name}</span>{' '}
                                            <small className="text-muted-foreground">({product.unit})</small>
                                            {other !== null && (
                                                <small className="ml-1 text-muted-foreground">Kelompok {other}</small>
                                            )}
                                        </span>
                                        <span className="shrink-0">{rupiah(product.sell_price)}</span>
                                    </label>
                                );
                            })}
                        </div>
                        {visible.length === 0 && (
                            <p className="mt-2 text-muted-foreground">Tidak ada barang yang cocok.</p>
                        )}
```

menjadi:

```tsx
                                Tampilkan hanya yang dipilih
                            </FieldLabel>
                        </FieldRoot>
                        {/* Sejak tugas 101: setiap barang satu Item resmi berupa label, agar mengetuk baris mencentang barang. */}
                        <ItemGroup className="max-h-[60vh] overflow-y-auto rounded-md border">
                            {products.map((product) => {
                                const other = takenBy(product.id);

                                return (
                                    <Item
                                        key={product.id}
                                        asChild
                                        size="sm"
                                        className={cn(
                                            'items-start',
                                            !visibleIds.includes(product.id) && 'hidden',
                                            other !== null && 'opacity-50',
                                        )}
                                    >
                                        <label>
                                            <ItemMedia>
                                                <Checkbox
                                                    name="product_ids[]"
                                                    value={product.id}
                                                    checked={selected.has(product.id)}
                                                    disabled={other !== null}
                                                    onCheckedChange={() => toggle(product.id)}
                                                />
                                            </ItemMedia>
                                            <ItemContent className="min-w-0">
                                                <ItemTitle className="wrap-anywhere">{product.name}</ItemTitle>
                                                <ItemDescription>
                                                    {product.unit}
                                                    {other !== null && (
                                                        <>
                                                            {' · '}
                                                            <span>Kelompok {other}</span>
                                                        </>
                                                    )}
                                                </ItemDescription>
                                            </ItemContent>
                                            <ItemActions className="text-sm whitespace-nowrap">
                                                {rupiah(product.sell_price)}
                                            </ItemActions>
                                        </label>
                                    </Item>
                                );
                            })}
                        </ItemGroup>
                        {visible.length === 0 && (
                            <p className="mt-2 text-muted-foreground">Tidak ada barang yang cocok.</p>
                        )}
```

#### `resources/js/pages/products/show.tsx`

Ganti (1 dari 8):

```tsx
import { RupiahInput } from '@/components/rupiah-input';
import { TagList } from '@/components/tag-list';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FieldGroup, Field as FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { quantity, rupiah, thousands } from '@/lib/format';
import type { Product } from '@/types';
```

menjadi:

```tsx
import { RupiahInput } from '@/components/rupiah-input';
import { TagList } from '@/components/tag-list';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { FieldGroup, Field as FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from '@/components/ui/item';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { quantity, rupiah, thousands } from '@/lib/format';
import type { Product } from '@/types';
```

Ganti (2 dari 8):

```tsx
}

// Detail barang (tugas 04, React sejak tugas 46).
export default function ProductShow({
    product,
    prices,
```

menjadi:

```tsx
}

// Detail barang (tugas 04, React sejak tugas 46).
// Sejak tugas 101: Card resmi dengan CardHeader, riwayat harga memakai Table resmi (digulir ke samping di HP),
// transaksi terakhir memakai ItemGroup resmi.
export default function ProductShow({
    product,
    prices,
```

Ganti (3 dari 8):

```tsx
                <div>
                    <Card className="mb-3">
                        <CardContent>
                            <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-3 gap-y-2 [&>dd]:wrap-anywhere">
                                <dt className="font-medium">Satuan</dt>
                                <dd>{product.unit}</dd>
                                <dt className="font-medium">Tag</dt>
```

menjadi:

```tsx
                <div>
                    <Card className="mb-3">
                        <CardContent>
                            <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-3 gap-y-2 text-sm [&>dd]:wrap-anywhere">
                                <dt className="font-medium">Satuan</dt>
                                <dd>{product.unit}</dd>
                                <dt className="font-medium">Tag</dt>
```

Ganti (4 dari 8):

```tsx
                                <dt className="font-medium">Harga jual saat ini</dt>
                                <dd>{product.sell_price === null ? '-' : rupiah(product.sell_price)}</dd>
                            </dl>
                            {product.status === 'needs_review' && (
                                <Button
                                    type="button"
                                    className="mt-3 w-full"
                                    onClick={() =>
                                        router.post(
                                            `/products/${product.id}/mark-reviewed`,
```

menjadi:

```tsx
                                <dt className="font-medium">Harga jual saat ini</dt>
                                <dd>{product.sell_price === null ? '-' : rupiah(product.sell_price)}</dd>
                            </dl>
                        </CardContent>
                        {product.status === 'needs_review' && (
                            <CardFooter>
                                <Button
                                    type="button"
                                    className="w-full"
                                    onClick={() =>
                                        router.post(
                                            `/products/${product.id}/mark-reviewed`,
```

Ganti (5 dari 8):

```tsx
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
```

menjadi:

```tsx
                                >
                                    Tandai sudah diperiksa
                                </Button>
                            </CardFooter>
                        )}
                    </Card>

                    <Card className="mb-3">
                        <CardHeader>
                            <CardTitle>
                                <h2>Tambah harga baru</h2>
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {/* key: form kembali kosong setelah harga baru tersimpan. */}
                            <NewPriceForm key={prices.length} product={product} />
                        </CardContent>
```

Ganti (6 dari 8):

```tsx
                </div>
                <div>
                    <h2 className="mb-2 font-semibold">Riwayat harga</h2>
                    <div className="mb-3 rounded-xl border bg-card">
                        <Table data-stack>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Berlaku sejak</TableHead>
```

menjadi:

```tsx
                </div>
                <div>
                    <h2 className="mb-2 font-semibold">Riwayat harga</h2>
                    <div className="mb-3 rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Berlaku sejak</TableHead>
```

Ganti (7 dari 8):

```tsx
                                )}
                                {prices.map((price) => (
                                    <TableRow key={price.id}>
                                        <TableCell data-label="Berlaku sejak">{price.effective_from}</TableCell>
                                        <TableCell data-label="Harga jual">{rupiah(price.sell_price)}</TableCell>
                                        <TableCell data-label="Harga modal">
                                            {price.cost_price === null ? '-' : rupiah(price.cost_price)}
                                        </TableCell>
                                        <TableCell data-label="Catatan" className="md:whitespace-normal">
                                            {price.note || '-'}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
```

menjadi:

```tsx
                                )}
                                {prices.map((price) => (
                                    <TableRow key={price.id}>
                                        <TableCell>{price.effective_from}</TableCell>
                                        <TableCell>{rupiah(price.sell_price)}</TableCell>
                                        <TableCell>
                                            {price.cost_price === null ? '-' : rupiah(price.cost_price)}
                                        </TableCell>
                                        <TableCell>{price.note || '-'}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
```

Ganti (8 dari 8):

```tsx

                    <h2 className="mb-2 font-semibold">Transaksi terakhir</h2>
                    {recentItems.length === 0 ? (
                        <p className="text-muted-foreground">Belum ada transaksi.</p>
                    ) : (
                        <div className="rounded-xl border bg-card">
                            <Table data-stack>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Tanggal</TableHead>
                                        <TableHead>Nomor</TableHead>
                                        <TableHead>Jumlah</TableHead>
                                        <TableHead>Harga satuan</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {recentItems.map((item) => (
                                        <TableRow key={item.id}>
                                            <TableCell data-label="Tanggal">{item.date}</TableCell>
                                            <TableCell data-label="Nomor">
                                                <Link
                                                    href={`/transactions/${item.transaction_id}`}
                                                    className="text-primary underline"
                                                >
                                                    {item.number}
                                                </Link>
                                            </TableCell>
                                            <TableCell data-label="Jumlah">
                                                {quantity(item.quantity)} {item.unit}
                                            </TableCell>
                                            <TableCell data-label="Harga satuan">{rupiah(item.unit_price)}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </div>
            </div>
```

menjadi:

```tsx

                    <h2 className="mb-2 font-semibold">Transaksi terakhir</h2>
                    {recentItems.length === 0 ? (
                        <p className="text-sm text-muted-foreground">Belum ada transaksi.</p>
                    ) : (
                        <ItemGroup className="gap-2">
                            {recentItems.map((item) => (
                                <Item key={item.id} asChild variant="outline" size="sm">
                                    <Link href={`/transactions/${item.transaction_id}`}>
                                        <ItemContent>
                                            <ItemTitle>{item.number}</ItemTitle>
                                            <ItemDescription>{item.date}</ItemDescription>
                                        </ItemContent>
                                        <ItemActions className="text-sm whitespace-nowrap">
                                            {quantity(item.quantity)} {item.unit} × {rupiah(item.unit_price)}
                                        </ItemActions>
                                    </Link>
                                </Item>
                            ))}
                        </ItemGroup>
                    )}
                </div>
            </div>
```

#### `resources/js/pages/reports/daily.tsx`

Ganti (1 dari 3):

```tsx
import { Head, Link, router, usePage } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { OutstandingWarning } from '@/components/outstanding-warning';
import { ReportSummary } from '@/components/report-summary';
```

menjadi:

```tsx
import { Head, Link, router, usePage } from '@inertiajs/react';
import { Fragment, useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { OutstandingWarning } from '@/components/outstanding-warning';
import { ReportSummary } from '@/components/report-summary';
```

Ganti (2 dari 3):

```tsx
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { quantity, rupiah } from '@/lib/format';
import type { DailyReport, Outstanding, SharedProps, TopProduct } from '@/types';
```

menjadi:

```tsx
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Item,
    ItemActions,
    ItemContent,
    ItemDescription,
    ItemGroup,
    ItemSeparator,
    ItemTitle,
} from '@/components/ui/item';
import { quantity, rupiah } from '@/lib/format';
import type { DailyReport, Outstanding, SharedProps, TopProduct } from '@/types';
```

Ganti (3 dari 3):

```tsx
function TopProductsCard({ title, rows }: { title: string; rows: TopProduct[] }) {
    return (
        <Card className="h-full">
            <CardContent>
                <h2 className="mb-2 font-semibold">{title}</h2>
                {rows.length === 0 ? (
                    <p className="text-muted-foreground">Belum ada penjualan.</p>
                ) : (
                    <Table data-stack>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="px-0">Barang</TableHead>
                                <TableHead>Jumlah</TableHead>
                                <TableHead className="px-0 text-right">Omzet</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {rows.map((row) => (
                                <TableRow key={row.product_id} className="max-md:px-0">
                                    <TableCell className="px-0 font-medium whitespace-normal max-md:text-left">
                                        {row.name}
                                    </TableCell>
                                    <TableCell data-label="Jumlah">
                                        {quantity(row.quantity)} {row.unit}
                                    </TableCell>
                                    <TableCell data-label="Omzet" className="px-0 text-right">
                                        {rupiah(row.revenue)}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </CardContent>
        </Card>
```

menjadi:

```tsx
function TopProductsCard({ title, rows }: { title: string; rows: TopProduct[] }) {
    return (
        <Card className="h-full">
            <CardHeader>
                <CardTitle>
                    <h2>{title}</h2>
                </CardTitle>
            </CardHeader>
            <CardContent>
                {rows.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Belum ada penjualan.</p>
                ) : (
                    // Sejak tugas 101: ItemGroup resmi, satu Item per barang (nama, jumlah, omzet).
                    <ItemGroup>
                        {rows.map((row, index) => (
                            <Fragment key={row.product_id}>
                                {index > 0 && <ItemSeparator />}
                                <Item size="sm" className="px-0">
                                    <ItemContent className="min-w-0">
                                        <ItemTitle className="wrap-anywhere">{row.name}</ItemTitle>
                                        <ItemDescription>
                                            {quantity(row.quantity)} {row.unit}
                                        </ItemDescription>
                                    </ItemContent>
                                    <ItemActions className="text-sm font-semibold whitespace-nowrap">
                                        {rupiah(row.revenue)}
                                    </ItemActions>
                                </Item>
                            </Fragment>
                        ))}
                    </ItemGroup>
                )}
            </CardContent>
        </Card>
```

#### `resources/js/pages/transactions/show.tsx`

Ganti (1 dari 4):

```tsx
import { Card, CardContent } from '@/components/ui/card';
import { FieldGroup, Field as FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { quantity, rupiah, thousands } from '@/lib/format';
import type { Option, SharedProps, TransactionDetail } from '@/types';
```

menjadi:

```tsx
import { Card, CardContent } from '@/components/ui/card';
import { FieldGroup, Field as FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { NativeSelect } from '@/components/ui/native-select';
import { quantity, rupiah, thousands } from '@/lib/format';
import type { Option, SharedProps, TransactionDetail } from '@/types';
```

Ganti (2 dari 4):

```tsx
            <div className="md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:grid-rows-[auto_1fr] md:items-start md:gap-x-4 xl:gap-x-6">
                <Card className="mb-3 md:col-start-2 md:row-start-1">
                    <CardContent>
                        <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-3 gap-y-2 [&>dd]:wrap-anywhere">
                            <dt className="font-medium">Tanggal</dt>
                            <dd>{transaction.transacted_at}</dd>
                            <dt className="font-medium">Jenis penjualan</dt>
```

menjadi:

```tsx
            <div className="md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:grid-rows-[auto_1fr] md:items-start md:gap-x-4 xl:gap-x-6">
                <Card className="mb-3 md:col-start-2 md:row-start-1">
                    <CardContent>
                        <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-3 gap-y-2 text-sm [&>dd]:wrap-anywhere">
                            <dt className="font-medium">Tanggal</dt>
                            <dd>{transaction.transacted_at}</dd>
                            <dt className="font-medium">Jenis penjualan</dt>
```

Ganti (3 dari 4):

```tsx
                    </CardContent>
                </Card>

                <ul className="mb-3 divide-y rounded-xl border bg-card md:col-start-1 md:row-span-2 md:row-start-1">
                    {transaction.items.map((item) => (
                        <li key={item.id} className="flex justify-between gap-2 p-3" data-transaction-item>
                            <div className="min-w-0 wrap-anywhere">
                                <Link href={`/products/${item.product_id}`} className="font-semibold underline">
                                    {item.product_name}
                                </Link>
                                <div>
                                    {quantity(item.quantity)} {item.unit} × {rupiah(item.unit_price)}
                                </div>
                                {item.list_price === null ? (
                                    <StatusBadge variant="warning">Barang baru</StatusBadge>
                                ) : item.customer_price !== null ? (
                                    <small className="text-muted-foreground">
                                        Harga pelanggan: {rupiah(item.customer_price)} · Harga umum:{' '}
                                        {rupiah(item.list_price)}
                                    </small>
                                ) : item.list_price !== item.unit_price ? (
                                    <small className="text-muted-foreground">
                                        Harga daftar: {rupiah(item.list_price)}
                                    </small>
                                ) : null}
                                {item.discount > 0 && (
                                    <div className="text-sm text-muted-foreground">Diskon: {rupiah(item.discount)}</div>
                                )}
                            </div>
                            <div className="shrink-0 text-right font-semibold">{rupiah(item.subtotal)}</div>
                        </li>
                    ))}
                    <li className="flex justify-between gap-2 p-3">
                        <strong>Total</strong>
                        <strong className="text-right wrap-anywhere">{rupiah(transaction.total)}</strong>
                    </li>
                </ul>

                <div className="md:col-start-2">
                    {transaction.editable && (
```

menjadi:

```tsx
                    </CardContent>
                </Card>

                {/* Isi nota (sejak tugas 101): Table resmi shadcn, digulir ke samping di HP jika nama barang panjang. */}
                <div className="mb-3 rounded-md border md:col-start-1 md:row-span-2 md:row-start-1">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Barang</TableHead>
                                <TableHead className="text-right">Jumlah</TableHead>
                                <TableHead className="text-right">Harga</TableHead>
                                <TableHead className="text-right">Subtotal</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {transaction.items.map((item) => (
                                <TableRow key={item.id} data-transaction-item>
                                    <TableCell>
                                        <Link href={`/products/${item.product_id}`} className="font-medium underline">
                                            {item.product_name}
                                        </Link>
                                        {item.list_price === null ? (
                                            <div>
                                                <StatusBadge variant="warning">Barang baru</StatusBadge>
                                            </div>
                                        ) : item.customer_price !== null ? (
                                            <div className="text-muted-foreground">
                                                Harga pelanggan: {rupiah(item.customer_price)} · Harga umum:{' '}
                                                {rupiah(item.list_price)}
                                            </div>
                                        ) : item.list_price !== item.unit_price ? (
                                            <div className="text-muted-foreground">
                                                Harga daftar: {rupiah(item.list_price)}
                                            </div>
                                        ) : null}
                                        {item.discount > 0 && (
                                            <div className="text-muted-foreground">Diskon: {rupiah(item.discount)}</div>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {quantity(item.quantity)} {item.unit}
                                    </TableCell>
                                    <TableCell className="text-right">{rupiah(item.unit_price)}</TableCell>
                                    <TableCell className="text-right font-medium">{rupiah(item.subtotal)}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                        <TableFooter>
                            <TableRow>
                                <TableCell colSpan={3}>Total</TableCell>
                                <TableCell className="text-right">{rupiah(transaction.total)}</TableCell>
                            </TableRow>
                        </TableFooter>
                    </Table>
                </div>

                <div className="md:col-start-2">
                    {transaction.editable && (
```

Ganti (4 dari 4):

```tsx
                        ))}

                    {draft ? (
                        <Button
                            type="button"
                            variant="outline"
                            className="w-full text-destructive"
                            onClick={destroyDraft}
                        >
                            Hapus draf
                        </Button>
                    ) : (
```

menjadi:

```tsx
                        ))}

                    {draft ? (
                        <Button type="button" variant="destructive" className="w-full" onClick={destroyDraft}>
                            Hapus draf
                        </Button>
                    ) : (
```

#### `tests/e2e/hp-kecil.spec.js`

Ganti (1 dari 1):

```js
    });
});

test.describe('Tugas 90: tabel bertumpuk di HP', () => {
    test.use(small);

    test('riwayat harga: kartu berlabel di HP, tabel biasa di tablet', async ({ page }) => {
        const name = await newProduct(page, `Tabel Tumpuk ${Date.now()}`, '12500');
        await page.goto(`/products?q=${encodeURIComponent(name)}`);
        await page.getByRole('link', { name }).click();
        await page.waitForURL(/\/products\/\d+$/);

        const table = page.locator('table[data-stack]').first();
        await expect(table.locator('thead')).toHaveCSS('position', 'absolute');
        const cell = table.getByRole('cell', { name: 'Rp12.500', exact: true });
        await expect(cell).toBeVisible();
        expect(await cell.evaluate((el) => getComputedStyle(el, '::before').content)).toContain('Harga jual');
        expect(await overflowingElements(page)).toEqual([]);

        await page.setViewportSize({ width: 1024, height: 768 });
        await expect(table.getByRole('columnheader', { name: 'Harga jual' })).toBeVisible();
        expect(await cell.evaluate((el) => getComputedStyle(el, '::before').content)).toBe('none');
    });
});

test.describe('Tugas 91: hasil cari memakai Command', () => {
    test('barang dan pelanggan dipilih dari daftar pilihan (option)', async ({ page }) => {
```

menjadi:

```js
    });
});

// Tugas 90 (tabel bertumpuk data-stack) diganti Table resmi yang digulir ke samping di tugas 101: lihat shadcn-resmi.spec.js.

test.describe('Tugas 91: hasil cari memakai Command', () => {
    test('barang dan pelanggan dipilih dari daftar pilihan (option)', async ({ page }) => {
```

#### `tests/e2e/shadcn-resmi.spec.js`

Ganti (1 dari 2):

```js
import { test, expect } from '@playwright/test';
import { closeMobileMenu, rgbOf, sameColor } from './helpers.js';

// Tugas 95 sampai 102: komponen shadcn resmi apa adanya dan tema tweakcn "Modern Minimal".
// Proyek e2e memakai Pixel 5 (Android, lebar 393px).
```

menjadi:

```js
import { test, expect } from '@playwright/test';
import { closeMobileMenu, overflowingElements, rgbOf, sameColor } from './helpers.js';

// Tugas 95 sampai 102: komponen shadcn resmi apa adanya dan tema tweakcn "Modern Minimal".
// Proyek e2e memakai Pixel 5 (Android, lebar 393px).
```

Ganti (2 dari 2):

```js
    });
});

test.describe('Tugas 100: daftar memakai Item, Empty, dan Pagination resmi', () => {
    test('daftar pelanggan dan barang berupa Item, hasil kosong berupa Empty', async ({ page }) => {
        const suffix = Date.now();
```

menjadi:

```js
    });
});

test.describe('Tugas 101: Table resmi di HP kecil', () => {
    test.use({ viewport: { width: 320, height: 568 } });

    test('riwayat harga: tabel digulir di dalam wadahnya, judul kolom tetap tampil', async ({ page }) => {
        const name = `Tabel Resmi ${Date.now()}`;
        await page.goto('/products/create');
        await page.getByLabel('Nama').fill(name);
        await page.getByLabel('Satuan').selectOption('pcs');
        await page.getByLabel('Harga jual').fill('12500');
        await page.getByRole('button', { name: 'Simpan', exact: true }).click();
        await page.waitForURL(/\/products$/);
        await page.goto(`/products?q=${encodeURIComponent(name)}`);
        await page.getByRole('link', { name: name.toUpperCase() }).click();
        await page.waitForURL(/\/products\/\d+$/);

        const table = page.locator('[data-slot="table"]').first();
        await expect(table.getByRole('columnheader', { name: 'Harga jual' })).toBeVisible();
        await expect(table.getByRole('cell', { name: 'Rp12.500', exact: true })).toBeVisible();
        const container = page.locator('[data-slot="table-container"]').first();
        expect(await container.evaluate((el) => getComputedStyle(el).overflowX)).toBe('auto');
        await expect(page.locator('table[data-stack]')).toHaveCount(0);
        expect(await overflowingElements(page)).toEqual([]);
    });
});

test.describe('Tugas 100: daftar memakai Item, Empty, dan Pagination resmi', () => {
    test('daftar pelanggan dan barang berupa Item, hasil kosong berupa Empty', async ({ page }) => {
        const suffix = Date.now();
```


### 2. Rapikan format

```bash
npx vp fmt resources/js/pages/customers/show.tsx resources/js/pages/products/bulk-price-log.tsx resources/js/pages/products/bulk-price-preview.tsx resources/js/pages/products/bulk-price.tsx resources/js/pages/products/show.tsx resources/js/pages/reports/daily.tsx resources/js/pages/transactions/show.tsx tests/e2e/hp-kecil.spec.js tests/e2e/shadcn-resmi.spec.js
```

## Pemeriksaan manual

Di HP 320px: detail transaksi (geser tabel isi nota ke kiri untuk melihat Harga dan Subtotal), detail barang, detail pelanggan, log harga massal. Di laptop semua tabel tampil utuh.

## Kriteria selesai

- [ ] `grep -rn "data-stack\|data-label" resources tests/e2e` kosong.
- [ ] `npm run check` tanpa galat, peringatan tidak lebih dari 12.
- [ ] `npm run typecheck` lulus.
- [ ] `npm run test:unit` lulus (77 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus (393 tes).
- [ ] `npm run test:e2e` lulus (112 tes termasuk `setup`).

## Jangan lakukan

- Jangan membuat tabel menjadi kartu lagi di HP.
- Jangan menambah `whitespace-normal` atau padding ke sel tabel resmi.
