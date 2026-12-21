# Tugas 90: Tabel shadcn yang Bertumpuk di HP

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, `00f-aturan-tanpa-offline.md`, lalu `00g-aturan-tema-dan-hp-kecil.md` (terutama bagian 5 pola 3 dan 7).
Prasyarat: tugas 01 sampai 89 selesai.

## Tujuan

Lima `<table>` polos diganti komponen **Table** shadcn:

| Halaman | Tabel |
|---|---|
| Detail barang | Riwayat harga, Transaksi terakhir |
| Detail pelanggan | Riwayat harga khusus, Transaksi terakhir |
| Laporan harian | Barang terlaris eceran dan grosir |

Di HP 320px tabel-tabel ini dulu harus digulir ke samping dan kolom "Barang" hanya selebar satu kata. Sekarang, di bawah 768px, setiap baris tabel tampil sebagai kartu kecil: satu baris "label: isi" per kolom. Mulai tablet tetap tabel biasa. Caranya satu aturan CSS untuk `<Table data-stack>` dengan label dari atribut `data-label` di setiap sel; isi tabel tetap satu salinan.

Di laporan harian, kolom nama barang tidak diberi label (namanya sendiri sudah jelas), dan pembungkus kedua kartu diberi `grid-cols-1` (pola 3 di `00g`).

`tests/e2e/helpers.js` mendapat `overflowingElements()`, pemeriksa elemen yang keluar dari tepi layar, dipakai tes tugas 90 sampai 94.

### Tes lama yang diubah atau dihapus

Tidak ada. `getByRole('cell', { name: ... })` di `barang-react.spec.js`, `harga-pelanggan.spec.js`, dan `pelanggan-react.spec.js` tetap lulus, karena label dari CSS memakai teks pengganti kosong.

## Yang dibuat

- `resources/js/components/ui/table.tsx`

## Yang diubah

- `resources/css/tailwind.css`
- `resources/js/pages/products/show.tsx`, `customers/show.tsx`, `reports/daily.tsx`
- `tests/e2e/helpers.js`, `hp-kecil.spec.js`

## Langkah

### 1. Komponen shadcn baru

`resources/js/components/ui/table.tsx`:

```tsx
import * as React from 'react';
import { cn } from '@/lib/utils';

// Table shadcn/ui (tugas 90).
// Tabel dengan atribut data-stack tampil sebagai kartu bertumpuk di HP: setiap sel satu baris "label: isi",
// labelnya dari atribut data-label di TableCell (aturan CSS di tailwind.css). Mulai tablet tampil sebagai tabel biasa.
function Table({ className, ...props }: React.ComponentProps<'table'>) {
    return (
        <div data-slot="table-container" className="relative w-full overflow-x-auto">
            <table data-slot="table" className={cn('w-full caption-bottom text-sm', className)} {...props} />
        </div>
    );
}

function TableHeader({ className, ...props }: React.ComponentProps<'thead'>) {
    return <thead data-slot="table-header" className={cn('[&_tr]:border-b', className)} {...props} />;
}

function TableBody({ className, ...props }: React.ComponentProps<'tbody'>) {
    return <tbody data-slot="table-body" className={cn('[&_tr:last-child]:border-0', className)} {...props} />;
}

function TableFooter({ className, ...props }: React.ComponentProps<'tfoot'>) {
    return (
        <tfoot
            data-slot="table-footer"
            className={cn('border-t bg-muted/50 font-medium [&>tr]:last:border-b-0', className)}
            {...props}
        />
    );
}

function TableRow({ className, ...props }: React.ComponentProps<'tr'>) {
    return (
        <tr
            data-slot="table-row"
            className={cn('border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted', className)}
            {...props}
        />
    );
}

function TableHead({ className, ...props }: React.ComponentProps<'th'>) {
    return (
        <th
            data-slot="table-head"
            className={cn(
                'h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pr-0',
                className,
            )}
            {...props}
        />
    );
}

function TableCell({ className, ...props }: React.ComponentProps<'td'>) {
    return (
        <td
            data-slot="table-cell"
            className={cn('p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0', className)}
            {...props}
        />
    );
}

function TableCaption({ className, ...props }: React.ComponentProps<'caption'>) {
    return (
        <caption data-slot="table-caption" className={cn('mt-4 text-sm text-muted-foreground', className)} {...props} />
    );
}

export { Table, TableHeader, TableBody, TableFooter, TableHead, TableRow, TableCell, TableCaption };
```

### 2. Aturan tabel bertumpuk

Tambahkan di akhir file. `content: attr(data-label) / ''` adalah `content` dengan teks pengganti kosong: label tampil di layar, tetapi tidak ikut dibaca sebagai nama sel.

`resources/css/tailwind.css`:

Ganti:

```css
    }
}
```

menjadi:

