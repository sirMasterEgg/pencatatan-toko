# Tugas 99: Form Memakai FieldGroup, InputGroup, ToggleGroup, dan Kolom Tag dari Badge

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, `00f-aturan-tanpa-offline.md`, `00g-aturan-tema-dan-hp-kecil.md`, lalu `00h-aturan-shadcn-resmi.md`.
Prasyarat: tugas 01 sampai 98 selesai.

## Tujuan

Semua form di luar form transaksi disusun dengan pola resmi shadcn:

| Bagian | Komponen resmi |
|---|---|
| Form tambah/ubah barang dan pelanggan, harga baru, harga khusus, status bayar, batalkan transaksi | `form > FieldGroup > Field ...`, tombol di dalam `Field` |
| Halaman masuk | Pola login resmi: `Card` dengan `CardHeader`/`CardTitle`, `FieldGroup`, kotak centang "Ingat saya" di `Field orientation="horizontal"` |
| Kolom cari (barang, pelanggan, transaksi, harga massal, pilih barang di harga khusus) | `InputGroup` + `InputGroupInput` + ikon `Search` di `InputGroupAddon` |
| Pilihan Status, Urutkan, Status bayar di filter | Di dalam `Field` dengan label tersembunyi (prop baru `hideLabel` di `components/field.tsx`), agar selebar kolom. Teks di layar tidak berubah |
| Filter tag barang | `ToggleGroup type="multiple"` (dulu kotak centang tersembunyi + label buatan sendiri) |
| Kolom tag (form barang, aksi massal) | shadcn tidak punya kolom tag (disetujui pemilik): `InputGroup`, chip di `InputGroupAddon align="block-start"`, setiap chip `Badge variant="secondary" asChild` berupa tombol "Hapus tag ..." |
| Kotak centang dan sakelar (aksi massal, ubah harga massal) | `Field orientation="horizontal"` + `FieldLabel` |
| Barang terpilih di harga khusus | `Item variant="outline"` |

Baris tombol di judul halaman diberi `flex-wrap` agar tidak keluar layar 320px, dan filter transaksi memakai `items-end` agar pilihan sejajar dengan kolom tanggal.

### Tes lama yang diubah atau dihapus

- `tests/e2e/tag-chip.spec.js`: memilih tag di filter memakai `getByRole('button', { name, exact: true })`, bukan `locator('label')`. Alasan: filter tag menjadi ToggleGroup (tombol).

## Yang dibuat

- Tidak ada

## Yang diubah

- `resources/js/components/chip-input.tsx`
- `resources/js/components/field.tsx`
- `resources/js/components/product-picker.tsx`
- `resources/js/pages/auth/login.tsx`
- `resources/js/pages/customers/create.tsx`
- `resources/js/pages/customers/edit.tsx`
- `resources/js/pages/customers/index.tsx`
- `resources/js/pages/customers/show.tsx`
- `resources/js/pages/products/bulk-price.tsx`
- `resources/js/pages/products/create.tsx`
- `resources/js/pages/products/edit.tsx`
- `resources/js/pages/products/index.tsx`
- `resources/js/pages/products/show.tsx`
- `resources/js/pages/transactions/index.tsx`
- `resources/js/pages/transactions/show.tsx`
- `tests/e2e/shadcn-resmi.spec.js`
- `tests/e2e/tag-chip.spec.js`

## Komponen resmi dari CLI

Jangan ditulis atau diubah dengan tangan (`00h` bagian 3).

- `resources/js/components/ui/input-group.tsx` (baru)
- `resources/js/components/ui/item.tsx` (baru)
- `resources/js/components/ui/toggle-group.tsx` (baru)
- `resources/js/components/ui/toggle.tsx` (baru)

## Langkah

### 1. Pasang komponen resmi

```bash
npx shadcn@4.24.1 add input-group toggle-group item --overwrite -y
node scripts/shadcn-perbaiki-cn.mjs
npm uninstall cn
```

CLI ikut membuat `toggle.tsx` dan menimpa `button`, `input`, `textarea`, `separator` dengan versi resmi yang sama. Periksa: `grep -rn 'from "cn"' resources/js` harus kosong.

### 2. Ubahan kode

Terapkan berurutan, file demi file (`00h` bagian 8).

#### `resources/js/components/chip-input.tsx`

Ganti seluruh isi file dengan:

```tsx
import { useId, type ChangeEvent, type KeyboardEvent } from 'react';
import { X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';

// Kolom tag berbentuk chip (tugas 33, React sejak tugas 45). Padanan chip-input.js:
// - Enter atau koma: teks menjadi chip (nama ganda tanpa beda huruf besar/kecil diabaikan).
// - Memilih saran dari datalist langsung menjadi chip.
// - Backspace di kolom kosong menghapus chip terakhir. Mengetuk chip menghapus chip itu.
// - Teks yang belum menjadi chip disimpan di "draft". Saat form dikirim, pakai withDraft(tags, draft).
// Sejak tugas 99 disusun dari komponen resmi shadcn (shadcn tidak punya kolom tag): InputGroup, InputGroupAddon
// di atas kolom berisi chip, dan setiap chip adalah Badge berbentuk tombol (Badge asChild).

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
        <>
            <InputGroup>
                {tags.length > 0 && (
                    <InputGroupAddon align="block-start" className="flex-wrap">
                        {tags.map((tag) => (
                            <Badge key={tag.toLowerCase()} variant="secondary" asChild data-chip>
                                <button
                                    type="button"
                                    aria-label={`Hapus tag ${tag}`}
                                    onClick={() => onTagsChange(tags.filter((t) => t !== tag))}
                                >
                                    {tag}
                                    <X />
                                </button>
                            </Badge>
                        ))}
                    </InputGroupAddon>
                )}
                <InputGroupInput
                    id={id}
                    type="text"
                    list={listId}
                    autoComplete="off"
                    enterKeyHint="enter"
                    placeholder="Ketik lalu Enter"
                    value={draft}
                    onKeyDown={handleKeyDown}
                    onChange={handleChange}
                    aria-invalid={invalid}
                />
            </InputGroup>
            <datalist id={listId}>
                {options.map((option) => (
                    <option key={option} value={option} />
                ))}
            </datalist>
        </>
    );
}
```

#### `resources/js/components/field.tsx`

Ganti (1 dari 2):

```tsx

// Satu isian form: label, kolom (children), pesan galat, dan teks bantuan (tugas 43).
// Sejak tugas 96 disusun dari komponen resmi shadcn: Field, FieldLabel, FieldError, FieldDescription.
// id kolom wajib sama dengan htmlFor agar getByLabel() di tes e2e menemukannya.
export function Field({
    id,
    label,
    error,
    hint,
    className,
    children,
}: {
```

menjadi:

```tsx

// Satu isian form: label, kolom (children), pesan galat, dan teks bantuan (tugas 43).
// Sejak tugas 96 disusun dari komponen resmi shadcn: Field, FieldLabel, FieldError, FieldDescription.
// Beberapa Field ditaruh di dalam FieldGroup resmi (tugas 99), bukan di div grid.
// id kolom wajib sama dengan htmlFor agar getByLabel() di tes e2e menemukannya.
// hideLabel (tugas 99): label hanya untuk pembaca layar dan tes (kelas sr-only resmi), misalnya kolom filter
// yang dulu hanya punya aria-label. Teks di layar tetap sama.
export function Field({
    id,
    label,
    error,
    hint,
    hideLabel = false,
    className,
    children,
}: {
```

Ganti (2 dari 2):

```tsx
    label: ReactNode;
    error?: string;
    hint?: ReactNode;
    className?: string;
    children: ReactNode;
}) {
    return (
        <FieldRoot className={className} data-invalid={error ? true : undefined}>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            {children}
            {error ? <FieldError>{error}</FieldError> : hint ? <FieldDescription>{hint}</FieldDescription> : null}
        </FieldRoot>
```

menjadi:

```tsx
    label: ReactNode;
    error?: string;
    hint?: ReactNode;
    hideLabel?: boolean;
    className?: string;
    children: ReactNode;
}) {
    return (
        <FieldRoot className={className} data-invalid={error ? true : undefined}>
            <FieldLabel htmlFor={id} className={hideLabel ? 'sr-only' : undefined}>
                {label}
            </FieldLabel>
            {children}
            {error ? <FieldError>{error}</FieldError> : hint ? <FieldDescription>{hint}</FieldDescription> : null}
        </FieldRoot>
```

#### `resources/js/components/product-picker.tsx`

Ganti seluruh isi file dengan:

```tsx
import { useState } from 'react';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Command, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Item, ItemActions, ItemContent, ItemTitle } from '@/components/ui/item';
import { pickerLabel, pickerResults, type PickerProduct } from '@/lib/product-picker';

// Pilih satu barang dengan kolom cari, pengganti dropdown di form harga khusus (tugas 80).
// id dipasang di kolom cari, agar <Field id> dan getByLabel('Barang') tetap menemukannya.
// Sejak tugas 99: kolom cari memakai InputGroup resmi, barang terpilih memakai Item resmi.
export function ProductPicker({
    id,
    products,
    value,
    onChange,
    invalid = false,
}: {
    id: string;
    products: PickerProduct[];
    value: string;
    onChange: (key: string) => void;
    invalid?: boolean;
}) {
    const [search, setSearch] = useState('');
    const selected = value === '' ? null : (products.find((product) => product.key === value) ?? null);

    if (selected) {
        return (
            <Item variant="outline" size="sm" data-selected-product>
                <ItemContent>
                    <ItemTitle className="wrap-anywhere">{pickerLabel(selected)}</ItemTitle>
                </ItemContent>
                <ItemActions>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                            setSearch('');
                            onChange('');
                        }}
                    >
                        Ganti
                    </Button>
                </ItemActions>
            </Item>
        );
    }

    const results = pickerResults(products, search);

    return (
        <div className="grid grid-cols-1 gap-2">
            <InputGroup>
                <InputGroupInput
                    id={id}
                    type="search"
                    placeholder="Ketik nama atau kode barang"
                    autoComplete="off"
                    value={search}
                    aria-invalid={invalid}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={(e) => {
                        // Enter tidak mengirim form. Jika hasilnya tepat satu, Enter memilih barang itu.
                        if (e.key === 'Enter') {
                            e.preventDefault();
                            if (results.length === 1) onChange(results[0].key);
                        }
                    }}
                />
                <InputGroupAddon>
                    <Search />
                </InputGroupAddon>
            </InputGroup>
            {search.trim() !== '' &&
                (results.length === 0 ? (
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
    );
}
```

#### `resources/js/pages/auth/login.tsx`

Ganti seluruh isi file dengan:

```tsx
import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import GuestLayout from '@/layouts/guest-layout';
import { Field } from '@/components/field';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { FieldGroup, FieldLabel, Field as FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

// Halaman masuk (tugas 03, React sejak tugas 43).
// Sejak tugas 99 mengikuti pola form login resmi shadcn: Card (CardHeader, CardContent) dan FieldGroup.
export default function Login() {
    const form = useForm({ email: '', password: '', remember: false });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post('/login', { onFinish: () => form.reset('password') });
    }

    return (
        <GuestLayout>
            <Head title="Masuk" />
            <Card className="mx-auto mt-4 w-full max-w-sm">
                <CardHeader>
                    <CardTitle>
                        <h1 className="text-xl">Masuk</h1>
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <form onSubmit={submit}>
                        <FieldGroup>
                            <Field id="email" label="Email" error={form.errors.email}>
                                <Input
                                    id="email"
                                    type="email"
                                    value={form.data.email}
                                    onChange={(e) => form.setData('email', e.target.value)}
                                    aria-invalid={!!form.errors.email}
                                    required
                                    autoFocus
                                />
                            </Field>
                            <Field id="password" label="Kata sandi" error={form.errors.password}>
                                <Input
                                    id="password"
                                    type="password"
                                    value={form.data.password}
                                    onChange={(e) => form.setData('password', e.target.value)}
                                    aria-invalid={!!form.errors.password}
                                    required
                                />
                            </Field>
                            <FieldRoot orientation="horizontal">
                                <Checkbox
                                    id="remember"
                                    checked={form.data.remember}
                                    onCheckedChange={(checked) => form.setData('remember', checked === true)}
                                />
                                <FieldLabel htmlFor="remember" className="font-normal">
                                    Ingat saya
                                </FieldLabel>
                            </FieldRoot>
                            <FieldRoot>
                                <Button type="submit" disabled={form.processing}>
                                    Masuk
                                </Button>
                            </FieldRoot>
                        </FieldGroup>
                    </form>
                </CardContent>
            </Card>
        </GuestLayout>
    );
}
```

#### `resources/js/pages/customers/create.tsx`

Ganti seluruh isi file dengan:

```tsx
import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { CustomerFormFields, type CustomerFormData } from '@/components/customer-form-fields';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Field, FieldGroup } from '@/components/ui/field';
import type { Option } from '@/types';

const empty: CustomerFormData = { name: '', phone: '', address: '', sale_type: 'retail', note: '' };

// Tambah pelanggan (tugas 05 dan 11, React sejak tugas 48).
export default function CustomerCreate({ saleTypes }: { saleTypes: Option[] }) {
    const form = useForm(empty);

    function save(afterSave: 'index' | 'add_another') {
        form.transform((data) => ({ ...data, after_save: afterSave }));
        form.post('/customers', { onSuccess: () => form.reset() });
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        save('index');
    }

    return (
        <AppLayout>
            <Head title="Tambah Pelanggan" />
            <h1 className="mb-3 text-2xl font-semibold">Tambah pelanggan</h1>
            {/* Tablet dan laptop (tugas 64): form tidak melebar melebihi 42rem. */}
            <Card className="md:max-w-2xl">
                <CardContent>
                    <form onSubmit={submit}>
                        <FieldGroup>
                            <CustomerFormFields
                                data={form.data}
                                setData={form.setData}
                                errors={form.errors}
                                saleTypes={saleTypes}
                            />
                            <Field>
                                <Button type="submit" disabled={form.processing}>
                                    Simpan
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={form.processing}
                                    onClick={() => save('add_another')}
                                >
                                    Simpan dan tambah lagi
                                </Button>
                            </Field>
                        </FieldGroup>
                    </form>
                </CardContent>
            </Card>
        </AppLayout>
    );
}
```

