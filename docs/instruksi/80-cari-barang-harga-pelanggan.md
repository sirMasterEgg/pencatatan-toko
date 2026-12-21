# Tugas 80: Cari Barang di Form Harga Pelanggan

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, `00c-aturan-tampilan-tiga-layar.md`, `00d-aturan-empat-tampilan.md`, lalu `00e-aturan-harga-massal-lanjutan.md`
Prasyarat: tugas 01 sampai 79 selesai.

## Tujuan

Di halaman detail pelanggan, kolom "Barang" pada form harga khusus masih berupa dropdown berisi semua barang. Dengan ratusan barang, mencari satu barang di dropdown sangat lambat di HP. Setelah tugas ini, kolom "Barang" berupa kolom cari:

```
Barang
[gula pas            ]          ← ketik nama atau kode
┌───────────────────────────────┐
│ GULA PASIR (kg) - Rp18.000    │ ← ketuk untuk memilih
│ GULA PASIR KUNING (kg) - Rp…  │
└───────────────────────────────┘

setelah dipilih:
┌───────────────────────────────┐
│ GULA PASIR (kg) - Rp18.000  [Ganti] │
└───────────────────────────────┘
```

| Hal | Aturan |
|---|---|
| Tempat | Form harga khusus di `/customers/{id}` dan form harga khusus di detail pelanggan mode offline (`/offline`) |
| Cara mencari | `matchProducts(products, kata, true)` dari `lib/search.ts`: nama dan kode, tahan salah ketik, sama dengan pencarian server (tugas 28 dan 54). Tanpa minimal huruf (tugas 27) |
| Hasil | Paling banyak 20 barang, urutan dari `matchProducts`. Kolom kosong: tidak ada daftar. Tidak ada yang cocok: "Tidak ada barang yang cocok." |
| Teks tiap hasil | Sama dengan teks `<option>` lama: `NAMA (satuan) - Rp18.000` di halaman pelanggan, `NAMA (satuan)` di mode offline (di sana harga tidak ditampilkan, seperti sebelumnya) |
| Memilih | Ketuk hasil. Enter di kolom cari tidak mengirim form; jika hasilnya tepat satu, Enter memilih barang itu |
| Setelah dipilih | Kolom cari diganti kotak berisi barang terpilih (`data-selected-product`) dan tombol "Ganti". "Ganti" mengosongkan pilihan dan memunculkan kolom cari lagi |
| Yang dikirim | Tidak berubah: `product_id` (halaman pelanggan) dan `product_uuid` (mode offline) |
| Galat | Tidak berubah. Belum memilih barang tetap ditolak dengan pesan lama |

Kolom cari di halaman ubah harga massal **tidak** diubah (tetap penyaring sederhana dari tugas 31).

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 17 dan 48, form harga khusus | `<NativeSelect id="product_id">` berisi semua barang | `ProductPicker` dengan `id="product_id"`. Label tetap "Barang" |
| 57, mode offline | `<NativeSelect id="product_uuid">` | `ProductPicker` dengan `id="product_uuid"` |
| 48, props `selectableProducts` | `id`, `name`, `unit`, `sell_price` | Ditambah `code` |

### Tes lama yang diubah

Tes e2e yang memilih barang dengan `selectOption` di form harga khusus memang diubah, karena dropdown-nya tidak ada lagi. Hanya baris pemilihan barang yang diganti (langkah 6):

- `tests/e2e/harga-pelanggan.spec.js`: dua baris `getByLabel('Barang').selectOption(...)`.
- `tests/e2e/pelanggan-react.spec.js`: satu pemilihan barang.
- `tests/e2e/mode-offline.spec.js`: satu pemilihan barang.

## Yang dibuat

- `resources/js/lib/product-picker.ts`
- `resources/js/components/product-picker.tsx`
- `tests/js/product-picker.test.ts`
- `tests/e2e/cari-barang-harga-pelanggan.spec.js`

## Yang diubah

- `app/Http/Controllers/CustomerController.php`
- `resources/js/pages/customers/show.tsx`
- `resources/js/components/offline/local-catalog.tsx`
- `tests/Feature/CustomerPriceTest.php` (hanya menambah satu baris pemeriksaan)
- `tests/e2e/harga-pelanggan.spec.js`, `tests/e2e/pelanggan-react.spec.js`, `tests/e2e/mode-offline.spec.js`

## Langkah

### 1. Fungsi pencarian

Buat `resources/js/lib/product-picker.ts`:

```ts
import { rupiah } from '@/lib/format';
import { matchProducts } from '@/lib/search';

// Pilihan barang dengan kolom cari (tugas 80), dipakai form harga khusus di halaman pelanggan dan mode offline.

export type PickerProduct = {
    key: string; // id server sebagai teks, atau uuid di mode offline
    name: string;
    unit: string;
    code?: string | null;
    sell_price?: number | null; // tidak diisi di mode offline
};

export const MAX_PICKER_RESULTS = 20;

/** "NAMA (satuan) - Rp18.000", atau "NAMA (satuan)" jika harga tidak diisi. Sama dengan teks <option> lama. */
export function pickerLabel(product: PickerProduct): string {
    const price =
        product.sell_price === null || product.sell_price === undefined ? '' : ` - ${rupiah(product.sell_price)}`;

    return `${product.name} (${product.unit})${price}`;
}

/** Paling banyak 20 barang yang cocok dengan nama atau kode, tahan salah ketik (sama dengan server). */
export function pickerResults(products: PickerProduct[], term: string): PickerProduct[] {
    return matchProducts(products, term, true).slice(0, MAX_PICKER_RESULTS);
}
```

### 2. Komponen

Buat `resources/js/components/product-picker.tsx`:

```tsx
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { pickerLabel, pickerResults, type PickerProduct } from '@/lib/product-picker';

// Pilih satu barang dengan kolom cari, pengganti dropdown di form harga khusus (tugas 80).
// id dipasang di kolom cari, agar <Field id> dan getByLabel('Barang') tetap menemukannya.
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
            <div className="flex items-center justify-between gap-2 rounded-md border p-2" data-selected-product>
                <span className="min-w-0 break-words">{pickerLabel(selected)}</span>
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
            </div>
        );
    }

    const results = pickerResults(products, search);

    return (
        <div className="grid gap-2">
            <Input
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
            {search.trim() !== '' &&
                (results.length === 0 ? (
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
    );
}
```

### 3. Halaman pelanggan

`app/Http/Controllers/CustomerController.php`, di `show()`, ganti:

```php
            'selectableProducts' => Product::selectable()->with('currentPrice')->orderBy('name')->get()
                ->map(fn (Product $product) => [
                    'id' => $product->id,
                    'name' => $product->name,
                    'unit' => $product->unit,
                    'sell_price' => $product->currentPrice?->sell_price,
                ])->all(),
```

menjadi:

```php
            'selectableProducts' => Product::selectable()->with('currentPrice')->orderBy('name')->get()
                ->map(fn (Product $product) => [
                    'id' => $product->id,
                    'name' => $product->name,
                    'unit' => $product->unit,
                    // Kode ikut dicari di kolom cari barang (tugas 80).
                    'code' => $product->code,
                    'sell_price' => $product->currentPrice?->sell_price,
                ])->all(),
```

`resources/js/pages/customers/show.tsx`:

Ganti (1 dari 3):

```tsx
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { rupiah } from '@/lib/format';
```

menjadi:

```tsx
import { Input } from '@/components/ui/input';
import { ProductPicker } from '@/components/product-picker';
import { rupiah } from '@/lib/format';
```

Ganti (2 dari 3):

```tsx
type SelectableProduct = { id: number; name: string; unit: string; sell_price: number | null };
```

menjadi:

```tsx
type SelectableProduct = { id: number; name: string; unit: string; code: string | null; sell_price: number | null };
```

Ganti (3 dari 3):

```tsx
            <Field id="product_id" label="Barang" error={form.errors.product_id}>
                <NativeSelect
                    id="product_id"
                    value={form.data.product_id}
                    onChange={(e) => form.setData('product_id', e.target.value)}
                    aria-invalid={!!form.errors.product_id}
                    required
                >
                    <option value="">Pilih barang</option>
                    {products.map((product) => (
                        <option key={product.id} value={product.id}>
                            {product.name} ({product.unit})
                            {product.sell_price === null ? '' : ` - ${rupiah(product.sell_price)}`}
                        </option>
                    ))}
                </NativeSelect>
            </Field>
```

menjadi:

```tsx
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
```

`rupiah` masih dipakai di bagian lain halaman ini, jadi impornya tetap.

Tambahkan satu baris di `tests/Feature/CustomerPriceTest.php`, di tes yang berisi `->where('selectableProducts.0.id', $gula->id));`. Ganti baris itu menjadi:

```php
                ->where('selectableProducts.0.id', $gula->id)
                ->has('selectableProducts.0.code'));
```

### 4. Mode offline

