# Tugas 102: Form Transaksi dan Input Transaksi Terlewat Memakai Komponen Resmi

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, `00f-aturan-tanpa-offline.md`, `00g-aturan-tema-dan-hp-kecil.md`, lalu `00h-aturan-shadcn-resmi.md`.
Prasyarat: tugas 01 sampai 101 selesai.

## Tujuan

| Bagian | Perubahan |
|---|---|
| Kartu Data transaksi, Pelanggan, Catatan | Judul di `CardHeader` + `CardTitle`, isi `flex flex-col` |
| Cari pelanggan | `InputGroup` dengan ikon `Search` |
| Pilihan harga (Hanya nota ini, Jadikan harga baru, Jadikan harga pelanggan) | `RadioGroup` + `RadioGroupItem` + `FieldLabel` di dalam `FieldSet`, galat di `FieldError` (dulu `input type="radio"` bawaan) |
| "Hapus baris" | `variant="outline"` tanpa warna merah |
| Input transaksi terlewat | "Status bayar bawaan" di `Field`, pilihan per baris `NativeSelect size="sm"` dengan `aria-invalid` (dulu kelas tinggi dan warna buatan sendiri) |

Urutan, panel simpan yang menempel, dan perilaku keyboard (tugas 67, 92) tidak berubah.

### Tes lama yang diubah atau dihapus

Tidak ada. Tes form transaksi baru ditambah di tugas 103.

## Yang dibuat

- Tidak ada

## Yang diubah

- `resources/js/components/bulk-transactions-form.tsx`
- `resources/js/components/transaction-form.tsx`

## Komponen resmi dari CLI

Jangan ditulis atau diubah dengan tangan (`00h` bagian 3).

- `resources/js/components/ui/radio-group.tsx` (baru)

## Langkah

### 1. Pasang komponen resmi

```bash
npx shadcn@4.24.1 add radio-group --overwrite -y
node scripts/shadcn-perbaiki-cn.mjs
npm uninstall cn
```

Periksa: `grep -rn 'from "cn"' resources/js` harus kosong.

### 2. Ubahan kode

Terapkan berurutan, file demi file (`00h` bagian 8).

#### `resources/js/components/bulk-transactions-form.tsx`

Ganti (1 dari 6):

```tsx
import { ClearDefaultInput, ProductResults } from '@/components/transaction-form';
import { askConfirm } from '@/components/confirm-dialog';
import { RupiahInput } from '@/components/rupiah-input';
import { StatusAlert } from '@/components/status-alert';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
```

menjadi:

```tsx
import { ClearDefaultInput, ProductResults } from '@/components/transaction-form';
import { askConfirm } from '@/components/confirm-dialog';
import { RupiahInput } from '@/components/rupiah-input';
import { Field } from '@/components/field';
import { StatusAlert } from '@/components/status-alert';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
```

Ganti (2 dari 6):

```tsx
                        Satu baris untuk satu barang. Baris dengan nomor nota yang sama menjadi satu transaksi. Tanggal,
                        pelanggan, jenis penjualan, dan status bayar diisi di baris pertama nota.
                    </p>
                    <div className="grid max-w-xs gap-1">
                        <Label htmlFor="defaultPaymentStatus">Status bayar bawaan</Label>
                        <NativeSelect
                            id="defaultPaymentStatus"
                            value={state.defaultPaymentStatus}
```

menjadi:

```tsx
                        Satu baris untuk satu barang. Baris dengan nomor nota yang sama menjadi satu transaksi. Tanggal,
                        pelanggan, jenis penjualan, dan status bayar diisi di baris pertama nota.
                    </p>
                    <Field id="defaultPaymentStatus" label="Status bayar bawaan" className="max-w-xs">
                        <NativeSelect
                            id="defaultPaymentStatus"
                            value={state.defaultPaymentStatus}
```

Ganti (3 dari 6):

```tsx
                                </option>
                            ))}
                        </NativeSelect>
                    </div>
                </CardContent>
            </Card>
```

menjadi:

```tsx
                                </option>
                            ))}
                        </NativeSelect>
                    </Field>
                </CardContent>
            </Card>
```

Ganti (4 dari 6):

```tsx
                                type="button"
                                variant="link"
                                size="sm"
                                className="h-auto px-0 text-destructive"
                                onClick={() => updateRows((current) => removeRow(current, i), true)}
                            >
                                Hapus
```

menjadi:

```tsx
                                type="button"
                                variant="link"
                                size="sm"
                                className="h-auto px-0"
                                onClick={() => updateRows((current) => removeRow(current, i), true)}
                            >
                                Hapus
```

Ganti (5 dari 6):

```tsx
                                    <div className="mt-1 grid grid-cols-2 gap-1">
                                        <NativeSelect
                                            aria-label={`Jenis penjualan baris ${n}`}
                                            className={cn('h-8 text-sm', invalid('sale_type'))}
                                            value={row.sale_type}
                                            onChange={(e) =>
                                                setRow(i, { sale_type: e.target.value as BulkRow['sale_type'] })
```

