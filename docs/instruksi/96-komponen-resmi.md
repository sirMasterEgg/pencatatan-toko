# Tugas 96: Komponen shadcn Resmi Dipasang Ulang, StatusBadge, StatusAlert, dan Field Resmi

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, `00f-aturan-tanpa-offline.md`, `00g-aturan-tema-dan-hp-kecil.md`, lalu `00h-aturan-shadcn-resmi.md`.
Prasyarat: tugas 01 sampai 95 selesai.

## Tujuan

14 komponen di `components/ui/` yang selama ini ditulis tangan dan diubah ditimpa versi resmi lewat CLI, ditambah `field` dan `switch`. Akibatnya:

| Komponen resmi | Yang berubah di halaman |
|---|---|
| Button, Input, NativeSelect | Tinggi 36px di semua layar (dulu 44px di HP), sudut 4px |
| Card | Isi berjarak 24px dengan bayangan tipis. Di HP 320px kolom Harga di form transaksi diberi bagian lebih lebar (`grid-cols-[minmax(0,2fr)_minmax(0,3fr)]`) |
| Badge | Tidak punya varian `success` dan `warning`. Diganti `StatusBadge` (file baru) yang membungkus Badge resmi |
| Alert | Berbentuk grid dan tidak punya varian `success`/`warning`. Semua isi Alert dibungkus `AlertDescription` atau `AlertTitle`; varian status lewat `StatusAlert` (file baru) |
| Checkbox | Radix (`role="checkbox"`): `onChange` diganti `onCheckedChange`; `indeterminate` menjadi `checked="indeterminate"` |
| Switch | Kotak centang `role="switch"` di ubah harga massal diganti Switch resmi |
| Field | `components/field.tsx` disusun dari `Field`, `FieldLabel`, `FieldError`, `FieldDescription` resmi. Cara pakainya tidak berubah |

Tombol "Tandai sudah diperiksa" di detail barang tidak lagi kuning (warna status hanya untuk lencana dan peringatan, `00h` bagian 2).

### Tes lama yang diubah atau dihapus

- `tests/e2e/hp-kecil.spec.js`, describe "Tugas 87": sudut tombol 6px menjadi 4px (tombol resmi `rounded-md`).
- `tests/e2e/keyboard-dan-sentuh.spec.js`: tes "ukuran sentuh minimal 44px di HP, ukuran biasa di tablet" diganti "menu bawah: setiap tujuan paling sedikit 48px" (bagian 44px dihapus; menu bawah masih ada sampai tugas 97). Ukuran resmi diuji di `shadcn-resmi.spec.js`.

## Yang dibuat

- `resources/js/components/status-alert.tsx`
- `resources/js/components/status-badge.tsx`

## Yang diubah

- `resources/js/components/bulk-transactions-form.tsx`
- `resources/js/components/field.tsx`
- `resources/js/components/flash-messages.tsx`
- `resources/js/components/outstanding-warning.tsx`
- `resources/js/components/payment-badge.tsx`
- `resources/js/components/product-status-badge.tsx`
- `resources/js/components/transaction-form.tsx`
- `resources/js/pages/auth/login.tsx`
- `resources/js/pages/customers/show.tsx`
- `resources/js/pages/dashboard.tsx`
- `resources/js/pages/products/bulk-price-log.tsx`
- `resources/js/pages/products/bulk-price-logs.tsx`
- `resources/js/pages/products/bulk-price-preview.tsx`
- `resources/js/pages/products/bulk-price.tsx`
- `resources/js/pages/products/index.tsx`
- `resources/js/pages/products/show.tsx`
- `resources/js/pages/reports/daily.tsx`
- `resources/js/pages/transactions/show.tsx`
- `tests/e2e/hp-kecil.spec.js`
- `tests/e2e/keyboard-dan-sentuh.spec.js`
- `tests/e2e/shadcn-resmi.spec.js`

## Komponen resmi dari CLI

Jangan ditulis atau diubah dengan tangan (`00h` bagian 3).

- `resources/js/components/ui/alert-dialog.tsx` (ditimpa versi resmi)
- `resources/js/components/ui/alert.tsx` (ditimpa versi resmi)
- `resources/js/components/ui/badge.tsx` (ditimpa versi resmi)
- `resources/js/components/ui/button.tsx` (ditimpa versi resmi)
- `resources/js/components/ui/card.tsx` (ditimpa versi resmi)
- `resources/js/components/ui/checkbox.tsx` (ditimpa versi resmi)
- `resources/js/components/ui/command.tsx` (ditimpa versi resmi)
- `resources/js/components/ui/dialog.tsx` (baru)
- `resources/js/components/ui/field.tsx` (baru)
- `resources/js/components/ui/input.tsx` (ditimpa versi resmi)
- `resources/js/components/ui/label.tsx` (ditimpa versi resmi)
- `resources/js/components/ui/native-select.tsx` (ditimpa versi resmi)
- `resources/js/components/ui/separator.tsx` (ditimpa versi resmi)
- `resources/js/components/ui/sheet.tsx` (ditimpa versi resmi)
- `resources/js/components/ui/switch.tsx` (baru)
- `resources/js/components/ui/table.tsx` (ditimpa versi resmi)
- `resources/js/components/ui/textarea.tsx` (ditimpa versi resmi)

## Langkah

### 1. Pasang komponen resmi

```bash
npx shadcn@4.24.1 add alert alert-dialog badge button card checkbox command input label native-select separator sheet table textarea field switch --overwrite -y
node scripts/shadcn-perbaiki-cn.mjs
npm uninstall cn
```

CLI ikut membuat `components/ui/dialog.tsx` (dipakai Command). Periksa: `grep -rn 'from "cn"' resources/js` harus kosong.

### 2. Ubahan kode

Terapkan berurutan, file demi file (`00h` bagian 8).

#### `resources/js/components/bulk-transactions-form.tsx`

Ganti (1 dari 2):

```tsx
import { ClearDefaultInput, ProductResults } from '@/components/transaction-form';
import { askConfirm } from '@/components/confirm-dialog';
import { RupiahInput } from '@/components/rupiah-input';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Command, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
```

menjadi:

```tsx
import { ClearDefaultInput, ProductResults } from '@/components/transaction-form';
import { askConfirm } from '@/components/confirm-dialog';
import { RupiahInput } from '@/components/rupiah-input';
import { StatusAlert } from '@/components/status-alert';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Command, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
```