#### `resources/js/pages/customers/edit.tsx`

Ganti (1 dari 2):

```tsx
import { CustomerFormFields, type CustomerFormData } from '@/components/customer-form-fields';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { Customer, Option } from '@/types';

// Ubah pelanggan (tugas 05, React sejak tugas 48).
```

menjadi:

```tsx
import { CustomerFormFields, type CustomerFormData } from '@/components/customer-form-fields';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Field, FieldGroup } from '@/components/ui/field';
import type { Customer, Option } from '@/types';

// Ubah pelanggan (tugas 05, React sejak tugas 48).
```

Ganti (2 dari 2):

```tsx
            {/* Tablet dan laptop (tugas 64): form tidak melebar melebihi 42rem. */}
            <Card className="md:max-w-2xl">
                <CardContent>
                    <form onSubmit={submit} className="grid gap-4">
                        <CustomerFormFields
                            data={form.data}
                            setData={form.setData}
                            errors={form.errors}
                            saleTypes={saleTypes}
                        />
                        <Button type="submit" disabled={form.processing}>
                            Simpan
                        </Button>
                    </form>
                </CardContent>
            </Card>
```

menjadi:

```tsx
            {/* Tablet dan laptop (tugas 64): form tidak melebar melebihi 42rem. */}
            <Card className="md:max-w-2xl">
                <CardContent>
                    <form onSubmit={submit}>
                        <FieldGroup>
                            <CustomerFormFields
                                data={form.data}
                                setData={form.setData}
                                errors={form.errors}
                                saleTypes={saleTypes}
                            />
                            <Field>
                                <Button type="submit" disabled={form.processing}>
                                    Simpan
                                </Button>
                            </Field>
                        </FieldGroup>
                    </form>
                </CardContent>
            </Card>
```

#### `resources/js/pages/customers/index.tsx`

Ganti (1 dari 2):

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
```

menjadi:

```tsx
import { Head, Link, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Pagination } from '@/components/pagination';
import { ResponsiveList, listRowClass } from '@/components/responsive-list';
import { Button } from '@/components/ui/button';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import type { Customer, Paginated } from '@/types';

// Kolom tabel di laptop (tugas 64): nama dan alamat, nomor HP.
```

Ganti (2 dari 2):

```tsx
                </Button>
            </div>

            <form onSubmit={submit} className="mb-3 md:max-w-md">
                <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari nama atau nomor HP"
                    aria-label="Cari"
                />
            </form>

            {customers.data.length === 0 ? (
```

menjadi:

```tsx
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
```

#### `resources/js/pages/customers/show.tsx`

Ganti (1 dari 3):

```tsx
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ProductPicker } from '@/components/product-picker';
```

menjadi:

```tsx
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FieldGroup, Field as FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ProductPicker } from '@/components/product-picker';
```

Ganti (2 dari 3):

```tsx
    }

    return (
        <form onSubmit={submit} className="grid gap-3">
            <Field id="product_id" label="Barang" error={form.errors.product_id}>
                <ProductPicker
                    id="product_id"
                    products={products.map((product) => ({
                        key: String(product.id),
                        name: product.name,
                        unit: product.unit,
                        code: product.code,
                        sell_price: product.sell_price,
                    }))}
                    value={form.data.product_id}
                    onChange={(key) => form.setData('product_id', key)}
                    invalid={!!form.errors.product_id}
                />
            </Field>
            <Field id="special_sell_price" label="Harga pelanggan" error={form.errors.sell_price}>
                <RupiahInput
                    id="special_sell_price"
                    value={form.data.sell_price}
                    onValueChange={(value) => form.setData('sell_price', value)}
                    aria-invalid={!!form.errors.sell_price}
                    required
                />
            </Field>
            <Field
                id="special_note"
                label="Catatan"
                error={form.errors.note}
                hint="Jika barang sudah punya harga khusus, harga lama diganti mulai sekarang."
            >
                <Input
                    id="special_note"
                    value={form.data.note}
                    onChange={(e) => form.setData('note', e.target.value)}
                />
            </Field>
            <Button type="submit" disabled={form.processing}>
                Simpan harga khusus
            </Button>
        </form>
    );
}
```

menjadi:

```tsx
    }

    return (
        <form onSubmit={submit}>
            <FieldGroup>
                <Field id="product_id" label="Barang" error={form.errors.product_id}>
                    <ProductPicker
                        id="product_id"
                        products={products.map((product) => ({
                            key: String(product.id),
                            name: product.name,
                            unit: product.unit,
                            code: product.code,
                            sell_price: product.sell_price,
                        }))}
                        value={form.data.product_id}
                        onChange={(key) => form.setData('product_id', key)}
                        invalid={!!form.errors.product_id}
                    />
                </Field>
                <Field id="special_sell_price" label="Harga pelanggan" error={form.errors.sell_price}>
                    <RupiahInput
                        id="special_sell_price"
                        value={form.data.sell_price}
                        onValueChange={(value) => form.setData('sell_price', value)}
                        aria-invalid={!!form.errors.sell_price}
                        required
                    />
                </Field>
                <Field
                    id="special_note"
                    label="Catatan"
                    error={form.errors.note}
                    hint="Jika barang sudah punya harga khusus, harga lama diganti mulai sekarang."
                >
                    <Input
                        id="special_note"
                        value={form.data.note}
                        onChange={(e) => form.setData('note', e.target.value)}
                    />
                </Field>
                <FieldRoot>
                    <Button type="submit" disabled={form.processing}>
                        Simpan harga khusus
                    </Button>
                </FieldRoot>
            </FieldGroup>
        </form>
    );
}
```

Ganti (3 dari 3):

```tsx
            <Head title={customer.display_name} />
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <h1 className="min-w-0 text-2xl font-semibold wrap-anywhere">{customer.display_name}</h1>
                <div className="flex gap-2">
                    <Button asChild variant="outline" size="sm">
                        <Link href={`/customers/${customer.id}/edit`}>Ubah</Link>
                    </Button>
```

menjadi:

```tsx
            <Head title={customer.display_name} />
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <h1 className="min-w-0 text-2xl font-semibold wrap-anywhere">{customer.display_name}</h1>
                <div className="flex flex-wrap gap-2">
                    <Button asChild variant="outline" size="sm">
                        <Link href={`/customers/${customer.id}/edit`}>Ubah</Link>
                    </Button>