`resources/js/components/offline/local-catalog.tsx`:

Ganti (1 dari 2):

```tsx
import { NativeSelect } from '@/components/ui/native-select';
```

menjadi:

```tsx
import { ProductPicker } from '@/components/product-picker';
```

Ganti (2 dari 2):

```tsx
                        <Field id="product_uuid" label="Barang" error={errors.product_uuid}>
                            <NativeSelect
                                id="product_uuid"
                                value={form.product_uuid}
                                onChange={(e) => setForm({ ...form, product_uuid: e.target.value })}
                            >
                                <option value="">Pilih barang</option>
                                {products.map((product) => (
                                    <option key={product.uuid} value={product.uuid}>
                                        {product.name} ({product.unit})
                                    </option>
                                ))}
                            </NativeSelect>
                        </Field>
```

menjadi:

```tsx
                        <Field id="product_uuid" label="Barang" error={errors.product_uuid}>
                            <ProductPicker
                                id="product_uuid"
                                products={products.map((product) => ({
                                    key: product.uuid,
                                    name: product.name,
                                    unit: product.unit,
                                    code: product.code,
                                }))}
                                value={form.product_uuid}
                                onChange={(key) => setForm({ ...form, product_uuid: key })}
                                invalid={!!errors.product_uuid}
                            />
                        </Field>
```

Setelah itu `grep -n NativeSelect resources/js/components/offline/local-catalog.tsx` harus kosong.

### 5. Tes Vitest

Buat `tests/js/product-picker.test.ts`:

```ts
import { describe, expect, it } from 'vite-plus/test';
import { MAX_PICKER_RESULTS, pickerLabel, pickerResults, type PickerProduct } from '@/lib/product-picker';

// Tugas 80: kolom cari barang di form harga khusus.

const item = (key: string, name: string, extra: Partial<PickerProduct> = {}): PickerProduct => ({
    key,
    name,
    unit: 'kg',
    ...extra,
});

describe('pickerLabel', () => {
    it('sama dengan teks pilihan lama', () => {
        expect(pickerLabel(item('1', 'GULA PASIR', { sell_price: 18000 }))).toBe('GULA PASIR (kg) - Rp18.000');
        expect(pickerLabel(item('1', 'GULA PASIR', { sell_price: null }))).toBe('GULA PASIR (kg)');
        expect(pickerLabel(item('u', 'GULA PASIR'))).toBe('GULA PASIR (kg)');
    });
});

describe('pickerResults', () => {
    const products = [
        item('1', 'GULA PASIR', { code: 'GP01' }),
        item('2', 'GULA MERAH'),
        item('3', 'KOPI BUBUK', { code: 'KB02' }),
    ];

    it('kosong tanpa kata kunci', () => {
        expect(pickerResults(products, '')).toEqual([]);
        expect(pickerResults(products, '   ')).toEqual([]);
    });

    it('mencari nama sejak huruf pertama, urut nama', () => {
        expect(pickerResults(products, 'gula').map((p) => p.key)).toEqual(['2', '1']);
        expect(pickerResults(products, 'g').map((p) => p.key)).toEqual(['2', '1']);
    });

    it('mencari kode', () => {
        expect(pickerResults(products, 'kb02').map((p) => p.key)).toEqual(['3']);
    });

    it('tahan salah ketik', () => {
        expect(pickerResults(products, 'kopo bubuk').map((p) => p.key)).toEqual(['3']);
    });

    it('paling banyak 20 hasil', () => {
        const many = Array.from({ length: 30 }, (_, i) => item(String(i), `BARANG ${String(i).padStart(2, '0')}`));

        expect(pickerResults(many, 'barang')).toHaveLength(MAX_PICKER_RESULTS);
    });
});
```

### 6. Tes e2e lama yang diubah

`tests/e2e/harga-pelanggan.spec.js`:

Ganti:

```js
    await page.getByLabel('Barang').selectOption({ label: `${product.toUpperCase()} (kg) - Rp18.000` });
```

menjadi:

```js
    await page.getByLabel('Barang', { exact: true }).fill(product);
    await page.getByRole('button', { name: `${product.toUpperCase()} (kg) - Rp18.000` }).click();
```

Ganti:

```js
    await page.getByLabel('Barang').selectOption({ label: `${product.toUpperCase()} (kg) - Rp20.000` });
```

menjadi:

```js
    await page.getByLabel('Barang', { exact: true }).fill(product);
    await page.getByRole('button', { name: `${product.toUpperCase()} (kg) - Rp20.000` }).click();
```

