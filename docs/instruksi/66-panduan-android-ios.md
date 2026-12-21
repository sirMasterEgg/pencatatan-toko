# Tugas 66: Tampilan HP Sesuai Panduan Android dan iOS

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, lalu `00c-aturan-tampilan-tiga-layar.md`
Prasyarat: tugas 01 sampai 65 selesai.

## Tujuan

Menyesuaikan tampilan HP dengan panduan desain Android (Material 3) dan iOS (Human Interface Guidelines). Tablet dan laptop hampir tidak berubah.

| Hal | Android dan lainnya (Material 3) | iPhone dan iPad (HIG) |
|---|---|---|
| Tombol Catat | Tombol melayang (FAB) 56px di kanan bawah, di atas menu bawah. Hanya di halaman utama menu (Beranda, Transaksi, Barang, Pelanggan, Laporan) | Tombol `+` di kanan navbar atas (HP saja) |
| Menu bawah | Beranda, Transaksi, Barang, Pelanggan, Lainnya. Label 12px, menu aktif diberi pil di belakang ikon | Isi sama. Label 10px, ikon 24px, menu aktif hanya ditebalkan |
| Lembar "Lainnya" | Laporan, Input transaksi terlewat, Mode offline, Keluar | Sama |
| Tombol kembali | Di navbar, di semua halaman selain halaman utama menu, menuju satu tingkat di atasnya | Sama. Penting karena aplikasi terpasang di iPhone tidak punya tombol kembali browser |
| Jarak aman layar | `viewport-fit=cover`. Navbar, menu bawah, rail, dan lembar menu memakai `env(safe-area-inset-*)` agar tidak tertutup poni dan garis bawah iPhone | Sama |

Platform dikenali sekali saat aplikasi dibuka (`lib/platform.ts`) dan dipasang sebagai `<html data-platform="ios|android|other">`. Komponen memakai varian CSS `ios:` yang dibuat di `tailwind.css`.

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 61, menu bawah HP | Beranda, Transaksi, Catat (tengah), Barang, Lainnya | Beranda, Transaksi, Barang, Pelanggan, Lainnya. Catat pindah ke tombol melayang (Android) atau navbar (iOS). Menurut kedua panduan, menu bawah hanya untuk pindah halaman, bukan untuk aksi |
| 61, lembar `#mainNav` | Pelanggan, Laporan, Input transaksi terlewat, Mode offline, Keluar | Pelanggan pindah ke menu bawah. Item lembar setinggi minimal 48px |
| 61, navbar HP | Selalu nama aplikasi | Nama aplikasi di halaman utama menu. Di halaman lain diganti tombol "Kembali". `.navbar-brand` tetap ada (disembunyikan dengan kelas `hidden`) |
| 61, `00c` bagian 2 | Tampilan hanya diatur kelas CSS | Tetap. Pengecualian: `lib/platform.ts` hanya memasang `data-platform` di `<html>`. Komponen tidak membaca platform di JavaScript |
| 61, tinggi menu bawah | `h-16` dan `--bottom-nav-h: 4rem` | Ditambah `env(safe-area-inset-bottom)`. Tanpa ini, setelah `viewport-fit=cover` ikon menu bawah terhimpit garis bawah iPhone |
| 64, judul detail barang dan pelanggan | Satu baris tanpa `flex-wrap` | Ditambah `flex-wrap` dan `break-words`. Nama panjang ditambah tombol "Ubah" dan "Hapus" bisa melebihi 375px |

Tidak ada tes lama yang diubah. Penanda `.navbar-brand`, `#mainNav`, tombol "Buka menu", dan `[data-sync-status]` tetap satu.

## Yang dibuat

- `resources/js/lib/platform.ts`
- `resources/js/lib/navigation.ts`
- `tests/js/navigation.test.ts`
- `tests/e2e/platform-hp.spec.js`

## Yang diubah

