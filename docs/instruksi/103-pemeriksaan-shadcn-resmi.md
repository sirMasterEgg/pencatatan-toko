# Tugas 103: Tes Form Transaksi, README Proyek, dan Pemeriksaan Akhir

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, `00f-aturan-tanpa-offline.md`, `00g-aturan-tema-dan-hp-kecil.md`, lalu `00h-aturan-shadcn-resmi.md`.
Prasyarat: tugas 01 sampai 102 selesai.

## Tujuan

- Tes "Tugas 102" di `shadcn-resmi.spec.js`: cari pelanggan berupa InputGroup, pilihan harga berupa RadioGroup.
- `bulk-transactions-form.tsx`: import `Label` dan `cn` yang tidak terpakai dihapus, dan penanda galat per kolom memakai `aria-invalid` resmi, bukan kelas `border-destructive`.
- `README.md` proyek: bagian "Tiga tampilan" dan "Tema Modern Minimal" diganti penjelasan Sidebar dan tampilan shadcn resmi.
- Pemeriksaan akhir semua tes.

### Tes lama yang diubah atau dihapus

Tidak ada.

## Yang dibuat

- Tidak ada

## Yang diubah

- `README.md`
- `resources/js/components/bulk-transactions-form.tsx`
- `tests/e2e/shadcn-resmi.spec.js`

## Langkah

### 1. Ubahan kode

Terapkan berurutan, file demi file (`00h` bagian 8).

#### `README.md`

Ganti (1 dari 1):

```markdown
- **Layar utama HP**: aplikasi bisa dipasang di layar utama HP seperti aplikasi biasa. Aplikasi butuh internet; saat internet putus, pita peringatan tampil di atas layar
- **Beberapa perangkat**: HP dan laptop memakai data yang sama di server. Jika transaksi yang sama diubah di dua perangkat, yang disimpan lebih dulu yang berlaku, dan perangkat kedua diminta memuat ulang halaman
- **Batas angka**: jumlah paling banyak 999.999 dan harga paling banyak Rp999.999.999, agar barcode yang terketik di kolom Jumlah langsung ditolak
- **Tiga tampilan**: HP memakai menu bawah dengan tombol "Catat" di tengah. Tablet memakai rail ikon di kiri, dengan form transaksi dua kolom yang total dan tombol simpannya selalu terlihat (untuk kasir). Laptop memakai sidebar dengan submenu, daftar berbentuk tabel, dan filter barang di kolom kiri (untuk merapikan barang, harga, dan laporan)
- **Tema Modern Minimal** (tugas 87 sampai 94): satu gaya untuk Android, iPhone, tablet, dan laptop: biru `#3b82f6` di atas putih, huruf Inter, sudut tipis 6px, kartu bergaris. Lembar "Lainnya" memakai Sheet, konfirmasi memakai dialog (bukan jendela bawaan browser), riwayat harga memakai tabel yang menjadi kartu berlabel di HP, dan hasil cari barang/pelanggan memakai Command. Semua halaman rapi di HP kecil (320px): nama panjang turun baris, angka tidak terpotong, dan panel simpan form transaksi ringkas. Tombol Catat tetap melayang di Android dan ada di navbar iPhone. Di HP, form transaksi dan input transaksi terlewat tampil layar penuh tanpa menu bawah

## Belum ada
```

menjadi:

```markdown
- **Layar utama HP**: aplikasi bisa dipasang di layar utama HP seperti aplikasi biasa. Aplikasi butuh internet; saat internet putus, pita peringatan tampil di atas layar
- **Beberapa perangkat**: HP dan laptop memakai data yang sama di server. Jika transaksi yang sama diubah di dua perangkat, yang disimpan lebih dulu yang berlaku, dan perangkat kedua diminta memuat ulang halaman
- **Batas angka**: jumlah paling banyak 999.999 dan harga paling banyak Rp999.999.999, agar barcode yang terketik di kolom Jumlah langsung ditolak
- **Tiga tampilan**: satu menu samping (Sidebar shadcn) untuk semua ukuran. Di HP menu tersembunyi dan dibuka dengan tombol menu di kiri atas; tombol "Catat" ada di kanan atas halaman utama. Di tablet dan laptop menu tampil di kiri dan bisa diciutkan menjadi ikon. Daftar barang, pelanggan, dan transaksi tampil dua kolom di tablet
- **Tampilan shadcn/ui resmi** (tugas 95 sampai 103): komponen shadcn/ui dipasang apa adanya lewat CLI, dengan tema tweakcn "Modern Minimal" (biru di atas putih, huruf Inter). Satu-satunya tambahan adalah warna hijau dan kuning untuk lencana dan peringatan status. Pesan berhasil tampil sebagai toast, daftar memakai Item, riwayat harga dan isi nota memakai tabel yang bisa digeser ke samping di HP. Semua halaman rapi di HP kecil (320px)

