# Tugas 73: Navigasi Terang dan Form Transaksi Layar Penuh di HP

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, `00c-aturan-tampilan-tiga-layar.md`, lalu `00d-aturan-empat-tampilan.md`
Prasyarat: tugas 01 sampai 72 selesai.

## Tujuan

| Bagian | Sebelum | Sesudah |
|---|---|---|
| Navbar HP | Gelap (biru sejak tugas 72), teks putih | Terang `bg-slate-50/95`. Android: nama aplikasi 22px tipis, tanpa garis. iPhone: 17px tebal, tembus pandang `#f9f9f9` dengan garis bawah. Tombol Kembali dan `+` berwarna biru di iPhone |
| Menu bawah HP | Latar putih dengan garis atas. Menu aktif ditebalkan, pil abu | Android: latar `#eef2f9` tanpa garis, menu aktif berlatar pil biru muda. iPhone: tembus pandang dengan garis atas, menu aktif biru |
| Rail tablet | Gelap | Terang dengan garis kanan. Tombol Catat dan menu aktif berlatar biru muda |
| Sidebar laptop | Menu aktif berlatar abu | Menu aktif berlatar biru muda |
| Status sinkron | Teks putih di HP | Abu (`text-muted-foreground`) di semua ukuran |
| Halaman offline | Navbar gelap di HP | Terang, sama dengan navbar baru |
| `theme-color` | `#171717` | `#f8fafc` |
| Form transaksi di HP | Menu bawah tetap tampil di bawah panel simpan | `/transactions/create`, `/transactions/{id}/edit`, `/transactions/bulk` tampil layar penuh: menu bawah tidak tampil, panel simpan menempel di tepi bawah layar dan memberi jarak aman garis bawah iPhone. Tombol "Kembali" di navbar tetap ada |

Tablet dan laptop tidak punya menu bawah, jadi form transaksi di sana tidak berubah.

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 61, 66 | Navbar HP gelap, rail tablet gelap | Terang |
| 63, 67 | Panel simpan form di atas menu bawah (`bottom-[var(--bottom-nav-h,0px)]`) | `--bottom-nav-h` bernilai `0px` di form layar penuh, jadi panel menempel di tepi bawah. Rumus panel tidak berubah, hanya ditambah jarak aman bawah |
| 52, PWA | `theme-color` `#171717` | `#f8fafc` |

### Tes lama yang diubah

- `tests/Feature/PwaTest.php`: satu baris, `theme-color` `#171717` menjadi `#f8fafc`.
- `tests/e2e/keyboard-dan-sentuh.spec.js`: dua baris. Di form transaksi menu bawah sekarang selalu tersembunyi di HP, jadi `toBeVisible()` untuk menu bawah sebelum keyboard muncul dan setelah keyboard ditutup menjadi `toBeHidden()`. Pemeriksaan panel ringkas dan tombol simpan saat keyboard terbuka tetap sama.

Tes lain tidak boleh diubah.

## Yang diubah

- `resources/js/lib/navigation.ts` (fungsi baru `isFullScreenForm`)
- `resources/js/layouts/app-layout.tsx`
- `resources/js/components/sync-status.tsx`
- `resources/js/components/transaction-form.tsx` dan `bulk-transactions-form.tsx` (satu kelas di panel simpan)
- `resources/js/pages/offline.tsx`
- `resources/views/inertia.blade.php`, `resources/offline.html`, `public/manifest.webmanifest`
- `tests/js/navigation.test.ts`, `tests/e2e/empat-tampilan.spec.js`, dan tes lama di atas

## Langkah

### 1. Halaman form layar penuh

Tambahkan di akhir `resources/js/lib/navigation.ts`:

```ts
// Form transaksi yang tampil layar penuh di HP, tanpa menu bawah (tugas 73):
// transaksi baru, ubah transaksi atau draf, dan input transaksi terlewat.
export function isFullScreenForm(url: string): boolean {
    const path = url.split(/[?#]/)[0].replace(/\/+$/, '');

    return /^\/transactions\/(create|bulk|\d+\/edit)$/.test(path);
}
```

### 2. Tata letak

`resources/js/layouts/app-layout.tsx`:

Ganti (1 dari 18):

```tsx
import { SyncStatus } from '@/components/sync-status';
import { backTarget } from '@/lib/navigation';
import { syncEngine } from '@/lib/sync-engine';
```

menjadi:

```tsx
import { SyncStatus } from '@/components/sync-status';
import { backTarget, isFullScreenForm } from '@/lib/navigation';
import { syncEngine } from '@/lib/sync-engine';
```

Ganti (2 dari 18):

```tsx
    showFab,
}: {
```

menjadi:

```tsx
    showFab,
    fullScreen,
}: {
```

Ganti (3 dari 18):

```tsx
    showFab: boolean;
}) {
```

menjadi:

```tsx
    showFab: boolean;
    fullScreen: boolean;
}) {
```

Ganti (4 dari 18):

```tsx
                    'flex flex-col items-center justify-center gap-1 text-xs ios:gap-0.5 ios:text-[10px]',
                    active ? 'font-semibold text-foreground' : 'text-muted-foreground',
                )}
```

menjadi:

```tsx
                    'flex flex-col items-center justify-center gap-1 text-xs ios:gap-0.5 ios:text-[10px]',
                    active ? 'font-semibold text-foreground ios:text-primary' : 'text-muted-foreground',
                )}
```

Ganti (5 dari 18):

```tsx
                        'flex h-8 w-14 items-center justify-center rounded-full ios:h-7 ios:w-auto',
                        active && 'bg-primary/10 ios:bg-transparent',
                    )}
```

menjadi:

```tsx
                        'flex h-8 w-14 items-center justify-center rounded-full ios:h-7 ios:w-auto',
                        active && 'bg-secondary text-secondary-foreground ios:bg-transparent ios:text-primary',
                    )}
```

Ganti (6 dari 18):

```tsx
            )}
            <nav
                aria-label="Menu bawah"
                className="fixed inset-x-0 bottom-0 z-40 grid h-[calc(4rem+env(safe-area-inset-bottom))] grid-cols-5 border-t bg-background px-[env(safe-area-inset-left)] pb-[env(safe-area-inset-bottom)] md:hidden keyboard:hidden"
            >
```

menjadi:

```tsx
            )}
            {/* Android: latar biru keabuan tanpa garis (Material 3). iOS: tembus pandang dengan garis atas.
                Di form transaksi layar penuh (tugas 73) menu bawah tidak tampil. */}
            <nav
                aria-label="Menu bawah"
                className={cn(
                    'fixed inset-x-0 bottom-0 z-40 grid h-[calc(4rem+env(safe-area-inset-bottom))] grid-cols-5 bg-[#eef2f9] px-[env(safe-area-inset-left)] pb-[env(safe-area-inset-bottom)] md:hidden keyboard:hidden',
                    'ios:border-t ios:bg-[#f9f9f9]/95 ios:backdrop-blur',
                    fullScreen && 'hidden',
                )}
            >
```

Ganti (7 dari 18):

```tsx
                            'flex h-8 w-14 items-center justify-center rounded-full ios:h-7 ios:w-auto',
                            open && 'bg-primary/10 ios:bg-transparent',
                        )}
```

menjadi:

```tsx
                            'flex h-8 w-14 items-center justify-center rounded-full ios:h-7 ios:w-auto',
                            open && 'bg-secondary text-secondary-foreground ios:bg-transparent ios:text-primary',
                        )}
```

Ganti (8 dari 18):

```tsx

// Tablet (768px sampai 1279px): rail ikon berlabel di kiri, lebar 80px.
function TabletRail({ url }: { url: string }) {
```

menjadi:

```tsx

// Tablet (768px sampai 1279px): rail ikon berlabel di kiri, lebar 80px. Terang sejak tugas 73, menu aktif berlatar biru muda.
function TabletRail({ url }: { url: string }) {
```

Ganti (9 dari 18):

```tsx
            active
                ? 'bg-primary-foreground/15 font-semibold text-primary-foreground'
                : 'text-primary-foreground/70 hover:text-primary-foreground',
        );
```

menjadi:

```tsx
            active
                ? 'bg-secondary font-semibold text-secondary-foreground'
                : 'text-muted-foreground hover:text-foreground',
        );
```