Ganti (2 dari 2):

```tsx
            </Card>

            {draft !== null && (
                <Alert className="mb-3 flex flex-wrap items-center justify-between gap-2" data-draft-info>
                    <span>Draf tersimpan {draft.saved_at}. Buka halaman ini lagi kapan saja untuk melanjutkan.</span>
                    <Button type="button" variant="outline" size="sm" className="text-destructive" onClick={throwDraft}>
                        Buang draf
                    </Button>
                </Alert>
            )}
            {saved.length > 0 && (
                <Alert variant="success" className="mb-3">
                    {saved.length} transaksi tersimpan:{' '}
                    {saved.map((t, i) => (
                        <span key={t.id}>
                            <a href={`/transactions/${t.id}`} className="underline">
                                {t.number}
                            </a>
                            {i < saved.length - 1 ? ', ' : ''}
                        </span>
                    ))}
                </Alert>
            )}
            {tableError && (
                <Alert variant="destructive" className="mb-3">
                    {tableError}
                </Alert>
            )}
```

menjadi:

```tsx
            </Card>

            {draft !== null && (
                <Alert className="mb-3" data-draft-info>
                    <AlertDescription>
                        <p>Draf tersimpan {draft.saved_at}. Buka halaman ini lagi kapan saja untuk melanjutkan.</p>
                        <Button type="button" variant="outline" size="sm" onClick={throwDraft}>
                            Buang draf
                        </Button>
                    </AlertDescription>
                </Alert>
            )}
            {saved.length > 0 && (
                <StatusAlert variant="success" className="mb-3">
                    <AlertDescription>
                        <p>
                            {saved.length} transaksi tersimpan:{' '}
                            {saved.map((t, i) => (
                                <span key={t.id}>
                                    <a href={`/transactions/${t.id}`} className="underline">
                                        {t.number}
                                    </a>
                                    {i < saved.length - 1 ? ', ' : ''}
                                </span>
                            ))}
                        </p>
                    </AlertDescription>
                </StatusAlert>
            )}
            {tableError && (
                <Alert variant="destructive" className="mb-3">
                    <AlertDescription>{tableError}</AlertDescription>
                </Alert>
            )}
```

#### `resources/js/components/field.tsx`

Ganti (1 dari 2):

```tsx
import type { ReactNode } from 'react';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

// Satu isian form: label, kolom (children), pesan galat, dan teks bantuan (tugas 43).
// id kolom wajib sama dengan htmlFor agar getByLabel() di tes e2e menemukannya.
export function Field({
    id,
```

menjadi:

```tsx
import type { ReactNode } from 'react';
import { FieldDescription, FieldError, FieldLabel, Field as FieldRoot } from '@/components/ui/field';

// Satu isian form: label, kolom (children), pesan galat, dan teks bantuan (tugas 43).
// Sejak tugas 96 disusun dari komponen resmi shadcn: Field, FieldLabel, FieldError, FieldDescription.
// id kolom wajib sama dengan htmlFor agar getByLabel() di tes e2e menemukannya.
export function Field({
    id,
```

Ganti (2 dari 2):

```tsx
    children: ReactNode;
}) {
    return (
        <div className={cn('grid gap-1.5', className)}>
            <Label htmlFor={id}>{label}</Label>
            {children}
            {error ? (
                <p className="text-sm text-destructive">{error}</p>
            ) : hint ? (
                <p className="text-sm text-muted-foreground">{hint}</p>
            ) : null}
        </div>
    );
}
```

menjadi:

```tsx
    children: ReactNode;
}) {
    return (
        <FieldRoot className={className} data-invalid={error ? true : undefined}>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            {children}
            {error ? <FieldError>{error}</FieldError> : hint ? <FieldDescription>{hint}</FieldDescription> : null}
        </FieldRoot>
    );
}
```

#### `resources/js/components/flash-messages.tsx`

Ganti (1 dari 2):

```tsx
import { usePage } from '@inertiajs/react';
import { Alert } from '@/components/ui/alert';
import type { SharedProps } from '@/types';

// Pesan sukses dan galat dari session('success') dan session('error') (tugas 43).
```

menjadi:

```tsx
import { usePage } from '@inertiajs/react';
import { StatusAlert } from '@/components/status-alert';
import { Alert, AlertDescription } from '@/components/ui/alert';
import type { SharedProps } from '@/types';

// Pesan sukses dan galat dari session('success') dan session('error') (tugas 43).
```

Ganti (2 dari 2):

```tsx
    return (
        <>
            {flash.success && (
                <Alert variant="success" className="mb-3">
                    {flash.success}
                </Alert>
            )}
            {flash.error && (
                <Alert variant="destructive" className="mb-3">
                    {flash.error}
                </Alert>
            )}
        </>
```

menjadi:

```tsx
    return (
        <>
            {flash.success && (
                <StatusAlert variant="success" className="mb-3">
                    <AlertDescription>{flash.success}</AlertDescription>
                </StatusAlert>
            )}
            {flash.error && (
                <Alert variant="destructive" className="mb-3">
                    <AlertDescription>{flash.error}</AlertDescription>
                </Alert>
            )}
        </>
```

#### `resources/js/components/outstanding-warning.tsx`

Ganti seluruh isi file dengan:

```tsx
import { Link } from '@inertiajs/react';
import { PaymentBadge } from '@/components/payment-badge';
import { StatusAlert } from '@/components/status-alert';
import { AlertDescription, AlertTitle } from '@/components/ui/alert';
import { rupiah } from '@/lib/format';
import type { Outstanding } from '@/types';

// Peringatan transaksi belum lunas dari semua tanggal (tugas 36, padanan reports/_outstanding.blade.php).
// Sejak tugas 96: Alert resmi (lewat StatusAlert kuning) dengan AlertTitle dan AlertDescription.
export function OutstandingWarning({ outstanding }: { outstanding: Outstanding }) {
    if (outstanding.count === 0) {
        return null;
    }

    return (
        <StatusAlert variant="warning" className="mb-3" data-outstanding>
            <AlertTitle>{outstanding.count} transaksi belum lunas</AlertTitle>
            <AlertDescription>
                <p>
                    Total piutang semua tanggal: <strong>{rupiah(outstanding.total)}</strong>
                </p>
                <ul className="w-full">
                    {outstanding.transactions.map((transaction) => (
                        <li
                            key={transaction.id}
                            className="flex items-start justify-between gap-2 border-t border-warning/40 py-1"
                        >
                            <Link href={`/transactions/${transaction.id}`} className="min-w-0 wrap-anywhere">
                                {transaction.date} · {transaction.number}
                                <span className="block">{transaction.customer_name ?? 'Pembeli umum'}</span>
                            </Link>
                            <span className="flex shrink-0 flex-col items-end gap-1 text-right whitespace-nowrap">
                                <PaymentBadge
                                    status={transaction.payment_status}
                                    label={transaction.payment_status_label}
                                />
                                <span className="font-semibold">Kurang {rupiah(transaction.remaining)}</span>
                            </span>
                        </li>
                    ))}
                </ul>
                {outstanding.count > outstanding.transactions.length && (
                    <p className="w-full border-t border-warning/40 pt-1">
                        Menampilkan {outstanding.transactions.length} terlama. Lihat semua:{' '}
                        <Link href="/transactions?status=confirmed&payment_status=unpaid" className="underline">
                            Belum bayar
                        </Link>
                        {' · '}
                        <Link href="/transactions?status=confirmed&payment_status=partial" className="underline">
                            Sebagian
                        </Link>
                    </p>
                )}
            </AlertDescription>
        </StatusAlert>
    );
}
```

#### `resources/js/components/payment-badge.tsx`

Ganti seluruh isi file dengan:

```tsx
import { StatusBadge } from '@/components/status-badge';

// Lencana status bayar (padanan transactions/_payment_badge.blade.php). Sejak tugas 96 memakai StatusBadge (Badge resmi + warna status).
export function PaymentBadge({ status, label }: { status: 'paid' | 'partial' | 'unpaid'; label: string }) {
    const variant = status === 'paid' ? 'success' : status === 'partial' ? 'warning' : 'destructive';

    return <StatusBadge variant={variant}>{label}</StatusBadge>;
}
```

#### `resources/js/components/product-status-badge.tsx`

Ganti seluruh isi file dengan:

```tsx
import { StatusBadge } from '@/components/status-badge';

// Lencana status barang (padanan products/_badge.blade.php). Sejak tugas 96 memakai StatusBadge (Badge resmi + warna status).
export function ProductStatusBadge({ status, label }: { status: string; label: string }) {
    const variant = status === 'active' ? 'success' : status === 'needs_review' ? 'warning' : 'secondary';

    return <StatusBadge variant={variant}>{label}</StatusBadge>;
}
```

#### `resources/js/components/status-alert.tsx` (file baru)

Isi lengkap:

```tsx
import type { ComponentProps } from 'react';
import { Alert } from '@/components/ui/alert';
import { cn } from '@/lib/utils';

// Extend Alert resmi shadcn (tugas 96). Alert resmi hanya punya default dan destructive, jadi dua varian status
// ditambahkan di sini dari variabel --success dan --warning (00h bagian 2). Varian lain diteruskan apa adanya.
// Isi tetap memakai AlertTitle dan AlertDescription resmi. File components/ui/alert.tsx tidak diubah.
export type StatusAlertVariant = ComponentProps<typeof Alert>['variant'] | 'success' | 'warning';

const extra = {
    success: 'border-success/40 bg-success/10',
    warning: 'border-warning/60 bg-warning/15',
};

export function StatusAlert({
    variant,
    className,
    ...props
}: Omit<ComponentProps<typeof Alert>, 'variant'> & { variant?: StatusAlertVariant }) {
    if (variant === 'success' || variant === 'warning') {
        return <Alert data-status={variant} className={cn(extra[variant], className)} {...props} />;
    }

    return <Alert variant={variant} className={className} {...props} />;
}
```

#### `resources/js/components/status-badge.tsx` (file baru)

Isi lengkap:

```tsx
import type { ComponentProps } from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

// Extend Badge resmi shadcn (tugas 96). Badge resmi tidak punya warna hijau dan kuning, jadi dua varian status
// ditambahkan di sini dari variabel --success dan --warning (00h bagian 2). Varian lain diteruskan apa adanya.
// File components/ui/badge.tsx tidak diubah.
export type StatusBadgeVariant = ComponentProps<typeof Badge>['variant'] | 'success' | 'warning';

const extra = {
    success: 'bg-success text-white [a&]:hover:bg-success/90',
    warning: 'bg-warning text-black [a&]:hover:bg-warning/90',
};

export function StatusBadge({
    variant,
    className,
    ...props
}: Omit<ComponentProps<typeof Badge>, 'variant'> & { variant?: StatusBadgeVariant }) {
    if (variant === 'success' || variant === 'warning') {
        return <Badge data-status={variant} className={cn(extra[variant], className)} {...props} />;
    }

    return <Badge variant={variant} className={className} {...props} />;
}
```

#### `resources/js/components/transaction-form.tsx`

Ganti (1 dari 5):

```tsx
import { useEffect, useRef, useState, type ComponentProps, type FormEvent } from 'react';
import { Field } from '@/components/field';
import { RupiahInput } from '@/components/rupiah-input';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Command, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
```

menjadi:

```tsx
import { useEffect, useRef, useState, type ComponentProps, type FormEvent } from 'react';
import { Field } from '@/components/field';
import { RupiahInput } from '@/components/rupiah-input';
import { StatusAlert } from '@/components/status-alert';
import { StatusBadge } from '@/components/status-badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Command, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
```

Ganti (2 dari 5):

```tsx
            <div className="order-1 md:order-none md:col-span-2">
                {alert && (
                    <Alert variant="destructive" className="mb-3">
                        {alert}
                    </Alert>
                )}
            </div>
```

menjadi:

```tsx
            <div className="order-1 md:order-none md:col-span-2">
                {alert && (
                    <Alert variant="destructive" className="mb-3">
                        <AlertDescription>{alert}</AlertDescription>
                    </Alert>
                )}
            </div>
```

Ganti (3 dari 5):

```tsx
                                        ) : (
                                            <>
                                                <div className="flex items-center justify-between">
                                                    <Badge variant="warning">Barang baru</Badge>
                                                    <Button
                                                        type="button"
                                                        variant="outline"
```

menjadi:

```tsx
                                        ) : (
                                            <>
                                                <div className="flex items-center justify-between">
                                                    <StatusBadge variant="warning">Barang baru</StatusBadge>
                                                    <Button
                                                        type="button"
                                                        variant="outline"
```