- `resources/css/tailwind.css`
- `resources/js/app.tsx`
- `resources/views/inertia.blade.php`
- `resources/js/layouts/app-layout.tsx`
- `resources/js/pages/customers/show.tsx`
- `resources/js/pages/products/show.tsx`
- `resources/js/pages/offline.tsx`

## Langkah

### 1. Mengenali platform

Buat `resources/js/lib/platform.ts` dengan isi persis ini:

```ts
// Platform perangkat (tugas 66): iOS dan iPadOS, Android, atau lainnya (laptop dan komputer).
// Dipakai hanya untuk memberi atribut data-platform di <html>. Komponen memakai varian CSS ios: dari tailwind.css,
// bukan membaca platform di JavaScript.
export type Platform = 'ios' | 'android' | 'other';

export function detectPlatform(userAgent: string, platform: string, maxTouchPoints: number): Platform {
    // iPadOS 13 ke atas mengaku sebagai Mac. Bedanya: Mac tidak punya layar sentuh.
    if (/iPhone|iPad|iPod/.test(userAgent) || (platform === 'MacIntel' && maxTouchPoints > 1)) {
        return 'ios';
    }

    return /Android/.test(userAgent) ? 'android' : 'other';
}

export function applyPlatform(): Platform {
    const result = detectPlatform(navigator.userAgent, navigator.platform, navigator.maxTouchPoints);
    document.documentElement.dataset.platform = result;
    return result;
}
```

### 2. Tujuan tombol kembali

Buat `resources/js/lib/navigation.ts` dengan isi persis ini:

```ts
// Halaman utama yang tampil di menu (tugas 61). Halaman ini tidak punya tombol kembali.
const TOP_LEVEL = ['/', '/transactions', '/products', '/customers', '/reports/daily'];

// Tujuan tombol "Kembali" di navbar (tugas 66): satu tingkat di atas halaman sekarang.
// /products/5/edit -> /products/5, /transactions/create -> /transactions. Halaman utama: null (tanpa tombol).
export function backTarget(url: string): string | null {
    const path = url.split(/[?#]/)[0].replace(/\/+$/, '') || '/';

    if (TOP_LEVEL.includes(path)) {
        return null;
    }

    const parent = path.slice(0, path.lastIndexOf('/')) || '/';

    // /reports bukan halaman. Laporan harian dibuka dari beranda.
    return parent === '/reports' ? '/' : parent;
}
```

### 3. Varian CSS `ios:`

Di `resources/css/tailwind.css`, cari:

```css
@custom-variant dark (&:is(.dark *));
```

Ganti dengan:

```css
@custom-variant dark (&:is(.dark *));

/* Gaya khusus iPhone dan iPad (tugas 66). Atribut data-platform dipasang lib/platform.ts. */
@custom-variant ios (&:where([data-platform="ios"] *));
```


### 4. Pasang platform saat aplikasi dibuka

Di `resources/js/app.tsx`, cari:

```tsx
import type { ComponentType } from 'react';
```

Ganti dengan:

```tsx
import type { ComponentType } from 'react';
import { applyPlatform } from '@/lib/platform';

// Tandai platform di <html data-platform> sebelum halaman pertama digambar (tugas 66).
applyPlatform();
```


### 5. Jarak aman layar

Di `resources/views/inertia.blade.php`, cari:

```blade
    <meta name="viewport" content="width=device-width, initial-scale=1">
```

Ganti dengan:

```blade
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
```


`resources/offline.html` (cangkang offline dari service worker) tidak diubah.

### 6. AppLayout

Ganti seluruh isi `resources/js/layouts/app-layout.tsx` dengan kode ini:

```tsx
import { Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState, type ReactNode } from 'react';
import { ChartColumn, ChevronLeft, ClipboardList, House, LogOut, Menu, Package, Plus, ReceiptText, Tags, Users, WifiOff, type LucideIcon } from 'lucide-react';
import { FlashMessages } from '@/components/flash-messages';
import { ProblemsAlert } from '@/components/problems-alert';
import { OfflineBanner } from '@/components/offline-banner';
import { SyncStatus } from '@/components/sync-status';
import { backTarget } from '@/lib/navigation';
import { syncEngine } from '@/lib/sync-engine';
import { cn } from '@/lib/utils';
import type { SharedProps } from '@/types';

type MenuItem = { href: string; label: string; icon: LucideIcon };

// Lima tujuan utama (tugas 61). Urutan sama di semua perangkat.
const menu: MenuItem[] = [
    { href: '/', label: 'Beranda', icon: House },
    { href: '/transactions', label: 'Transaksi', icon: ReceiptText },
    { href: '/products', label: 'Barang', icon: Package },
    { href: '/customers', label: 'Pelanggan', icon: Users },
    { href: '/reports/daily', label: 'Laporan', icon: ChartColumn },
];

// Menu tambahan: di HP ada di lembar "Lainnya", di laptop di bawah menu induknya.
const extra = {
    bulk: { href: '/transactions/bulk', label: 'Input transaksi terlewat', icon: ClipboardList },
    bulkPrice: { href: '/products/bulk-price', label: 'Ubah harga massal', icon: Tags },
};

// Menu yang aktif: Beranda hanya untuk "/", yang lain untuk alamat yang diawali href-nya.
function isActive(url: string, href: string): boolean {
    const path = url.split('?')[0];
    return href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`);
}

function logout() {
    router.post('/logout');
}

// HP (di bawah 768px): menu bawah berisi Beranda, Transaksi, Barang, Pelanggan, dan Lainnya (tugas 66).
// Tombol Lainnya tetap bernama "Buka menu" dan membuka lembar #mainNav (kelas show saat terbuka),
// penanda yang dipakai tes e2e lama.
// Gaya per platform (varian ios: dari tailwind.css, tugas 66):
// - Android dan lainnya (Material 3): label 12px, menu aktif diberi pil di belakang ikon. Tombol Catat melayang di kanan bawah,
//   hanya di halaman utama menu (showFab). Di form dan halaman detail tombol itu akan menutupi tombol simpan.
// - iOS (Human Interface Guidelines): label 10px, ikon 24px, menu aktif hanya ditebalkan. Tombol Catat ada di navbar atas.
// Tinggi menu bawah ditambah jarak aman garis bawah iPhone (env(safe-area-inset-bottom)).
function PhoneNav({ url, open, setOpen, showFab }: { url: string; open: boolean; setOpen: (open: boolean) => void; showFab: boolean }) {
    const item = (entry: MenuItem) => {
        const Icon = entry.icon;
        const active = isActive(url, entry.href);
        return (
            <Link
                href={entry.href}
                className={cn(
                    'flex flex-col items-center justify-center gap-1 text-xs ios:gap-0.5 ios:text-[10px]',
                    active ? 'font-semibold text-foreground' : 'text-muted-foreground',
                )}
                aria-current={active ? 'page' : undefined}
            >
                <span className={cn('flex h-8 w-14 items-center justify-center rounded-full ios:h-7 ios:w-auto', active && 'bg-primary/10 ios:bg-transparent')}>
                    <Icon className="size-5 ios:size-6" />
                </span>
                {entry.label}
            </Link>
        );
    };

    return (
        <>
            {open && <div className="fixed inset-0 z-30 bg-black/30 md:hidden" onClick={() => setOpen(false)} aria-hidden="true" />}
            <div
                id="mainNav"
                className={cn(
                    'fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 rounded-t-xl border-t bg-background p-3 shadow-lg md:hidden',
                    open ? 'show block' : 'hidden',
                )}
            >
                <ul className="grid gap-1">
                    {[menu[4], extra.bulk].map((entry) => {
                        const Icon = entry.icon;
                        return (
                            <li key={entry.href}>
                                <Link href={entry.href} className="flex min-h-12 items-center gap-3 rounded-md px-3 hover:bg-accent" onClick={() => setOpen(false)}>
                                    <Icon className="size-5 text-muted-foreground" />
                                    {entry.label}
                                </Link>
                            </li>
                        );
                    })}
                    <li>
                        <a href="/offline" className="flex min-h-12 items-center gap-3 rounded-md px-3 hover:bg-accent">
                            <WifiOff className="size-5 text-muted-foreground" />
                            Mode offline
                        </a>
                    </li>
                    <li className="border-t pt-1">
                        <button type="button" className="flex min-h-12 w-full items-center gap-3 rounded-md px-3 text-left hover:bg-accent" onClick={logout}>
                            <LogOut className="size-5 text-muted-foreground" />
                            Keluar
                        </button>
                    </li>
                </ul>
            </div>
            {showFab && (
                <Link
                    href="/transactions/create"
                    aria-label="Catat transaksi baru"
                    className="fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg md:hidden ios:hidden"
                >
                    <Plus className="size-6" />
                </Link>
            )}
            <nav
                aria-label="Menu bawah"
                className="fixed inset-x-0 bottom-0 z-40 grid h-[calc(4rem+env(safe-area-inset-bottom))] grid-cols-5 border-t bg-background px-[env(safe-area-inset-left)] pb-[env(safe-area-inset-bottom)] md:hidden"
            >
                {item(menu[0])}
                {item(menu[1])}
                {item(menu[2])}
                {item(menu[3])}
                <button
                    type="button"
                    className={cn(
                        'flex flex-col items-center justify-center gap-1 text-xs ios:gap-0.5 ios:text-[10px]',
                        open ? 'font-semibold text-foreground' : 'text-muted-foreground',
                    )}
                    aria-controls="mainNav"
                    aria-expanded={open}
                    aria-label="Buka menu"
                    onClick={() => setOpen(!open)}
                >
                    <span className={cn('flex h-8 w-14 items-center justify-center rounded-full ios:h-7 ios:w-auto', open && 'bg-primary/10 ios:bg-transparent')}>
                        <Menu className="size-5 ios:size-6" />
                    </span>
                    Lainnya
                </button>
            </nav>
        </>
    );
}

