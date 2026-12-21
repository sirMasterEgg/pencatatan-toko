# Tugas 92: Form Transaksi dan Input Transaksi Terlewat di HP Kecil

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, `00f-aturan-tanpa-offline.md`, lalu `00g-aturan-tema-dan-hp-kecil.md` (terutama bagian 5).
Prasyarat: tugas 01 sampai 91 selesai.

## Tujuan

Di HP 320 x 568 form transaksi terlalu panjang dan sesak:

| Masalah | Perbaikan |
|---|---|
| Jumlah, Harga satuan, dan Diskon tiga kolom selebar ±80px: angka harga terpotong ("999.999.9"), label "Harga satuan" turun dua baris sehingga kolomnya tidak sejajar | HP: Jumlah dan Harga satuan sejajar, Diskon di baris berikutnya. Tablet ke atas tetap tiga kolom. Semua `grid` berlabel diberi `items-start` |
| Panel simpan yang menempel di bawah berisi total dan tiga tombol (±190px, sepertiga layar 568px) | HP: total dan "Simpan transaksi" sebaris, "Simpan & transaksi baru" selebar panel di bawahnya (keputusan pemilik: tombol ini tetap di bawah). "Simpan draf" pindah ke atas panel (tidak menempel). Selama keyboard terbuka "Simpan draf" dan "Simpan & transaksi baru" tetap disembunyikan |
| Nama barang, nama pelanggan, dan subtotal tanpa spasi mendorong tombol "Ganti barang", "Ganti", dan "Hapus baris" keluar layar | Teks diberi `min-w-0 wrap-anywhere`, tombol `shrink-0`, baris subtotal `flex-wrap` |
| Input transaksi terlewat: nama barang dan pelanggan panjang mendorong tombol "Ganti" | Sama |

Di tablet dan laptop kolom kanan form transaksi: total, "Simpan transaksi" selebar kolom, "Simpan & transaksi baru", lalu "Simpan draf" di bawah kotak panel. Bayangan panel di tablet dihapus (kartu bergaris tanpa bayangan, tema tugas 87).

Saat keyboard terbuka panel tinggal satu baris, jadi aturan tugas 67 (panel ringkas setinggi paling banyak 72px) tetap terpenuhi.

### Tes lama yang diubah atau dihapus

Tidak ada. `keyboard-dan-sentuh.spec.js` dan `empat-tampilan.spec.js` (panel menempel di tepi bawah layar) tetap lulus tanpa diubah.

## Yang diubah

- `resources/js/components/transaction-form.tsx`
- `resources/js/components/bulk-transactions-form.tsx`
- `tests/e2e/hp-kecil.spec.js`

## Langkah

### 1. Form transaksi

Urutan di HP sekarang: peringatan (`order-1`), Data transaksi (2), Pelanggan dan Barang (3), Catatan (4), "Simpan draf" (5), panel menempel (6). Panel tetap elemen terakhir, agar tetap menempel di bawah sampai ujung form. Panel memakai `grid grid-cols-[minmax(0,1fr)_auto]`: total dan "Simpan transaksi" di baris pertama, "Simpan & transaksi baru" (`col-span-2`) di baris kedua.

`resources/js/components/transaction-form.tsx`:

Ganti (1 dari 8):

```tsx
                            </Button>
                        )}
                        <div className="grid grid-cols-2 gap-2">
                            <Field id="saleType" label="Jenis penjualan" error={errors.sale_type}>
                                <NativeSelect
```

menjadi:

```tsx
                            </Button>
                        )}
                        <div className="grid grid-cols-2 items-start gap-2">
                            <Field id="saleType" label="Jenis penjualan" error={errors.sale_type}>
                                <NativeSelect
```

Ganti (2 dari 8):