Ganti (4 dari 5):

```tsx
                                                    </Field>
                                                </div>
                                                {rowResults.length > 0 && (
                                                    <Alert variant="warning">
                                                        <strong>Barang yang mirip:</strong>
                                                        <ProductResults
                                                            results={rowResults}
                                                            onPick={(product) => pickProduct(row, product)}
                                                        />
                                                    </Alert>
                                                )}
                                            </>
                                        )}
```

menjadi:

```tsx
                                                    </Field>
                                                </div>
                                                {rowResults.length > 0 && (
                                                    <StatusAlert variant="warning">
                                                        <AlertTitle>Barang yang mirip:</AlertTitle>
                                                        <AlertDescription>
                                                            <ProductResults
                                                                results={rowResults}
                                                                onPick={(product) => pickProduct(row, product)}
                                                            />
                                                        </AlertDescription>
                                                    </StatusAlert>
                                                )}
                                            </>
                                        )}
```

Ganti (5 dari 5):

```tsx
                                            <p className="text-sm text-destructive">{error('product_id')}</p>
                                        )}

                                        {/* HP: Jumlah dan Harga sejajar, Diskon di bawahnya (tugas 92). Tablet ke atas: tiga kolom. */}
                                        <div className="grid grid-cols-2 items-start gap-2 md:grid-cols-3">
                                            <Field
                                                id={`qty-${row.key}`}
                                                label="Jumlah"
```

menjadi:

```tsx
                                            <p className="text-sm text-destructive">{error('product_id')}</p>
                                        )}

                                        {/* HP: Jumlah dan Harga sejajar, Diskon di bawahnya (tugas 92). Tablet ke atas: tiga kolom.
                                            Sejak tugas 96 kolom Harga lebih lebar (2:3), karena isi Card resmi berjarak 24px. */}
                                        <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start gap-2 md:grid-cols-3">
                                            <Field
                                                id={`qty-${row.key}`}
                                                label="Jumlah"
```

#### `resources/js/pages/auth/login.tsx`

Ganti (1 dari 1):

```tsx
                            <Checkbox
                                id="remember"
                                checked={form.data.remember}
                                onChange={(e) => form.setData('remember', e.target.checked)}
                            />
                            <Label htmlFor="remember">Ingat saya</Label>
                        </div>
```

menjadi:

```tsx
                            <Checkbox
                                id="remember"
                                checked={form.data.remember}
                                onCheckedChange={(checked) => form.setData('remember', checked === true)}
                            />
                            <Label htmlFor="remember">Ingat saya</Label>
                        </div>
```

#### `resources/js/pages/customers/show.tsx`

Ganti (1 dari 2):

```tsx
import { askConfirm } from '@/components/confirm-dialog';
import { Field } from '@/components/field';
import { RupiahInput } from '@/components/rupiah-input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
```

menjadi:

```tsx
import { askConfirm } from '@/components/confirm-dialog';
import { Field } from '@/components/field';
import { RupiahInput } from '@/components/rupiah-input';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
```

Ganti (2 dari 2):

```tsx
                                            </TableCell>
                                            <TableCell data-label="Total">{rupiah(transaction.total)}</TableCell>
                                            <TableCell data-label="Status">
                                                <Badge variant={statusVariant(transaction.status)}>
                                                    {transaction.status_label}
                                                </Badge>
                                            </TableCell>
                                        </TableRow>
                                    ))}
```

menjadi:

```tsx
                                            </TableCell>
                                            <TableCell data-label="Total">{rupiah(transaction.total)}</TableCell>
                                            <TableCell data-label="Status">
                                                <StatusBadge variant={statusVariant(transaction.status)}>
                                                    {transaction.status_label}
                                                </StatusBadge>
                                            </TableCell>
                                        </TableRow>
                                    ))}
```

#### `resources/js/pages/dashboard.tsx`

Ganti (1 dari 2):

```tsx
import { OutstandingWarning } from '@/components/outstanding-warning';
import { ReportSummary } from '@/components/report-summary';
import { TransactionList } from '@/components/transaction-list';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { DailyReport, Outstanding } from '@/types';
```

menjadi:

```tsx
import { OutstandingWarning } from '@/components/outstanding-warning';
import { ReportSummary } from '@/components/report-summary';
import { TransactionList } from '@/components/transaction-list';
import { StatusAlert } from '@/components/status-alert';
import { AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { DailyReport, Outstanding } from '@/types';
```

Ganti (2 dari 2):

```tsx
                    <OutstandingWarning outstanding={outstanding} />

                    {needsReviewCount > 0 && (
                        <Alert variant="warning" className="mb-3">
                            {needsReviewCount} barang perlu dirapikan.{' '}
                            <Link href="/products?status=needs_review" className="underline">
                                Lihat
                            </Link>
                        </Alert>
                    )}
                </div>
```

menjadi:

```tsx
                    <OutstandingWarning outstanding={outstanding} />

                    {needsReviewCount > 0 && (
                        <StatusAlert variant="warning" className="mb-3">
                            <AlertDescription>
                                <p>
                                    {needsReviewCount} barang perlu dirapikan.{' '}
                                    <Link href="/products?status=needs_review" className="underline">
                                        Lihat
                                    </Link>
                                </p>
                            </AlertDescription>
                        </StatusAlert>
                    )}
                </div>
```

#### `resources/js/pages/products/bulk-price-log.tsx`

Ganti (1 dari 2):

```tsx
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { askConfirm } from '@/components/confirm-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
```

menjadi:

```tsx
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { askConfirm } from '@/components/confirm-dialog';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
```

Ganti (2 dari 2):

```tsx
            <Head title={`Log ubah harga massal #${log.id}`} />
            <div className="mb-3 flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold">Log ubah harga massal #{log.id}</h1>
                <Badge variant={statusVariant(log.status)}>{log.status_label}</Badge>
            </div>

            <Card className="mb-3">
```

menjadi:

```tsx
            <Head title={`Log ubah harga massal #${log.id}`} />
            <div className="mb-3 flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold">Log ubah harga massal #{log.id}</h1>
                <StatusBadge variant={statusVariant(log.status)}>{log.status_label}</StatusBadge>
            </div>

            <Card className="mb-3">
