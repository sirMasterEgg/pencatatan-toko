# Tugas 74: Gaya iPhone (Judul Besar, Latar Abu, Action Sheet)

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, `00c-aturan-tampilan-tiga-layar.md`, lalu `00d-aturan-empat-tampilan.md`
Prasyarat: tugas 01 sampai 73 selesai.

## Tujuan

Hanya berlaku untuk iPhone dan iPad (`<html data-platform="ios">`). Android dan laptop tidak berubah.

| Hal | Sebelum | Sesudah |
|---|---|---|
| Judul halaman di iPhone (di bawah 768px) | 24px semibold | 34px tebal, huruf sedikit dirapatkan (judul besar iOS). iPad tetap 24px |
| Latar halaman | Abu sangat muda | Abu iOS `#f2f2f7` |
| Kartu | Bergaris dan berbayang | Tanpa garis dan bayangan, sudut 12px (daftar grup iOS) |
| Lembar "Lainnya" (`#mainNav`) | Lembar dari bawah dengan ikon | Action sheet: kartu membulat yang melayang di atas menu bawah, teks di tengah berwarna biru tanpa ikon, Keluar merah, lalu tombol "Batal" terpisah di bawahnya |

Judul besar dibuat dengan **satu aturan CSS** di akhir `tailwind.css`, bukan dengan mengubah setiap halaman. Aturan itu ditulis di luar `@layer` agar menang atas kelas `text-2xl` di setiap halaman, dan hanya berlaku untuk `<h1>` di dalam `<main data-app-main>` milik `AppLayout`. Halaman login dan offline tidak punya penanda itu, jadi tidak ikut berubah.

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 66, gaya iOS | Hanya ukuran label dan warna menu bawah | Ditambah judul besar, latar, kartu, dan action sheet |
| 61, lembar `#mainNav` | Sama di semua platform | iOS bergaya action sheet. Penanda `#mainNav`, kelas `show`, dan tombol "Buka menu" tetap |

### Tes lama yang diubah

Tidak ada.

## Yang diubah

- `resources/css/tailwind.css`
- `resources/js/layouts/app-layout.tsx`
- `resources/js/components/ui/card.tsx`
- `resources/views/inertia.blade.php`, `resources/offline.html`
- `tests/e2e/empat-tampilan.spec.js`

## Langkah

### 1. Judul besar iOS

Tambahkan di **akhir** `resources/css/tailwind.css` (di luar blok mana pun):

```css
/* Judul besar iOS di HP (tugas 74): judul halaman 34px tebal, seperti aplikasi bawaan iPhone.
   Ditulis di luar @layer agar menimpa kelas text-2xl di setiap halaman tanpa mengubah file halaman.
   data-app-main hanya ada di <main> milik AppLayout, jadi halaman offline dan login tidak terpengaruh. */
@media (width < 48rem) {
    [data-platform='ios'] [data-app-main] h1 {
        font-size: 2.125rem;
        line-height: 2.5625rem;
        font-weight: 700;
        letter-spacing: -0.02em;
    }
}
```

### 2. Tata letak

`resources/js/layouts/app-layout.tsx`:

Ganti (1 dari 5):

```tsx
                    'fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 rounded-t-xl border-t bg-background p-3 shadow-lg md:hidden',
                    open ? 'show block' : 'hidden',
                )}
            >
                <ul className="grid gap-1">
                    {[menu[4], extra.bulk].map((entry) => {
```

menjadi:

```tsx
                    'fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 rounded-t-xl border-t bg-background p-3 shadow-lg md:hidden',
                    // iOS (tugas 74): action sheet, yaitu kartu membulat yang melayang dengan tombol Batal terpisah.
                    'ios:inset-x-2 ios:bottom-[calc(4.5rem+env(safe-area-inset-bottom))] ios:rounded-none ios:border-0 ios:bg-transparent ios:p-0 ios:shadow-none',
                    open ? 'show block' : 'hidden',
                )}
            >
                <ul className="grid gap-1 ios:gap-0 ios:overflow-hidden ios:rounded-2xl ios:bg-background/95 ios:shadow-xl ios:backdrop-blur">
                    {[menu[4], extra.bulk].map((entry) => {
```