```css
    }
}

/* Tabel bertumpuk di HP (tugas 90): <Table data-stack> dengan <TableCell data-label="...">.
   Judul kolom disembunyikan; setiap sel menjadi satu baris berisi label (kiri) dan isi (kanan).
   Label dari CSS memakai teks pengganti kosong (/ ''), jadi nama sel untuk pembaca layar dan tes tetap isinya saja. */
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

### 3. Halaman

Tautan nomor transaksi di dalam tabel diberi `text-primary` (tautan biru, `DESIGN.md`).

`resources/js/pages/products/show.tsx`:

Ganti (1 dari 2):

```tsx
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { quantity, rupiah, thousands } from '@/lib/format';
import type { Product } from '@/types';
```

menjadi:

```tsx
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { quantity, rupiah, thousands } from '@/lib/format';
import type { Product } from '@/types';
```

Ganti (2 dari 2):

```tsx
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
                                        <td className="p-2">
                                            {price.cost_price === null ? '-' : rupiah(price.cost_price)}
                                        </td>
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
                                                <Link
                                                    href={`/transactions/${item.transaction_id}`}
                                                    className="underline"
                                                >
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
```

menjadi:

```tsx
                <div>
                    <h2 className="mb-2 font-semibold">Riwayat harga</h2>
                    <div className="mb-3 rounded-xl border bg-card">
                        <Table data-stack>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Berlaku sejak</TableHead>
                                    <TableHead>Harga jual</TableHead>
                                    <TableHead>Harga modal</TableHead>
                                    <TableHead>Catatan</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {prices.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={4} className="text-muted-foreground">
                                            Belum ada harga.
                                        </TableCell>
                                    </TableRow>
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
                        </Table>
                    </div>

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
```

`resources/js/pages/customers/show.tsx`:

Ganti (1 dari 3):

```tsx
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ProductPicker } from '@/components/product-picker';
import { rupiah } from '@/lib/format';
```

menjadi:

```tsx
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ProductPicker } from '@/components/product-picker';
import { rupiah } from '@/lib/format';
```

Ganti (2 dari 3):

```tsx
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
                                                <td className="p-2">
                                                    {row.sell_price === null ? 'Dihentikan' : rupiah(row.sell_price)}
                                                </td>
                                                <td className="p-2">{row.note || '-'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
```

menjadi:

```tsx
                        <>
                            <h2 className="mb-2 font-semibold">Riwayat harga khusus</h2>
                            <div className="mb-3 rounded-xl border bg-card">
                                <Table data-stack>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Berlaku sejak</TableHead>
                                            <TableHead>Barang</TableHead>
                                            <TableHead>Harga</TableHead>
                                            <TableHead>Catatan</TableHead>
                                        </TableRow>
                                    </TableHeader>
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
                                </Table>
                            </div>
                        </>
```

Ganti (3 dari 3):

```tsx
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
                                                <Badge variant={statusVariant(transaction.status)}>
                                                    {transaction.status_label}
                                                </Badge>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
```

menjadi:

```tsx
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
                                                <Badge variant={statusVariant(transaction.status)}>
                                                    {transaction.status_label}
                                                </Badge>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
```

`resources/js/pages/reports/daily.tsx`:

Ganti (1 dari 3):

```tsx
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { quantity, rupiah } from '@/lib/format';
import type { DailyReport, Outstanding, SharedProps, TopProduct } from '@/types';
```

menjadi:

```tsx
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { quantity, rupiah } from '@/lib/format';
import type { DailyReport, Outstanding, SharedProps, TopProduct } from '@/types';
```

Ganti (2 dari 3):

```tsx
                    <p className="text-muted-foreground">Belum ada penjualan.</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b text-left">
                                    <th className="py-1">Barang</th>
                                    <th className="py-1">Jumlah</th>
                                    <th className="py-1 text-right">Omzet</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((row) => (
                                    <tr key={row.product_id} className="border-b last:border-0">
                                        <td className="py-1">{row.name}</td>
                                        <td className="py-1">
                                            {quantity(row.quantity)} {row.unit}
                                        </td>
                                        <td className="py-1 text-right">{rupiah(row.revenue)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </CardContent>
```

menjadi:

```tsx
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
```

Ganti (3 dari 3):

```tsx
                    {/* Barang terlaris dipisah per jenis penjualan (tugas 37). Bertumpuk, juga di kolom kanan tablet dan laptop. */}
                    <div className="mb-3 grid gap-3">
                        <TopProductsCard title="Barang terlaris eceran" rows={report.top_products_retail} />
                        <TopProductsCard title="Barang terlaris grosir" rows={report.top_products_wholesale} />
```

menjadi:

```tsx
                    {/* Barang terlaris dipisah per jenis penjualan (tugas 37). Bertumpuk, juga di kolom kanan tablet dan laptop. */}
                    <div className="mb-3 grid grid-cols-1 gap-3">
                        <TopProductsCard title="Barang terlaris eceran" rows={report.top_products_retail} />
                        <TopProductsCard title="Barang terlaris grosir" rows={report.top_products_wholesale} />
```

### 4. Pembantu tes

`tests/e2e/helpers.js`:

Ganti:

```js
    await dialog.waitFor({ state: 'hidden' });
}
```

menjadi:

```js
    await dialog.waitFor({ state: 'hidden' });
}

// Tugas 90 sampai 94: elemen yang keluar dari tepi kiri atau kanan layar, juga yang tidak membuat halaman bisa digulir
// mendatar (misalnya terpotong overflow-hidden). Elemen di dalam wadah gulir mendatar (overflow-x auto/scroll) diabaikan,
// begitu juga bilah progres Inertia (#nprogress) yang meluncur dari kiri layar sesaat setelah pindah halaman.
// Hasilnya daftar keterangan singkat, kosong jika rapi.
export function overflowingElements(page) {
    return page.evaluate(() => {
        const width = Math.ceil(window.visualViewport.width);
        const found = [];
        const insideScroller = (el) => {
            for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
                const x = getComputedStyle(p).overflowX;
                if (x === 'auto' || x === 'scroll') return true;
            }
            return false;
        };
        for (const el of document.querySelectorAll('body *')) {
            if (el.closest('#nprogress')) continue;
            const style = getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') continue;
            const box = el.getBoundingClientRect();
            if (box.width === 0 || box.height === 0) continue;
            if ((box.right > width + 1 || box.left < -1) && !insideScroller(el)) {
                const text = (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 40);
                found.push(
                    `<${el.tagName.toLowerCase()}> "${text}" (${Math.round(box.left)}..${Math.round(box.right)})`,
                );
            }
        }
        return found;
    });
}
```

### 5. Tes baru

Ubah baris impor di awal file, tambahkan `small` dan `newProduct()` (dipakai tes tugas 90 sampai 93), lalu tambahkan `describe` tugas 90 di akhir file:

`tests/e2e/hp-kecil.spec.js`:

Ganti (1 dari 3):

```js
import { test, expect } from '@playwright/test';
import { answerConfirm } from './helpers.js';

// Tugas 87 sampai 94: tema Modern Minimal, komponen shadcn, dan tampilan rapi di HP kecil (320px).
```

menjadi:

```js
import { test, expect } from '@playwright/test';
import { answerConfirm, overflowingElements } from './helpers.js';

// Tugas 87 sampai 94: tema Modern Minimal, komponen shadcn, dan tampilan rapi di HP kecil (320px).
```

Ganti (2 dari 3):

```js
const iphone = { userAgent: IPHONE_UA };
const laptop = { userAgent: DESKTOP_UA, viewport: { width: 1440, height: 900 }, isMobile: false };

const radius = (locator) => locator.evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));
const css = (locator, property) => locator.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), property);