`tests/e2e/pelanggan-react.spec.js`, ganti:

```js
    await page
        .getByLabel('Barang', { exact: true })
        .selectOption({ label: `${product.toUpperCase()} (pcs) - Rp5.000` });
```

menjadi:

```js
    await page.getByLabel('Barang', { exact: true }).fill(product);
    await page.getByRole('button', { name: `${product.toUpperCase()} (pcs) - Rp5.000` }).click();
```

`tests/e2e/mode-offline.spec.js`, ganti:

```js
    await page.getByLabel('Barang', { exact: true }).selectOption({ label: `${product.toUpperCase()} (pcs)` });
```

menjadi:

```js
    await page.getByLabel('Barang', { exact: true }).fill(product);
    await page.getByRole('button', { name: `${product.toUpperCase()} (pcs)`, exact: true }).click();
```

Di `pelanggan-react.spec.js`, sesudah harga tersimpan ada pemeriksaan `await expect(page.getByLabel('Harga pelanggan')).toHaveValue('');`. Itu tetap benar karena form dimuat ulang (`key={priceHistory.length}`).

### 7. Tes e2e baru

Buat `tests/e2e/cari-barang-harga-pelanggan.spec.js`:

```js
import { test, expect } from '@playwright/test';

// Tugas 80: kolom cari barang di form harga khusus.

async function newProduct(page, name, price, code = '') {
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await page.getByLabel('Satuan').selectOption('kg');
    if (code) {
        await page.getByLabel('Kode').fill(code);
    }
    await page.getByLabel('Harga jual').fill(price);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
}

async function newCustomer(page, name) {
    await page.goto('/customers/create');
    await page.getByLabel('Nama').fill(name);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/customers$/);
    await page.goto(`/customers?q=${encodeURIComponent(name)}`);
    await page.getByRole('link', { name }).click();
    await page.waitForURL(/\/customers\/\d+$/);
}

test('harga pelanggan: cari barang dengan nama, kode, dan salah ketik', async ({ page }) => {
    const suffix = Date.now();
    const product = `Gula Pasir Cari ${suffix}`;
    const label = `${product.toUpperCase()} (kg) - Rp18.000`;
    await newProduct(page, product, '18000', `GPC${suffix}`);
    await newCustomer(page, `Bu Cari ${suffix}`);

    const search = page.getByLabel('Barang', { exact: true });

    // Salah ketik tetap ketemu.
    await search.fill(`pasirr ${suffix}`);
    await expect(page.getByRole('button', { name: label })).toBeVisible();

    // Tidak ada yang cocok.
    await search.fill(`tidakada ${suffix}`);
    await expect(page.getByText('Tidak ada barang yang cocok.')).toBeVisible();

    // Kode, lalu Enter memilih satu-satunya hasil tanpa mengirim form.
    await search.fill(`gpc${suffix}`);
    await search.press('Enter');
    await expect(page.locator('[data-selected-product]')).toContainText(label);
    await expect(page.getByText('Harga khusus berhasil disimpan.')).toHaveCount(0);

    // Ganti memunculkan kolom cari lagi.
    await page.getByRole('button', { name: 'Ganti' }).click();
    await expect(page.locator('[data-selected-product]')).toHaveCount(0);
    await search.fill(product);
    await page.getByRole('button', { name: label }).click();

    await page.getByLabel('Harga pelanggan').fill('17000');
    await page.getByRole('button', { name: 'Simpan harga khusus' }).click();
    await expect(page.getByText('Harga khusus berhasil disimpan.')).toBeVisible();
    await expect(page.locator('[data-special-price]')).toHaveCount(1);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
});
```

## Kriteria selesai

- [ ] Form harga khusus di halaman pelanggan dan di mode offline memakai kolom cari, bukan dropdown.
- [ ] Pencarian memakai `matchProducts()` (nama dan kode, tahan salah ketik), paling banyak 20 hasil.
- [ ] Barang terpilih tampil dengan tombol "Ganti". Enter di kolom cari tidak mengirim form.
- [ ] Yang dikirim ke server dan ke `setCustomerPrice()` tetap `product_id` / `product_uuid`.
- [ ] Hanya baris pemilihan barang di tiga tes e2e lama yang diubah.
- [ ] Kolom cari di halaman ubah harga massal tidak berubah.
- [ ] `composer lint:check`, `composer types:check`, `npm run check`, `npm run typecheck`, `npm run test:unit`, `npm run build`, `php artisan test`, `npm run test:e2e` lulus.