```

#### `resources/js/pages/products/bulk-price.tsx`

Ganti (1 dari 6):

```tsx
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { useRef, useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Field } from '@/components/field';
import { RupiahInput } from '@/components/rupiah-input';
```

menjadi:

```tsx
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { useRef, useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Field } from '@/components/field';
import { RupiahInput } from '@/components/rupiah-input';
```

Ganti (2 dari 6):

```tsx
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import { rupiah } from '@/lib/format';
```

menjadi:

```tsx
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { FieldGroup, FieldLabel, Field as FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { NativeSelect } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import { rupiah } from '@/lib/format';
```

Ganti (3 dari 6):

```tsx
                {/* Tablet dan laptop: daftar barang di kiri, isian perubahan di kanan. */}
                <div className="md:grid md:grid-cols-[minmax(0,1fr)_16rem] md:items-start md:gap-x-4 xl:grid-cols-[minmax(0,1fr)_19rem] xl:gap-x-6">
                    <div className="mb-3">
                        <Input
                            type="search"
                            className="mb-3"
                            placeholder="Cari nama atau kode"
                            aria-label="Cari"
                            autoComplete="off"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            // Enter di kolom cari tidak mengirim form pratinjau.
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') e.preventDefault();
                            }}
                        />
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <Checkbox
                                    id={id('check-all')}
                                    checked={allVisibleChecked ? true : checkedVisible > 0 ? 'indeterminate' : false}
                                    onCheckedChange={toggleVisible}
                                />
                                <Label htmlFor={id('check-all')} className="font-semibold">
                                    Pilih semua ({selectableIds.length})
                                </Label>
                            </div>
                            <Badge data-selected-count>{selected.size} barang dipilih</Badge>
                        </div>
                        <div className="mb-2 flex items-center gap-2">
                            <Switch id={id('only-selected')} checked={onlySelected} onCheckedChange={setOnlySelected} />
                            <Label htmlFor={id('only-selected')}>Tampilkan hanya yang dipilih</Label>
                        </div>
                        <div className="max-h-[60vh] divide-y overflow-y-auto rounded-md border">
                            {products.map((product) => {
                                const other = takenBy(product.id);
```

menjadi:

```tsx
                {/* Tablet dan laptop: daftar barang di kiri, isian perubahan di kanan. */}
                <div className="md:grid md:grid-cols-[minmax(0,1fr)_16rem] md:items-start md:gap-x-4 xl:grid-cols-[minmax(0,1fr)_19rem] xl:gap-x-6">
                    <div className="mb-3">
                        <InputGroup className="mb-3">
                            <InputGroupInput
                                type="search"
                                placeholder="Cari nama atau kode"
                                aria-label="Cari"
                                autoComplete="off"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                // Enter di kolom cari tidak mengirim form pratinjau.
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') e.preventDefault();
                                }}
                            />
                            <InputGroupAddon>
                                <Search />
                            </InputGroupAddon>
                        </InputGroup>
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                            <FieldRoot orientation="horizontal" className="w-auto">
                                <Checkbox
                                    id={id('check-all')}
                                    checked={allVisibleChecked ? true : checkedVisible > 0 ? 'indeterminate' : false}
                                    onCheckedChange={toggleVisible}
                                />
                                <FieldLabel htmlFor={id('check-all')}>Pilih semua ({selectableIds.length})</FieldLabel>
                            </FieldRoot>
                            <Badge data-selected-count>{selected.size} barang dipilih</Badge>
                        </div>
                        <FieldRoot orientation="horizontal" className="mb-2">
                            <Switch id={id('only-selected')} checked={onlySelected} onCheckedChange={setOnlySelected} />
                            <FieldLabel htmlFor={id('only-selected')} className="font-normal">
                                Tampilkan hanya yang dipilih
                            </FieldLabel>
                        </FieldRoot>
                        <div className="max-h-[60vh] divide-y overflow-y-auto rounded-md border">
                            {products.map((product) => {
                                const other = takenBy(product.id);
```

Ganti (4 dari 6):

```tsx
                        )}
                    </div>

                    <div className="grid gap-3">
                        <Field id={id('direction')} label="Arah perubahan" error={error('direction')}>
                            <NativeSelect
                                id={id('direction')}
```

menjadi:

```tsx
                        )}
                    </div>

                    <FieldGroup>
                        <Field id={id('direction')} label="Arah perubahan" error={error('direction')}>
                            <NativeSelect
                                id={id('direction')}
```

Ganti (5 dari 6):

```tsx
                                onValueChange={(value) => onChange({ cost_amount: value })}
                            />
                        </Field>
                    </div>
                </div>
            </CardContent>
        </Card>
```

menjadi:

```tsx
                                onValueChange={(value) => onChange({ cost_amount: value })}
                            />
                        </Field>
                    </FieldGroup>
                </div>
            </CardContent>
        </Card>
```

Ganti (6 dari 6):

```tsx
                    </Button>

                    <Card className="mb-3">
                        <CardContent className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
                            <Field id="effective_from" label="Berlaku mulai" error={form.errors.effective_from}>
                                <Input
                                    id="effective_from"
                                    type="datetime-local"
                                    value={form.data.effective_from}
                                    onChange={(e) => form.setData('effective_from', e.target.value)}
                                    required
                                />
                            </Field>
                            <div className="flex items-center gap-2 md:h-9">
                                <Checkbox
                                    id="include_customer_prices"
                                    checked={form.data.include_customer_prices}
                                    onCheckedChange={(checked) =>
                                        form.setData('include_customer_prices', checked === true)
                                    }
                                />
                                <Label htmlFor="include_customer_prices">Ubah juga harga pelanggan</Label>
                            </div>
                            <Button type="submit" disabled={form.processing} className="md:col-span-2">
                                Lihat pratinjau
                            </Button>
                        </CardContent>
                    </Card>
                </form>
```

menjadi:

```tsx
                    </Button>

                    <Card className="mb-3">
                        <CardContent>
                            <FieldGroup>
                                <Field id="effective_from" label="Berlaku mulai" error={form.errors.effective_from}>
                                    <Input
                                        id="effective_from"
                                        type="datetime-local"
                                        value={form.data.effective_from}
                                        onChange={(e) => form.setData('effective_from', e.target.value)}
                                        required
                                    />
                                </Field>
                                <FieldRoot orientation="horizontal">
                                    <Checkbox
                                        id="include_customer_prices"
                                        checked={form.data.include_customer_prices}
                                        onCheckedChange={(checked) =>
                                            form.setData('include_customer_prices', checked === true)
                                        }
                                    />
                                    <FieldLabel htmlFor="include_customer_prices" className="font-normal">
                                        Ubah juga harga pelanggan
                                    </FieldLabel>
                                </FieldRoot>
                                <FieldRoot>
                                    <Button type="submit" disabled={form.processing}>
                                        Lihat pratinjau
                                    </Button>
                                </FieldRoot>
                            </FieldGroup>
                        </CardContent>
                    </Card>
                </form>
