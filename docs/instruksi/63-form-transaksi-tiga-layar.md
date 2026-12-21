# Tugas 63: Form Transaksi dan Input Transaksi Terlewat untuk Tiga Layar

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, lalu `00c-aturan-tampilan-tiga-layar.md`
Prasyarat: tugas 01 sampai 62 selesai.

## Tujuan

Form transaksi (baru, draf, ubah, dan di mode offline) dipakai di kasir lewat HP dan tablet. Tombol simpan dan total harus selalu terlihat.

| Layar | Susunan form transaksi |
|---|---|
| HP | Satu kolom dengan urutan seperti dulu: pesan, Data transaksi, Pelanggan, Barang, Catatan, lalu panel total dan tombol simpan yang menempel di bawah layar, tepat di atas menu bawah |
| Tablet | Dua kolom. Kiri: Pelanggan dan Barang. Kanan (288px): Data transaksi, Catatan, dan kartu total berisi tombol simpan. Kolom kanan menempel saat halaman digulir |
| Laptop | Sama seperti tablet, kolom kanan 336px |

Input transaksi terlewat: panel jumlah nota, total, dan tombol simpan menempel di atas menu bawah HP, dan berbentuk kartu di tablet dan laptop. Tabelnya tetap muncul mulai 1024px (`lg:`, pengecualian di `00c` bagian 2).

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 55, form transaksi | Satu kolom. Panel total `sticky bottom-0` | Dua kolom mulai tablet. Di HP panel total `sticky bottom-[var(--bottom-nav-h,0px)]`, agar tidak tertutup menu bawah dari tugas 61 |
| 55, urutan blok | Data transaksi, Pelanggan, Barang, Catatan, total | Urutan di HP sama, diatur dengan `order-1` sampai `order-5`. Mulai tablet kolom kanan berisi Data transaksi, Catatan, total |
| 56, input transaksi terlewat | Panel bawah `sticky bottom-0 -mx-3` | Menempel di atas menu bawah HP, berbentuk kartu mulai tablet |
| 61, variabel `--bottom-nav-h` | Belum dipakai | Dipakai dua panel di tugas ini. Di halaman offline (tanpa menu bawah) nilainya `0px` |

Logika form (state, simpan ke database lokal, validasi, sinkron) **tidak berubah sama sekali**. Yang berubah hanya susunan JSX dan kelas di bagian `return` komponen `TransactionForm`. Tidak ada tes yang diubah.

## Yang dibuat

Tidak ada file baru.

## Yang diubah

- `resources/js/components/transaction-form.tsx` (hanya bagian `return` di akhir file)
- `resources/js/components/bulk-transactions-form.tsx` (satu baris)

## Langkah

### 1. Susunan form transaksi

Buka `resources/js/components/transaction-form.tsx`. Cari baris berikut di dalam fungsi `TransactionForm` (sekitar baris 381):

```tsx
    return (
        <form onSubmit={submit}>
```

Hapus mulai baris `    return (` itu **sampai akhir file**, lalu ganti dengan kode di bawah. Semua yang ada di atas baris itu (import, konstanta, fungsi, state, `useEffect`, fungsi `save`, `submit`, dan lain-lain) jangan diubah.