Ganti (2 dari 5):

```tsx
                                    href={entry.href}
                                    className="flex min-h-12 items-center gap-3 rounded-md px-3 hover:bg-accent"
                                    onClick={() => setOpen(false)}
                                >
                                    <Icon className="size-5 text-muted-foreground" />
                                    {entry.label}
```

menjadi:

```tsx
                                    href={entry.href}
                                    className="flex min-h-12 items-center gap-3 rounded-md px-3 hover:bg-accent ios:min-h-14 ios:justify-center ios:rounded-none ios:border-b ios:text-lg ios:text-primary"
                                    onClick={() => setOpen(false)}
                                >
                                    <Icon className="size-5 text-muted-foreground ios:hidden" />
                                    {entry.label}
```

Ganti (3 dari 5):

```tsx
                    <li>
                        <a href="/offline" className="flex min-h-12 items-center gap-3 rounded-md px-3 hover:bg-accent">
                            <WifiOff className="size-5 text-muted-foreground" />
                            Mode offline
                        </a>
                    </li>
                    <li className="border-t pt-1">
                        <button
                            type="button"
                            className="flex min-h-12 w-full items-center gap-3 rounded-md px-3 text-left hover:bg-accent"
                            onClick={logout}
                        >
                            <LogOut className="size-5 text-muted-foreground" />
                            Keluar
```

menjadi:

```tsx
                    <li>
                        <a
                            href="/offline"
                            className="flex min-h-12 items-center gap-3 rounded-md px-3 hover:bg-accent ios:min-h-14 ios:justify-center ios:rounded-none ios:border-b ios:text-lg ios:text-primary"
                        >
                            <WifiOff className="size-5 text-muted-foreground ios:hidden" />
                            Mode offline
                        </a>
                    </li>
                    <li className="border-t pt-1 ios:border-t-0 ios:pt-0">
                        <button
                            type="button"
                            className="flex min-h-12 w-full items-center gap-3 rounded-md px-3 text-left hover:bg-accent ios:min-h-14 ios:justify-center ios:rounded-none ios:text-lg ios:text-destructive"
                            onClick={logout}
                        >
                            <LogOut className="size-5 text-muted-foreground ios:hidden" />
                            Keluar
```

Ganti (4 dari 5):

```tsx
                </ul>
            </div>
```

menjadi:

```tsx
                </ul>
                <button
                    type="button"
                    className="mt-2 hidden min-h-14 w-full rounded-2xl bg-background text-lg font-semibold text-primary shadow-xl ios:block"
                    onClick={() => setOpen(false)}
                >
                    Batal
                </button>
            </div>
```

Ganti (5 dari 5):

```tsx
                <main
                    className={cn(
```

menjadi:

```tsx
                <main
                    data-app-main
                    className={cn(
```


Tombol "Batal" selalu ada di DOM, tetapi hanya tampil di iOS (`hidden ios:block`). Tombol itu hanya menutup lembar.

### 3. Kartu dan latar

`resources/js/components/ui/card.tsx`:

Ganti:

```tsx
function Card({ className, ...props }: React.ComponentProps<'div'>) {
    return <div data-slot="card" className={cn('flex flex-col gap-4 rounded-2xl border bg-card py-4 text-card-foreground shadow-xs', className)} {...props} />;
}
```

menjadi:

```tsx
function Card({ className, ...props }: React.ComponentProps<'div'>) {
    return <div data-slot="card" className={cn('flex flex-col gap-4 rounded-2xl border bg-card py-4 text-card-foreground shadow-xs ios:rounded-xl ios:border-transparent ios:shadow-none', className)} {...props} />;
}
```


`resources/views/inertia.blade.php`:

Ganti:

```blade
</head>
<body class="bg-muted/40 text-foreground antialiased">
    @inertia
```

menjadi:

```blade
</head>
<body class="bg-muted/40 text-foreground antialiased ios:bg-[#f2f2f7]">
    @inertia
```