```

#### `resources/js/pages/products/create.tsx`

Ganti (1 dari 2):

```tsx
import { ProductFormFields, type ProductFormData } from '@/components/product-form-fields';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

const empty: ProductFormData = {
    name: '',
```

menjadi:

```tsx
import { ProductFormFields, type ProductFormData } from '@/components/product-form-fields';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Field, FieldGroup } from '@/components/ui/field';

const empty: ProductFormData = {
    name: '',
```

Ganti (2 dari 2):

```tsx
            {/* Tablet dan laptop (tugas 64): form tidak melebar melebihi 42rem. */}
            <Card className="md:max-w-2xl">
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
                            <Button
                                type="button"
                                variant="outline"
                                disabled={form.processing}
                                onClick={() => save('add_another')}
                            >
                                Simpan dan tambah lagi
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
```

menjadi:

```tsx
            {/* Tablet dan laptop (tugas 64): form tidak melebar melebihi 42rem. */}
            <Card className="md:max-w-2xl">
                <CardContent>
                    <form onSubmit={submit}>
                        <FieldGroup>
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
                            <Field>
                                <Button type="submit" disabled={form.processing}>
                                    Simpan
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={form.processing}
                                    onClick={() => save('add_another')}
                                >
                                    Simpan dan tambah lagi
                                </Button>
                            </Field>
                        </FieldGroup>
                    </form>
                </CardContent>
            </Card>
```

#### `resources/js/pages/products/edit.tsx`

Ganti (1 dari 2):

```tsx
import { ProductFormFields, type ProductFormData } from '@/components/product-form-fields';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { Product } from '@/types';

// Ubah barang (tugas 04, React sejak tugas 46). Harga diubah lewat "Tambah harga baru" di halaman detail.
```

menjadi:

```tsx
import { ProductFormFields, type ProductFormData } from '@/components/product-form-fields';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Field, FieldGroup } from '@/components/ui/field';
import type { Product } from '@/types';

// Ubah barang (tugas 04, React sejak tugas 46). Harga diubah lewat "Tambah harga baru" di halaman detail.
```

Ganti (2 dari 2):

```tsx
            {/* Tablet dan laptop (tugas 64): form tidak melebar melebihi 42rem. */}
            <Card className="md:max-w-2xl">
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
```

menjadi:

```tsx
            {/* Tablet dan laptop (tugas 64): form tidak melebar melebihi 42rem. */}
            <Card className="md:max-w-2xl">
                <CardContent>
                    <form onSubmit={submit}>
                        <FieldGroup>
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
                            <Field>
                                <Button type="submit" disabled={form.processing}>
                                    Simpan
                                </Button>
                            </Field>
                        </FieldGroup>
                    </form>
                </CardContent>
            </Card>
```

#### `resources/js/pages/products/index.tsx`

Ganti seluruh isi file dengan:

```tsx
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { askConfirm } from '@/components/confirm-dialog';
import { ChipInput, withDraft } from '@/components/chip-input';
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
    FieldLabel,
    FieldLegend,
    Field as FieldRoot,
    FieldSet,
} from '@/components/ui/field';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { NativeSelect } from '@/components/ui/native-select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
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