test.describe('Tugas 87: tema Modern Minimal', () => {
```

menjadi:

```js
const iphone = { userAgent: IPHONE_UA };
const laptop = { userAgent: DESKTOP_UA, viewport: { width: 1440, height: 900 }, isMobile: false };
// HP kecil: 320 x 568 (misalnya iPhone SE generasi pertama, atau HP Android dengan huruf sistem diperbesar).
const small = { viewport: { width: 320, height: 568 } };

const radius = (locator) => locator.evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));
const css = (locator, property) => locator.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), property);

// Barang baru lewat form barang. Mengembalikan nama yang tersimpan (huruf besar).
async function newProduct(page, name, price, unit = 'pcs') {
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await page.getByLabel('Satuan').selectOption(unit);
    await page.getByLabel('Harga jual').fill(price);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
    return name.toUpperCase();
}

test.describe('Tugas 87: tema Modern Minimal', () => {
```

Ganti (3 dari 3):

```js
        await expect(page.getByText(/Draf TRX-\d{8}-\d{3} berhasil dihapus\./)).toBeVisible();
    });
});
```

menjadi:

```js
        await expect(page.getByText(/Draf TRX-\d{8}-\d{3} berhasil dihapus\./)).toBeVisible();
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
```

## Pemeriksaan manual

Di Chrome mode perangkat 320 x 568: buka detail barang yang punya beberapa harga dan detail pelanggan yang punya harga khusus. Riwayat tampil sebagai kartu berlabel, tidak perlu digulir ke samping. Ubah lebar ke 1024px: kembali menjadi tabel dengan judul kolom.

## Kriteria selesai

- [ ] `grep -rn "<table" resources/js/pages` kosong.
- [ ] `npm run check` tanpa galat, peringatan tidak lebih dari 12.
- [ ] `npm run typecheck` lulus.
- [ ] `npm run test:unit` lulus (82 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus (393 tes).
- [ ] `npm run test:e2e` lulus (101 tes termasuk `setup`).

## Jangan lakukan

- Jangan membuat daftar kartu terpisah untuk HP di samping tabel untuk laptop.
- Jangan mengubah isi kolom atau urutan baris.