`resources/offline.html`:

Ganti:

```html
-->
<body class="bg-muted/40 text-foreground antialiased">
    <script data-page="app" type="application/json">{"component":"offline","props":{"errors":{},"appName":"Catatan Toko","auth":{"user":null},"flash":{"success":null,"error":null}},"url":"/offline","version":null}</script>
```

menjadi:

```html
-->
<body class="bg-muted/40 text-foreground antialiased ios:bg-[#f2f2f7]">
    <script data-page="app" type="application/json">{"component":"offline","props":{"errors":{},"appName":"Catatan Toko","auth":{"user":null},"flash":{"success":null,"error":null}},"url":"/offline","version":null}</script>
```


Rapikan dengan `npx vp fmt resources/js/layouts/app-layout.tsx resources/css/tailwind.css`.

## Tes yang wajib ada

Tambahkan di akhir `tests/e2e/empat-tampilan.spec.js`, lalu rapikan dengan `npx vp fmt tests/e2e/empat-tampilan.spec.js`:

```js
test.describe('Tugas 74: gaya iPhone', () => {
    const fontSize = (locator) => locator.evaluate((el) => getComputedStyle(el).fontSize);

    test('Android: judul tetap 24px dan lembar Lainnya tanpa tombol Batal', async ({ page }) => {
        await page.goto('/');
        expect(await fontSize(page.locator('main h1'))).toBe('24px');
        await page.getByRole('button', { name: 'Buka menu' }).click();
        await expect(page.locator('#mainNav')).toHaveClass(/\bshow\b/);
        await expect(page.locator('#mainNav').getByRole('button', { name: 'Batal' })).toBeHidden();
    });

    test.describe('iPhone', () => {
        test.use(iphone);

        test('judul besar, latar abu iOS, dan kartu tanpa garis', async ({ page }) => {
            for (const url of ['/', '/transactions', '/products/create']) {
                await page.goto(url);
                expect(await fontSize(page.locator('main h1').first()), url).toBe('34px');
            }
            expect(await page.locator('body').evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
                'rgb(242, 242, 247)',
            );
            const card = page.locator('[data-slot="card"]').first();
            expect(await card.evaluate((el) => getComputedStyle(el).borderTopColor)).toBe('rgba(0, 0, 0, 0)');
        });

        test('lembar Lainnya bergaya action sheet, ditutup dengan Batal', async ({ page }) => {
            await page.goto('/');
            await page.getByRole('button', { name: 'Buka menu' }).click();
            const sheet = page.locator('#mainNav');
            await expect(sheet).toHaveClass(/\bshow\b/);
            await expect(sheet.getByRole('link', { name: 'Laporan', exact: true })).toBeVisible();
            await expect(sheet.getByRole('button', { name: 'Keluar' })).toBeVisible();
            await sheet.getByRole('button', { name: 'Batal' }).click();
            await expect(sheet).not.toHaveClass(/\bshow\b/);
            await expect(sheet).toBeHidden();
        });
    });

    test.describe('tablet', () => {
        test.use({ ...tablet, ...iphone });

        test('iPad: judul kembali 24px', async ({ page }) => {
            await page.goto('/transactions');
            expect(await fontSize(page.locator('main h1'))).toBe('24px');
        });
    });
});
```

## Kriteria selesai

- [ ] `npm run check` tanpa galat (peringatan lama boleh tetap ada, jumlahnya tidak bertambah).
- [ ] `npm run typecheck` lulus.
- [ ] `npm run test:unit` lulus (131 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus (377 tes).
- [ ] `npm run test:e2e` lulus (96 tes termasuk `setup`).
- [ ] Di Android judul halaman tetap 24px dan lembar "Lainnya" tidak menampilkan "Batal".

## Jangan lakukan

- Jangan mengubah file halaman di `resources/js/pages/` untuk judul besar. Cukup aturan CSS dan `data-app-main`.
- Jangan memakai `!important` atau menaruh aturan judul besar di dalam `@layer`.
- Jangan mengubah gaya Android.