function FilterForm({
    filters,
    statuses,
    units,
    tags,
    sorts,
    filtersOpen,
}: Omit<Props, 'products' | 'filterQuery' | 'bulkActions'>) {
    const { errors } = usePage<SharedProps>().props;
    const [values, setValues] = useState<Filters>(filters);
    const [open, setOpen] = useState(filtersOpen);

    const set = <K extends keyof Filters>(key: K, value: Filters[K]) =>
        setValues((current) => ({ ...current, [key]: value }));

    function submit(event: FormEvent) {
        event.preventDefault();
        // Kolom kosong tidak ikut dikirim, agar URL tetap pendek seperti form GET biasa.
        const query = Object.fromEntries(
            Object.entries(values).filter(([, value]) => (Array.isArray(value) ? value.length > 0 : value !== '')),
        );
        router.get('/products', query);
    }

    return (
        <Card className="mb-3 xl:sticky xl:top-20 xl:row-span-4">
            <CardHeader className="hidden xl:grid">
                <CardTitle>
                    <h2>Filter</h2>
                </CardTitle>
            </CardHeader>
            <CardContent>
                {/* Sejak tugas 99: FieldGroup, InputGroup, dan ToggleGroup resmi shadcn. */}
                <form onSubmit={submit}>
                    <FieldGroup>
                        <InputGroup>
                            <InputGroupInput
                                value={values.q}
                                onChange={(e) => set('q', e.target.value)}
                                placeholder="Cari nama atau kode"
                                aria-label="Cari"
                            />
                            <InputGroupAddon>
                                <Search />
                            </InputGroupAddon>
                        </InputGroup>
                        <div className="grid grid-cols-2 items-start gap-3">
                            <Field id="filter-status" label="Status" hideLabel>
                                <NativeSelect
                                    id="filter-status"
                                    value={values.status}
                                    onChange={(e) => set('status', e.target.value)}
                                >
                                    <option value="">Semua</option>
                                    {statuses.map((status) => (
                                        <option key={status.value} value={status.value}>
                                            {status.label}
                                        </option>
                                    ))}
                                </NativeSelect>
                            </Field>
                            <Field id="filter-sort" label="Urutkan" hideLabel>
                                <NativeSelect
                                    id="filter-sort"
                                    value={values.sort}
                                    onChange={(e) => set('sort', e.target.value)}
                                >
                                    {sorts.map((sort) => (
                                        <option key={sort.value} value={sort.value}>
                                            {sort.label}
                                        </option>
                                    ))}
                                </NativeSelect>
                            </Field>
                        </div>

                        <FieldGroup id="productFilters" className={cn(!open && 'hidden xl:flex')}>
                            <Field id="filter-unit" label="Satuan">
                                <NativeSelect
                                    id="filter-unit"
                                    value={values.unit}
                                    onChange={(e) => set('unit', e.target.value)}
                                >
                                    <option value="">Semua satuan</option>
                                    {units.map((unit) => (
                                        <option key={unit} value={unit}>
                                            {unit}
                                        </option>
                                    ))}
                                </NativeSelect>
                            </Field>
                            <FieldSet>
                                <FieldLegend variant="label">
                                    Tag{' '}
                                    <span className="font-normal text-muted-foreground">(pilih satu atau lebih)</span>
                                </FieldLegend>
                                {tags.length === 0 ? (
                                    <FieldDescription>Belum ada tag.</FieldDescription>
                                ) : (
                                    <ToggleGroup
                                        type="multiple"
                                        variant="outline"
                                        size="sm"
                                        spacing={1}
                                        className="flex-wrap"
                                        value={values.tags}
                                        onValueChange={(value) => set('tags', value)}
                                    >
                                        {tags.map((tag) => (
                                            <ToggleGroupItem key={tag} value={tag} className="max-w-full">
                                                <span className="truncate">{tag}</span>
                                            </ToggleGroupItem>
                                        ))}
                                    </ToggleGroup>
                                )}
                            </FieldSet>
                            <div className="grid grid-cols-2 items-start gap-3">
                                <Field id="filter-min-price" label="Harga minimal" error={errors.min_price}>
                                    <RupiahInput
                                        id="filter-min-price"
                                        value={values.min_price}
                                        onValueChange={(v) => set('min_price', v)}
                                    />
                                </Field>
                                <Field id="filter-max-price" label="Harga maksimal" error={errors.max_price}>
                                    <RupiahInput
                                        id="filter-max-price"
                                        value={values.max_price}
                                        onValueChange={(v) => set('max_price', v)}
                                    />
                                </Field>
                            </div>
                        </FieldGroup>

                        <FieldRoot orientation="horizontal">
                            <Button type="submit" variant="outline">
                                Cari
                            </Button>
                            <Button
                                type="button"
                                variant="link"
                                className="xl:hidden"
                                aria-expanded={open}
                                aria-controls="productFilters"
                                onClick={() => setOpen(!open)}
                            >
                                Filter lainnya
                            </Button>
                            <Button asChild variant="link" className="ml-auto">
                                <Link href="/products">Reset</Link>
                            </Button>
                        </FieldRoot>
                    </FieldGroup>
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
    const bulkError =
        BULK_ERROR_KEYS.map((key) => errors[key]).find(Boolean) ??
        Object.entries(errors).find(([key]) => key.startsWith('tags.'))?.[1];

    function toggleProduct(id: number) {
        const ids = form.data.product_ids;
        form.setData('product_ids', ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
    }

    function togglePage() {
        form.setData('product_ids', allPageChecked ? [] : pageIds);
    }

    async function submitBulk(event: FormEvent) {
        event.preventDefault();
        const label = bulkActions.find((action) => action.value === form.data.action)?.label ?? '';

        if (!(await askConfirm(`${label} untuk ${selectedCount} barang?`))) {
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
                <div className="flex flex-wrap gap-2">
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
                            <CardHeader>
                                <CardTitle>
                                    <h2>Aksi massal</h2>
                                </CardTitle>
                                <CardAction className="text-sm text-muted-foreground">
                                    {selectedCount} barang dipilih
                                </CardAction>
                            </CardHeader>
                            <CardContent>
                                <form onSubmit={submitBulk}>
                                    <FieldGroup>
                                        {bulkError && (
                                            <Alert variant="destructive">
                                                <AlertDescription>{bulkError}</AlertDescription>
                                            </Alert>
                                        )}
                                        <FieldGroup className="gap-3">
                                            <FieldRoot orientation="horizontal">
                                                <Checkbox
                                                    id="bulk-check-page"
                                                    checked={allPageChecked}
                                                    disabled={filtered}
                                                    onCheckedChange={togglePage}
                                                />
                                                <FieldLabel htmlFor="bulk-check-page" className="font-normal">
                                                    Pilih semua di halaman ini
                                                </FieldLabel>
                                            </FieldRoot>
                                            <FieldRoot orientation="horizontal">
                                                <Checkbox
                                                    id="bulk-scope-filtered"
                                                    checked={filtered}
                                                    onCheckedChange={(checked) =>
                                                        form.setData(
                                                            'scope',
                                                            checked === true ? 'filtered' : 'selected',
                                                        )
                                                    }
                                                />
                                                <FieldLabel htmlFor="bulk-scope-filtered" className="font-normal">
                                                    Pilih semua {products.total} barang hasil filter
                                                </FieldLabel>
                                            </FieldRoot>
                                        </FieldGroup>
                                        <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                                            <Field id="bulk-action" label="Aksi">
                                                <NativeSelect
                                                    id="bulk-action"
                                                    value={form.data.action}
                                                    onChange={(e) => form.setData('action', e.target.value)}
                                                >
                                                    <option value="">Pilih aksi</option>
                                                    {bulkActions.map((action) => (
                                                        <option key={action.value} value={action.value}>
                                                            {action.label}
                                                        </option>
                                                    ))}
                                                </NativeSelect>
                                            </Field>
                                            {(form.data.action === 'add_tags' ||
                                                form.data.action === 'remove_tags') && (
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
                                                    <NativeSelect
                                                        id="bulk-status"
                                                        value={form.data.new_status}
                                                        onChange={(e) => form.setData('new_status', e.target.value)}
                                                    >
                                                        <option value="active">Aktif</option>
                                                        <option value="inactive">Nonaktif</option>
                                                    </NativeSelect>
                                                </Field>
                                            )}
                                            {form.data.action === 'set_unit' && (
                                                <Field
                                                    id="bulk-unit"
                                                    label="Satuan baru"
                                                    hint="Barang yang sudah dipakai di transaksi dilewati."
                                                    className="md:col-span-2"
                                                >
                                                    <NativeSelect
                                                        id="bulk-unit"
                                                        value={form.data.new_unit}
                                                        onChange={(e) => form.setData('new_unit', e.target.value)}
                                                    >
                                                        {units.map((unit) => (
                                                            <option key={unit} value={unit}>
                                                                {unit}
                                                            </option>
                                                        ))}
                                                    </NativeSelect>
                                                </Field>
                                            )}
                                        </div>
                                        <FieldRoot orientation="horizontal">
                                            <Button
                                                type="submit"
                                                disabled={
                                                    selectedCount === 0 || form.data.action === '' || form.processing
                                                }
                                            >
                                                Terapkan
                                            </Button>
                                        </FieldRoot>
                                    </FieldGroup>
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

#### `resources/js/pages/products/show.tsx`

Ganti (1 dari 2):

```tsx
import { TagList } from '@/components/tag-list';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { quantity, rupiah, thousands } from '@/lib/format';
```

menjadi:

```tsx
import { TagList } from '@/components/tag-list';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FieldGroup, Field as FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { quantity, rupiah, thousands } from '@/lib/format';
```

Ganti (2 dari 2):

```tsx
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
                <RupiahInput
                    id="cost_price"
                    value={form.data.cost_price}
                    onValueChange={(value) => form.setData('cost_price', value)}
                />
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
```

menjadi:

```tsx
    }

    return (
        <form onSubmit={submit}>
            <FieldGroup>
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
                    <RupiahInput
                        id="cost_price"
                        value={form.data.cost_price}
                        onValueChange={(value) => form.setData('cost_price', value)}
                    />
                </Field>
                <Field id="note" label="Catatan" error={form.errors.note}>
                    <Input id="note" value={form.data.note} onChange={(e) => form.setData('note', e.target.value)} />
                </Field>
                <FieldRoot>
                    <Button type="submit" disabled={form.processing}>
                        Simpan harga
                    </Button>
                </FieldRoot>
            </FieldGroup>
        </form>
    );
}
```

#### `resources/js/pages/transactions/index.tsx`

Ganti (1 dari 4):

```tsx
import { Head, Link, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Field } from '@/components/field';
import { Pagination } from '@/components/pagination';
```

menjadi:

```tsx
import { Head, Link, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Field } from '@/components/field';
import { Pagination } from '@/components/pagination';
```

Ganti (2 dari 4):

```tsx
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { rupiah } from '@/lib/format';
import { cn } from '@/lib/utils';
```

menjadi:

```tsx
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

Ganti (3 dari 4):

```tsx
            <Head title="Transaksi" />
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-2xl font-semibold">Transaksi</h1>
                <div className="flex gap-2">
                    <Button asChild variant="outline" size="sm">
                        <Link href="/transactions/bulk">Input terlewat</Link>
                    </Button>
```

menjadi:

```tsx
            <Head title="Transaksi" />
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-2xl font-semibold">Transaksi</h1>
                <div className="flex flex-wrap gap-2">
                    <Button asChild variant="outline" size="sm">
                        <Link href="/transactions/bulk">Input terlewat</Link>
                    </Button>
```

Ganti (4 dari 4):

```tsx

            <Card className="mb-3">
                <CardContent>
                    <form
                        key={JSON.stringify(filters)}
                        onSubmit={submit}
                        className="grid grid-cols-2 items-end gap-2 md:grid-cols-4 xl:grid-cols-6"
                    >
                        <Input
                            className="col-span-2 md:col-span-4 xl:col-span-2"
                            value={values.q}
                            onChange={(e) => set('q', e.target.value)}
                            placeholder="Cari nomor atau nama pelanggan"
                            aria-label="Cari"
                        />
                        <Field id="from" label="Dari">
                            <Input
                                id="from"
                                type="date"
                                value={values.from}
                                onChange={(e) => set('from', e.target.value)}
                            />
                        </Field>
                        <Field id="to" label="Sampai">
                            <Input id="to" type="date" value={values.to} onChange={(e) => set('to', e.target.value)} />
                        </Field>
                        <NativeSelect
                            value={values.status}
                            onChange={(e) => set('status', e.target.value)}
                            aria-label="Status"
                        >
                            <option value="">Semua status</option>
                            {statuses.map((status) => (
                                <option key={status.value} value={status.value}>
                                    {status.label}
                                </option>
                            ))}
                        </NativeSelect>
                        <NativeSelect
                            value={values.payment_status}
                            onChange={(e) => set('payment_status', e.target.value)}
                            aria-label="Status bayar"
                        >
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
```

menjadi:

```tsx

            <Card className="mb-3">
                <CardContent>
                    {/* Sejak tugas 99: FieldGroup dan InputGroup resmi shadcn. */}
                    <form key={JSON.stringify(filters)} onSubmit={submit}>
                        <FieldGroup>
                            <InputGroup>
                                <InputGroupInput
                                    value={values.q}
                                    onChange={(e) => set('q', e.target.value)}
                                    placeholder="Cari nomor atau nama pelanggan"
                                    aria-label="Cari"
                                />
                                <InputGroupAddon>
                                    <Search />
                                </InputGroupAddon>
                            </InputGroup>
                            <div className="grid grid-cols-2 items-end gap-3 md:grid-cols-4">
                                <Field id="from" label="Dari">
                                    <Input
                                        id="from"
                                        type="date"
                                        value={values.from}
                                        onChange={(e) => set('from', e.target.value)}
                                    />
                                </Field>
                                <Field id="to" label="Sampai">
                                    <Input
                                        id="to"
                                        type="date"
                                        value={values.to}
                                        onChange={(e) => set('to', e.target.value)}
                                    />
                                </Field>
                                <Field id="filter-status" label="Status" hideLabel>
                                    <NativeSelect
                                        id="filter-status"
                                        value={values.status}
                                        onChange={(e) => set('status', e.target.value)}
                                    >
                                        <option value="">Semua status</option>
                                        {statuses.map((status) => (
                                            <option key={status.value} value={status.value}>
                                                {status.label}
                                            </option>
                                        ))}
                                    </NativeSelect>
                                </Field>
                                <Field id="filter-payment-status" label="Status bayar" hideLabel>
                                    <NativeSelect
                                        id="filter-payment-status"
                                        value={values.payment_status}
                                        onChange={(e) => set('payment_status', e.target.value)}
                                    >
                                        <option value="">Semua status bayar</option>
                                        {paymentStatuses.map((status) => (
                                            <option key={status.value} value={status.value}>
                                                {status.label}
                                            </option>
                                        ))}
                                    </NativeSelect>
                                </Field>
                            </div>
                            <FieldRoot orientation="horizontal">
                                <Button type="submit" variant="outline">
                                    Terapkan
                                </Button>
                                <Button asChild variant="link">
                                    <Link href="/transactions">Reset</Link>
                                </Button>
                            </FieldRoot>
                        </FieldGroup>
                    </form>
                </CardContent>
            </Card>
```

#### `resources/js/pages/transactions/show.tsx`

Ganti (1 dari 3):

```tsx
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { quantity, rupiah, thousands } from '@/lib/format';
```

menjadi:

```tsx
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FieldGroup, Field as FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { quantity, rupiah, thousands } from '@/lib/format';
```

Ganti (2 dari 3):

```tsx
    }

    return (
        <form onSubmit={submit} className="mb-4 grid gap-2">
            <Field id="payment_status" label="Status bayar">
                <NativeSelect
                    id="payment_status"
                    value={form.data.payment_status}
                    onChange={(e) => form.setData('payment_status', e.target.value)}
                >
                    {paymentStatuses.map((status) => (
                        <option key={status.value} value={status.value}>
                            {status.label}
                        </option>
                    ))}
                </NativeSelect>
            </Field>
            <Field
                id="paid_amount"
                label="Nominal dibayar"
                error={form.errors.paid_amount}
                hint="Wajib diisi jika status bayar Sebagian. Isi total yang sudah dibayar sampai sekarang."
            >
                <RupiahInput
                    id="paid_amount"
                    value={form.data.paid_amount}
                    onValueChange={(value) => form.setData('paid_amount', value)}
                    aria-invalid={!!form.errors.paid_amount}
                />
            </Field>
            <Button type="submit" variant="outline" disabled={form.processing}>
                Simpan status bayar
            </Button>
        </form>
    );
}
```

menjadi:

```tsx
    }

    return (
        <form onSubmit={submit} className="mb-6">
            <FieldGroup>
                <Field id="payment_status" label="Status bayar">
                    <NativeSelect
                        id="payment_status"
                        value={form.data.payment_status}
                        onChange={(e) => form.setData('payment_status', e.target.value)}
                    >
                        {paymentStatuses.map((status) => (
                            <option key={status.value} value={status.value}>
                                {status.label}
                            </option>
                        ))}
                    </NativeSelect>
                </Field>
                <Field
                    id="paid_amount"
                    label="Nominal dibayar"
                    error={form.errors.paid_amount}
                    hint="Wajib diisi jika status bayar Sebagian. Isi total yang sudah dibayar sampai sekarang."
                >
                    <RupiahInput
                        id="paid_amount"
                        value={form.data.paid_amount}
                        onValueChange={(value) => form.setData('paid_amount', value)}
                        aria-invalid={!!form.errors.paid_amount}
                    />
                </Field>
                <FieldRoot>
                    <Button type="submit" variant="outline" disabled={form.processing}>
                        Simpan status bayar
                    </Button>
                </FieldRoot>
            </FieldGroup>
        </form>
    );
}
```

Ganti (3 dari 3):

```tsx
    }

    return (
        <form onSubmit={submit} className="grid gap-2">
            <Input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Alasan pembatalan (opsional)"
                aria-label="Alasan pembatalan"
            />
            <Button type="submit" variant="destructive">
                Batalkan transaksi
            </Button>
        </form>
    );
}
```

menjadi:

```tsx
    }

    return (
        <form onSubmit={submit}>
            <FieldGroup>
                <Field id="cancel_reason" label="Alasan pembatalan" hideLabel>
                    <Input
                        id="cancel_reason"
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Alasan pembatalan (opsional)"
                    />
                </Field>
                <FieldRoot>
                    <Button type="submit" variant="destructive">
                        Batalkan transaksi
                    </Button>
                </FieldRoot>
            </FieldGroup>
        </form>
    );
}
```

#### `tests/e2e/shadcn-resmi.spec.js`

Ganti (1 dari 1):

```js
    });
});