```

#### `resources/js/pages/products/bulk-price-logs.tsx`

Ganti (1 dari 2):

```tsx
import AppLayout from '@/layouts/app-layout';
import { Pagination } from '@/components/pagination';
import { ResponsiveList, listRowClass } from '@/components/responsive-list';
import { Badge } from '@/components/ui/badge';
import { groupChange, statusVariant, type BulkPriceLog } from '@/lib/bulk-price-log';
import type { Paginated } from '@/types';
```

menjadi:

```tsx
import AppLayout from '@/layouts/app-layout';
import { Pagination } from '@/components/pagination';
import { ResponsiveList, listRowClass } from '@/components/responsive-list';
import { StatusBadge } from '@/components/status-badge';
import { groupChange, statusVariant, type BulkPriceLog } from '@/lib/bulk-price-log';
import type { Paginated } from '@/types';
```

Ganti (2 dari 2):

```tsx
                                <div className="flex justify-between xl:contents">
                                    <span className="font-semibold xl:col-start-1 xl:row-start-1">#{log.id}</span>
                                    <span className="xl:col-start-6 xl:row-start-1">
                                        <Badge variant={statusVariant(log.status)}>{log.status_label}</Badge>
                                    </span>
                                </div>
                                <div className="text-sm text-muted-foreground xl:contents">
```

menjadi:

```tsx
                                <div className="flex justify-between xl:contents">
                                    <span className="font-semibold xl:col-start-1 xl:row-start-1">#{log.id}</span>
                                    <span className="xl:col-start-6 xl:row-start-1">
                                        <StatusBadge variant={statusVariant(log.status)}>
                                            {log.status_label}
                                        </StatusBadge>
                                    </span>
                                </div>
                                <div className="text-sm text-muted-foreground xl:contents">
