# Tugas 91: Hasil Cari dengan Command

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, `00f-aturan-tanpa-offline.md`, lalu `00g-aturan-tema-dan-hp-kecil.md`.
Prasyarat: tugas 01 sampai 90 selesai.

## Tujuan

Empat daftar hasil cari yang dulu berupa tumpukan `<button>` diganti komponen **Command** shadcn (paket `cmdk`):

| Tempat | Daftar |
|---|---|
| `transaction-form.tsx`, `ProductResults` | Hasil cari barang di form transaksi, dikelompokkan per satuan (juga dipakai input transaksi terlewat dan "Barang yang mirip") |
| `transaction-form.tsx` | Hasil cari pelanggan |
| `bulk-transactions-form.tsx` | Hasil cari pelanggan per nota |
| `product-picker.tsx` | Pilih barang di form harga pelanggan |

Pencarian **tidak berubah**: tetap `lib/catalog.ts` dan `lib/product-picker.ts`, jadi Command selalu `shouldFilter={false}`. Command tampil di bawah kolom cari, tanpa Popover dan tanpa `CommandInput` (kolom cari tetap `Input` yang lama, dengan `aria-label` dan placeholder yang sama).

- `value=""` dan `onValueChange={() => {}}`: tanpa ini cmdk menandai barang pertama seolah terpilih sebelum diketuk.
- Setiap pilihan `role="option"` di dalam `role="listbox"` bernama "Hasil cari barang" atau "Hasil cari pelanggan". Tingginya minimal 44px di HP.
- Nama panjang turun baris (`wrap-anywhere`), harga tetap utuh di kanan (`shrink-0`).
- Command shadcn di sini **tanpa** kelas `h-full` (pola 8 di `00g`).

### Tes lama yang diubah atau dihapus

Tes yang memilih hasil cari dengan `getByRole('button', { name: ... })` sekarang memakai `getByRole('option', { name: ... })`. Isinya tidak berubah. Tombol lain (misalnya `+ Tambah "..." sebagai barang baru`, `+ Pelanggan baru`, `Ganti`) tetap `button`.

`baris-otomatis.spec.js`, `cari-barang-harga-pelanggan.spec.js`, `cari-barang-per-satuan.spec.js`, `cari-barang-salah-ketik.spec.js`, `cari-tanpa-minimal-huruf.spec.js`, `draf-input-terlewat.spec.js`, `form-transaksi.spec.js`, `halaman-hp.spec.js`, `halaman-react.spec.js`, `harga-pelanggan.spec.js`, `input-terlewat-online.spec.js`, `input-transaksi-terlewat.spec.js`, `jenis-penjualan.spec.js`, `pelanggan-huruf-besar.spec.js`, `pelanggan-react.spec.js`, `tampilan-tiga-layar.spec.js`.

## Yang dibuat

- `resources/js/components/ui/command.tsx`

## Yang diubah

- `package.json`, `package-lock.json` (lewat `npm install`)
- `resources/js/components/transaction-form.tsx`, `bulk-transactions-form.tsx`, `product-picker.tsx`
- `tests/e2e/hp-kecil.spec.js` dan enam belas file tes di atas

## Langkah

### 1. Pasang cmdk

```bash
npm install cmdk@^1.1.1
```

### 2. Komponen shadcn baru

Command shadcn, hanya bagian yang dipakai: `Command`, `CommandList`, `CommandEmpty`, `CommandGroup`, `CommandItem`, `CommandSeparator`. `CommandItem` diberi `min-h-11` di HP (ukuran sentuh, tugas 67) dan `hover:bg-accent`.

`resources/js/components/ui/command.tsx`:

```tsx
import * as React from 'react';
import { Command as CommandPrimitive } from 'cmdk';
import { cn } from '@/lib/utils';

// Command shadcn/ui (tugas 91), dari paket cmdk. Di aplikasi ini hanya daftar hasil cari yang tampil di bawah kolom cari
// (tanpa Popover dan tanpa CommandInput): pencarian tetap memakai lib/catalog.ts, jadi Command selalu shouldFilter={false}.
// CommandDialog dan CommandInput bawaan shadcn sengaja tidak dibuat. Kelas h-full bawaan juga dibuang: di dalam grid
// (misalnya Alert "Barang yang mirip" di CardContent) h-full membuat daftar setinggi wadahnya dan menutupi kolom di bawahnya.
function Command({ className, ...props }: React.ComponentProps<typeof CommandPrimitive>) {
    return (
        <CommandPrimitive
            data-slot="command"
            className={cn(
                'flex w-full flex-col overflow-hidden rounded-lg bg-popover text-popover-foreground',
                className,
            )}
            {...props}
        />
    );
}

function CommandList({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.List>) {
    return (
        <CommandPrimitive.List
            data-slot="command-list"
            className={cn('max-h-72 scroll-py-1 overflow-x-hidden overflow-y-auto', className)}
            {...props}
        />
    );
}

function CommandEmpty({ ...props }: React.ComponentProps<typeof CommandPrimitive.Empty>) {
    return <CommandPrimitive.Empty data-slot="command-empty" className="py-6 text-center text-sm" {...props} />;
}

function CommandGroup({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Group>) {
    return (
        <CommandPrimitive.Group
            data-slot="command-group"
            className={cn(
                'overflow-hidden p-1 text-foreground [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground',
                className,
            )}
            {...props}
        />
    );
}

function CommandSeparator({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Separator>) {
    return (
        <CommandPrimitive.Separator
            data-slot="command-separator"
            className={cn('-mx-1 h-px bg-border', className)}
            {...props}
        />
    );
}

// Di HP tinggi pilihan minimal 44px (ukuran sentuh, tugas 67). Teks boleh turun baris agar nama panjang tidak terpotong.
function CommandItem({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Item>) {
    return (
        <CommandPrimitive.Item
            data-slot="command-item"
            className={cn(
                "relative flex min-h-11 cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-hidden select-none hover:bg-accent hover:text-accent-foreground data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50 data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground md:min-h-0 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
                className,
            )}
            {...props}
        />
    );
}

export { Command, CommandList, CommandEmpty, CommandGroup, CommandItem, CommandSeparator };
```

### 3. Daftar hasil cari

Judul satuan di `ProductResults` menjadi `heading` dari `CommandGroup`, dibungkus `<span data-result-line>` agar urutan baris tetap bisa diperiksa tes `cari-barang-per-satuan.spec.js`.

`resources/js/components/transaction-form.tsx`:

Ganti (1 dari 3):

```tsx
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
```

menjadi:

```tsx
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Command, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
```

Ganti (2 dari 3):

```tsx
}

export function ProductResults({
    results,
    onPick,
}: {
    results: ProductOption[];
    onPick: (product: ProductOption) => void;
}) {
    let unit: string | null = null;

    return (
        <div className="mt-2 divide-y rounded-md border" data-product-results>
            {results.flatMap((product) => {
                const header =
                    product.unit !== unit ? (
                        <div
                            key={`unit-${product.unit}`}
                            className="bg-muted px-3 py-1 text-sm font-semibold"
                            data-result-line
                        >
                            {product.unit}
                        </div>
                    ) : null;
                unit = product.unit;

                return [
                    header,
                    <button
                        key={product.id}
                        type="button"
                        className="flex w-full justify-between px-3 py-2 text-left hover:bg-accent"
                        onClick={() => onPick(product)}
                        data-result-line
                    >
                        <span>{product.name}</span>
                        <small className="text-muted-foreground">{rupiah(product.price)}</small>
                    </button>,
                ];
            })}
        </div>
    );
}
```

menjadi:

```tsx
}

// Hasil cari barang (tugas 23), dikelompokkan per satuan. Command shadcn sejak tugas 91: tiap barang role="option".
// value="" dan onValueChange kosong: tidak ada barang yang tampak terpilih sebelum diketuk.
export function ProductResults({
    results,
    onPick,
}: {
    results: ProductOption[];
    onPick: (product: ProductOption) => void;
}) {
    const groups: { unit: string; products: ProductOption[] }[] = [];
    for (const product of results) {
        const last = groups[groups.length - 1];
        if (last && last.unit === product.unit) {
            last.products.push(product);
        } else {
            groups.push({ unit: product.unit, products: [product] });
        }
    }

    return (
        <Command shouldFilter={false} value="" onValueChange={() => {}} className="mt-2 border" data-product-results>
            <CommandList label="Hasil cari barang">
                {groups.map((group) => (
                    <CommandGroup key={group.unit} heading={<span data-result-line>{group.unit}</span>}>
                        {group.products.map((product) => (
                            <CommandItem
                                key={product.id}
                                value={String(product.id)}
                                onSelect={() => onPick(product)}
                                className="justify-between"
                                data-result-line
                            >
                                <span className="min-w-0 wrap-anywhere">{product.name}</span>
                                <small className="shrink-0 text-muted-foreground">{rupiah(product.price)}</small>
                            </CommandItem>
                        ))}
                    </CommandGroup>
                ))}
            </CommandList>
        </Command>
    );
}
```

Ganti (3 dari 3):