// Tablet (768px sampai 1279px): rail ikon berlabel di kiri, lebar 80px.
function TabletRail({ url }: { url: string }) {
    const linkClass = (active: boolean) =>
        cn(
            'flex w-16 flex-col items-center gap-1 rounded-lg py-2 text-[11px]',
            active ? 'bg-primary-foreground/15 font-semibold text-primary-foreground' : 'text-primary-foreground/70 hover:text-primary-foreground',
        );

    return (
        <nav
            aria-label="Menu samping"
            className="fixed inset-y-0 left-0 z-30 hidden w-[calc(5rem+env(safe-area-inset-left))] flex-col items-center gap-1 bg-primary py-3 pl-[env(safe-area-inset-left)] md:flex xl:hidden"
        >
            <Link
                href="/transactions/create"
                className="mb-3 flex size-14 flex-col items-center justify-center gap-0.5 rounded-xl bg-primary-foreground text-[10px] font-semibold text-primary"
            >
                <Plus className="size-5" />
                Catat
            </Link>
            {menu.map((entry) => {
                const Icon = entry.icon;
                const active = isActive(url, entry.href);
                return (
                    <Link key={entry.href} href={entry.href} className={linkClass(active)} aria-current={active ? 'page' : undefined}>
                        <Icon className="size-5" />
                        {entry.label}
                    </Link>
                );
            })}
            <a href="/offline" className={linkClass(false)}>
                <WifiOff className="size-5" />
                Offline
            </a>
            <button type="button" className={cn(linkClass(false), 'mt-auto')} onClick={logout}>
                <LogOut className="size-5" />
                Keluar
            </button>
        </nav>
    );
}