## Belum ada
```

#### `resources/js/components/bulk-transactions-form.tsx`

Ganti (1 dari 9):

```tsx
import { Card, CardContent } from '@/components/ui/card';
import { Command, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import {
    addNota,
```

menjadi:

```tsx
import { Card, CardContent } from '@/components/ui/card';
import { Command, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import {
    addNota,
```

Ganti (2 dari 9):

```tsx
import { applyResult, checkNotas, referencePrice, refreshPrices, type BulkResult } from '@/lib/bulk-save';
import { customerDisplayName, searchCustomers, searchProducts, type ProductOption } from '@/lib/catalog';
import { rupiah, thousands } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { CatalogCustomer, FormCatalog, SharedProps } from '@/types';

/** Draf dari server (tugas 39 dan 84). saved_at sudah berupa teks "dd/mm/yyyy hh:mm". */
```

menjadi:

```tsx
import { applyResult, checkNotas, referencePrice, refreshPrices, type BulkResult } from '@/lib/bulk-save';
import { customerDisplayName, searchCustomers, searchProducts, type ProductOption } from '@/lib/catalog';
import { rupiah, thousands } from '@/lib/format';
import type { CatalogCustomer, FormCatalog, SharedProps } from '@/types';

/** Draf dari server (tugas 39 dan 84). saved_at sudah berupa teks "dd/mm/yyyy hh:mm". */
```

Ganti (3 dari 9):

```tsx
                const header = headers.has(i);
                const searched = productResults[row.key];
                const searchReady = searched?.term === row.product_search;
                const invalid = (field: string) => (fieldError(row, field) ? 'border-destructive' : '');

                return (
                    <div
```

menjadi:

```tsx
                const header = headers.has(i);
                const searched = productResults[row.key];
                const searchReady = searched?.term === row.product_search;

                return (
                    <div
```

Ganti (4 dari 9):

```tsx
                                aria-label={`Nota baris ${n}`}
                                inputMode="numeric"
                                autoComplete="off"
                                className={invalid('nota')}
                                value={row.nota}
                                onChange={(e) => updateRows(({ rows }) => changeNota(rows, i, e.target.value))}
                                onBlur={() => updateRows(({ rows }) => rows, true)}
```

menjadi:

```tsx
                                aria-label={`Nota baris ${n}`}
                                inputMode="numeric"
                                autoComplete="off"
                                aria-invalid={!!fieldError(row, 'nota')}
                                value={row.nota}
                                onChange={(e) => updateRows(({ rows }) => changeNota(rows, i, e.target.value))}
                                onBlur={() => updateRows(({ rows }) => rows, true)}
```

Ganti (5 dari 9):

```tsx
                                        type="date"
                                        aria-label={`Tanggal baris ${n}`}
                                        max={today}
                                        className={invalid('date')}
                                        value={row.date}
                                        onChange={(e) => setRow(i, { date: e.target.value }, true)}
                                    />
```

menjadi:

```tsx
                                        type="date"
                                        aria-label={`Tanggal baris ${n}`}
                                        max={today}
                                        aria-invalid={!!fieldError(row, 'date')}
                                        value={row.date}
                                        onChange={(e) => setRow(i, { date: e.target.value }, true)}
                                    />
```

Ganti (6 dari 9):

```tsx
                                                aria-label={`Pelanggan baris ${n}`}
                                                placeholder="Pembeli umum"
                                                autoComplete="off"
                                                className={invalid('customer_search')}
                                                value={row.customer_search}
                                                onChange={(e) => setRow(i, { customer_search: e.target.value })}
                                            />
```

menjadi:

```tsx
                                                aria-label={`Pelanggan baris ${n}`}
                                                placeholder="Pembeli umum"
                                                autoComplete="off"
                                                aria-invalid={!!fieldError(row, 'customer_search')}
                                                value={row.customer_search}
                                                onChange={(e) => setRow(i, { customer_search: e.target.value })}
                                            />
```

Ganti (7 dari 9):

```tsx
                                        aria-label={`Barang baris ${n}`}
                                        placeholder="Ketik nama barang"
                                        autoComplete="off"
                                        className={invalid('product_search')}
                                        value={row.product_search}
                                        onChange={(e) => typeProduct(i, e.target.value)}
                                    />
```

menjadi:

```tsx
                                        aria-label={`Barang baris ${n}`}
                                        placeholder="Ketik nama barang"
                                        autoComplete="off"
                                        aria-invalid={!!fieldError(row, 'product_search')}
                                        value={row.product_search}
                                        onChange={(e) => typeProduct(i, e.target.value)}
                                    />
```

Ganti (8 dari 9):

```tsx
                                defaultValue="1"
                                inputMode={config.decimal_units.includes(row.unit) ? 'decimal' : 'numeric'}
                                autoComplete="off"
                                className={invalid('quantity')}
                                value={row.quantity}
                                onValueChange={(value) => setRow(i, { quantity: value })}
                            />
```

menjadi:

```tsx
                                defaultValue="1"
                                inputMode={config.decimal_units.includes(row.unit) ? 'decimal' : 'numeric'}
                                autoComplete="off"
                                aria-invalid={!!fieldError(row, 'quantity')}
                                value={row.quantity}
                                onValueChange={(value) => setRow(i, { quantity: value })}
                            />
```

Ganti (9 dari 9):

```tsx
                            <span className="text-xs text-muted-foreground lg:hidden">Harga satuan</span>
                            <RupiahInput
                                aria-label={`Harga baris ${n}`}
                                className={invalid('unit_price')}
                                value={row.unit_price}
                                onValueChange={(value) => setRow(i, { unit_price: value })}
                            />
```

menjadi:

```tsx
                            <span className="text-xs text-muted-foreground lg:hidden">Harga satuan</span>
                            <RupiahInput
                                aria-label={`Harga baris ${n}`}
                                aria-invalid={!!fieldError(row, 'unit_price')}
                                value={row.unit_price}
                                onValueChange={(value) => setRow(i, { unit_price: value })}
                            />
```

#### `tests/e2e/shadcn-resmi.spec.js`

Ganti (1 dari 1):

```js
    });
});

test.describe('Tugas 101: Table resmi di HP kecil', () => {
    test.use({ viewport: { width: 320, height: 568 } });
```

menjadi:

```js
    });
});

