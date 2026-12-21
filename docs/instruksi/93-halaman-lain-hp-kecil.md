# Tugas 93: Detail, Daftar, Beranda, dan Laporan di HP Kecil

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, `00f-aturan-tanpa-offline.md`, lalu `00g-aturan-tema-dan-hp-kecil.md` (terutama bagian 5).
Prasyarat: tugas 01 sampai 92 selesai.

## Tujuan

Nama barang, nama dan alamat pelanggan, dan angka besar tidak boleh mendorong apa pun keluar layar di HP 320px, juga jika ditulis tanpa spasi (misalnya kode barang panjang). Yang diubah hanya kelas Tailwind:

| Tempat | Perbaikan |
|---|---|
| `<body>` | `wrap-break-word`: kata tanpa spasi di paragraf biasa patah, tidak meluap |
| Daftar data (`<dl>`) di detail barang, pelanggan, transaksi, dan log harga massal | `grid-cols-[minmax(0,2fr)_minmax(0,3fr)]`, jarak antarkolom, isi `wrap-anywhere` |
| Judul detail barang dan pelanggan | `wrap-anywhere`, pembungkus `min-w-0` |
| Barang di detail transaksi, harga khusus di detail pelanggan | Nama `min-w-0 wrap-anywhere`, harga `shrink-0` |
| Daftar barang, transaksi, pelanggan | Nama `min-w-0 wrap-anywhere`, harga `shrink-0` |
| Ubah harga massal | Nama barang di daftar centang `min-w-0 wrap-anywhere`, harga `shrink-0` |
| Ringkasan laporan (Omzet, Rata-rata nota, Belum lunas) | Angka `wrap-anywhere` |
| Peringatan belum lunas, daftar transaksi singkat (beranda, laporan) | Nama pelanggan `wrap-anywhere`, jumlah `shrink-0`/`whitespace-nowrap` |

### Tes lama yang diubah atau dihapus

Tidak ada.

## Yang diubah

- `resources/css/tailwind.css`
- `resources/js/pages/products/show.tsx`, `products/index.tsx`, `products/bulk-price.tsx`, `products/bulk-price-log.tsx`
- `resources/js/pages/customers/show.tsx`, `customers/index.tsx`
- `resources/js/pages/transactions/show.tsx`, `transactions/index.tsx`
- `resources/js/components/report-summary.tsx`, `outstanding-warning.tsx`, `transaction-list.tsx`
- `tests/e2e/hp-kecil.spec.js`

## Langkah

### 1. Pemutus kata di `<body>`

`resources/css/tailwind.css`:



### 2. Halaman detail

`resources/js/pages/products/show.tsx`:

Ganti (1 dari 2):

```tsx
            <Head title={product.name} />
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <div>
                    <h1 className="mb-1 text-2xl font-semibold break-words">{product.name}</h1>
                    <ProductStatusBadge status={product.status} label={product.status_label} />
                </div>
```

menjadi:

```tsx
            <Head title={product.name} />
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                    <h1 className="mb-1 text-2xl font-semibold wrap-anywhere">{product.name}</h1>
                    <ProductStatusBadge status={product.status} label={product.status_label} />
                </div>
```

Ganti (2 dari 2):

```tsx
                    <Card className="mb-3">
                        <CardContent>
                            <dl className="grid grid-cols-[2fr_3fr] gap-y-2">
                                <dt className="font-medium">Satuan</dt>
                                <dd>{product.unit}</dd>
```

menjadi:

```tsx
                    <Card className="mb-3">
                        <CardContent>
                            <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-3 gap-y-2 [&>dd]:wrap-anywhere">
                                <dt className="font-medium">Satuan</dt>
                                <dd>{product.unit}</dd>
```

`resources/js/pages/customers/show.tsx`:

Ganti (1 dari 4):

```tsx
            <Head title={customer.display_name} />
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <h1 className="min-w-0 text-2xl font-semibold break-words">{customer.display_name}</h1>
                <div className="flex gap-2">
                    <Button asChild variant="outline" size="sm">
```

menjadi:

```tsx
            <Head title={customer.display_name} />
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <h1 className="min-w-0 text-2xl font-semibold wrap-anywhere">{customer.display_name}</h1>
                <div className="flex gap-2">
                    <Button asChild variant="outline" size="sm">
```

Ganti (2 dari 4):

```tsx
                    <Card className="mb-3">
                        <CardContent>
                            <dl className="grid grid-cols-[2fr_3fr] gap-y-2">
                                <dt className="font-medium">Nomor HP</dt>
                                <dd>{customer.phone || '-'}</dd>
```