test.describe('Tugas 98: toast dan peringatan koneksi', () => {
    test('pesan berhasil tampil sebagai toast Sonner lalu hilang sendiri', async ({ page }) => {
        await page.goto('/customers/create');
```

menjadi:

```js
    });
});

test.describe('Tugas 99: form memakai FieldGroup, InputGroup, dan ToggleGroup', () => {
    test('form barang, kolom tag, dan filter tag memakai komponen resmi', async ({ page }) => {
        const suffix = Date.now();
        await page.goto('/products/create');
        await expect(page.locator('form [data-slot="field-group"]').first()).toBeVisible();

        const tag = page.getByRole('combobox', { name: 'Tag' });
        await expect(tag).toHaveAttribute('data-slot', 'input-group-control');
        await tag.fill(`Rak ${suffix}`);
        await tag.press('Enter');
        await expect(page.getByRole('button', { name: `Hapus tag Rak ${suffix}` })).toHaveAttribute(
            'data-slot',
            'badge',
        );

        await page.getByLabel('Nama').fill(`Barang Form ${suffix}`);
        await page.getByLabel('Satuan').selectOption('pcs');
        await page.getByLabel('Harga jual').fill('2500');
        await page.getByRole('button', { name: 'Simpan', exact: true }).click();
        await page.waitForURL(/\/products$/);

        await expect(page.getByLabel('Cari', { exact: true })).toHaveAttribute('data-slot', 'input-group-control');
        await expect(page.getByLabel('Urutkan')).toBeVisible();
        await page.getByRole('button', { name: 'Filter lainnya' }).click();
        const toggle = page.getByRole('button', { name: `Rak ${suffix}`, exact: true });
        await expect(toggle).toHaveAttribute('data-slot', 'toggle-group-item');
        await toggle.click();
        await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    });
});