```tsx
    // Tiga tampilan (tugas 63). HP: satu kolom, urutan diatur dengan order; total menempel di atas menu bawah.
    // Tablet dan laptop: barang di kiri, kolom kanan (data transaksi, catatan, total, tombol simpan) menempel saat digulir.
    // Kolom kanan memakai kelas contents di HP, jadi isinya ikut diurutkan bersama kolom kiri.
    return (
        <form
            onSubmit={submit}
            className="flex flex-col md:grid md:grid-cols-[minmax(0,1fr)_18rem] md:items-start md:gap-x-4 xl:grid-cols-[minmax(0,1fr)_21rem] xl:gap-x-6"
        >
            <div className="order-1 md:order-none md:col-span-2">
                {alert && (
                    <Alert variant={alert.variant} className="mb-3">
                        {alert.text}
                    </Alert>
                )}
                {lastSaved?.id && (
                    <p className="mb-3">
                        <a href={`/transactions/${lastSaved.id}`} className="underline">
                            Lihat {lastSaved.number}
                        </a>
                    </p>
                )}
                {errors.status && (
                    <Alert variant="destructive" className="mb-3">
                        {errors.status}
                    </Alert>
                )}
            </div>

            <div className="contents md:sticky md:top-16 md:col-start-2 md:row-start-2 md:block md:max-h-[calc(100svh-5rem)] md:overflow-y-auto">
                <Card className="order-2 mb-3 md:order-none">
                    <CardContent className="grid gap-3">
                        <h2 className="font-semibold">Data transaksi</h2>
                        <Field
                            id="transactedAt"
                            label="Tanggal"
                            error={errors.transacted_at}
                            hint={state.autoTime ? 'Mengikuti waktu sekarang. Ubah jika transaksi terjadi di waktu lain.' : undefined}
                        >
                            <Input
                                id="transactedAt"
                                type="datetime-local"
                                value={state.transactedAt}
                                onChange={(e) => update({ transactedAt: e.target.value, autoTime: false })}
                            />
                        </Field>
                        {!state.autoTime && (
                            <Button type="button" variant="link" size="sm" className="w-fit px-0" onClick={() => update({ autoTime: true, transactedAt: localDateTime() })}>
                                Pakai waktu sekarang
                            </Button>
                        )}
                        <div className="grid grid-cols-2 gap-2">
                            <Field id="saleType" label="Jenis penjualan" error={errors.sale_type}>
                                <NativeSelect id="saleType" value={state.saleType} onChange={(e) => update({ saleType: e.target.value as FormState['saleType'] })}>
                                    {SALE_TYPES.map((option) => (
                                        <option key={option.value} value={option.value}>
                                            {option.label}
                                        </option>
                                    ))}
                                </NativeSelect>
                            </Field>
                            <Field id="paymentStatus" label="Status bayar">
                                <NativeSelect
                                    id="paymentStatus"
                                    value={state.paymentStatus}
                                    onChange={(e) => update({ paymentStatus: e.target.value as FormState['paymentStatus'] })}
                                >
                                    {PAYMENT_STATUSES.map((option) => (
                                        <option key={option.value} value={option.value}>
                                            {option.label}
                                        </option>
                                    ))}
                                </NativeSelect>
                            </Field>
                        </div>
                        {state.paymentStatus === 'partial' && (
                            <Field
                                id="paidAmount"
                                label="Nominal dibayar"
                                error={errors.paid_amount}
                                hint={
                                    <>
                                        Kurang: <strong>{rupiah(remaining(state))}</strong>
                                    </>
                                }
                            >
                                <RupiahInput id="paidAmount" value={state.paidAmount} onValueChange={(value) => update({ paidAmount: value })} />
                            </Field>
                        )}
                    </CardContent>
                </Card>

                <Card className="order-4 mb-3 md:order-none">
                    <CardContent className="grid gap-2">
                        <h2 className="font-semibold">Catatan</h2>
                        <Textarea rows={2} aria-label="Catatan" value={state.note} onChange={(e) => update({ note: e.target.value })} />
                    </CardContent>
                </Card>

                <div className="sticky bottom-[var(--bottom-nav-h,0px)] z-10 order-5 -mx-3 border-t bg-background p-3 md:static md:order-none md:mx-0 md:rounded-xl md:border md:shadow-sm">
                    <div className="mb-2 flex items-center justify-between">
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
                                <Button type="button" variant="outline" className="flex-1" disabled={saving} onClick={() => void save('draft')}>
                                    Simpan draf
                                </Button>
                                <Button type="submit" className="flex-1" disabled={saving}>
                                    Simpan transaksi
                                </Button>
                            </>
                        )}
                    </div>
                    {!editingConfirmed && (
                        <Button type="button" variant="outline" className="mt-2 w-full" disabled={saving} onClick={() => void save('confirmed', true)}>
                            Simpan &amp; transaksi baru
                        </Button>
                    )}
                </div>
            </div>

            <div className="order-3 md:order-none md:col-start-1 md:row-start-2">
                <Card className="mb-3">
                    <CardContent className="grid gap-2">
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
                                    <div className="divide-y rounded-md border">
                                        {customerResults.map((customer) => (
                                            <button
                                                key={customer.uuid}
                                                type="button"
                                                className="block w-full px-3 py-2 text-left hover:bg-accent"
                                                onClick={() => selectCustomer(customer)}
                                            >
                                                {customerDisplayName(customer)}
                                                {customer.phone && <small className="text-muted-foreground"> ({customer.phone})</small>}
                                            </button>
                                        ))}
                                    </div>
                                )}
                                {customerSearch.trim() !== '' && (
                                    <Button type="button" variant="outline" size="sm" className="w-fit" onClick={startNewCustomer}>
                                        + Pelanggan baru
                                    </Button>
                                )}
                            </>
                        )}
                        {state.customerMode === 'existing' && (
                            <div className="flex items-center justify-between gap-2">
                                <span>{state.customerLabel}</span>
                                <Button type="button" variant="outline" size="sm" onClick={clearCustomer}>
                                    Ganti
                                </Button>
                            </div>
                        )}
                        {state.customerMode === 'new' && (
                            <>
                                <Field id="customerName" label="Nama" error={errors['customer.name']}>
                                    <Input
                                        id="customerName"
                                        className="uppercase"
                                        autoCapitalize="characters"
                                        value={state.customerName}
                                        onChange={(e) => update({ customerName: e.target.value })}
                                    />
                                </Field>
                                <Field id="customerPhone" label="Nomor HP">
                                    <Input id="customerPhone" type="tel" value={state.customerPhone} onChange={(e) => update({ customerPhone: e.target.value })} />
                                </Field>
                                <Field
                                    id="customerAddress"
                                    label={
                                        <>
                                            Alamat <span className="font-normal text-muted-foreground">(opsional)</span>
                                        </>
                                    }
                                    error={errors['customer.address']}
                                >
                                    <Input
                                        id="customerAddress"
                                        className="uppercase"
                                        autoCapitalize="characters"
                                        value={state.customerAddress}
                                        onChange={(e) => update({ customerAddress: e.target.value })}
                                    />
                                </Field>
                                <Button type="button" variant="outline" size="sm" className="w-fit" onClick={clearCustomer}>
                                    Batal
                                </Button>
                            </>
                        )}
                    </CardContent>
                </Card>

                <h2 className="mb-2 font-semibold">Barang</h2>
                {state.items.map((row) => {
                    if (!isBlankRow(row)) {
                        filledIndex++;
                    }
                    const i = filledIndex;
                    const error = (field: string) => (isBlankRow(row) ? undefined : errors[`items.${i}.${field}`]);
                    const searched = results[row.key];
                    const rowResults = searched?.items ?? [];
                    // Data lokal sedang diperbarui atau pencarian belum selesai: tunggu sebelum menawarkan barang baru.
                    const searchReady = searched?.term === row.search && !syncing;

                    return (
                        <Card key={row.key} className="mb-3" data-item-row>
                            <CardContent className="grid gap-2">
                                {row.mode === 'search' ? (
                                    <>
                                        <Input
                                            aria-label="Cari barang"
                                            placeholder="Ketik nama barang"
                                            value={row.search}
                                            onChange={(e) => typeSearch(row, e.target.value)}
                                            aria-invalid={!!error('search')}
                                        />
                                        {error('search') && <p className="text-sm text-destructive">{error('search')}</p>}
                                        {row.search.trim() !== '' && !searchReady && <p className="text-sm text-muted-foreground">Mencari...</p>}
                                        {row.search.trim() !== '' && searchReady && rowResults.length > 0 && (
                                            <ProductResults results={rowResults} onPick={(product) => void pickProduct(row, product)} />
                                        )}
                                        {row.search.trim() !== '' && searchReady && (
                                            <Button type="button" variant="outline" size="sm" className="w-fit whitespace-normal text-left" onClick={() => startNewProduct(row)}>
                                                + Tambah "{row.search}" sebagai barang baru
                                            </Button>
                                        )}
                                    </>
                                ) : (
                                    <>
                                        {row.mode === 'existing' ? (
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <div className="font-semibold">
                                                        {row.name} <small className="font-normal text-muted-foreground">({row.unit})</small>
                                                    </div>
                                                    <small className="text-muted-foreground">Harga daftar: {row.list_price === null ? '-' : rupiah(row.list_price)}</small>
                                                    {row.customer_price !== null && (
                                                        <small className="block text-muted-foreground">Harga pelanggan: {rupiah(row.customer_price)}</small>
                                                    )}
                                                </div>
                                                <Button type="button" variant="outline" size="sm" onClick={() => resetRow(row)}>
                                                    Ganti barang
                                                </Button>
                                            </div>
                                        ) : (
                                            <>
                                                <div className="flex items-center justify-between">
                                                    <Badge variant="warning">Barang baru</Badge>
                                                    <Button type="button" variant="outline" size="sm" onClick={() => resetRow(row)}>
                                                        Batal
                                                    </Button>
                                                </div>
                                                <Field id={`name-${row.key}`} label="Nama" error={error('new_product.name')}>
                                                    <Input
                                                        id={`name-${row.key}`}
                                                        className="uppercase"
                                                        autoCapitalize="characters"
                                                        value={row.name}
                                                        onChange={(e) => updateRow(row.key, { name: e.target.value })}
                                                    />
                                                </Field>
                                                <div className="grid grid-cols-2 gap-2">
                                                    <Field id={`unit-${row.key}`} label="Satuan" error={error('new_product.unit')}>
                                                        <NativeSelect id={`unit-${row.key}`} value={row.unit} onChange={(e) => updateRow(row.key, { unit: e.target.value })}>
                                                            {config.units.map((unit) => (
                                                                <option key={unit} value={unit}>
                                                                    {unit}
                                                                </option>
                                                            ))}
                                                        </NativeSelect>
                                                    </Field>
                                                    <Field id={`cost-${row.key}`} label="Harga modal" error={error('new_product.cost_price')}>
                                                        <RupiahInput id={`cost-${row.key}`} value={row.cost_price} onValueChange={(value) => updateRow(row.key, { cost_price: value })} />
                                                    </Field>
                                                </div>
                                                {rowResults.length > 0 && (
                                                    <Alert variant="warning">
                                                        <strong>Barang yang mirip:</strong>
                                                        <ProductResults results={rowResults} onPick={(product) => void pickProduct(row, product)} />
                                                    </Alert>
                                                )}
                                            </>
                                        )}
                                        {error('product_id') && <p className="text-sm text-destructive">{error('product_id')}</p>}

                                        <div className="grid grid-cols-3 gap-2">
                                            <Field id={`qty-${row.key}`} label="Jumlah" error={error('quantity')} hint={row.unit}>
                                                <ClearDefaultInput
                                                    id={`qty-${row.key}`}
                                                    defaultValue="1"
                                                    value={row.quantity}
                                                    onValueChange={(value) => updateRow(row.key, { quantity: value })}
                                                    inputMode={config.decimal_units.includes(row.unit) ? 'decimal' : 'numeric'}
                                                    autoComplete="off"
                                                />
                                            </Field>
                                            <Field id={`price-${row.key}`} label={row.mode === 'new' ? 'Harga jual' : 'Harga satuan'} error={error('unit_price')}>
                                                <RupiahInput id={`price-${row.key}`} value={row.unit_price} onValueChange={(value) => updateRow(row.key, { unit_price: value })} />
                                            </Field>
                                            <Field id={`disc-${row.key}`} label="Diskon" error={error('discount')}>
                                                <ClearDefaultInput
                                                    id={`disc-${row.key}`}
                                                    defaultValue="0"
                                                    rupiahFormat
                                                    value={row.discount}
                                                    onValueChange={(value) => updateRow(row.key, { discount: value })}
                                                />
                                            </Field>
                                        </div>

                                        {needsPriceChoice(row) && (
                                            <div className="grid gap-1">
                                                {(
                                                    [
                                                        ['this_only', 'Hanya nota ini'],
                                                        ['new_price', 'Jadikan harga baru'],
                                                        ...(state.customerMode !== 'none' ? [['customer_price', 'Jadikan harga pelanggan']] : []),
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
                                                        <Label htmlFor={`pm-${value}-${row.key}`} className="font-normal">
                                                            {label}
                                                        </Label>
                                                    </div>
                                                ))}
                                                {error('price_mode') && <p className="text-sm text-destructive">{error('price_mode')}</p>}
                                            </div>
                                        )}

                                        <div className="flex items-center justify-between">
                                            <span>
                                                Subtotal: <strong>{rupiah(rowSubtotal(row))}</strong>
                                            </span>
                                            <Button type="button" variant="outline" size="sm" className="text-destructive" onClick={() => removeRow(row)}>
                                                Hapus baris
                                            </Button>
                                        </div>
                                    </>
                                )}
                            </CardContent>
                        </Card>
                    );
                })}

                <p className="mb-2 text-sm text-muted-foreground">Baris barang baru muncul sendiri di bawah setelah Anda mengetik.</p>
                {errors.items && <p className="mb-2 text-sm text-destructive">{errors.items}</p>}
            </div>
        </form>
    );
}
```