Ganti (10 dari 18):

```tsx
            aria-label="Menu samping"
            className="fixed inset-y-0 left-0 z-30 hidden w-[calc(5rem+env(safe-area-inset-left))] flex-col items-center gap-1 bg-primary py-3 pl-[env(safe-area-inset-left)] md:flex xl:hidden"
        >
            <Link
                href="/transactions/create"
                className="mb-3 flex size-14 flex-col items-center justify-center gap-0.5 rounded-xl bg-primary-foreground text-[10px] font-semibold text-primary"
            >
```

menjadi:

```tsx
            aria-label="Menu samping"
            className="fixed inset-y-0 left-0 z-30 hidden w-[calc(5rem+env(safe-area-inset-left))] flex-col items-center gap-1 border-r bg-background py-3 pl-[env(safe-area-inset-left)] md:flex xl:hidden"
        >
            <Link
                href="/transactions/create"
                className="mb-3 flex size-14 flex-col items-center justify-center gap-0.5 rounded-2xl bg-secondary text-[10px] font-semibold text-secondary-foreground"
            >
```

Ganti (11 dari 18):

```tsx
            active
                ? 'bg-accent font-semibold text-foreground'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground',
```

menjadi:

```tsx
            active
                ? 'bg-secondary font-semibold text-secondary-foreground'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground',
```

Ganti (12 dari 18):

```tsx
                href="/transactions/create"
                className="mb-3 flex h-10 items-center justify-center gap-2 rounded-md bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
```

menjadi:

```tsx
                href="/transactions/create"
                className="mb-3 flex h-10 items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
```

Ganti (13 dari 18):

```tsx
    const showFab = back === null;

    return (
        <>
            <PhoneNav url={url} open={open} setOpen={setOpen} showFab={showFab} />
            <TabletRail url={url} />
```

menjadi:

```tsx
    const showFab = back === null;
    // Form transaksi di HP tampil layar penuh tanpa menu bawah (tugas 73).
    const fullScreen = isFullScreenForm(url);

    return (
        <>
            <PhoneNav url={url} open={open} setOpen={setOpen} showFab={showFab} fullScreen={fullScreen} />
            <TabletRail url={url} />
```

Ganti (14 dari 18):

```tsx
            {/* --bottom-nav-h: tinggi menu bawah HP termasuk jarak aman iPhone, dipakai bagian yang menempel di bawah layar (tugas 63, 66).
                Nol selama keyboard terbuka, karena menu bawah disembunyikan (tugas 67). */}
            <div className="[--bottom-nav-h:calc(4rem+env(safe-area-inset-bottom))] md:pl-[calc(5rem+env(safe-area-inset-left))] md:[--bottom-nav-h:0px] xl:pl-60 keyboard:[--bottom-nav-h:0px]">
                <nav className="navbar sticky top-0 z-20 bg-primary pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] text-primary-foreground max-md:pl-[env(safe-area-inset-left)] md:border-b md:bg-background md:text-foreground">
                    <div className="flex h-14 items-center gap-2 px-3 md:h-12 md:px-6 xl:px-8">
```

menjadi:

```tsx
            {/* --bottom-nav-h: tinggi menu bawah HP termasuk jarak aman iPhone, dipakai bagian yang menempel di bawah layar (tugas 63, 66).
                Nol selama keyboard terbuka dan di form layar penuh, karena menu bawah disembunyikan (tugas 67, 73). */}
            <div
                className={cn(
                    '[--bottom-nav-h:calc(4rem+env(safe-area-inset-bottom))] md:pl-[calc(5rem+env(safe-area-inset-left))] md:[--bottom-nav-h:0px] xl:pl-60 keyboard:[--bottom-nav-h:0px]',
                    fullScreen && '[--bottom-nav-h:0px]',
                )}
            >
                {/* Navbar terang di semua ukuran sejak tugas 73. HP Android: abu sangat muda tanpa garis (Material 3).
                    iPhone: tembus pandang dengan garis bawah (iOS). */}
                <nav className="navbar sticky top-0 z-20 bg-slate-50/95 pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] text-foreground backdrop-blur max-md:pl-[env(safe-area-inset-left)] md:border-b md:bg-background md:backdrop-blur-none ios:border-b ios:bg-[#f9f9f9]/90">
                    <div className="flex h-14 items-center gap-2 px-3 md:h-12 md:px-6 xl:px-8">
```