menjadi:

```tsx
                                    <div className="mt-1 grid grid-cols-2 gap-1">
                                        <NativeSelect
                                            aria-label={`Jenis penjualan baris ${n}`}
                                            size="sm"
                                            aria-invalid={!!fieldError(row, 'sale_type')}
                                            value={row.sale_type}
                                            onChange={(e) =>
                                                setRow(i, { sale_type: e.target.value as BulkRow['sale_type'] })
```

Ganti (6 dari 6):

```tsx
                                        </NativeSelect>
                                        <NativeSelect
                                            aria-label={`Status bayar baris ${n}`}
                                            className={cn('h-8 text-sm', invalid('payment_status'))}
                                            value={row.payment_status}
                                            onChange={(e) =>
                                                setRow(i, { payment_status: e.target.value as BulkPaymentStatus })
```

menjadi:

```tsx
                                        </NativeSelect>
                                        <NativeSelect
                                            aria-label={`Status bayar baris ${n}`}
                                            size="sm"
                                            aria-invalid={!!fieldError(row, 'payment_status')}
                                            value={row.payment_status}
                                            onChange={(e) =>
                                                setRow(i, { payment_status: e.target.value as BulkPaymentStatus })
```

#### `resources/js/components/transaction-form.tsx`

Ganti (1 dari 7):

```tsx
import { router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState, type ComponentProps, type FormEvent } from 'react';
import { Field } from '@/components/field';
import { RupiahInput } from '@/components/rupiah-input';
import { StatusAlert } from '@/components/status-alert';
import { StatusBadge } from '@/components/status-badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Command, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import {
    customerDisplayName,
```

menjadi:

```tsx
import { router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState, type ComponentProps, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import { Field } from '@/components/field';
import { RupiahInput } from '@/components/rupiah-input';
import { StatusAlert } from '@/components/status-alert';
import { StatusBadge } from '@/components/status-badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Command, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import { FieldError, FieldLabel, FieldLegend, Field as FieldRoot, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { NativeSelect } from '@/components/ui/native-select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import {
    customerDisplayName,
```

Ganti (2 dari 7):

```tsx

            <div className="contents md:sticky md:top-16 md:col-start-2 md:row-start-2 md:block md:max-h-[calc(100svh-5rem)] md:overflow-y-auto">
                <Card className="order-2 mb-3 md:order-none">
                    <CardContent className="grid grid-cols-1 gap-3">
                        <h2 className="font-semibold">Data transaksi</h2>
                        <Field
                            id="transactedAt"
                            label="Tanggal"
```

menjadi:

```tsx

            <div className="contents md:sticky md:top-16 md:col-start-2 md:row-start-2 md:block md:max-h-[calc(100svh-5rem)] md:overflow-y-auto">
                <Card className="order-2 mb-3 md:order-none">
                    <CardHeader>
                        <CardTitle>
                            <h2>Data transaksi</h2>
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-6">
                        <Field
                            id="transactedAt"
                            label="Tanggal"
```

Ganti (3 dari 7):

```tsx
                                Pakai waktu sekarang
                            </Button>
                        )}
                        <div className="grid grid-cols-2 items-start gap-2">
                            <Field id="saleType" label="Jenis penjualan" error={errors.sale_type}>
                                <NativeSelect
                                    id="saleType"
```

menjadi:

```tsx
                                Pakai waktu sekarang
                            </Button>
                        )}
                        <div className="grid grid-cols-2 items-start gap-3">
                            <Field id="saleType" label="Jenis penjualan" error={errors.sale_type}>
                                <NativeSelect
                                    id="saleType"
```

Ganti (4 dari 7):

```tsx
                </Card>

                <Card className="order-4 mb-3 md:order-none">
                    <CardContent className="grid grid-cols-1 gap-2">
                        <h2 className="font-semibold">Catatan</h2>
                        <Textarea
                            rows={2}
                            aria-label="Catatan"
```

menjadi:

```tsx
                </Card>

                <Card className="order-4 mb-3 md:order-none">
                    <CardHeader>
                        <CardTitle>
                            <h2>Catatan</h2>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Textarea
                            rows={2}
                            aria-label="Catatan"
```

Ganti (5 dari 7):

```tsx

            <div className="order-3 md:order-none md:col-start-1 md:row-start-2">
                <Card className="mb-3">
                    <CardContent className="grid grid-cols-1 gap-2">
                        <h2 className="font-semibold">Pelanggan</h2>
                        {state.customerMode === 'none' && (
                            <>
                                <Input
                                    aria-label="Cari pelanggan"
                                    placeholder="Cari nama atau nomor HP (kosongkan untuk pembeli umum)"
                                    value={customerSearch}
                                    onChange={(e) => setCustomerSearch(e.target.value)}
                                />
                                {customerResults.length > 0 && (
                                    <Command shouldFilter={false} value="" onValueChange={() => {}} className="border">
                                        <CommandList label="Hasil cari pelanggan">
```