menjadi:

```tsx
                    <Card className="mb-3">
                        <CardContent>
                            <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-3 gap-y-2 [&>dd]:wrap-anywhere">
                                <dt className="font-medium">Nomor HP</dt>
                                <dd>{customer.phone || '-'}</dd>
```

Ganti (3 dari 4):

```tsx
                                            data-special-price
                                        >
                                            <div>
                                                <Link
                                                    href={`/products/${price.product_id}`}
```

menjadi:

```tsx
                                            data-special-price
                                        >
                                            <div className="min-w-0 wrap-anywhere">
                                                <Link
                                                    href={`/products/${price.product_id}`}
```

Ganti (4 dari 4):

```tsx
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="font-semibold">{rupiah(price.customer_price)}</div>
                                                <Button
```

menjadi:

```tsx
                                                </div>
                                            </div>
                                            <div className="shrink-0 text-right">
                                                <div className="font-semibold">{rupiah(price.customer_price)}</div>
                                                <Button
```

`resources/js/pages/transactions/show.tsx`:

Ganti (1 dari 3):

```tsx
                <Card className="mb-3 md:col-start-2 md:row-start-1">
                    <CardContent>
                        <dl className="grid grid-cols-[2fr_3fr] gap-y-2">
                            <dt className="font-medium">Tanggal</dt>
                            <dd>{transaction.transacted_at}</dd>
```

menjadi:

```tsx
                <Card className="mb-3 md:col-start-2 md:row-start-1">
                    <CardContent>
                        <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-3 gap-y-2 [&>dd]:wrap-anywhere">
                            <dt className="font-medium">Tanggal</dt>
                            <dd>{transaction.transacted_at}</dd>
```

Ganti (2 dari 3):

```tsx
                    {transaction.items.map((item) => (
                        <li key={item.id} className="flex justify-between gap-2 p-3" data-transaction-item>
                            <div>
                                <Link href={`/products/${item.product_id}`} className="font-semibold underline">
                                    {item.product_name}
```

menjadi:

```tsx
                    {transaction.items.map((item) => (
                        <li key={item.id} className="flex justify-between gap-2 p-3" data-transaction-item>
                            <div className="min-w-0 wrap-anywhere">
                                <Link href={`/products/${item.product_id}`} className="font-semibold underline">
                                    {item.product_name}
```

Ganti (3 dari 3):

```tsx
                                )}
                            </div>
                            <div className="font-semibold">{rupiah(item.subtotal)}</div>
                        </li>
                    ))}
                    <li className="flex justify-between p-3">
                        <strong>Total</strong>
                        <strong>{rupiah(transaction.total)}</strong>
                    </li>
                </ul>
```

menjadi:

```tsx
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
```

`resources/js/pages/products/bulk-price-log.tsx`:

Ganti:

```tsx
            <Card className="mb-3">
                <CardContent>
                    <dl className="grid grid-cols-[2fr_3fr] gap-y-2">
                        <dt className="font-medium">Disimpan</dt>
                        <dd>{log.created_at}</dd>
```

menjadi:

```tsx
            <Card className="mb-3">
                <CardContent>
                    <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-3 gap-y-2 [&>dd]:wrap-anywhere">
                        <dt className="font-medium">Disimpan</dt>
                        <dd>{log.created_at}</dd>
```

### 3. Daftar

Kelas `min-w-0` pada pembungkus yang di laptop memakai `xl:contents` tidak berpengaruh di laptop; hanya berlaku di HP dan tablet.

`resources/js/pages/products/index.tsx`:

Ganti (1 dari 2):

```tsx
                                    <Link
                                        href={`/products/${product.id}`}
                                        className="flex flex-1 items-start justify-between gap-2 xl:contents"
                                    >
                                        <div className="xl:contents">
                                            <div
                                                className="font-semibold xl:col-start-2 xl:row-start-1"
```

menjadi:

```tsx
                                    <Link
                                        href={`/products/${product.id}`}
                                        className="flex min-w-0 flex-1 items-start justify-between gap-2 xl:contents"
                                    >
                                        <div className="min-w-0 wrap-anywhere xl:contents">
                                            <div
                                                className="font-semibold xl:col-start-2 xl:row-start-1"
```

Ganti (2 dari 2):

```tsx
                                            </div>
                                        </div>
                                        <div className="text-right xl:contents">
                                            <div className="xl:col-start-4 xl:row-start-1 xl:font-semibold">
                                                {product.sell_price === null ? '-' : rupiah(product.sell_price)}
```

menjadi:

```tsx
                                            </div>
                                        </div>
                                        <div className="shrink-0 text-right xl:contents">
                                            <div className="xl:col-start-4 xl:row-start-1 xl:font-semibold">
                                                {product.sell_price === null ? '-' : rupiah(product.sell_price)}
```

`resources/js/pages/transactions/index.tsx`:

Ganti (1 dari 2):

```tsx
                                    data-transaction-row
                                >
                                    <div className="flex justify-between xl:contents">
                                        <span className="font-semibold xl:col-start-1 xl:row-start-1">
                                            {transaction.number}
```

menjadi:

```tsx
                                    data-transaction-row
                                >
                                    <div className="flex justify-between gap-2 xl:contents">
                                        <span className="font-semibold xl:col-start-1 xl:row-start-1">
                                            {transaction.number}
```

Ganti (2 dari 2):

```tsx
                                            {transaction.transacted_at}
                                        </span>
                                        <span className="xl:col-start-3 xl:row-start-1 xl:truncate xl:text-foreground">
                                            {transaction.customer_name ?? 'Pembeli umum'}
                                        </span>
```

menjadi:

```tsx
                                            {transaction.transacted_at}
                                        </span>
                                        <span className="min-w-0 wrap-anywhere xl:col-start-3 xl:row-start-1 xl:truncate xl:text-foreground">
                                            {transaction.customer_name ?? 'Pembeli umum'}
                                        </span>
```

`resources/js/pages/customers/index.tsx`:

Ganti:

```tsx
                                data-customer-row
                            >
                                <div className="font-semibold">{customer.display_name}</div>
                                <small className="text-muted-foreground xl:text-sm">
                                    {customer.phone || 'Tanpa nomor HP'}
```

menjadi:

```tsx
                                data-customer-row
                            >
                                <div className="font-semibold wrap-anywhere">{customer.display_name}</div>
                                <small className="text-muted-foreground xl:text-sm">
                                    {customer.phone || 'Tanpa nomor HP'}
```

`resources/js/pages/products/bulk-price.tsx`:

Ganti:

```tsx
                                            onChange={() => toggle(product.id)}
                                        />
                                        <span className="flex-1">
                                            <span className="font-semibold">{product.name}</span>{' '}
                                            <small className="text-muted-foreground">({product.unit})</small>
                                            {other !== null && (
                                                <small className="ml-1 text-muted-foreground">Kelompok {other}</small>
                                            )}
                                        </span>
                                        <span>{rupiah(product.sell_price)}</span>
                                    </label>
                                );
```

menjadi:

```tsx
                                            onChange={() => toggle(product.id)}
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
```

### 4. Beranda dan laporan

`resources/js/components/report-summary.tsx`:

Ganti:

```tsx
            <CardContent className="px-3">
                <div className="text-sm text-muted-foreground">{label}</div>
                <div className="text-lg font-semibold md:text-xl xl:text-2xl">{value}</div>
                {note && <div className="text-sm text-muted-foreground">{note}</div>}
            </CardContent>
```

menjadi:

```tsx
            <CardContent className="px-3">
                <div className="text-sm text-muted-foreground">{label}</div>
                <div className="text-lg font-semibold wrap-anywhere md:text-xl xl:text-2xl">{value}</div>
                {note && <div className="text-sm text-muted-foreground">{note}</div>}
            </CardContent>
```

`resources/js/components/outstanding-warning.tsx`:

Ganti:

```tsx
                        className="flex items-start justify-between gap-2 border-t border-warning/40 py-1"
                    >
                        <Link href={`/transactions/${transaction.id}`}>
                            {transaction.date} · {transaction.number}
                            <span className="block text-muted-foreground">
                                {transaction.customer_name ?? 'Pembeli umum'}
                            </span>
                        </Link>
                        <span className="text-right whitespace-nowrap">
                            <PaymentBadge
                                status={transaction.payment_status}
```

menjadi:

```tsx
                        className="flex items-start justify-between gap-2 border-t border-warning/40 py-1"
                    >
                        <Link href={`/transactions/${transaction.id}`} className="min-w-0 wrap-anywhere">
                            {transaction.date} · {transaction.number}
                            <span className="block text-muted-foreground">
                                {transaction.customer_name ?? 'Pembeli umum'}
                            </span>
                        </Link>
                        <span className="shrink-0 text-right whitespace-nowrap">
                            <PaymentBadge
                                status={transaction.payment_status}
```

`resources/js/components/transaction-list.tsx`:

Ganti:

```tsx
                >
                    <span className="font-semibold md:col-start-2 md:row-start-1">{transaction.number}</span>
                    <span className="text-right md:col-start-4 md:row-start-1 md:font-semibold">
                        {rupiah(transaction.total)}
                    </span>
                    <small className="col-span-2 text-muted-foreground md:contents">
                        <span className="md:col-start-1 md:row-start-1">{transaction.time}</span>
                        <span className="md:hidden"> · </span>
```

menjadi:

```tsx
                >
                    <span className="font-semibold md:col-start-2 md:row-start-1">{transaction.number}</span>
                    <span className="text-right whitespace-nowrap md:col-start-4 md:row-start-1 md:font-semibold">
                        {rupiah(transaction.total)}
                    </span>
                    <small className="col-span-2 wrap-anywhere text-muted-foreground md:contents">
                        <span className="md:col-start-1 md:row-start-1">{transaction.time}</span>
                        <span className="md:hidden"> · </span>
```

### 5. Tes baru

`tests/e2e/hp-kecil.spec.js`:

Ganti:

```js
        expect(await overflowingElements(page)).toEqual([]);
    });
});
```

menjadi:

```js
        expect(await overflowingElements(page)).toEqual([]);
    });
});

test.describe('Tugas 93: halaman lain di HP kecil', () => {
    test.use(small);

    test('detail, daftar, beranda, dan laporan rapi dengan nama panjang tanpa spasi', async ({ page }) => {
        const suffix = Date.now();
        const name = await newProduct(page, `BesiBetonUlirSNIDiameterSepuluhMiliPanjang${suffix}`, '87500');
        await page.goto('/customers/create');
        await page.getByLabel('Nama').fill(`TokoBangunanSumberRejekiMakmurSentosa${suffix}`);
        await page.getByLabel('Alamat').fill('JalanRayaPasarMingguGangKelinciNomorSeratusDuaPuluhTiga');
        await page.getByRole('button', { name: 'Simpan', exact: true }).click();
        await page.waitForURL(/\/customers$/);

        await page.goto('/transactions/create');
        await page.getByLabel('Cari pelanggan').fill(`TokoBangunanSumberRejekiMakmurSentosa${suffix}`);
        await page.getByRole('listbox', { name: 'Hasil cari pelanggan' }).getByRole('option').first().click();
        await page.getByPlaceholder('Ketik nama barang').fill(name);
        await page.getByRole('option', { name: new RegExp(name) }).click();
        await page.getByLabel('Status bayar').selectOption('unpaid');
        await page.getByRole('button', { name: 'Simpan transaksi' }).click();
        await page.waitForURL(/\/transactions\/\d+$/);
        const transactionUrl = new URL(page.url()).pathname;
        expect(await overflowingElements(page), transactionUrl).toEqual([]);

        await page.getByRole('link', { name: new RegExp(`TOKOBANGUNAN.*${suffix}`) }).click();
        await page.waitForURL(/\/customers\/\d+$/);
        const customerUrl = new URL(page.url()).pathname;

        await page.goto(`/products?q=${suffix}`);
        await page.getByRole('link', { name: new RegExp(name) }).click();
        await page.waitForURL(/\/products\/\d+$/);
        const productUrl = new URL(page.url()).pathname;

        for (const url of [
            '/',
            '/reports/daily',
            '/transactions',
            `/products?q=${suffix}`,
            productUrl,
            '/customers',
            customerUrl,
            '/products/bulk-price',
        ]) {
            await page.goto(url);
            await expect(page.locator('main h1').first()).toBeVisible();
            expect(await overflowingElements(page), url).toEqual([]);
        }
    });
});
```

## Pemeriksaan manual

Di Chrome mode perangkat 320 x 568: buat barang dan pelanggan bernama panjang tanpa spasi, catat transaksi belum bayar, lalu buka beranda, laporan, daftar dan detail transaksi, barang, dan pelanggan. Tidak ada gulir ke samping dan tidak ada tulisan yang terpotong di tepi kanan.

## Kriteria selesai

- [ ] `grep -rn "grid-cols-\[2fr_3fr\]" resources/js` kosong.
- [ ] `npm run check` tanpa galat, peringatan tidak lebih dari 12.
- [ ] `npm run typecheck` lulus.
- [ ] `npm run test:unit` lulus (82 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus (393 tes).
- [ ] `npm run test:e2e` lulus (105 tes termasuk `setup`).

## Jangan lakukan

- Jangan memotong nama dengan `truncate` atau `line-clamp` di HP: pemilik perlu membaca nama lengkap. `truncate` yang sudah ada di laptop (`xl:truncate`, `md:truncate`) dibiarkan.
- Jangan mengubah susunan blok atau urutan di halaman.