```tsx
                </Card>

                {/* Selama keyboard HP terbuka (tugas 67) panel diringkas menjadi satu baris: total dan "Simpan transaksi". */}
                <div className="sticky bottom-[var(--bottom-nav-h,0px)] z-10 order-5 -mx-3 border-t bg-background p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:static md:order-none md:mx-0 md:rounded-xl md:border md:shadow-sm max-md:keyboard:flex max-md:keyboard:items-center max-md:keyboard:gap-3 max-md:keyboard:py-2">
                    <div className="mb-2 flex items-center justify-between max-md:keyboard:mb-0 max-md:keyboard:flex-1 max-md:keyboard:gap-2">
                        <span>Total</span>
                        <strong data-form-total className="md:text-2xl">
                            {rupiah(total(state))}
                        </strong>
                    </div>
                    <div className="flex gap-2">
                        {editingConfirmed ? (
                            <Button type="submit" className="flex-1" disabled={saving}>
                                Simpan perubahan
                            </Button>
                        ) : (
                            <>
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="flex-1 max-md:keyboard:hidden"
                                    disabled={saving}
                                    onClick={() => save('draft')}
                                >
                                    Simpan draf
                                </Button>
                                <Button type="submit" className="flex-1" disabled={saving}>
                                    Simpan transaksi
                                </Button>
                            </>
                        )}
                    </div>
                    {!editingConfirmed && (
                        <Button
                            type="button"
                            variant="outline"
                            className="mt-2 w-full max-md:keyboard:hidden"
                            disabled={saving}
                            onClick={() => save('confirmed', true)}
                        >
                            Simpan &amp; transaksi baru
                        </Button>
                    )}
                </div>
            </div>
```

menjadi:

```tsx
                </Card>

                {/* Tugas 92: di HP panel yang menempel di bawah berisi total dan "Simpan transaksi" dalam satu baris,
                    lalu "Simpan & transaksi baru" selebar panel di bawahnya. "Simpan draf" ada di atas panel (order-5).
                    Selama keyboard terbuka (tugas 67) "Simpan & transaksi baru" dan "Simpan draf" disembunyikan, jadi panel
                    tinggal satu baris. Tablet dan laptop: semuanya di kolom kanan. */}
                <div className="sticky bottom-[var(--bottom-nav-h,0px)] z-10 order-6 -mx-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-t bg-background p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:static md:order-none md:mx-0 md:block md:rounded-xl md:border max-md:keyboard:py-2">
                    <div className="min-w-0 md:mb-2 md:flex md:items-center md:justify-between md:gap-2">
                        <span className="block text-xs text-muted-foreground md:text-base md:text-foreground">
                            Total
                        </span>
                        <strong data-form-total className="block wrap-anywhere md:text-2xl">
                            {rupiah(total(state))}
                        </strong>
                    </div>
                    <Button type="submit" className="md:w-full" disabled={saving}>
                        {editingConfirmed ? 'Simpan perubahan' : 'Simpan transaksi'}
                    </Button>
                    {!editingConfirmed && (
                        <Button
                            type="button"
                            variant="outline"
                            className="col-span-2 md:mt-2 md:w-full max-md:keyboard:hidden"
                            disabled={saving}
                            onClick={() => save('confirmed', true)}
                        >
                            Simpan &amp; transaksi baru
                        </Button>
                    )}
                </div>
                {!editingConfirmed && (
                    <Button
                        type="button"
                        variant="outline"
                        className="order-5 mb-3 w-full md:order-none md:mt-2 md:mb-0 max-md:keyboard:hidden"
                        disabled={saving}
                        onClick={() => save('draft')}
                    >
                        Simpan draf
                    </Button>
                )}
            </div>
```

Ganti (3 dari 8):

```tsx
                        {state.customerMode === 'existing' && (
                            <div className="flex items-center justify-between gap-2">
                                <span>{state.customerLabel}</span>
                                <Button type="button" variant="outline" size="sm" onClick={clearCustomer}>
                                    Ganti
                                </Button>
```

menjadi:

```tsx
                        {state.customerMode === 'existing' && (
                            <div className="flex items-center justify-between gap-2">
                                <span className="min-w-0 wrap-anywhere">{state.customerLabel}</span>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="shrink-0"
                                    onClick={clearCustomer}
                                >
                                    Ganti
                                </Button>
```

Ganti (4 dari 8):

```tsx
                                        {row.mode === 'existing' ? (
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <div className="font-semibold">
                                                        {row.name}{' '}
```

menjadi:

```tsx
                                        {row.mode === 'existing' ? (
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0 wrap-anywhere">
                                                    <div className="font-semibold">
                                                        {row.name}{' '}
```

Ganti (5 dari 8):

```tsx
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => resetRow(row)}
                                                >
```

menjadi:

```tsx
                                                    variant="outline"
                                                    size="sm"
                                                    className="shrink-0"
                                                    onClick={() => resetRow(row)}
                                                >
```

Ganti (6 dari 8):

```tsx
                                                    />
                                                </Field>
                                                <div className="grid grid-cols-2 gap-2">
                                                    <Field
                                                        id={`unit-${row.key}`}
```

menjadi:

```tsx
                                                    />
                                                </Field>
                                                <div className="grid grid-cols-2 items-start gap-2">
                                                    <Field
                                                        id={`unit-${row.key}`}
```

Ganti (7 dari 8):

```tsx
                                        )}

                                        <div className="grid grid-cols-3 gap-2">
                                            <Field
                                                id={`qty-${row.key}`}
```

menjadi:

```tsx
                                        )}

                                        {/* HP: Jumlah dan Harga sejajar, Diskon di bawahnya (tugas 92). Tablet ke atas: tiga kolom. */}
                                        <div className="grid grid-cols-2 items-start gap-2 md:grid-cols-3">
                                            <Field
                                                id={`qty-${row.key}`}
```

Ganti (8 dari 8):

```tsx
                                        )}

                                        <div className="flex items-center justify-between">
                                            <span>
                                                Subtotal: <strong>{rupiah(rowSubtotal(row))}</strong>
                                            </span>
```

menjadi:

```tsx
                                        )}

                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="min-w-0 wrap-anywhere">
                                                Subtotal: <strong>{rupiah(rowSubtotal(row))}</strong>
                                            </span>
```

### 2. Input transaksi terlewat

`resources/js/components/bulk-transactions-form.tsx`:

Ganti (1 dari 2):

```tsx
                                    {row.customer_id !== null ? (
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-sm">{row.customer_label}</span>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    setRow(
```

menjadi:

```tsx
                                    {row.customer_id !== null ? (
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="min-w-0 text-sm wrap-anywhere">{row.customer_label}</span>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                className="shrink-0"
                                                onClick={() =>
                                                    setRow(
```

Ganti (2 dari 2):

```tsx
                            {row.product_id !== null ? (
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-sm font-semibold">
                                        {row.name}{' '}
                                        <span className="font-normal text-muted-foreground">({row.unit})</span>
                                    </span>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            setRow(i, {
```

menjadi:

```tsx
                            {row.product_id !== null ? (
                                <div className="flex items-center justify-between gap-2">
                                    <span className="min-w-0 text-sm font-semibold wrap-anywhere">
                                        {row.name}{' '}
                                        <span className="font-normal text-muted-foreground">({row.unit})</span>
                                    </span>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="shrink-0"
                                        onClick={() =>
                                            setRow(i, {
```

### 3. Tes baru

`tests/e2e/hp-kecil.spec.js`:

Ganti:

```js
        expect(listBox.y + listBox.height).toBeLessThanOrEqual(alertBox.y + alertBox.height);
    });
});
```

menjadi:

```js
        expect(listBox.y + listBox.height).toBeLessThanOrEqual(alertBox.y + alertBox.height);
    });
});

test.describe('Tugas 92: form transaksi di HP kecil', () => {
    test.use(small);

    test('nama panjang dan harga besar tidak keluar layar, panel simpan ringkas', async ({ page }) => {
        const name = await newProduct(
            page,
            `Semen Tiga Roda Super Kuat Tahan Air Kemasan Ekonomis 50 Kilogram ${Date.now()}`,
            '999999999',
            'sak',
        );
        await page.goto('/transactions/create');
        const save = page.getByRole('button', { name: 'Simpan transaksi' });
        await expect(save).toBeInViewport();
        await page.getByPlaceholder('Ketik nama barang').fill(name);
        await page.getByRole('option', { name: new RegExp(name.slice(-13)) }).click();
        await expect(page.locator('[data-form-total]')).toHaveText('Rp999.999.999');

        // Jumlah dan Harga satuan sejajar, Diskon di baris berikutnya.
        const quantity = await page.getByLabel('Jumlah').boundingBox();
        const price = await page.getByLabel('Harga satuan').boundingBox();
        const discount = await page.getByLabel('Diskon').boundingBox();
        expect(Math.round(price.y)).toBe(Math.round(quantity.y));
        expect(discount.y).toBeGreaterThan(quantity.y + quantity.height);
        // Isi kolom harga tidak terpotong.
        expect(await page.getByLabel('Harga satuan').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);

        // Panel yang menempel: total dan Simpan transaksi sebaris, Simpan & transaksi baru di bawahnya.
        // Simpan draf di luar panel.
        const panel = page.locator('[data-form-total]').locator('xpath=ancestor::div[contains(@class,"sticky")][1]');
        expect((await panel.boundingBox()).height).toBeLessThanOrEqual(130);
        await expect(panel.getByRole('button')).toHaveCount(2);
        const again = panel.getByRole('button', { name: 'Simpan & transaksi baru' });
        expect((await again.boundingBox()).y).toBeGreaterThan((await save.boundingBox()).y);
        await expect(save).toBeInViewport();
        await expect(again).toBeInViewport();
        await expect(page.getByRole('button', { name: 'Simpan draf' })).toBeVisible();

        expect(await overflowingElements(page)).toEqual([]);
    });

    test('input transaksi terlewat: nama panjang tidak keluar layar', async ({ page }) => {
        const name = await newProduct(page, `PipaPVCRucikaStandarAWDiameterTigaPerempat${Date.now()}`, '125000');
        await page.goto('/transactions/bulk');
        await page.getByLabel('Barang baris 1').fill(name);
        await page.getByRole('option', { name: new RegExp(name) }).click();
        await expect(page.getByLabel('Harga baris 1')).toHaveValue('125.000');
        expect(await overflowingElements(page)).toEqual([]);
    });
});
```

## Pemeriksaan manual

Di Chrome mode perangkat 320 x 568 (atau HP pemilik): buat transaksi dengan barang bernama panjang dan harga Rp999.999.999. Tidak ada yang keluar layar, kolom Jumlah dan Harga satuan sejajar, angka harga terbaca utuh, panel bawah berisi Total + "Simpan transaksi" lalu "Simpan & transaksi baru". Ketuk kolom cari barang: panel tinggal satu baris, "Simpan draf" dan "Simpan & transaksi baru" tersembunyi.

## Kriteria selesai

- [ ] `grep -n "grid-cols-3" resources/js/components/transaction-form.tsx` hanya menemukan `md:grid-cols-3`.
- [ ] `npm run check` tanpa galat, peringatan tidak lebih dari 12.
- [ ] `npm run typecheck` lulus.
- [ ] `npm run test:unit` lulus (82 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus (393 tes).
- [ ] `npm run test:e2e` lulus (104 tes termasuk `setup`).

## Jangan lakukan

- Jangan mengubah nama tombol ("Simpan transaksi", "Simpan perubahan", "Simpan draf", "Simpan & transaksi baru"); banyak tes memakainya.
- Jangan mengubah `lib/transaction-form.ts`, `lib/bulk-form.ts`, atau cara menyimpan.
- Jangan menyembunyikan "Simpan draf" atau "Simpan & transaksi baru" di HP selain saat keyboard terbuka.