// Laptop (1280px ke atas): sidebar berlabel, lebar 240px, dengan submenu.
function LaptopSidebar({ url, appName }: { url: string; appName: string }) {
    const linkClass = (active: boolean, sub = false) =>
        cn(
            'flex items-center gap-3 rounded-md px-3 py-2 text-sm',
            sub && 'pl-11 text-[13px]',
            active ? 'bg-accent font-semibold text-foreground' : 'text-muted-foreground hover:bg-accent hover:text-foreground',
        );
    const link = (entry: MenuItem, sub = false) => {
        const Icon = entry.icon;
        const active = sub ? url.split('?')[0] === entry.href : isActive(url, entry.href) && !isActive(url, extra.bulk.href) && !isActive(url, extra.bulkPrice.href);
        return (
            <Link key={entry.href} href={entry.href} className={linkClass(active, sub)} aria-current={active ? 'page' : undefined}>
                {!sub && <Icon className="size-4" />}
                {entry.label}
            </Link>
        );
    };

    return (
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col gap-0.5 border-r bg-background px-3 py-4 xl:flex">
            <Link href="/" className="px-3 pb-4 text-lg font-semibold">
                {appName}
            </Link>
            <Link
                href="/transactions/create"
                className="mb-3 flex h-10 items-center justify-center gap-2 rounded-md bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
                <Plus className="size-4" />
                Transaksi baru
            </Link>
            <nav aria-label="Menu samping" className="flex flex-col gap-0.5">
                {link(menu[0])}
                {link(menu[1])}
                {link(extra.bulk, true)}
                {link(menu[2])}
                {link(extra.bulkPrice, true)}
                {link(menu[3])}
                {link(menu[4])}
                <a href="/offline" className={linkClass(false)}>
                    <WifiOff className="size-4" />
                    Mode offline
                </a>
            </nav>
            <button type="button" className={cn(linkClass(false), 'mt-auto border-t pt-3')} onClick={logout}>
                <LogOut className="size-4" />
                Keluar
            </button>
        </aside>
    );
}