menjadi:

```tsx

            <div className="order-3 md:order-none md:col-start-1 md:row-start-2">
                <Card className="mb-3">
                    <CardHeader>
                        <CardTitle>
                            <h2>Pelanggan</h2>
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-3">
                        {state.customerMode === 'none' && (
                            <>
                                <InputGroup>
                                    <InputGroupInput
                                        aria-label="Cari pelanggan"
                                        placeholder="Cari nama atau nomor HP (kosongkan untuk pembeli umum)"
                                        value={customerSearch}
                                        onChange={(e) => setCustomerSearch(e.target.value)}
                                    />
                                    <InputGroupAddon>
                                        <Search />
                                    </InputGroupAddon>
                                </InputGroup>
                                {customerResults.length > 0 && (
                                    <Command shouldFilter={false} value="" onValueChange={() => {}} className="border">
                                        <CommandList label="Hasil cari pelanggan">
```

Ganti (6 dari 7):

```tsx
                                        </div>

                                        {needsPriceChoice(row) && (
                                            <div className="grid gap-1">
                                                {(
                                                    [
                                                        ['this_only', 'Hanya nota ini'],
                                                        ['new_price', 'Jadikan harga baru'],
                                                        ...(state.customerMode !== 'none'
                                                            ? [['customer_price', 'Jadikan harga pelanggan']]
                                                            : []),
                                                    ] as [PriceMode, string][]
                                                ).map(([value, label]) => (
                                                    <div key={value} className="flex items-center gap-2">
                                                        <input
                                                            type="radio"
                                                            id={`pm-${value}-${row.key}`}
                                                            name={`pm-${row.key}`}
                                                            className="accent-primary"
                                                            checked={row.price_mode === value}
                                                            onChange={() => updateRow(row.key, { price_mode: value })}
                                                        />
                                                        <Label
                                                            htmlFor={`pm-${value}-${row.key}`}
                                                            className="font-normal"
                                                        >
                                                            {label}
                                                        </Label>
                                                    </div>
                                                ))}
                                                {error('price_mode') && (
                                                    <p className="text-sm text-destructive">{error('price_mode')}</p>
                                                )}
                                            </div>
                                        )}

                                        <div className="flex flex-wrap items-center justify-between gap-2">
```

menjadi:

```tsx
                                        </div>

                                        {needsPriceChoice(row) && (
                                            <FieldSet>
                                                <FieldLegend variant="label" className="sr-only">
                                                    Harga untuk
                                                </FieldLegend>
                                                <RadioGroup
                                                    value={row.price_mode}
                                                    onValueChange={(value) =>
                                                        updateRow(row.key, { price_mode: value as PriceMode })
                                                    }
                                                >
                                                    {(
                                                        [
                                                            ['this_only', 'Hanya nota ini'],
                                                            ['new_price', 'Jadikan harga baru'],
                                                            ...(state.customerMode !== 'none'
                                                                ? [['customer_price', 'Jadikan harga pelanggan']]
                                                                : []),
                                                        ] as [PriceMode, string][]
                                                    ).map(([value, label]) => (
                                                        <FieldRoot key={value} orientation="horizontal">
                                                            <RadioGroupItem
                                                                value={value}
                                                                id={`pm-${value}-${row.key}`}
                                                            />
                                                            <FieldLabel
                                                                htmlFor={`pm-${value}-${row.key}`}
                                                                className="font-normal"
                                                            >
                                                                {label}
                                                            </FieldLabel>
                                                        </FieldRoot>
                                                    ))}
                                                </RadioGroup>
                                                {error('price_mode') && <FieldError>{error('price_mode')}</FieldError>}
                                            </FieldSet>
                                        )}

                                        <div className="flex flex-wrap items-center justify-between gap-2">
```

Ganti (7 dari 7):

```tsx
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                className="text-destructive"
                                                onClick={() => removeRow(row)}
                                            >
                                                Hapus baris
```

menjadi:

```tsx
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() => removeRow(row)}
                                            >
                                                Hapus baris
```


### 3. Rapikan format

```bash
npx vp fmt resources/js/components/bulk-transactions-form.tsx resources/js/components/transaction-form.tsx
```

## Pemeriksaan manual

Form transaksi di HP 320px: pilih barang, ubah harga satuan, tiga pilihan harga tampil sebagai radio resmi. Input transaksi terlewat: isi satu nota dan simpan.

## Kriteria selesai

- [ ] `grep -n 'type="radio"' resources/js/components/transaction-form.tsx` kosong.
- [ ] `npm run check` tanpa galat, peringatan tidak lebih dari 12.
- [ ] `npm run typecheck` lulus.
- [ ] `npm run test:unit` lulus (77 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus (393 tes).
- [ ] `npm run test:e2e` lulus (112 tes termasuk `setup`).

## Jangan lakukan

- Jangan mengubah `lib/transaction-form.ts`, `lib/bulk-form.ts`, atau logika simpan.
- Jangan mengubah urutan `order-*` atau panel simpan.