Ganti (15 dari 18):

```tsx
                                href={back}
                                className="-ml-2 flex min-h-11 items-center gap-0.5 rounded-md pr-2 text-base font-medium md:min-h-9 md:text-sm"
                            >
```

menjadi:

```tsx
                                href={back}
                                className="-ml-2 flex min-h-11 items-center gap-0.5 rounded-md pr-2 text-base font-medium md:min-h-9 md:text-sm ios:text-primary"
                            >
```

Ganti (16 dari 18):

```tsx
                        )}
                        <Link href="/" className={cn('navbar-brand text-lg font-semibold md:hidden', back && 'hidden')}>
                            {appName}
```

menjadi:

```tsx
                        )}
                        <Link
                            href="/"
                            className={cn(
                                'navbar-brand text-[22px] font-normal md:hidden ios:text-[17px] ios:font-semibold',
                                back && 'hidden',
                            )}
                        >
                            {appName}
```

Ganti (17 dari 18):

```tsx
                                aria-label="Catat transaksi baru"
                                className="hidden size-11 items-center justify-center rounded-md ios:flex md:ios:hidden"
                            >
```

menjadi:

```tsx
                                aria-label="Catat transaksi baru"
                                className="hidden size-11 items-center justify-center rounded-md text-primary ios:flex md:ios:hidden"
                            >
```

Ganti (18 dari 18):

```tsx
                        'mx-auto w-full max-w-7xl px-3 pt-3 pb-[calc(6rem+env(safe-area-inset-bottom))] md:px-6 md:pt-5 md:pb-8 xl:px-8',
                        // Ruang tambahan agar isi paling bawah tidak tertutup tombol melayang.
```

menjadi:

```tsx
                        'mx-auto w-full max-w-7xl px-3 pt-3 pb-[calc(6rem+env(safe-area-inset-bottom))] md:px-6 md:pt-5 md:pb-8 xl:px-8',
                        // Form layar penuh: tidak ada menu bawah, panel simpan menempel di tepi bawah layar.
                        fullScreen && 'pb-3',
                        // Ruang tambahan agar isi paling bawah tidak tertutup tombol melayang.
```


Catatan:

- `fullScreen && 'hidden'` di menu bawah hanya berpengaruh di HP, karena menu bawah memang `md:hidden`.
- `fullScreen && '[--bottom-nav-h:0px]'` membuat panel simpan form (yang memakai `bottom-[var(--bottom-nav-h,0px)]`) turun ke tepi bawah layar.
- Tombol Catat melayang tetap hanya di halaman utama menu (aturan tugas 66), jadi tidak muncul di form.

### 3. Status sinkron

`resources/js/components/sync-status.tsx`:

Ganti:

```tsx
            type="button"
            className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-primary-foreground/80 hover:text-primary-foreground md:text-muted-foreground md:hover:text-foreground"
            title={status.error ?? undefined}
```

menjadi:

```tsx
            type="button"
            className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground hover:text-foreground"
            title={status.error ?? undefined}
```


### 4. Panel simpan form

Panel sekarang bisa berada di tepi bawah layar, jadi diberi jarak aman garis bawah iPhone. Di tablet dan laptop jarak aman bernilai 0, jadi tampilannya sama.

`resources/js/components/transaction-form.tsx`:

Ganti:

```tsx
                {/* Selama keyboard HP terbuka (tugas 67) panel diringkas menjadi satu baris: total dan "Simpan transaksi". */}
                <div className="sticky bottom-[var(--bottom-nav-h,0px)] z-10 order-5 -mx-3 border-t bg-background p-3 md:static md:order-none md:mx-0 md:rounded-xl md:border md:shadow-sm max-md:keyboard:flex max-md:keyboard:items-center max-md:keyboard:gap-3 max-md:keyboard:py-2">
                    <div className="mb-2 flex items-center justify-between max-md:keyboard:mb-0 max-md:keyboard:flex-1 max-md:keyboard:gap-2">
```