```

#### `resources/js/pages/products/bulk-price-preview.tsx`

Ganti (1 dari 2):

```tsx
import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { rupiah } from '@/lib/format';
```

menjadi:

```tsx
import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { rupiah } from '@/lib/format';
```

Ganti (2 dari 2):

```tsx
            <Head title="Pratinjau perubahan harga" />
            <h1 className="mb-3 text-2xl font-semibold">Pratinjau perubahan harga</h1>

            <Alert className="mb-3">Berlaku mulai {effectiveFrom}.</Alert>

            {groups.map((group) => (
                <section key={group.number} className="mb-3" data-preview-group={group.number}>
```

menjadi:

```tsx
            <Head title="Pratinjau perubahan harga" />
            <h1 className="mb-3 text-2xl font-semibold">Pratinjau perubahan harga</h1>

            <Alert className="mb-3">
                <AlertDescription>Berlaku mulai {effectiveFrom}.</AlertDescription>
            </Alert>

            {groups.map((group) => (
                <section key={group.number} className="mb-3" data-preview-group={group.number}>
```

#### `resources/js/pages/products/bulk-price.tsx`

Ganti (1 dari 8):

```tsx
import AppLayout from '@/layouts/app-layout';
import { Field } from '@/components/field';
import { RupiahInput } from '@/components/rupiah-input';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
```

menjadi:

```tsx
import AppLayout from '@/layouts/app-layout';
import { Field } from '@/components/field';
import { RupiahInput } from '@/components/rupiah-input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
```

Ganti (2 dari 8):

```tsx
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { rupiah } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { SharedProps } from '@/types';
```

menjadi:

```tsx
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import { rupiah } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { SharedProps } from '@/types';
```

Ganti (3 dari 8):

```tsx
                </div>
                {error('product_ids') && (
                    <Alert variant="destructive" className="mb-3">
                        {error('product_ids')}
                    </Alert>
                )}
```

menjadi:

```tsx
                </div>
                {error('product_ids') && (
                    <Alert variant="destructive" className="mb-3">
                        <AlertDescription>{error('product_ids')}</AlertDescription>
                    </Alert>
                )}
```

Ganti (4 dari 8):

```tsx
                            <div className="flex items-center gap-2">
                                <Checkbox
                                    id={id('check-all')}
                                    checked={allVisibleChecked}
                                    ref={(el) => {
                                        if (el) el.indeterminate = checkedVisible > 0 && !allVisibleChecked;
                                    }}
                                    onChange={toggleVisible}
                                />
                                <Label htmlFor={id('check-all')} className="font-semibold">
                                    Pilih semua ({selectableIds.length})
```

menjadi:

```tsx
                            <div className="flex items-center gap-2">
                                <Checkbox
                                    id={id('check-all')}
                                    checked={allVisibleChecked ? true : checkedVisible > 0 ? 'indeterminate' : false}
                                    onCheckedChange={toggleVisible}
                                />
                                <Label htmlFor={id('check-all')} className="font-semibold">
                                    Pilih semua ({selectableIds.length})
```

Ganti (5 dari 8):

```tsx
                            <Badge data-selected-count>{selected.size} barang dipilih</Badge>
                        </div>
                        <div className="mb-2 flex items-center gap-2">
                            <Checkbox
                                id={id('only-selected')}
                                role="switch"
                                checked={onlySelected}
                                onChange={(e) => setOnlySelected(e.target.checked)}
                            />
                            <Label htmlFor={id('only-selected')}>Tampilkan hanya yang dipilih</Label>
                        </div>
                        <div className="max-h-[60vh] divide-y overflow-y-auto rounded-md border">
```

menjadi:

```tsx
                            <Badge data-selected-count>{selected.size} barang dipilih</Badge>
                        </div>
                        <div className="mb-2 flex items-center gap-2">
                            <Switch id={id('only-selected')} checked={onlySelected} onCheckedChange={setOnlySelected} />
                            <Label htmlFor={id('only-selected')}>Tampilkan hanya yang dipilih</Label>
                        </div>
                        <div className="max-h-[60vh] divide-y overflow-y-auto rounded-md border">
```

Ganti (6 dari 8):

```tsx
                                            value={product.id}
                                            checked={selected.has(product.id)}
                                            disabled={other !== null}
                                            onChange={() => toggle(product.id)}
                                        />
                                        <span className="min-w-0 flex-1 wrap-anywhere">
                                            <span className="font-semibold">{product.name}</span>{' '}
```

menjadi:

```tsx
                                            value={product.id}
                                            checked={selected.has(product.id)}
                                            disabled={other !== null}
                                            onCheckedChange={() => toggle(product.id)}
                                        />
                                        <span className="min-w-0 flex-1 wrap-anywhere">
                                            <span className="font-semibold">{product.name}</span>{' '}
```

Ganti (7 dari 8):

```tsx

            {pageErrors.length > 0 && (
                <Alert variant="destructive" className="mb-3">
                    {pageErrors.map((message) => (
                        <div key={message}>{message}</div>
                    ))}
                </Alert>
            )}
```

menjadi:

```tsx

            {pageErrors.length > 0 && (
                <Alert variant="destructive" className="mb-3">
                    <AlertDescription>
                        {pageErrors.map((message) => (
                            <p key={message}>{message}</p>
                        ))}
                    </AlertDescription>
                </Alert>
            )}
```

Ganti (8 dari 8):

```tsx
                                <Checkbox
                                    id="include_customer_prices"
                                    checked={form.data.include_customer_prices}
                                    onChange={(e) => form.setData('include_customer_prices', e.target.checked)}
                                />
                                <Label htmlFor="include_customer_prices">Ubah juga harga pelanggan</Label>
                            </div>
```

menjadi:

```tsx
                                <Checkbox
                                    id="include_customer_prices"
                                    checked={form.data.include_customer_prices}
                                    onCheckedChange={(checked) =>
                                        form.setData('include_customer_prices', checked === true)
                                    }
                                />
                                <Label htmlFor="include_customer_prices">Ubah juga harga pelanggan</Label>
                            </div>
```

#### `resources/js/pages/products/index.tsx`

Ganti (1 dari 5):

```tsx
import { ResponsiveList, listRowClass } from '@/components/responsive-list';
import { RupiahInput } from '@/components/rupiah-input';
import { TagList } from '@/components/tag-list';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
```

menjadi:

```tsx
import { ResponsiveList, listRowClass } from '@/components/responsive-list';
import { RupiahInput } from '@/components/rupiah-input';
import { TagList } from '@/components/tag-list';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
```

Ganti (2 dari 5):

```tsx
                                        </span>
                                    </div>
                                    {bulkError && (
                                        <Alert variant="destructive" className="py-2">
                                            {bulkError}
                                        </Alert>
                                    )}
                                    <div className="flex items-center gap-2">
```

menjadi:

```tsx
                                        </span>
                                    </div>
                                    {bulkError && (
                                        <Alert variant="destructive">
                                            <AlertDescription>{bulkError}</AlertDescription>
                                        </Alert>
                                    )}
                                    <div className="flex items-center gap-2">
```

Ganti (3 dari 5):

```tsx
                                            id="bulk-check-page"
                                            checked={allPageChecked}
                                            disabled={filtered}
                                            onChange={togglePage}
                                        />
                                        <Label htmlFor="bulk-check-page">Pilih semua di halaman ini</Label>
                                    </div>
```

menjadi:

```tsx
                                            id="bulk-check-page"
                                            checked={allPageChecked}
                                            disabled={filtered}
                                            onCheckedChange={togglePage}
                                        />
                                        <Label htmlFor="bulk-check-page">Pilih semua di halaman ini</Label>
                                    </div>
```

Ganti (4 dari 5):

```tsx
                                        <Checkbox
                                            id="bulk-scope-filtered"
                                            checked={filtered}
                                            onChange={(e) =>
                                                form.setData('scope', e.target.checked ? 'filtered' : 'selected')
                                            }
                                        />
                                        <Label htmlFor="bulk-scope-filtered">
```

menjadi:

```tsx
                                        <Checkbox
                                            id="bulk-scope-filtered"
                                            checked={filtered}
                                            onCheckedChange={(checked) =>
                                                form.setData('scope', checked === true ? 'filtered' : 'selected')
                                            }
                                        />
                                        <Label htmlFor="bulk-scope-filtered">
```

Ganti (5 dari 5):

```tsx
                                        className="mt-1 xl:mt-0"
                                        checked={filtered || form.data.product_ids.includes(product.id)}
                                        disabled={filtered}
                                        onChange={() => toggleProduct(product.id)}
                                        aria-label={`Pilih ${product.name}`}
                                    />
                                    <Link
```

menjadi:

```tsx
                                        className="mt-1 xl:mt-0"
                                        checked={filtered || form.data.product_ids.includes(product.id)}
                                        disabled={filtered}
                                        onCheckedChange={() => toggleProduct(product.id)}
                                        aria-label={`Pilih ${product.name}`}
                                    />
                                    <Link
```

#### `resources/js/pages/products/show.tsx`

Ganti (1 dari 1):

```tsx
                            {product.status === 'needs_review' && (
                                <Button
                                    type="button"
                                    className="mt-3 w-full bg-warning text-black hover:bg-warning/90"
                                    onClick={() =>
                                        router.post(
                                            `/products/${product.id}/mark-reviewed`,
```

menjadi:

```tsx
                            {product.status === 'needs_review' && (
                                <Button
                                    type="button"
                                    className="mt-3 w-full"
                                    onClick={() =>
                                        router.post(
                                            `/products/${product.id}/mark-reviewed`,
```

#### `resources/js/pages/reports/daily.tsx`

Ganti (1 dari 3):

```tsx
import { OutstandingWarning } from '@/components/outstanding-warning';
import { ReportSummary } from '@/components/report-summary';
import { TransactionList } from '@/components/transaction-list';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
```

menjadi:

```tsx
import { OutstandingWarning } from '@/components/outstanding-warning';
import { ReportSummary } from '@/components/report-summary';
import { TransactionList } from '@/components/transaction-list';
import { StatusAlert } from '@/components/status-alert';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
```

Ganti (2 dari 3):

```tsx
            </div>
            {errors.date && (
                <Alert variant="destructive" className="mb-3">
                    {errors.date}
                </Alert>
            )}
```

menjadi:

```tsx
            </div>
            {errors.date && (
                <Alert variant="destructive" className="mb-3">
                    <AlertDescription>{errors.date}</AlertDescription>
                </Alert>
            )}
```

Ganti (3 dari 3):

```tsx
                    <OutstandingWarning outstanding={outstanding} />

                    {report.new_products_count > 0 && (
                        <Alert variant="warning" className="mb-3">
                            {report.new_products_count} barang baru perlu dirapikan.{' '}
                            <Link href="/products?status=needs_review" className="underline">
                                Lihat
                            </Link>
                        </Alert>
                    )}

                    {/* Barang terlaris dipisah per jenis penjualan (tugas 37). Bertumpuk, juga di kolom kanan tablet dan laptop. */}
```

menjadi:

```tsx
                    <OutstandingWarning outstanding={outstanding} />

                    {report.new_products_count > 0 && (
                        <StatusAlert variant="warning" className="mb-3">
                            <AlertDescription>
                                <p>
                                    {report.new_products_count} barang baru perlu dirapikan.{' '}
                                    <Link href="/products?status=needs_review" className="underline">
                                        Lihat
                                    </Link>
                                </p>
                            </AlertDescription>
                        </StatusAlert>
                    )}

                    {/* Barang terlaris dipisah per jenis penjualan (tugas 37). Bertumpuk, juga di kolom kanan tablet dan laptop. */}
```

#### `resources/js/pages/transactions/show.tsx`

Ganti (1 dari 3):

```tsx
import { Field } from '@/components/field';
import { PaymentBadge } from '@/components/payment-badge';
import { RupiahInput } from '@/components/rupiah-input';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
```

menjadi:

```tsx
import { Field } from '@/components/field';
import { PaymentBadge } from '@/components/payment-badge';
import { RupiahInput } from '@/components/rupiah-input';
import { StatusBadge } from '@/components/status-badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
```

Ganti (2 dari 3):

```tsx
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
                <Alert className="mb-3">
                    Diarsipkan pada {transaction.archived_at}. Transaksi ini tidak tampil di daftar transaksi.
                </Alert>
            )}
            {errorMessages.length > 0 && (
                <Alert variant="destructive" className="mb-3">
                    {errorMessages.map((message) => (
                        <div key={message}>{message}</div>
                    ))}
                </Alert>
            )}
```

menjadi:

```tsx
            <h1 className="mb-3 text-2xl font-semibold">{transaction.number}</h1>

            {draft && (
                <Alert className="mb-3">
                    <AlertDescription>
                        Ini draf. Draf belum masuk laporan sampai disimpan sebagai transaksi.
                    </AlertDescription>
                </Alert>
            )}
            {cancelled && (
                <Alert variant="destructive" className="mb-3">
                    <AlertDescription>
                        Dibatalkan pada {transaction.cancelled_at}
                        {transaction.cancel_reason ? `: ${transaction.cancel_reason}` : ''}
                    </AlertDescription>
                </Alert>
            )}
            {transaction.archived && (
                <Alert className="mb-3">
                    <AlertDescription>
                        Diarsipkan pada {transaction.archived_at}. Transaksi ini tidak tampil di daftar transaksi.
                    </AlertDescription>
                </Alert>
            )}
            {errorMessages.length > 0 && (
                <Alert variant="destructive" className="mb-3">
                    <AlertDescription>
                        {errorMessages.map((message) => (
                            <p key={message}>{message}</p>
                        ))}
                    </AlertDescription>
                </Alert>
            )}
```

Ganti (3 dari 3):

```tsx
                                    {quantity(item.quantity)} {item.unit} × {rupiah(item.unit_price)}
                                </div>
                                {item.list_price === null ? (
                                    <Badge variant="warning">Barang baru</Badge>
                                ) : item.customer_price !== null ? (
                                    <small className="text-muted-foreground">
                                        Harga pelanggan: {rupiah(item.customer_price)} · Harga umum:{' '}
```

menjadi:

```tsx
                                    {quantity(item.quantity)} {item.unit} × {rupiah(item.unit_price)}
                                </div>
                                {item.list_price === null ? (
                                    <StatusBadge variant="warning">Barang baru</StatusBadge>
                                ) : item.customer_price !== null ? (
                                    <small className="text-muted-foreground">
                                        Harga pelanggan: {rupiah(item.customer_price)} · Harga umum:{' '}
```

#### `tests/e2e/hp-kecil.spec.js`

Ganti (1 dari 3):

```js
        expect(sameColor(await rgbOf(page.locator('body')), [255, 255, 255])).toBe(true);
        await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#ffffff');
        const button = page.getByRole('main').getByRole('link', { name: 'Transaksi baru', exact: true });
        expect(await radius(button)).toBe(6);
        expect(await radius(page.locator('[data-slot="card"]').first())).toBe(10);
    });
```

menjadi:

```js
        expect(sameColor(await rgbOf(page.locator('body')), [255, 255, 255])).toBe(true);
        await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#ffffff');
        const button = page.getByRole('main').getByRole('link', { name: 'Transaksi baru', exact: true });
        // Sejak tugas 96 tombol resmi shadcn: rounded-md (4px).
        expect(await radius(button)).toBe(4);
        expect(await radius(page.locator('[data-slot="card"]').first())).toBe(10);
    });
```

Ganti (2 dari 3):

```js
            await page.goto('/transactions');
            await expect(page.locator('html')).toHaveAttribute('data-platform', 'ios');
            const button = page.getByRole('main').getByRole('link', { name: 'Transaksi baru', exact: true });
            expect(await radius(button)).toBe(6);
            expect(await css(page.locator('main h1'), 'font-size')).toBe('24px');
            expect(sameColor(await rgbOf(page.locator('body')), [255, 255, 255])).toBe(true);
            await page.goto('/products/create');
```

menjadi:

```js
            await page.goto('/transactions');
            await expect(page.locator('html')).toHaveAttribute('data-platform', 'ios');
            const button = page.getByRole('main').getByRole('link', { name: 'Transaksi baru', exact: true });
            // Sejak tugas 96 tombol resmi shadcn: rounded-md (4px).
            expect(await radius(button)).toBe(4);
            expect(await css(page.locator('main h1'), 'font-size')).toBe('24px');
            expect(sameColor(await rgbOf(page.locator('body')), [255, 255, 255])).toBe(true);
            await page.goto('/products/create');
```

Ganti (3 dari 3):

```js
        test('sudut tombol 6px', async ({ page }) => {
            await page.goto('/transactions');
            const button = page.getByRole('main').getByRole('link', { name: 'Transaksi baru', exact: true });
            expect(await radius(button)).toBe(6);
        });
    });
});
```

menjadi:

```js
        test('sudut tombol 6px', async ({ page }) => {
            await page.goto('/transactions');
            const button = page.getByRole('main').getByRole('link', { name: 'Transaksi baru', exact: true });
            // Sejak tugas 96 tombol resmi shadcn: rounded-md (4px).
            expect(await radius(button)).toBe(4);
        });
    });
});
```

#### `tests/e2e/keyboard-dan-sentuh.spec.js`

Ganti (1 dari 2):

```js
    await page.setViewportSize(size);
});

test('ukuran sentuh minimal 44px di HP, ukuran biasa di tablet', async ({ page }) => {
    const height = async (locator) => Math.round((await locator.boundingBox()).height);

    await page.goto('/products/create');
    expect(await height(page.getByLabel('Nama'))).toBeGreaterThanOrEqual(44);
    expect(await height(page.getByLabel('Satuan'))).toBeGreaterThanOrEqual(44);
    expect(await height(page.getByRole('button', { name: 'Simpan', exact: true }))).toBeGreaterThanOrEqual(44);

    await page.goto('/transactions');
    // Tombol kecil (size sm) di judul halaman.
    expect(await height(page.getByRole('link', { name: 'Input terlewat' }))).toBeGreaterThanOrEqual(44);
    // Menu bawah: setiap tujuan paling sedikit 48px tinggi dan lebar (Material 3).
    for (const label of ['Beranda', 'Transaksi', 'Barang', 'Pelanggan']) {
        const box = await page
```

menjadi:

```js
    await page.setViewportSize(size);
});

test('menu bawah: setiap tujuan paling sedikit 48px', async ({ page }) => {
    // Sejak tugas 96 tinggi kolom dan tombol mengikuti shadcn resmi (lihat shadcn-resmi.spec.js), bukan 44px.
    await page.goto('/transactions');
    // Menu bawah: setiap tujuan paling sedikit 48px tinggi dan lebar (Material 3).
    for (const label of ['Beranda', 'Transaksi', 'Barang', 'Pelanggan']) {
        const box = await page
```

Ganti (2 dari 2):

```js
        expect(box.height).toBeGreaterThanOrEqual(48);
        expect(box.width).toBeGreaterThanOrEqual(48);
    }

    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto('/products/create');
    expect(await height(page.getByLabel('Nama'))).toBe(36);
});
```

menjadi:

```js
        expect(box.height).toBeGreaterThanOrEqual(48);
        expect(box.width).toBeGreaterThanOrEqual(48);
    }
});
```

#### `tests/e2e/shadcn-resmi.spec.js`

Ganti (1 dari 1):

```js
        expect(loaded).toBe(true);
    });
});
```

menjadi:

```js
        expect(loaded).toBe(true);
    });
});