test.describe('Tugas 98: toast dan peringatan koneksi', () => {
    test('pesan berhasil tampil sebagai toast Sonner lalu hilang sendiri', async ({ page }) => {
        await page.goto('/customers/create');
```

#### `tests/e2e/tag-chip.spec.js`

Ganti (1 dari 1):

```js
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);

    // Filter: Sembako saja, lalu Sembako ATAU Dapur.
    await page.getByRole('button', { name: 'Filter lainnya' }).click();
    await page.locator('label', { hasText: sembako }).click();
    await page.getByRole('button', { name: 'Cari' }).click();
    await expect(page.getByText(name.toUpperCase())).toBeVisible();
    await expect(page.getByText(other.toUpperCase())).toHaveCount(0);

    await page.locator('label', { hasText: dapur }).click();
    await page.getByRole('button', { name: 'Cari' }).click();
    await expect(page.getByText(name.toUpperCase())).toBeVisible();
    await expect(page.getByText(other.toUpperCase())).toBeVisible();
```

menjadi:

```js
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);

    // Filter: Sembako saja, lalu Sembako ATAU Dapur. Sejak tugas 99 pilihan tag memakai ToggleGroup resmi (tombol).
    await page.getByRole('button', { name: 'Filter lainnya' }).click();
    await page.getByRole('button', { name: sembako, exact: true }).click();
    await page.getByRole('button', { name: 'Cari' }).click();
    await expect(page.getByText(name.toUpperCase())).toBeVisible();
    await expect(page.getByText(other.toUpperCase())).toHaveCount(0);

    await page.getByRole('button', { name: dapur, exact: true }).click();
    await page.getByRole('button', { name: 'Cari' }).click();
    await expect(page.getByText(name.toUpperCase())).toBeVisible();
    await expect(page.getByText(other.toUpperCase())).toBeVisible();
```


### 3. Rapikan format

```bash
npx vp fmt resources/js/components/chip-input.tsx resources/js/components/field.tsx resources/js/components/product-picker.tsx resources/js/pages/auth/login.tsx resources/js/pages/customers/create.tsx resources/js/pages/customers/edit.tsx resources/js/pages/customers/index.tsx resources/js/pages/customers/show.tsx resources/js/pages/products/bulk-price.tsx resources/js/pages/products/create.tsx resources/js/pages/products/edit.tsx resources/js/pages/products/index.tsx resources/js/pages/products/show.tsx resources/js/pages/transactions/index.tsx resources/js/pages/transactions/show.tsx tests/e2e/shadcn-resmi.spec.js tests/e2e/tag-chip.spec.js
```

## Pemeriksaan manual

Di HP 320px: form tambah barang (ketik tag, Enter, ketuk chip untuk menghapus), filter barang ("Filter lainnya", pilih tag), filter transaksi, halaman masuk. Tidak ada kolom yang keluar dari kartu.

## Kriteria selesai

- [ ] `grep -rn "peer sr-only" resources/js` kosong.
- [ ] `npm run check` tanpa galat, peringatan tidak lebih dari 12.
- [ ] `npm run typecheck` lulus.
- [ ] `npm run test:unit` lulus (77 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus (393 tes).
- [ ] `npm run test:e2e` lulus (111 tes termasuk `setup`).

## Jangan lakukan

- Jangan memakai Popover atau Combobox untuk kolom tag.
- Jangan menampilkan label "Status" atau "Urutkan" di filter (pakai `hideLabel`).