// Tata letak halaman setelah masuk (tugas 44, tiga tampilan sejak tugas 61).
// Navbar atas (kelas navbar dan navbar-brand, penanda tes e2e) hanya ada satu: gelap berisi nama aplikasi di HP,
// terang berisi status sinkron di tablet dan laptop. Di halaman yang bukan halaman utama, nama aplikasi diganti tombol
// "Kembali" ke satu tingkat di atasnya (tugas 66), karena aplikasi terpasang di iPhone tidak punya tombol kembali browser. SyncStatus juga hanya satu, karena tes mencarinya lewat [data-sync-status].
// HP: menu bawah. Tablet: rail kiri. Laptop: sidebar kiri. Lebar isi bertambah mengikuti layar.
export default function AppLayout({ children }: { children: ReactNode }) {
    const { props, url } = usePage<SharedProps>();
    const { appName } = props;
    const [open, setOpen] = useState(false);

    // Sinkron database lokal setiap kali halaman dibuka (tugas 53). Proses yang bersamaan digabung.
    useEffect(() => syncEngine.start(), []);

    // Lembar "Lainnya" tertutup setiap kali pindah halaman.
    useEffect(() => router.on('navigate', () => setOpen(false)), []);

    const back = backTarget(url);
    // Tombol Catat melayang (Android) hanya di halaman utama menu, yaitu halaman tanpa tombol kembali.
    const showFab = back === null;

    return (
        <>
            <PhoneNav url={url} open={open} setOpen={setOpen} showFab={showFab} />
            <TabletRail url={url} />
            <LaptopSidebar url={url} appName={appName} />

            {/* --bottom-nav-h: tinggi menu bawah HP termasuk jarak aman iPhone, dipakai bagian yang menempel di bawah layar (tugas 63, 66). */}
            <div className="[--bottom-nav-h:calc(4rem+env(safe-area-inset-bottom))] md:pl-[calc(5rem+env(safe-area-inset-left))] md:[--bottom-nav-h:0px] xl:pl-60">
                <nav className="navbar sticky top-0 z-20 bg-primary pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] text-primary-foreground max-md:pl-[env(safe-area-inset-left)] md:border-b md:bg-background md:text-foreground">
                    <div className="flex h-14 items-center gap-2 px-3 md:h-12 md:px-6 xl:px-8">
                        {back && (
                            <Link href={back} className="-ml-2 flex min-h-11 items-center gap-0.5 rounded-md pr-2 text-base font-medium md:min-h-9 md:text-sm">
                                <ChevronLeft className="size-6 md:size-5" />
                                Kembali
                            </Link>
                        )}
                        <Link href="/" className={cn('navbar-brand text-lg font-semibold md:hidden', back && 'hidden')}>
                            {appName}
                        </Link>
                        <div className="ml-auto flex items-center gap-1">
                            <SyncStatus />
                            <Link
                                href="/transactions/create"
                                aria-label="Catat transaksi baru"
                                className="hidden size-11 items-center justify-center rounded-md ios:flex md:ios:hidden"
                            >
                                <Plus className="size-6" />
                            </Link>
                        </div>
                    </div>
                </nav>
                <OfflineBanner />
                <main
                    className={cn(
                        'mx-auto w-full max-w-7xl px-3 pt-3 pb-[calc(6rem+env(safe-area-inset-bottom))] md:px-6 md:pt-5 md:pb-8 xl:px-8',
                        // Ruang tambahan agar isi paling bawah tidak tertutup tombol melayang.
                        showFab && 'pb-[calc(9.5rem+env(safe-area-inset-bottom))] max-md:ios:pb-[calc(6rem+env(safe-area-inset-bottom))]',
                    )}
                >
                    <FlashMessages />
                    <ProblemsAlert />
                    {children}
                </main>
            </div>
        </>
    );
}
```

Catatan:

- Kedua tombol Catat bernama sama, "Catat transaksi baru". Di satu perangkat hanya satu yang tampil (`ios:hidden` dan `hidden ios:flex`), jadi `getByRole` tetap menemukan satu.
- Tombol melayang hanya tampil jika `backTarget(url)` bernilai `null`, yaitu di halaman utama menu. Di form dan detail ia akan menutupi tombol simpan.
- `max-md:ios:pb-[...]` mengurangi ruang bawah di iPhone, karena di sana tidak ada tombol melayang.
- Jangan menaruh "Pelanggan" di lembar `#mainNav`. Nama itu sudah ada di menu bawah.

### 7. Judul detail boleh turun baris

Di `resources/js/pages/customers/show.tsx`, cari:

```tsx
            <div className="mb-3 flex items-start justify-between gap-2">
                <h1 className="text-2xl font-semibold">{customer.display_name}</h1>
```

Ganti dengan:

```tsx
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <h1 className="min-w-0 text-2xl font-semibold break-words">{customer.display_name}</h1>
```


Di `resources/js/pages/products/show.tsx`, cari:

```tsx
            <div className="mb-3 flex items-start justify-between gap-2">
```

Ganti dengan:

```tsx
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
```

Di `resources/js/pages/products/show.tsx`, cari:

```tsx
                    <h1 className="mb-1 text-2xl font-semibold">{product.name}</h1>
```

Ganti dengan:

```tsx
                    <h1 className="mb-1 text-2xl font-semibold break-words">{product.name}</h1>
```


### 8. Navbar mode offline

Di `resources/js/pages/offline.tsx`, cari:

```tsx
            <nav className="bg-primary text-primary-foreground md:border-b md:bg-background md:text-foreground">
```

Ganti dengan:

```tsx
            <nav className="bg-primary pt-[env(safe-area-inset-top)] text-primary-foreground md:border-b md:bg-background md:text-foreground">
```


## Tes yang wajib ada

### Tes unit

Buat `tests/js/navigation.test.ts` dengan isi persis ini:

```ts
import { describe, expect, it } from 'vitest';
import { backTarget } from '@/lib/navigation';
import { detectPlatform } from '@/lib/platform';

describe('detectPlatform (tugas 66)', () => {
    it('mengenali iPhone, iPad lama, dan iPadOS yang mengaku Mac', () => {
        expect(detectPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 'iPhone', 5)).toBe('ios');
        expect(detectPlatform('Mozilla/5.0 (iPad; CPU OS 12_0 like Mac OS X)', 'iPad', 5)).toBe('ios');
        expect(detectPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'MacIntel', 5)).toBe('ios');
    });

    it('Mac tanpa layar sentuh bukan iOS', () => {
        expect(detectPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'MacIntel', 0)).toBe('other');
    });

    it('mengenali Android dan sisanya', () => {
        expect(detectPlatform('Mozilla/5.0 (Linux; Android 15; Pixel 9)', 'Linux armv8l', 5)).toBe('android');
        expect(detectPlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'Win32', 0)).toBe('other');
    });
});

describe('backTarget (tugas 66)', () => {
    it('halaman utama tidak punya tombol kembali', () => {
        for (const url of ['/', '/transactions', '/products', '/customers', '/reports/daily', '/products?q=gula', '/reports/daily?date=2026-12-01']) {
            expect(backTarget(url)).toBeNull();
        }
    });

    it('kembali satu tingkat', () => {
        expect(backTarget('/products/5')).toBe('/products');
        expect(backTarget('/products/5/edit')).toBe('/products/5');
        expect(backTarget('/products/create')).toBe('/products');
        expect(backTarget('/products/bulk-price')).toBe('/products');
        expect(backTarget('/products/bulk-price/preview')).toBe('/products/bulk-price');
        expect(backTarget('/transactions/bulk')).toBe('/transactions');
        expect(backTarget('/transactions/12/edit?x=1')).toBe('/transactions/12');
        expect(backTarget('/customers/3/')).toBe('/customers');
    });

    it('/reports bukan halaman, jadi kembali ke beranda', () => {
        expect(backTarget('/reports/weekly')).toBe('/');
    });
});
```

### Tes e2e