test.describe('Tugas 96: komponen resmi dipasang ulang', () => {
    const height = async (locator) => Math.round((await locator.boundingBox()).height);
    const radius = (locator) => locator.evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));

    test('tinggi dan sudut mengikuti shadcn resmi di HP dan tablet', async ({ page }) => {
        for (const width of [393, 1024]) {
            await page.setViewportSize({ width, height: 800 });
            await page.goto('/products/create');
            // Input, NativeSelect, dan Button ukuran default: h-9 (36px), sudut rounded-md (4px). Card: rounded-xl (10px).
            expect(await height(page.getByLabel('Nama'))).toBe(36);
            expect(await height(page.getByLabel('Satuan'))).toBe(36);
            const save = page.getByRole('button', { name: 'Simpan', exact: true });
            expect(await height(save)).toBe(36);
            expect(await radius(save)).toBe(4);
            expect(await radius(page.locator('[data-slot="card"]').first())).toBe(10);
            await expect(page.locator('[data-slot="field"]').first()).toBeVisible();
        }
    });

    test('lencana status hijau dan kuning dari StatusBadge, kotak centang Radix', async ({ page }) => {
        await page.goto('/products');
        const badge = page.locator('[data-slot="badge"][data-status]').first();
        await expect(badge).toBeVisible();
        await expect(page.getByRole('checkbox', { name: 'Pilih semua di halaman ini' })).toHaveAttribute(
            'data-slot',
            'checkbox',
        );
        await page.getByRole('checkbox', { name: 'Pilih semua di halaman ini' }).check();
        await expect(page.getByText(/^[1-9]\d* barang dipilih$/)).toBeVisible();
    });
});
```


### 3. Rapikan format

```bash
npx vp fmt resources/js/components/status-alert.tsx resources/js/components/status-badge.tsx resources/js/components/bulk-transactions-form.tsx resources/js/components/field.tsx resources/js/components/flash-messages.tsx resources/js/components/outstanding-warning.tsx resources/js/components/payment-badge.tsx resources/js/components/product-status-badge.tsx resources/js/components/transaction-form.tsx resources/js/pages/auth/login.tsx resources/js/pages/customers/show.tsx resources/js/pages/dashboard.tsx resources/js/pages/products/bulk-price-log.tsx resources/js/pages/products/bulk-price-logs.tsx resources/js/pages/products/bulk-price-preview.tsx resources/js/pages/products/bulk-price.tsx resources/js/pages/products/index.tsx resources/js/pages/products/show.tsx resources/js/pages/reports/daily.tsx resources/js/pages/transactions/show.tsx tests/e2e/hp-kecil.spec.js tests/e2e/keyboard-dan-sentuh.spec.js tests/e2e/shadcn-resmi.spec.js
```

## Pemeriksaan manual

Buka form tambah barang, daftar barang, detail transaksi, dan form transaksi di HP 320px dan laptop. Kolom dan tombol 36px, lencana Lunas hijau dan Sebagian kuning, kotak centang bisa dicentang, peringatan belum lunas kuning dengan judul tebal. Tidak ada teks Alert yang menempel ke kiri tanpa jarak.

## Kriteria selesai

- [ ] `grep -rn 'variant="success"\|variant="warning"' resources/js --include=*.tsx | grep -v "StatusBadge\|StatusAlert"` kosong.
- [ ] `grep -rn "indeterminate =" resources/js` kosong.
- [ ] `npm run check` tanpa galat, peringatan tidak lebih dari 12.
- [ ] `npm run typecheck` lulus.
- [ ] `npm run test:unit` lulus (82 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus (393 tes).
- [ ] `npm run test:e2e` lulus (109 tes termasuk `setup`).

## Jangan lakukan

- Jangan menambah varian ke `components/ui/badge.tsx` atau `alert.tsx`. Pakai `StatusBadge` dan `StatusAlert`.
- Jangan menambah kelas tinggi (`h-11`) atau sudut ke komponen resmi.
- Jangan mengganti NativeSelect dengan Select Radix: tes memakai `selectOption()`.