test.describe('Tugas 102: form transaksi memakai komponen resmi', () => {
    test('cari pelanggan berupa InputGroup, pilihan harga berupa RadioGroup', async ({ page }) => {
        const name = `Radio Harga ${Date.now()}`;
        await page.goto('/products/create');
        await page.getByLabel('Nama').fill(name);
        await page.getByLabel('Satuan').selectOption('pcs');
        await page.getByLabel('Harga jual').fill('4000');
        await page.getByRole('button', { name: 'Simpan', exact: true }).click();
        await page.waitForURL(/\/products$/);

        await page.goto('/transactions/create');
        await expect(page.getByRole('heading', { name: 'Data transaksi', level: 2 })).toBeVisible();
        await expect(page.getByLabel('Cari pelanggan')).toHaveAttribute('data-slot', 'input-group-control');

        await page.getByPlaceholder('Ketik nama barang').fill(name);
        await page.getByRole('option', { name: new RegExp(name, 'i') }).click();
        await page.getByLabel('Harga satuan').fill('4500');
        const newPrice = page.getByRole('radio', { name: 'Jadikan harga baru' });
        await expect(newPrice).toHaveAttribute('data-slot', 'radio-group-item');
        await newPrice.check();
        await expect(newPrice).toBeChecked();
        await expect(page.getByRole('radio', { name: 'Hanya nota ini' })).not.toBeChecked();
    });
});

test.describe('Tugas 101: Table resmi di HP kecil', () => {
    test.use({ viewport: { width: 320, height: 568 } });
```


### 2. Rapikan format

```bash
npx vp fmt resources/js/components/bulk-transactions-form.tsx tests/e2e/shadcn-resmi.spec.js
```

## Pemeriksaan manual

Periksa di HP 320px, tablet (1024px), dan laptop (1440px): beranda, transaksi baru, daftar dan detail transaksi, barang, ubah harga massal, pelanggan, laporan, input transaksi terlewat, halaman masuk. Tidak ada gulir ke samping di halaman (kecuali di dalam tabel), tidak ada tulisan yang keluar dari kartu, dan semua tombol bisa diketuk.

## Kriteria selesai

- [ ] `grep -rn "border-destructive" resources/js/components/bulk-transactions-form.tsx` kosong.
- [ ] `composer types:check` lulus.
- [ ] `npm run check` tanpa galat, peringatan tidak lebih dari 12.
- [ ] `npm run typecheck` lulus.
- [ ] `npm run test:unit` lulus (77 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus (393 tes).
- [ ] `npm run test:e2e` lulus (113 tes termasuk `setup`).

## Jangan lakukan

- Jangan mengubah tes lain.
- Jangan memasang komponen baru.