Catatan:

- Kolom kanan memakai `contents` di HP. Artinya pembungkusnya tidak punya kotak sendiri, dan tiga isinya (Data transaksi `order-2`, Catatan `order-4`, panel total `order-5`) diurutkan bersama blok kiri (`order-3`) oleh `flex flex-col` milik form.
- Mulai tablet, form menjadi `md:grid`, kolom kanan `md:block md:sticky md:top-16`, dan semua `order-*` dimatikan dengan `md:order-none`.
- `md:max-h-[calc(100svh-5rem)] md:overflow-y-auto` menjaga kolom kanan tetap muat di layar tablet yang pendek.
- Penanda `data-form-total` dan `data-item-row`, teks tombol, dan `aria-label` tetap sama.

### 2. Panel bawah input transaksi terlewat

Di `resources/js/components/bulk-transactions-form.tsx`, cari:

```tsx
            <div className="sticky bottom-0 z-10 -mx-3 border-t bg-background p-3">
```

Ganti dengan:

```tsx
            {/* Menempel di atas menu bawah HP (tugas 63). Di tablet dan laptop berbentuk kartu. */}
            <div className="sticky bottom-[var(--bottom-nav-h,0px)] z-10 -mx-3 border-t bg-background p-3 md:mx-0 md:rounded-xl md:border md:shadow-sm">
```