Buat `tests/e2e/platform-hp.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

// Tugas 66: tampilan HP mengikuti panduan Android (Material 3) dan iOS (Human Interface Guidelines).
// Tes e2e berjalan dengan emulasi Pixel 5 (Android). Tampilan iOS diuji dengan user agent iPhone.
const IPHONE_UA =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

test.describe('Android', () => {
    test('menu bawah, tombol Catat melayang, dan tombol kembali', async ({ page }) => {
        await page.goto('/');
        await expect(page.locator('html')).toHaveAttribute('data-platform', 'android');

        const bottom = page.getByRole('navigation', { name: 'Menu bawah' });
        for (const label of ['Beranda', 'Transaksi', 'Barang', 'Pelanggan']) {
            await expect(bottom.getByRole('link', { name: label, exact: true })).toBeVisible();
        }
        await expect(bottom.getByRole('link', { name: 'Beranda', exact: true })).toHaveAttribute('aria-current', 'page');
        // Label 12px (Material 3).
        await expect(bottom.getByRole('link', { name: 'Beranda', exact: true })).toHaveCSS('font-size', '12px');

        // Tombol Catat melayang di kanan bawah, di atas menu bawah.
        const fab = page.getByRole('link', { name: 'Catat transaksi baru' });
        await expect(fab).toHaveCount(1);
        await expect(fab).toBeVisible();
        const fabBox = await fab.boundingBox();
        const navBox = await bottom.boundingBox();
        expect(fabBox.y + fabBox.height).toBeLessThanOrEqual(navBox.y);
        expect(fabBox.width).toBeGreaterThanOrEqual(48);

        // Laporan ada di lembar Lainnya, bukan di menu bawah.
        await page.getByRole('button', { name: 'Buka menu' }).click();
        await page.getByRole('link', { name: 'Laporan', exact: true }).click();
        await expect(page).toHaveURL(/\/reports\/daily$/);

        // Beranda tidak punya tombol kembali. Halaman lain punya, menuju satu tingkat di atasnya.
        await page.goto('/');
        await expect(page.getByRole('link', { name: 'Kembali' })).toHaveCount(0);
        await expect(page.locator('.navbar-brand')).toBeVisible();
        await page.goto('/products/create');
        await expect(page.locator('.navbar-brand')).toBeHidden();
        await page.getByRole('link', { name: 'Kembali' }).click();
        await expect(page).toHaveURL(/\/products$/);
        await expect(page.getByRole('heading', { name: 'Barang', level: 1 })).toBeVisible();

        // Tombol melayang hanya di halaman utama menu. Di form dan detail tidak tampil, agar tidak menutupi tombol simpan.
        for (const url of ['/products', '/customers', '/transactions', '/reports/daily']) {
            await page.goto(url);
            await expect(page.getByRole('link', { name: 'Catat transaksi baru' })).toBeVisible();
        }
        for (const url of ['/transactions/create', '/transactions/bulk', '/products/create', '/customers/create', '/products/bulk-price']) {
            await page.goto(url);
            await expect(page.locator('h1').first()).toBeVisible();
            await expect(page.getByRole('link', { name: 'Catat transaksi baru' })).toHaveCount(0);
        }
    });
});

test.describe('iOS', () => {
    test.use({ userAgent: IPHONE_UA });

    test('tombol Catat di navbar dan menu bawah gaya iOS', async ({ page }) => {
        await page.goto('/');
        await expect(page.locator('html')).toHaveAttribute('data-platform', 'ios');

        // Tidak ada tombol melayang. Tombol Catat ada di navbar atas.
        const add = page.getByRole('link', { name: 'Catat transaksi baru' });
        await expect(add).toBeVisible();
        expect(await add.evaluate((el) => !!el.closest('nav.navbar'))).toBe(true);

        // Label 10px dan menu aktif tanpa pil (Human Interface Guidelines).
        const home = page.getByRole('navigation', { name: 'Menu bawah' }).getByRole('link', { name: 'Beranda', exact: true });
        await expect(home).toHaveCSS('font-size', '10px');
        await expect(home.locator('span').first()).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');

        await add.click();
        await expect(page).toHaveURL(/\/transactions\/create$/);
        await expect(page.getByRole('link', { name: 'Kembali' })).toHaveAttribute('href', '/transactions');
    });
});
```

Tes iOS hanya mengganti user agent. Browser uji tetap Chromium, jadi gaya khas Safari (misalnya jarak aman garis bawah) tidak bisa diuji otomatis. Periksa di iPhone sungguhan bila ada.

## Pemeriksaan manual

Jika ada HP Android dan iPhone, pasang aplikasi ke layar utama (PWA), lalu periksa:

1. Android: tombol melayang di kanan bawah Beranda, tidak tampil di form tambah barang.
2. iPhone: tombol `+` di navbar, menu bawah tidak terhimpit garis bawah layar.
3. Keduanya: "Kembali" di navbar membuka halaman satu tingkat di atasnya.

Tulis hasilnya di laporan apa adanya, atau "tidak diperiksa".

## Kriteria selesai

- [ ] `npm run typecheck` berhasil.
- [ ] `npm run test:unit` lulus: 79 tes (bertambah 6).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua: 350 tes.
- [ ] `npm run test:e2e` lulus semua: 76 tes (bertambah 2).

## Jangan lakukan

- Jangan membaca platform di komponen (misalnya `if (platform === 'ios')`). Pakai varian `ios:`.
- Jangan memakai pustaka deteksi perangkat.
- Jangan menghapus `.navbar-brand`; sembunyikan saja dengan kelas.
- Jangan mengubah `resources/offline.html`.