```tsx
                                />
                                {customerResults.length > 0 && (
                                    <div className="divide-y rounded-md border">
                                        {customerResults.map((customer) => (
                                            <button
                                                key={customer.id}
                                                type="button"
                                                className="block w-full px-3 py-2 text-left hover:bg-accent"
                                                onClick={() => selectCustomer(customer)}
                                            >
                                                {customerDisplayName(customer)}
                                                {customer.phone && (
                                                    <small className="text-muted-foreground"> ({customer.phone})</small>
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                )}
                                {customerSearch.trim() !== '' && (
```

menjadi:

```tsx
                                />
                                {customerResults.length > 0 && (
                                    <Command shouldFilter={false} value="" onValueChange={() => {}} className="border">
                                        <CommandList label="Hasil cari pelanggan">
                                            <CommandGroup>
                                                {customerResults.map((customer) => (
                                                    <CommandItem
                                                        key={customer.id}
                                                        value={String(customer.id)}
                                                        onSelect={() => selectCustomer(customer)}
                                                        className="block wrap-anywhere"
                                                    >
                                                        {customerDisplayName(customer)}
                                                        {customer.phone && (
                                                            <small className="text-muted-foreground">
                                                                {' '}
                                                                ({customer.phone})
                                                            </small>
                                                        )}
                                                    </CommandItem>
                                                ))}
                                            </CommandGroup>
                                        </CommandList>
                                    </Command>
                                )}
                                {customerSearch.trim() !== '' && (
```

`resources/js/components/bulk-transactions-form.tsx`:

Ganti (1 dari 2):

```tsx
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
```

menjadi:

```tsx
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Command, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
```

Ganti (2 dari 2):

```tsx
                                            {row.customer_search.trim() !== '' &&
                                                (customerResults[row.key] ?? []).length > 0 && (
                                                    <div className="mt-1 divide-y rounded-md border">
                                                        {customerResults[row.key].map((customer) => (
                                                            <button
                                                                key={customer.id}
                                                                type="button"
                                                                className="block w-full px-2 py-1 text-left text-sm hover:bg-accent"
                                                                onClick={() => pickCustomer(i, customer)}
                                                            >
                                                                {customerDisplayName(customer)}
                                                                {customer.phone && (
                                                                    <span className="text-muted-foreground">
                                                                        {' '}
                                                                        ({customer.phone})
                                                                    </span>
                                                                )}
                                                            </button>
                                                        ))}
                                                    </div>
                                                )}
                                        </>
```

menjadi:

```tsx
                                            {row.customer_search.trim() !== '' &&
                                                (customerResults[row.key] ?? []).length > 0 && (
                                                    <Command
                                                        shouldFilter={false}
                                                        value=""
                                                        onValueChange={() => {}}
                                                        className="mt-1 border"
                                                    >
                                                        <CommandList label="Hasil cari pelanggan">
                                                            <CommandGroup>
                                                                {customerResults[row.key].map((customer) => (
                                                                    <CommandItem
                                                                        key={customer.id}
                                                                        value={String(customer.id)}
                                                                        onSelect={() => pickCustomer(i, customer)}
                                                                        className="block wrap-anywhere"
                                                                    >
                                                                        {customerDisplayName(customer)}
                                                                        {customer.phone && (
                                                                            <span className="text-muted-foreground">
                                                                                {' '}
                                                                                ({customer.phone})
                                                                            </span>
                                                                        )}
                                                                    </CommandItem>
                                                                ))}
                                                            </CommandGroup>
                                                        </CommandList>
                                                    </Command>
                                                )}
                                        </>
```

`ProductPicker`: kolom cari dan tombol Enter (memilih jika hasilnya tepat satu) tidak berubah.

`resources/js/components/product-picker.tsx`:

Ganti (1 dari 2):

```tsx
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { pickerLabel, pickerResults, type PickerProduct } from '@/lib/product-picker';
```

menjadi:

```tsx
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Command, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import { Input } from '@/components/ui/input';
import { pickerLabel, pickerResults, type PickerProduct } from '@/lib/product-picker';
```

Ganti (2 dari 2):

```tsx
                    <p className="text-sm text-muted-foreground">Tidak ada barang yang cocok.</p>
                ) : (
                    <div className="max-h-64 divide-y overflow-y-auto rounded-md border">
                        {results.map((product) => (
                            <button
                                key={product.key}
                                type="button"
                                className="block min-h-11 w-full p-2 text-left hover:bg-accent md:min-h-0"
                                onClick={() => onChange(product.key)}
                                data-product-option
                            >
                                {pickerLabel(product)}
                            </button>
                        ))}
                    </div>
                ))}
        </div>
```

menjadi:

```tsx
                    <p className="text-sm text-muted-foreground">Tidak ada barang yang cocok.</p>
                ) : (
                    <Command shouldFilter={false} value="" onValueChange={() => {}} className="border">
                        <CommandList label="Hasil cari barang" className="max-h-64">
                            <CommandGroup>
                                {results.map((product) => (
                                    <CommandItem
                                        key={product.key}
                                        value={product.key}
                                        onSelect={() => onChange(product.key)}
                                        className="block wrap-anywhere"
                                        data-product-option
                                    >
                                        {pickerLabel(product)}
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        </CommandList>
                    </Command>
                ))}
        </div>
```

### 4. Tes lama

`tests/e2e/baris-otomatis.spec.js`:

Ganti (1 dari 2):

```js
    await search.first().fill(`kopi otomatis ${suffix}`);
    await expect(search).toHaveCount(2);
    await page.getByRole('button', { name: new RegExp(`^${kopi}`, 'i') }).click();
    await expect(search).toHaveCount(1);

    await search.fill(`teh otomatis ${suffix}`);
    await page.getByRole('button', { name: new RegExp(`^${teh}`, 'i') }).click();
    await expect(search).toHaveCount(1);
    await expect(page.getByText('Rp5.000').first()).toBeVisible();
```

menjadi:

```js
    await search.first().fill(`kopi otomatis ${suffix}`);
    await expect(search).toHaveCount(2);
    await page.getByRole('option', { name: new RegExp(`^${kopi}`, 'i') }).click();
    await expect(search).toHaveCount(1);

    await search.fill(`teh otomatis ${suffix}`);
    await page.getByRole('option', { name: new RegExp(`^${teh}`, 'i') }).click();
    await expect(search).toHaveCount(1);
    await expect(page.getByText('Rp5.000').first()).toBeVisible();
```

Ganti (2 dari 2):

```js
    await page.getByLabel('Barang baris 1').fill(`roti otomatis ${suffix}`);
    await expect(page.getByLabel('Barang baris 2')).toBeVisible();
    await page.getByRole('button', { name: new RegExp(roti, 'i') }).click();
    await expect(page.getByText('Ikut nota 1')).toBeVisible();
    await expect(page.getByText('1 nota, 1 baris')).toBeVisible();
```

menjadi:

```js
    await page.getByLabel('Barang baris 1').fill(`roti otomatis ${suffix}`);
    await expect(page.getByLabel('Barang baris 2')).toBeVisible();
    await page.getByRole('option', { name: new RegExp(roti, 'i') }).click();
    await expect(page.getByText('Ikut nota 1')).toBeVisible();
    await expect(page.getByText('1 nota, 1 baris')).toBeVisible();
```

`tests/e2e/cari-barang-harga-pelanggan.spec.js`:

Ganti (1 dari 2):

```js
    // Salah ketik tetap ketemu.
    await search.fill(`pasirr ${suffix}`);
    await expect(page.getByRole('button', { name: label })).toBeVisible();

    // Tidak ada yang cocok.
```

menjadi:

```js
    // Salah ketik tetap ketemu.
    await search.fill(`pasirr ${suffix}`);
    await expect(page.getByRole('option', { name: label })).toBeVisible();

    // Tidak ada yang cocok.
```

Ganti (2 dari 2):

```js
    await expect(page.locator('[data-selected-product]')).toHaveCount(0);
    await search.fill(product);
    await page.getByRole('button', { name: label }).click();

    await page.getByLabel('Harga pelanggan').fill('17000');
```

menjadi:

```js
    await expect(page.locator('[data-selected-product]')).toHaveCount(0);
    await search.fill(product);
    await page.getByRole('option', { name: label }).click();

    await page.getByLabel('Harga pelanggan').fill('17000');
```

`tests/e2e/cari-barang-per-satuan.spec.js`:

Ganti:

```js
    // Form React (sejak tugas 55): hasil cari ditandai data-product-results, tiap baris data-result-line.
    const list = page.locator('[data-product-results]').first();
    await expect(list.getByRole('button', { name: new RegExp(`GRUP SACHET ${suffix}`) })).toBeVisible();
    const lines = (await list.locator('[data-result-line]').allInnerTexts()).map((t) => t.split('\n')[0].trim());
    expect(lines).toEqual(['pcs', `GRUP SACHET ${suffix}`, 'kg', `GRUP MERAH ${suffix}`, `GRUP PASIR ${suffix}`]);

    await list.getByRole('button', { name: new RegExp(`GRUP MERAH ${suffix}`) }).click();
    await expect(page.getByLabel('Harga satuan')).toHaveValue('20.000');
});
```

menjadi:

```js
    // Form React (sejak tugas 55): hasil cari ditandai data-product-results, tiap baris data-result-line.
    const list = page.locator('[data-product-results]').first();
    await expect(list.getByRole('option', { name: new RegExp(`GRUP SACHET ${suffix}`) })).toBeVisible();
    const lines = (await list.locator('[data-result-line]').allInnerTexts()).map((t) => t.split('\n')[0].trim());
    expect(lines).toEqual(['pcs', `GRUP SACHET ${suffix}`, 'kg', `GRUP MERAH ${suffix}`, `GRUP PASIR ${suffix}`]);

    await list.getByRole('option', { name: new RegExp(`GRUP MERAH ${suffix}`) }).click();
    await expect(page.getByLabel('Harga satuan')).toHaveValue('20.000');
});
```

`tests/e2e/cari-barang-salah-ketik.spec.js`:

Ganti:

```js
    await page.goto('/transactions/create');
    await page.getByPlaceholder('Ketik nama barang').fill(`krupuk udnag ${tag}`);
    const result = page.getByRole('button', { name: new RegExp(`KERUPUK UDANG ${tag}`) });
    await expect(result).toBeVisible();
    await result.click();
```

menjadi:

```js
    await page.goto('/transactions/create');
    await page.getByPlaceholder('Ketik nama barang').fill(`krupuk udnag ${tag}`);
    const result = page.getByRole('option', { name: new RegExp(`KERUPUK UDANG ${tag}`) });
    await expect(result).toBeVisible();
    await result.click();
```

`tests/e2e/cari-tanpa-minimal-huruf.spec.js`:

Ganti:

```js
    await expect(page.getByRole('button', { name: '+ Tambah "w" sebagai barang baru' })).toBeVisible();
    // Form React (sejak tugas 55): hasil cari ditandai data-product-results.
    await expect(page.locator('[data-product-results]').first().getByRole('button').first()).toBeVisible();

    await page.getByPlaceholder(/Cari nama atau nomor HP/).fill('b');
```

menjadi:

```js
    await expect(page.getByRole('button', { name: '+ Tambah "w" sebagai barang baru' })).toBeVisible();
    // Form React (sejak tugas 55): hasil cari ditandai data-product-results.
    await expect(page.locator('[data-product-results]').first().getByRole('option').first()).toBeVisible();

    await page.getByPlaceholder(/Cari nama atau nomor HP/).fill('b');
```

`tests/e2e/draf-input-terlewat.spec.js`:

Ganti (1 dari 2):

```js
    await page.goto('/transactions/bulk');
    await page.getByLabel('Barang baris 1').fill(`susu draf ${suffix}`);
    await page.getByRole('button', { name: new RegExp(susu, 'i') }).click();
    await page.getByLabel('Jumlah baris 1').fill('3');
    await page.getByLabel('Jumlah baris 1').blur();
```

menjadi:

```js
    await page.goto('/transactions/bulk');
    await page.getByLabel('Barang baris 1').fill(`susu draf ${suffix}`);
    await page.getByRole('option', { name: new RegExp(susu, 'i') }).click();
    await page.getByLabel('Jumlah baris 1').fill('3');
    await page.getByLabel('Jumlah baris 1').blur();
```

Ganti (2 dari 2):

```js
    await page.goto('/transactions/bulk');
    await page.getByLabel('Barang baris 1').fill(`teh draf ${suffix}`);
    await page.getByRole('button', { name: new RegExp(teh, 'i') }).click();
    await page.getByRole('button', { name: 'Simpan draf' }).click();
    await expect(page.getByText(/Draf tersimpan/)).toBeVisible();
```

menjadi:

```js
    await page.goto('/transactions/bulk');
    await page.getByLabel('Barang baris 1').fill(`teh draf ${suffix}`);
    await page.getByRole('option', { name: new RegExp(teh, 'i') }).click();
    await page.getByRole('button', { name: 'Simpan draf' }).click();
    await expect(page.getByText(/Draf tersimpan/)).toBeVisible();
```

`tests/e2e/form-transaksi.spec.js`:

Ganti:

```js
    await page.getByPlaceholder('Ketik nama barang').fill(name);
    await page
        .getByRole('button', { name: new RegExp(name, 'i') })
        .first()
        .click();
```

menjadi:

```js
    await page.getByPlaceholder('Ketik nama barang').fill(name);
    await page
        .getByRole('option', { name: new RegExp(name, 'i') })
        .first()
        .click();
```

`tests/e2e/halaman-hp.spec.js`:

Ganti:

```js
    await page.getByPlaceholder('Ketik nama barang').fill(`Barang HP ${suffix}`);
    await page
        .getByRole('button', { name: new RegExp(`Barang HP ${suffix}`, 'i') })
        .first()
        .click();
```

menjadi:

```js
    await page.getByPlaceholder('Ketik nama barang').fill(`Barang HP ${suffix}`);
    await page
        .getByRole('option', { name: new RegExp(`Barang HP ${suffix}`, 'i') })
        .first()
        .click();
```

`tests/e2e/halaman-react.spec.js`:

Ganti:

```js
    await page.getByPlaceholder('Ketik nama barang').fill(`Barang Cek ${suffix}`);
    await page
        .getByRole('button', { name: new RegExp(`Barang Cek ${suffix}`, 'i') })
        .first()
        .click();
```

menjadi:

```js
    await page.getByPlaceholder('Ketik nama barang').fill(`Barang Cek ${suffix}`);
    await page
        .getByRole('option', { name: new RegExp(`Barang Cek ${suffix}`, 'i') })
        .first()
        .click();
```

`tests/e2e/harga-pelanggan.spec.js`:

Ganti (1 dari 2):

```js
    await expect(page.getByText('Belum ada harga khusus.')).toBeVisible();
    await page.getByLabel('Barang', { exact: true }).fill(product);
    await page.getByRole('button', { name: `${product.toUpperCase()} (kg) - Rp18.000` }).click();
    await page.getByLabel('Harga pelanggan').pressSequentially('17000');
    await expect(page.getByLabel('Harga pelanggan')).toHaveValue('17.000');
```

menjadi:

```js
    await expect(page.getByText('Belum ada harga khusus.')).toBeVisible();
    await page.getByLabel('Barang', { exact: true }).fill(product);
    await page.getByRole('option', { name: `${product.toUpperCase()} (kg) - Rp18.000` }).click();
    await page.getByLabel('Harga pelanggan').pressSequentially('17000');
    await expect(page.getByLabel('Harga pelanggan')).toHaveValue('17.000');
```

Ganti (2 dari 2):

```js
    await newCustomer(page, customer);
    await page.getByLabel('Barang', { exact: true }).fill(product);
    await page.getByRole('button', { name: `${product.toUpperCase()} (kg) - Rp20.000` }).click();
    await page.getByLabel('Harga pelanggan').fill('19000');
    await page.getByRole('button', { name: 'Simpan harga khusus' }).click();
    await expect(page.getByText('Harga khusus berhasil disimpan.')).toBeVisible();

    // Barang dipilih dulu, lalu pelanggan: harga ikut berubah ke harga pelanggan.
    await page.goto('/transactions/create');
    await page.getByPlaceholder('Ketik nama barang').fill(product);
    await page
        .getByRole('button', { name: new RegExp(product, 'i') })
        .first()
        .click();
    await expect(page.getByLabel('Harga satuan')).toHaveValue('20.000');

    await page.getByPlaceholder(/Cari nama atau nomor HP/).fill(customer);
    await page.getByRole('button', { name: new RegExp(customer, 'i') }).click();
    await expect(page.getByLabel('Harga satuan')).toHaveValue('19.000');
    await expect(page.getByText('Harga pelanggan: Rp19.000')).toBeVisible();
```

menjadi:

```js
    await newCustomer(page, customer);
    await page.getByLabel('Barang', { exact: true }).fill(product);
    await page.getByRole('option', { name: `${product.toUpperCase()} (kg) - Rp20.000` }).click();
    await page.getByLabel('Harga pelanggan').fill('19000');
    await page.getByRole('button', { name: 'Simpan harga khusus' }).click();
    await expect(page.getByText('Harga khusus berhasil disimpan.')).toBeVisible();

    // Barang dipilih dulu, lalu pelanggan: harga ikut berubah ke harga pelanggan.
    await page.goto('/transactions/create');
    await page.getByPlaceholder('Ketik nama barang').fill(product);
    await page
        .getByRole('option', { name: new RegExp(product, 'i') })
        .first()
        .click();
    await expect(page.getByLabel('Harga satuan')).toHaveValue('20.000');

    await page.getByPlaceholder(/Cari nama atau nomor HP/).fill(customer);
    await page.getByRole('option', { name: new RegExp(customer, 'i') }).click();
    await expect(page.getByLabel('Harga satuan')).toHaveValue('19.000');
    await expect(page.getByText('Harga pelanggan: Rp19.000')).toBeVisible();
```

`tests/e2e/input-terlewat-online.spec.js`:

Ganti:

```js
async function pickProduct(page, row, name) {
    await page.getByLabel(`Barang baris ${row}`).fill(name);
    await page.getByRole('button', { name: new RegExp(name, 'i') }).click();
    await expect(page.getByLabel(`Barang baris ${row}`)).toHaveCount(0);
}
```

menjadi:

```js
async function pickProduct(page, row, name) {
    await page.getByLabel(`Barang baris ${row}`).fill(name);
    await page.getByRole('option', { name: new RegExp(name, 'i') }).click();
    await expect(page.getByLabel(`Barang baris ${row}`)).toHaveCount(0);
}
```

`tests/e2e/input-transaksi-terlewat.spec.js`:

Ganti (1 dari 2):

```js
async function pickProduct(page, row, search, name) {
    await page.getByLabel(`Barang baris ${row}`).fill(search);
    await page.getByRole('button', { name: new RegExp(name, 'i') }).click();
    await expect(page.getByLabel(`Barang baris ${row}`)).toHaveCount(0);
}
```

menjadi:

```js
async function pickProduct(page, row, search, name) {
    await page.getByLabel(`Barang baris ${row}`).fill(search);
    await page.getByRole('option', { name: new RegExp(name, 'i') }).click();
    await expect(page.getByLabel(`Barang baris ${row}`)).toHaveCount(0);
}
```

Ganti (2 dari 2):

```js
    await expect(page.getByLabel('Nota baris 3')).toHaveValue('2');
    await page.getByLabel('Pelanggan baris 3').fill(customer);
    await page.getByRole('button', { name: new RegExp(customer, 'i') }).click();
    await page.getByLabel('Status bayar baris 3').selectOption('unpaid');
    await pickProduct(page, 3, `kopi terlewat ${suffix}`, kopi);
```

menjadi:

```js
    await expect(page.getByLabel('Nota baris 3')).toHaveValue('2');
    await page.getByLabel('Pelanggan baris 3').fill(customer);
    await page.getByRole('option', { name: new RegExp(customer, 'i') }).click();
    await page.getByLabel('Status bayar baris 3').selectOption('unpaid');
    await pickProduct(page, 3, `kopi terlewat ${suffix}`, kopi);
```

`tests/e2e/jenis-penjualan.spec.js`:

Ganti (1 dari 2):

```js
    await page.getByPlaceholder(/Cari nama atau nomor HP/).fill(customer);
    await page.getByRole('button', { name: new RegExp(customer, 'i') }).click();
    await expect(page.getByLabel('Jenis penjualan')).toHaveValue('wholesale');
```

menjadi:

```js
    await page.getByPlaceholder(/Cari nama atau nomor HP/).fill(customer);
    await page.getByRole('option', { name: new RegExp(customer, 'i') }).click();
    await expect(page.getByLabel('Jenis penjualan')).toHaveValue('wholesale');
```

Ganti (2 dari 2):

```js
    await page.goto('/transactions/create');
    await page.getByPlaceholder(/Cari nama atau nomor HP/).fill(customer);
    await page.getByRole('button', { name: new RegExp(customer, 'i') }).click();
    await page.getByRole('button', { name: 'Ganti' }).click();
    await expect(page.getByLabel('Jenis penjualan')).toHaveValue('retail');
```

menjadi:

```js
    await page.goto('/transactions/create');
    await page.getByPlaceholder(/Cari nama atau nomor HP/).fill(customer);
    await page.getByRole('option', { name: new RegExp(customer, 'i') }).click();
    await page.getByRole('button', { name: 'Ganti' }).click();
    await expect(page.getByLabel('Jenis penjualan')).toHaveValue('retail');
```

`tests/e2e/pelanggan-huruf-besar.spec.js`:

Ganti:

```js
    await page.goto('/transactions/create');
    await page.getByPlaceholder(/Cari nama atau nomor HP/).fill(String(suffix));
    await page.getByRole('button', { name: `BU RAHMA ${suffix} - JL. KENANGA 5` }).click();
    await expect(page.getByText(`BU RAHMA ${suffix} - JL. KENANGA 5`)).toBeVisible();
```

menjadi:

```js
    await page.goto('/transactions/create');
    await page.getByPlaceholder(/Cari nama atau nomor HP/).fill(String(suffix));
    await page.getByRole('option', { name: `BU RAHMA ${suffix} - JL. KENANGA 5` }).click();
    await expect(page.getByText(`BU RAHMA ${suffix} - JL. KENANGA 5`)).toBeVisible();
```

`tests/e2e/pelanggan-react.spec.js`:

Ganti:

```js
    // Harga khusus untuk barang tadi, lalu dihentikan.
    await page.getByLabel('Barang', { exact: true }).fill(product);
    await page.getByRole('button', { name: `${product.toUpperCase()} (pcs) - Rp5.000` }).click();
    await page.getByLabel('Harga pelanggan').fill('4321');
    await expect(page.getByLabel('Harga pelanggan')).toHaveValue('4.321');
```

menjadi:

```js
    // Harga khusus untuk barang tadi, lalu dihentikan.
    await page.getByLabel('Barang', { exact: true }).fill(product);
    await page.getByRole('option', { name: `${product.toUpperCase()} (pcs) - Rp5.000` }).click();
    await page.getByLabel('Harga pelanggan').fill('4321');
    await expect(page.getByLabel('Harga pelanggan')).toHaveValue('4.321');
```

`tests/e2e/tampilan-tiga-layar.spec.js`:

Ganti:

```js
        await page.getByPlaceholder('Ketik nama barang').fill(`Barang Layar ${suffix}`);
        await page
            .getByRole('button', { name: new RegExp(`Barang Layar ${suffix}`, 'i') })
            .first()
            .click();
```

menjadi:

```js
        await page.getByPlaceholder('Ketik nama barang').fill(`Barang Layar ${suffix}`);
        await page
            .getByRole('option', { name: new RegExp(`Barang Layar ${suffix}`, 'i') })
            .first()
            .click();
```

### 5. Tes baru

Tes ini juga memastikan daftar "Barang yang mirip" tidak menutupi kolom di bawah kotak peringatannya.

`tests/e2e/hp-kecil.spec.js`:

Ganti:

```js
        expect(await cell.evaluate((el) => getComputedStyle(el, '::before').content)).toBe('none');
    });
});
```

menjadi:

```js
        expect(await cell.evaluate((el) => getComputedStyle(el, '::before').content)).toBe('none');
    });
});

test.describe('Tugas 91: hasil cari memakai Command', () => {
    test('barang dan pelanggan dipilih dari daftar pilihan (option)', async ({ page }) => {
        const suffix = Date.now();
        const name = await newProduct(page, `Cari Command ${suffix}`, '4000');
        await page.goto('/customers/create');
        await page.getByLabel('Nama').fill(`Pelanggan Command ${suffix}`);
        await page.getByRole('button', { name: 'Simpan', exact: true }).click();
        await page.waitForURL(/\/customers$/);

        await page.goto('/transactions/create');
        await page.getByLabel('Cari pelanggan').fill(`Pelanggan Command ${suffix}`);
        await page.getByRole('listbox', { name: 'Hasil cari pelanggan' }).getByRole('option').first().click();
        await expect(page.getByText(new RegExp(`PELANGGAN COMMAND ${suffix}`))).toBeVisible();

        await page.getByPlaceholder('Ketik nama barang').fill(`Cari Command ${suffix}`);
        const results = page.getByRole('listbox', { name: 'Hasil cari barang' });
        await expect(results.getByRole('option')).toHaveCount(1);
        await results.getByRole('option', { name: new RegExp(name) }).click();
        await expect(page.getByLabel('Harga satuan')).toHaveValue('4.000');

        // Barang baru yang mirip: daftar "Barang yang mirip" tetap di dalam kotak peringatannya.
        await page.getByPlaceholder('Ketik nama barang').last().fill(`Cari Command ${suffix}`);
        await page.getByRole('button', { name: `+ Tambah "Cari Command ${suffix}" sebagai barang baru` }).click();
        const similar = page.getByRole('alert').filter({ hasText: 'Barang yang mirip' });
        await expect(similar.getByRole('option', { name: new RegExp(name) })).toBeVisible();
        const alertBox = await similar.boundingBox();
        const listBox = await similar.locator('[data-slot="command"]').boundingBox();
        expect(listBox.y + listBox.height).toBeLessThanOrEqual(alertBox.y + alertBox.height);
    });
});
```

## Pemeriksaan manual

Di Chrome mode perangkat 320 x 568: di form transaksi ketik sebagian nama barang. Daftar hasil tampil di bawah kolom, dikelompokkan per satuan, nama panjang turun baris, harga di kanan. Ketik nama barang yang belum ada lalu "+ Tambah": daftar "Barang yang mirip" berada di dalam kotak kuning, tidak menutupi kolom Jumlah.

## Kriteria selesai

- [ ] `grep -rn "getByRole('button', { name: new RegExp" tests/e2e` kosong.
- [ ] `npm run check` tanpa galat, peringatan tidak lebih dari 12.
- [ ] `npm run typecheck` lulus.
- [ ] `npm run test:unit` lulus (82 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus (393 tes).
- [ ] `npm run test:e2e` lulus (102 tes termasuk `setup`).

## Jangan lakukan

- Jangan memakai penyaringan bawaan cmdk (`shouldFilter` harus `false`). Aturan pencarian harus tetap sama dengan server (`00f` bagian 3).
- Jangan menambah Popover, `CommandDialog`, atau `CommandInput`.
- Jangan mengubah `lib/catalog.ts`, `lib/search.ts`, atau `lib/product-picker.ts`.