menjadi:

```tsx
                {/* Selama keyboard HP terbuka (tugas 67) panel diringkas menjadi satu baris: total dan "Simpan transaksi". */}
                <div className="sticky bottom-[var(--bottom-nav-h,0px)] z-10 order-5 -mx-3 border-t bg-background p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:static md:order-none md:mx-0 md:rounded-xl md:border md:shadow-sm max-md:keyboard:flex max-md:keyboard:items-center max-md:keyboard:gap-3 max-md:keyboard:py-2">
                    <div className="mb-2 flex items-center justify-between max-md:keyboard:mb-0 max-md:keyboard:flex-1 max-md:keyboard:gap-2">
```


`resources/js/components/bulk-transactions-form.tsx`:

Ganti:

```tsx
                Selama keyboard HP terbuka (tugas 67) diringkas menjadi satu baris tanpa "Simpan draf". */}
            <div className="sticky bottom-[var(--bottom-nav-h,0px)] z-10 -mx-3 border-t bg-background p-3 md:mx-0 md:rounded-xl md:border md:shadow-sm max-md:keyboard:flex max-md:keyboard:items-center max-md:keyboard:gap-3 max-md:keyboard:py-2">
                <div className="mb-2 flex items-center justify-between max-md:keyboard:mb-0 max-md:keyboard:flex-1 max-md:keyboard:gap-2">
```

menjadi:

```tsx
                Selama keyboard HP terbuka (tugas 67) diringkas menjadi satu baris tanpa "Simpan draf". */}
            <div className="sticky bottom-[var(--bottom-nav-h,0px)] z-10 -mx-3 border-t bg-background p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:mx-0 md:rounded-xl md:border md:shadow-sm max-md:keyboard:flex max-md:keyboard:items-center max-md:keyboard:gap-3 max-md:keyboard:py-2">
                <div className="mb-2 flex items-center justify-between max-md:keyboard:mb-0 max-md:keyboard:flex-1 max-md:keyboard:gap-2">
```


### 5. Halaman offline

`resources/js/pages/offline.tsx`:

Ganti:

```tsx
            <Head title="Offline" />
            {/* Di tablet dan laptop navbar berlatar terang, sama seperti AppLayout (tugas 64). */}
            <nav className="bg-primary pt-[env(safe-area-inset-top)] text-primary-foreground md:border-b md:bg-background md:text-foreground">
                <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-2 px-3 py-2 md:px-6 xl:px-8">
```

menjadi:

```tsx
            <Head title="Offline" />
            {/* Navbar terang di semua ukuran, sama seperti AppLayout (tugas 64, terang juga di HP sejak tugas 73). */}
            <nav className="border-b bg-slate-50/95 pt-[env(safe-area-inset-top)] text-foreground md:bg-background ios:bg-[#f9f9f9]/90">
                <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-2 px-3 py-2 md:px-6 xl:px-8">
```


### 6. Warna bar browser

`resources/views/inertia.blade.php`:

Ganti:

```blade
    <meta name="application-name" content="{{ config('shop.name') }}">
    <meta name="theme-color" content="#171717">
    <link rel="manifest" href="/manifest.webmanifest">
```

menjadi:

```blade
    <meta name="application-name" content="{{ config('shop.name') }}">
    <meta name="theme-color" content="#f8fafc">
    <link rel="manifest" href="/manifest.webmanifest">
```


`resources/offline.html`:

Ganti:

```html
    <meta name="application-name" content="Catatan Toko">
    <meta name="theme-color" content="#171717">
    <link rel="manifest" href="/manifest.webmanifest">
```

menjadi:

```html
    <meta name="application-name" content="Catatan Toko">
    <meta name="theme-color" content="#f8fafc">
    <link rel="manifest" href="/manifest.webmanifest">
```


`public/manifest.webmanifest`:

Ganti:

```json
    "background_color": "#ffffff",
    "theme_color": "#171717",
    "icons": [
```

menjadi:

```json
    "background_color": "#ffffff",
    "theme_color": "#f8fafc",
    "icons": [
```