### 3. Pemeriksaan cepat

Buka `/transactions/create` di lebar 375px, 1024px, dan 1440px:

- 375px: panel total dan tombol "Simpan transaksi" tampil di atas menu bawah tanpa menggulir, dan tidak tertutup menu bawah.
- 1024px dan 1440px: kolom kanan berisi Data transaksi, Catatan, dan total. Saat barang ditambah sampai halaman bisa digulir, kolom kanan tetap terlihat.
- Buka juga `/offline`, pilih "Transaksi baru": panel total menempel di dasar layar (tidak ada celah di bawahnya).

Tulis hasilnya di laporan apa adanya.

## Kriteria selesai

- [ ] `npm run typecheck` berhasil.
- [ ] `npm run test:unit` lulus: 73 tes.
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua: 350 tes.
- [ ] `npm run test:e2e` lulus semua: 71 tes. Tidak ada tes yang diubah.

## Jangan lakukan

- Jangan mengubah apa pun di atas baris `    return (` di `TransactionForm`.
- Jangan mengubah `lib/transaction-form.ts`, `lib/transaction-save.ts`, atau logika simpan.
- Jangan memindah form ke dua komponen terpisah untuk HP dan tablet.
- Jangan mengganti `lg:` di `bulk-transactions-form.tsx`.