Setelah langkah 1 sampai 6, rapikan file yang diubah:

```bash
npx vp fmt resources/js/lib/navigation.ts resources/js/layouts/app-layout.tsx resources/js/components/sync-status.tsx resources/js/components/transaction-form.tsx resources/js/components/bulk-transactions-form.tsx resources/js/pages/offline.tsx
```

## Tes yang wajib ada

### Tes lama yang diubah

`tests/Feature/PwaTest.php`:

Ganti:

```php
            ->assertSee('<link rel="manifest" href="/manifest.webmanifest">', false)
            ->assertSee('<meta name="theme-color" content="#171717">', false);
```

menjadi:

```php
            ->assertSee('<link rel="manifest" href="/manifest.webmanifest">', false)
            ->assertSee('<meta name="theme-color" content="#f8fafc">', false);
```


`tests/e2e/keyboard-dan-sentuh.spec.js`:

Ganti (1 dari 2):

```js
    await page.goto('/transactions/create');
    const bottom = page.getByRole('navigation', { name: 'Menu bawah' });
    await expect(bottom).toBeVisible();
    await expect(page.getByRole('button', { name: 'Simpan draf' })).toBeVisible();
```

menjadi:

```js
    await page.goto('/transactions/create');
    // Sejak tugas 73 form transaksi di HP tampil layar penuh: menu bawah tidak tampil, juga saat keyboard tertutup.
    const bottom = page.getByRole('navigation', { name: 'Menu bawah' });
    await expect(bottom).toBeHidden();
    await expect(page.getByRole('button', { name: 'Simpan draf' })).toBeVisible();
```

Ganti (2 dari 2):

```js
    await expect(page.locator('html')).not.toHaveAttribute('data-keyboard', 'open');
    await expect(bottom).toBeVisible();
    await expect(page.getByRole('button', { name: 'Simpan draf' })).toBeVisible();
```

menjadi:

```js
    await expect(page.locator('html')).not.toHaveAttribute('data-keyboard', 'open');
    await expect(bottom).toBeHidden();
    await expect(page.getByRole('button', { name: 'Simpan draf' })).toBeVisible();
```


### Tes baru

`tests/js/navigation.test.ts`:

Ganti (1 dari 2):

```ts
import { describe, expect, it } from 'vite-plus/test';
import { backTarget } from '@/lib/navigation';
import { detectPlatform } from '@/lib/platform';
```

menjadi:

```ts
import { describe, expect, it } from 'vite-plus/test';
import { backTarget, isFullScreenForm } from '@/lib/navigation';
import { detectPlatform } from '@/lib/platform';
```

Ganti (2 dari 2):

```ts
        expect(backTarget('/reports/weekly')).toBe('/');
    });
});
```

menjadi:

```ts
        expect(backTarget('/reports/weekly')).toBe('/');
    });
});

// Tugas 73: form transaksi tampil layar penuh di HP (tanpa menu bawah).
describe('isFullScreenForm', () => {
    it('transaksi baru, ubah transaksi, dan input transaksi terlewat', () => {
        expect(isFullScreenForm('/transactions/create')).toBe(true);
        expect(isFullScreenForm('/transactions/12/edit')).toBe(true);
        expect(isFullScreenForm('/transactions/bulk?draft=1')).toBe(true);
        expect(isFullScreenForm('/transactions/create/')).toBe(true);
    });

    it('halaman lain tetap memakai menu bawah', () => {
        for (const url of ['/', '/transactions', '/transactions/12', '/products/create', '/customers/3/edit']) {
            expect(isFullScreenForm(url)).toBe(false);
        }
    });
});
```


Di `tests/e2e/empat-tampilan.spec.js`, tambahkan konstanta tablet tepat di atas baris `const laptop = ...`:

```js
const tablet = { viewport: { width: 1024, height: 768 } };
```

lalu tambahkan di akhir file:

```js
test.describe('Tugas 73: navigasi terang dan form layar penuh di HP', () => {
    // Warna latar sebagai [r, g, b], digambar di atas putih (warna Tailwind v4 ditulis browser sebagai oklch/oklab).
    const rgb = (locator) =>
        locator.evaluate((el) => {
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 1;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, 0, 1, 1);
            ctx.fillStyle = getComputedStyle(el).backgroundColor;
            ctx.fillRect(0, 0, 1, 1);
            return Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3));
        });
    // Terang: setiap kanal di atas 200 (bukan hitam atau biru tua).
    const isLight = (color) => color.every((n) => n > 200);

    test('Android: navbar terang, menu aktif berlatar pil biru muda', async ({ page }) => {
        await page.goto('/');
        expect(isLight(await rgb(page.locator('nav.navbar')))).toBe(true);
        await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f8fafc');
        const active = page.getByRole('navigation', { name: 'Menu bawah' }).getByRole('link', { name: 'Beranda' });
        // Pil biru muda: terang, tetapi kanal biru lebih tinggi dari merah.
        const [r, , b] = await rgb(active.locator('span').first());
        expect(isLight([r, b, b])).toBe(true);
        expect(b).toBeGreaterThan(r);
    });

    test('Android: form transaksi tanpa menu bawah, panel simpan menempel di bawah layar', async ({ page }) => {
        for (const url of ['/transactions/create', '/transactions/bulk']) {
            await page.goto(url);
            await expect(page.getByRole('navigation', { name: 'Menu bawah' })).toBeHidden();
            await expect(page.getByRole('link', { name: 'Kembali' })).toBeVisible();
        }
        await page.goto('/transactions/create');
        const panel = page.locator('[data-form-total]').locator('xpath=ancestor::div[contains(@class,"sticky")][1]');
        const box = await panel.boundingBox();
        expect(Math.round(box.y + box.height)).toBe(page.viewportSize().height);

        // Halaman lain tetap punya menu bawah.
        await page.getByRole('link', { name: 'Kembali' }).click();
        await expect(page).toHaveURL(/\/transactions$/);
        await expect(page.getByRole('navigation', { name: 'Menu bawah' })).toBeVisible();
    });

    test.describe('iPhone', () => {
        test.use(iphone);

        test('menu aktif dan tombol + berwarna biru', async ({ page }) => {
            await page.goto('/');
            const active = page.getByRole('navigation', { name: 'Menu bawah' }).getByRole('link', { name: 'Beranda' });
            const blue = await page
                .getByRole('link', { name: 'Catat transaksi baru' })
                .evaluate((el) => getComputedStyle(el).color);
            expect(await active.evaluate((el) => getComputedStyle(el).color)).toBe(blue);
            expect(blue).not.toBe('rgb(0, 0, 0)');
        });
    });

    test.describe('tablet', () => {
        test.use(tablet);

        test('rail terang', async ({ page }) => {
            await page.goto('/transactions');
            const rail = page.getByRole('navigation', { name: 'Menu samping' });
            expect(isLight(await rgb(rail))).toBe(true);
            await expect(rail.getByRole('link', { name: 'Transaksi', exact: true })).toHaveAttribute(
                'aria-current',
                'page',
            );
        });
    });
});
```

Rapikan dengan `npx vp fmt tests/e2e/empat-tampilan.spec.js tests/js/navigation.test.ts`.

## Kriteria selesai

- [ ] `npm run check` tanpa galat (peringatan lama boleh tetap ada, jumlahnya tidak bertambah).
- [ ] `npm run typecheck` lulus.
- [ ] `npm run test:unit` lulus (131 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus (377 tes).
- [ ] `npm run test:e2e` lulus (92 tes termasuk `setup`).
- [ ] Di HP, form transaksi baru, ubah transaksi, dan input transaksi terlewat tidak menampilkan menu bawah; halaman lain tetap menampilkannya.
- [ ] Tidak ada lagi `bg-primary` pada navbar HP, rail tablet, dan navbar halaman offline.

## Jangan lakukan

- Jangan menghapus atau mengganti nama penanda di `00c` bagian 3 (`nav.navbar`, `.navbar-brand`, "Buka menu", `#mainNav`, "Menu bawah", "Menu samping").
- Jangan menyembunyikan menu bawah di halaman lain selain tiga form transaksi.
- Jangan mengubah isi menu, urutan menu, atau tujuan tautan.
