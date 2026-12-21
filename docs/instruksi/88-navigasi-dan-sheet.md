# Tugas 88: Navigasi Satu Gaya dan Lembar "Lainnya" dengan Sheet

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, `00f-aturan-tanpa-offline.md`, lalu `00g-aturan-tema-dan-hp-kecil.md`.
Prasyarat: tugas 01 sampai 87 selesai.

## Tujuan

- Navbar, menu bawah HP, rail tablet, dan sidebar laptop memakai tema baru dan **satu gaya** untuk Android dan iPhone: menu bawah putih bergaris atas, label 12px, menu aktif berlatar pil biru muda (`bg-accent`). Rail dan sidebar berlatar `bg-sidebar`, menu aktif `bg-sidebar-accent`.
- Lembar "Lainnya" di HP menjadi komponen **Sheet** shadcn yang muncul dari bawah, dengan latar gelap di belakangnya. Isinya tetap: Laporan, Input transaksi terlewat, Keluar, dan tombol "Batal" (sekarang di semua perangkat). Garis pemisah memakai **Separator** shadcn.
- Tombol Catat tetap melayang di Android dan `+` di navbar iPhone (satu-satunya yang masih beda per platform).
- Label menu bawah tidak keluar dari kolomnya di HP 320px (`truncate`).

Sheet dibuat dari Dialog Radix, jadi selama terbuka: isi halaman lain tidak bisa diketuk, `Escape` atau ketukan di luar lembar menutupnya, dan `#mainNav` **hilang dari DOM** setelah tertutup.

### Tes lama yang diubah atau dihapus

| Tes | Perubahan | Alasan |
|---|---|---|
| `empat-tampilan.spec.js`, tes iPhone "menu aktif dan tombol + berwarna biru" | Dihapus | Menu aktif iPhone sekarang berlatar pil, sama dengan Android |
| `empat-tampilan.spec.js`, tes "Android: judul tetap 24px dan lembar Lainnya tanpa tombol Batal" | Dihapus | Tombol Batal sekarang ada di semua perangkat. Judul 24px diperiksa tes tugas 87 |
| `empat-tampilan.spec.js`, tes "lembar Lainnya bergaya action sheet, ditutup dengan Batal" | Setelah Batal: `toHaveCount(0)` | `#mainNav` hilang dari DOM saat tertutup |
| `platform-hp.spec.js`, tes iOS | Label menu bawah 12px, tanpa pemeriksaan latar transparan | Satu gaya |
| `halaman-hp.spec.js` | Lembar ditutup dengan tombol Batal di dalamnya, lalu `toHaveCount(0)` | Selama Sheet terbuka, tombol "Buka menu" tertutup latar gelap dan tidak bisa diketuk |
| `halaman-react.spec.js` | Hanya membuka "Lainnya" untuk Laporan; `toHaveCount(0)` | Barang, Pelanggan, Transaksi ada di menu bawah (sejak tugas 66); tautan menu bawah tidak bisa diketuk selama Sheet terbuka |
| `login.spec.js` | Memeriksa menu bawah sebelum membuka "Lainnya" | Sama |
| `beranda-laporan-react.spec.js` | Tidak membuka "Lainnya" sebelum mengetuk Barang | Sama |

## Yang dibuat

- `resources/js/components/ui/sheet.tsx`
- `resources/js/components/ui/separator.tsx`

## Yang diubah

- `resources/js/layouts/app-layout.tsx`
- `tests/e2e/empat-tampilan.spec.js`, `platform-hp.spec.js`, `halaman-hp.spec.js`, `halaman-react.spec.js`, `login.spec.js`, `beranda-laporan-react.spec.js`, `hp-kecil.spec.js`

## Langkah

### 1. Komponen shadcn baru

Sheet shadcn dengan dua penyesuaian: kelas `sm:` diganti `md:`, dan tombol tutup bernama "Tutup". Prop `showCloseButton={false}` menyembunyikan tombol silang (dipakai lembar "Lainnya", yang punya tombol Batal sendiri).

`resources/js/components/ui/sheet.tsx`:

```tsx
import * as React from 'react';
import { XIcon } from 'lucide-react';
import { Dialog as SheetPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

// Sheet shadcn/ui (tugas 88): lembar yang muncul dari tepi layar, dibuat dari Dialog Radix.
// Kelas sm: bawaan shadcn diganti md: (aturan 00c: hanya tanpa awalan, md:, dan xl:). Tombol tutup bernama "Tutup".
function Sheet({ ...props }: React.ComponentProps<typeof SheetPrimitive.Root>) {
    return <SheetPrimitive.Root data-slot="sheet" {...props} />;
}

function SheetTrigger({ ...props }: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
    return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />;
}

function SheetClose({ ...props }: React.ComponentProps<typeof SheetPrimitive.Close>) {
    return <SheetPrimitive.Close data-slot="sheet-close" {...props} />;
}

function SheetPortal({ ...props }: React.ComponentProps<typeof SheetPrimitive.Portal>) {
    return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />;
}

function SheetOverlay({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Overlay>) {
    return (
        <SheetPrimitive.Overlay
            data-slot="sheet-overlay"
            className={cn(
                'fixed inset-0 z-50 bg-black/50 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0',
                className,
            )}
            {...props}
        />
    );
}

function SheetContent({
    className,
    children,
    side = 'right',
    showCloseButton = true,
    ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & {
    side?: 'top' | 'right' | 'bottom' | 'left';
    showCloseButton?: boolean;
}) {
    return (
        <SheetPortal>
            <SheetOverlay />
            <SheetPrimitive.Content
                data-slot="sheet-content"
                className={cn(
                    'fixed z-50 flex flex-col gap-4 bg-background shadow-lg transition ease-in-out data-[state=closed]:animate-out data-[state=closed]:duration-300 data-[state=open]:animate-in data-[state=open]:duration-500',
                    side === 'right' &&
                        'inset-y-0 right-0 h-full w-3/4 border-l data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right md:max-w-sm',
                    side === 'left' &&
                        'inset-y-0 left-0 h-full w-3/4 border-r data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left md:max-w-sm',
                    side === 'top' &&
                        'inset-x-0 top-0 h-auto border-b data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top',
                    side === 'bottom' &&
                        'inset-x-0 bottom-0 h-auto border-t data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom',
                    className,
                )}
                {...props}
            >
                {children}
                {showCloseButton && (
                    <SheetPrimitive.Close className="absolute top-4 right-4 rounded-xs opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none">
                        <XIcon className="size-4" />
                        <span className="sr-only">Tutup</span>
                    </SheetPrimitive.Close>
                )}
            </SheetPrimitive.Content>
        </SheetPortal>
    );
}

function SheetHeader({ className, ...props }: React.ComponentProps<'div'>) {
    return <div data-slot="sheet-header" className={cn('flex flex-col gap-1.5 p-4', className)} {...props} />;
}

function SheetFooter({ className, ...props }: React.ComponentProps<'div'>) {
    return <div data-slot="sheet-footer" className={cn('mt-auto flex flex-col gap-2 p-4', className)} {...props} />;
}

function SheetTitle({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Title>) {
    return (
        <SheetPrimitive.Title
            data-slot="sheet-title"
            className={cn('font-semibold text-foreground', className)}
            {...props}
        />
    );
}

function SheetDescription({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Description>) {
    return (
        <SheetPrimitive.Description
            data-slot="sheet-description"
            className={cn('text-sm text-muted-foreground', className)}
            {...props}
        />
    );
}

export { Sheet, SheetTrigger, SheetClose, SheetContent, SheetHeader, SheetFooter, SheetTitle, SheetDescription };
```

`resources/js/components/ui/separator.tsx`:

```tsx
import * as React from 'react';
import { Separator as SeparatorPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

// Separator shadcn/ui (tugas 88): garis pemisah tipis.
function Separator({
    className,
    orientation = 'horizontal',
    decorative = true,
    ...props
}: React.ComponentProps<typeof SeparatorPrimitive.Root>) {
    return (
        <SeparatorPrimitive.Root
            data-slot="separator"
            decorative={decorative}
            orientation={orientation}
            className={cn(
                'shrink-0 bg-border data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-px',
                className,
            )}
            {...props}
        />
    );
}

export { Separator };
```

### 2. AppLayout

Catatan untuk bagian `PhoneNav`:

- `SheetContent` diberi `id="mainNav"` dan kelas `show` (penanda tes lama). Karena konten Sheet hanya ada selama terbuka, kelas `show` cukup ditulis tetap.
- `SheetTrigger` diberi `aria-controls="mainNav"` secara eksplisit. Tanpa itu Radix memakai id buatannya sendiri.
- `SheetTitle` "Menu lainnya" wajib ada: tanpa judul, Radix menulis galat di konsol dan tes yang memeriksa galat konsol gagal. `aria-describedby={undefined}` menandai bahwa lembar ini memang tanpa deskripsi.
- `open` dan `setOpen` tetap dari `AppLayout`, jadi lembar tetap tertutup sendiri setiap pindah halaman (`router.on('navigate')`).

Bagian lain yang berubah: `TabletRail` dan `LaptopSidebar` memakai `bg-sidebar` dan `bg-sidebar-accent`, tombol Catat di rail berwarna biru penuh, navbar putih bergaris bawah, nama aplikasi 18px tebal, tautan "Kembali" biru. Logika (`isActive`, `backTarget`, `isFullScreenForm`, `--bottom-nav-h`, `showFab`) tidak berubah.

Ganti **seluruh isi** file ini:

`resources/js/layouts/app-layout.tsx`:

```tsx
import { Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState, type ReactNode } from 'react';
import {
    ChartColumn,
    ChevronLeft,
    ClipboardList,
    House,
    LogOut,
    Menu,
    Package,
    Plus,
    ReceiptText,
    Tags,
    Users,
    type LucideIcon,
} from 'lucide-react';
import { FlashMessages } from '@/components/flash-messages';
import { ConnectionBanner } from '@/components/connection-banner';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { backTarget, isFullScreenForm } from '@/lib/navigation';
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
// Satu gaya untuk Android dan iPhone sejak tugas 88: label 12px, menu aktif berlatar pil biru muda (bg-accent).
// Tombol Lainnya tetap bernama "Buka menu" dan membuka Sheet shadcn #mainNav dari bawah (kelas show selama terbuka).
// Sheet tertutup lewat tombol "Batal", tombol Escape, ketukan di luar lembar, atau pindah halaman.
// Tombol Catat: melayang di kanan bawah halaman utama menu (Android dan lainnya), atau + di navbar (iOS).
// Tinggi menu bawah ditambah jarak aman garis bawah iPhone (env(safe-area-inset-bottom)).
// Selama keyboard terbuka (varian keyboard:, tugas 67) menu bawah dan tombol melayang disembunyikan.
function PhoneNav({
    url,
    open,
    setOpen,
    showFab,
    fullScreen,
}: {
    url: string;
    open: boolean;
    setOpen: (open: boolean) => void;
    showFab: boolean;
    fullScreen: boolean;
}) {
    const item = (entry: MenuItem) => {
        const Icon = entry.icon;
        const active = isActive(url, entry.href);
        return (
            <Link
                href={entry.href}
                className={cn(
                    'flex min-w-0 flex-col items-center justify-center gap-1 text-xs',
                    active ? 'font-semibold text-foreground' : 'text-muted-foreground',
                )}
                aria-current={active ? 'page' : undefined}
            >
                <span
                    className={cn(
                        'flex h-8 w-12 items-center justify-center rounded-full',
                        active && 'bg-accent text-accent-foreground',
                    )}
                >
                    <Icon className="size-5" />
                </span>
                <span className="max-w-full truncate px-0.5">{entry.label}</span>
            </Link>
        );
    };

    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetContent
                id="mainNav"
                side="bottom"
                showCloseButton={false}
                aria-describedby={undefined}
                className="show gap-0 rounded-t-xl p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:hidden"
            >
                <SheetTitle className="px-3 pb-2 text-sm text-muted-foreground">Menu lainnya</SheetTitle>
                <ul className="grid gap-1">
                    {[menu[4], extra.bulk].map((entry) => {
                        const Icon = entry.icon;
                        return (
                            <li key={entry.href}>
                                <Link
                                    href={entry.href}
                                    className="flex min-h-12 items-center gap-3 rounded-lg px-3 hover:bg-accent"
                                    onClick={() => setOpen(false)}
                                >
                                    <Icon className="size-5 text-muted-foreground" />
                                    {entry.label}
                                </Link>
                            </li>
                        );
                    })}
                </ul>
                <Separator className="my-1" />
                <button
                    type="button"
                    className="flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-left text-destructive hover:bg-accent"
                    onClick={logout}
                >
                    <LogOut className="size-5" />
                    Keluar
                </button>
                <SheetClose asChild>
                    <Button type="button" variant="outline" className="mt-2 w-full">
                        Batal
                    </Button>
                </SheetClose>
            </SheetContent>
            {showFab && (
                <Link
                    href="/transactions/create"
                    aria-label="Catat transaksi baru"
                    className="fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 flex size-14 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg md:hidden ios:hidden keyboard:hidden"
                >
                    <Plus className="size-6" />
                </Link>
            )}
            {/* Menu bawah putih dengan garis atas. Di form transaksi layar penuh (tugas 73) menu bawah tidak tampil. */}
            <nav
                aria-label="Menu bawah"
                className={cn(
                    'fixed inset-x-0 bottom-0 z-40 grid h-[calc(4rem+env(safe-area-inset-bottom))] grid-cols-5 border-t bg-background px-[env(safe-area-inset-left)] pb-[env(safe-area-inset-bottom)] md:hidden keyboard:hidden',
                    fullScreen && 'hidden',
                )}
            >
                {item(menu[0])}
                {item(menu[1])}
                {item(menu[2])}
                {item(menu[3])}
                <SheetTrigger
                    className={cn(
                        'flex min-w-0 flex-col items-center justify-center gap-1 text-xs',
                        open ? 'font-semibold text-foreground' : 'text-muted-foreground',
                    )}
                    aria-controls="mainNav"
                    aria-label="Buka menu"
                >
                    <span
                        className={cn(
                            'flex h-8 w-12 items-center justify-center rounded-full',
                            open && 'bg-accent text-accent-foreground',
                        )}
                    >
                        <Menu className="size-5" />
                    </span>
                    <span className="max-w-full truncate px-0.5">Lainnya</span>
                </SheetTrigger>
            </nav>
        </Sheet>
    );
}

// Tablet (768px sampai 1279px): rail ikon berlabel di kiri, lebar 80px. Terang sejak tugas 73, menu aktif berlatar biru muda.
function TabletRail({ url }: { url: string }) {
    const linkClass = (active: boolean) =>
        cn(
            'flex w-16 flex-col items-center gap-1 rounded-lg py-2 text-[11px]',
            active
                ? 'bg-sidebar-accent font-semibold text-sidebar-accent-foreground'
                : 'text-muted-foreground hover:text-foreground',
        );

    return (
        <nav
            aria-label="Menu samping"
            className="fixed inset-y-0 left-0 z-30 hidden w-[calc(5rem+env(safe-area-inset-left))] flex-col items-center gap-1 border-r bg-sidebar py-3 pl-[env(safe-area-inset-left)] md:flex xl:hidden"
        >
            <Link
                href="/transactions/create"
                className="mb-3 flex size-14 flex-col items-center justify-center gap-0.5 rounded-xl bg-primary text-[10px] font-semibold text-primary-foreground"
            >
                <Plus className="size-5" />
                Catat
            </Link>
            {menu.map((entry) => {
                const Icon = entry.icon;
                const active = isActive(url, entry.href);
                return (
                    <Link
                        key={entry.href}
                        href={entry.href}
                        className={linkClass(active)}
                        aria-current={active ? 'page' : undefined}
                    >
                        <Icon className="size-5" />
                        {entry.label}
                    </Link>
                );
            })}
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
            active
                ? 'bg-sidebar-accent font-semibold text-sidebar-accent-foreground'
                : 'text-muted-foreground hover:bg-sidebar-accent hover:text-foreground',
        );
    const link = (entry: MenuItem, sub = false) => {
        const Icon = entry.icon;
        const active = sub
            ? url.split('?')[0] === entry.href
            : isActive(url, entry.href) && !isActive(url, extra.bulk.href) && !isActive(url, extra.bulkPrice.href);
        return (
            <Link
                key={entry.href}
                href={entry.href}
                className={linkClass(active, sub)}
                aria-current={active ? 'page' : undefined}
            >
                {!sub && <Icon className="size-4" />}
                {entry.label}
            </Link>
        );
    };

    return (
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col gap-0.5 border-r bg-sidebar px-3 py-4 xl:flex">
            <Link href="/" className="px-3 pb-4 text-lg font-semibold">
                {appName}
            </Link>
            <Link
                href="/transactions/create"
                className="mb-3 flex h-10 items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90"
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
            </nav>
            <button type="button" className={cn(linkClass(false), 'mt-auto border-t pt-3')} onClick={logout}>
                <LogOut className="size-4" />
                Keluar
            </button>
        </aside>
    );
}

// Tata letak halaman setelah masuk (tugas 44, tiga tampilan sejak tugas 61).
// Navbar atas (kelas navbar dan navbar-brand, penanda tes e2e) hanya ada satu, berisi nama aplikasi di HP. Di halaman yang
// bukan halaman utama, nama aplikasi diganti tombol "Kembali" ke satu tingkat di atasnya (tugas 66), karena aplikasi terpasang
// di iPhone tidak punya tombol kembali browser. Di tablet dan laptop navbar hanya tampil jika ada tombol "Kembali" (tugas 85).
// HP: menu bawah. Tablet: rail kiri. Laptop: sidebar kiri. Lebar isi bertambah mengikuti layar.
export default function AppLayout({ children }: { children: ReactNode }) {
    const { props, url } = usePage<SharedProps>();
    const { appName } = props;
    const [open, setOpen] = useState(false);

    // Lembar "Lainnya" tertutup setiap kali pindah halaman.
    useEffect(() => router.on('navigate', () => setOpen(false)), []);

    const back = backTarget(url);
    // Tombol Catat melayang (Android) hanya di halaman utama menu, yaitu halaman tanpa tombol kembali.
    const showFab = back === null;
    // Form transaksi di HP tampil layar penuh tanpa menu bawah (tugas 73).
    const fullScreen = isFullScreenForm(url);

    return (
        <>
            <PhoneNav url={url} open={open} setOpen={setOpen} showFab={showFab} fullScreen={fullScreen} />
            <TabletRail url={url} />
            <LaptopSidebar url={url} appName={appName} />

            {/* --bottom-nav-h: tinggi menu bawah HP termasuk jarak aman iPhone, dipakai bagian yang menempel di bawah layar (tugas 63, 66).
                Nol selama keyboard terbuka dan di form layar penuh, karena menu bawah disembunyikan (tugas 67, 73). */}
            <div
                className={cn(
                    '[--bottom-nav-h:calc(4rem+env(safe-area-inset-bottom))] md:pl-[calc(5rem+env(safe-area-inset-left))] md:[--bottom-nav-h:0px] xl:pl-60 keyboard:[--bottom-nav-h:0px]',
                    fullScreen && '[--bottom-nav-h:0px]',
                )}
            >
                <div className="sticky top-0 z-20">
                    {/* Navbar dan pita koneksi menempel bersama di atas layar (tugas 82).
                        Putih dengan garis bawah di semua perangkat sejak tugas 88. */}
                    <nav
                        className={cn(
                            'navbar border-b bg-background/95 pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] text-foreground backdrop-blur max-md:pl-[env(safe-area-inset-left)] md:bg-background md:backdrop-blur-none',
                            !back && 'md:hidden',
                        )}
                    >
                        <div className="flex h-14 items-center gap-2 px-3 md:h-12 md:px-6 xl:px-8">
                            {back && (
                                <Link
                                    href={back}
                                    className="-ml-2 flex min-h-11 items-center gap-0.5 rounded-lg pr-2 text-base font-medium text-primary md:min-h-9 md:text-sm"
                                >
                                    <ChevronLeft className="size-6 md:size-5" />
                                    Kembali
                                </Link>
                            )}
                            <Link
                                href="/"
                                className={cn('navbar-brand text-lg font-semibold md:hidden', back && 'hidden')}
                            >
                                {appName}
                            </Link>
                            <div className="ml-auto flex items-center gap-1">
                                <Link
                                    href="/transactions/create"
                                    aria-label="Catat transaksi baru"
                                    className="hidden size-11 items-center justify-center rounded-lg text-primary ios:flex md:ios:hidden"
                                >
                                    <Plus className="size-6" />
                                </Link>
                            </div>
                        </div>
                    </nav>
                    <ConnectionBanner />
                </div>
                <main
                    data-app-main
                    className={cn(
                        'mx-auto w-full max-w-7xl px-3 pt-3 pb-[calc(6rem+env(safe-area-inset-bottom))] md:px-6 md:pt-5 md:pb-8 xl:px-8',
                        // Form layar penuh: tidak ada menu bawah, panel simpan menempel di tepi bawah layar.
                        fullScreen && 'pb-3',
                        // Ruang tambahan agar isi paling bawah tidak tertutup tombol melayang.
                        showFab &&
                            'pb-[calc(9.5rem+env(safe-area-inset-bottom))] max-md:ios:pb-[calc(6rem+env(safe-area-inset-bottom))]',
                    )}
                >
                    <FlashMessages />
                    {children}
                </main>
            </div>
        </>
    );
}
```

### 3. Tes lama

`tests/e2e/empat-tampilan.spec.js`:

Ganti (1 dari 3):

```js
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
```

menjadi:

```js
    });

    test.describe('tablet', () => {
        test.use(tablet);
```

Ganti (2 dari 3):

```js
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
```

menjadi:

```js
    const fontSize = (locator) => locator.evaluate((el) => getComputedStyle(el).fontSize);

    test.describe('iPhone', () => {
        test.use(iphone);
```

Ganti (3 dari 3):

```js
            await expect(sheet.getByRole('button', { name: 'Keluar' })).toBeVisible();
            await sheet.getByRole('button', { name: 'Batal' }).click();
            await expect(sheet).not.toHaveClass(/\bshow\b/);
            await expect(sheet).toBeHidden();
        });
    });
```

menjadi:

```js
            await expect(sheet.getByRole('button', { name: 'Keluar' })).toBeVisible();
            await sheet.getByRole('button', { name: 'Batal' }).click();
            await expect(sheet).toHaveCount(0);
        });
    });
```

`tests/e2e/platform-hp.spec.js`:

Ganti:

```js
        expect(await add.evaluate((el) => !!el.closest('nav.navbar'))).toBe(true);

        // Label 10px dan menu aktif tanpa pil (Human Interface Guidelines).
        const home = page
            .getByRole('navigation', { name: 'Menu bawah' })
            .getByRole('link', { name: 'Beranda', exact: true });
        await expect(home).toHaveCSS('font-size', '10px');
        await expect(home.locator('span').first()).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');

        await add.click();
```

menjadi:

```js
        expect(await add.evaluate((el) => !!el.closest('nav.navbar'))).toBe(true);

        // Sejak tugas 88 menu bawah iPhone sama dengan Android: label 12px.
        const home = page
            .getByRole('navigation', { name: 'Menu bawah' })
            .getByRole('link', { name: 'Beranda', exact: true });
        await expect(home).toHaveCSS('font-size', '12px');

        await add.click();
```

`tests/e2e/halaman-hp.spec.js`:

Ganti:

```js
    await expect(page.locator('#mainNav')).toHaveClass(/\bshow\b/);
    await expect(page.getByRole('link', { name: 'Laporan', exact: true })).toBeVisible();
    await toggler.click();
    await expect(page.locator('#mainNav')).not.toHaveClass(/\bshow\b/);
    await expect(page.getByRole('link', { name: 'Laporan', exact: true })).toBeHidden();
```

menjadi:

```js
    await expect(page.locator('#mainNav')).toHaveClass(/\bshow\b/);
    await expect(page.getByRole('link', { name: 'Laporan', exact: true })).toBeVisible();
    // Sejak tugas 88 lembar ditutup dengan tombol Batal di dalamnya.
    await page.locator('#mainNav').getByRole('button', { name: 'Batal' }).click();
    await expect(page.locator('#mainNav')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Laporan', exact: true })).toBeHidden();
```

`tests/e2e/halaman-react.spec.js`:

Ganti:

```js
        ['Laporan', /\/reports\/daily$/],
    ]) {
        await page.getByRole('button', { name: 'Buka menu' }).click();
        await page.getByRole('link', { name: label, exact: true }).click();
        await expect(page).toHaveURL(path);
        // Menu tertutup lagi setelah dipilih.
        await expect(page.locator('#mainNav')).not.toHaveClass(/\bshow\b/);
    }
    expect(await page.evaluate(() => window.__tetap)).toBe(true);
```

menjadi:

```js
        ['Laporan', /\/reports\/daily$/],
    ]) {
        // Sejak tugas 88 hanya Laporan yang ada di lembar Lainnya; yang lain di menu bawah.
        if (label === 'Laporan') {
            await page.getByRole('button', { name: 'Buka menu' }).click();
        }
        await page.getByRole('link', { name: label, exact: true }).click();
        await expect(page).toHaveURL(path);
        // Menu tertutup lagi setelah dipilih.
        await expect(page.locator('#mainNav')).toHaveCount(0);
    }
    expect(await page.evaluate(() => window.__tetap)).toBe(true);
```

`tests/e2e/login.spec.js`:

Ganti:

```js
        await expect(page.getByRole('heading', { name: 'Beranda', level: 1 })).toBeVisible();

        await page.getByRole('button', { name: 'Buka menu' }).click();
        await expect(page.getByRole('link', { name: 'Transaksi', exact: true })).toBeVisible();
        await expect(page.getByRole('link', { name: 'Barang', exact: true })).toBeVisible();

        await page.getByRole('button', { name: 'Keluar' }).click();
```

menjadi:

```js
        await expect(page.getByRole('heading', { name: 'Beranda', level: 1 })).toBeVisible();

        await expect(page.getByRole('link', { name: 'Transaksi', exact: true })).toBeVisible();
        await expect(page.getByRole('link', { name: 'Barang', exact: true })).toBeVisible();
        await page.getByRole('button', { name: 'Buka menu' }).click();

        await page.getByRole('button', { name: 'Keluar' }).click();
```

`tests/e2e/beranda-laporan-react.spec.js`:

Ganti:

```js
    await expect(page.getByRole('link', { name: '+ Transaksi baru' })).toHaveAttribute('href', '/transactions/create');

    // Menu Barang (masih Blade di tugas 44) terbuka dengan muat ulang penuh, tanpa galat.
    await page.getByRole('button', { name: 'Buka menu' }).click();
    await page.getByRole('link', { name: 'Barang', exact: true }).click();
    await page.waitForURL(/\/products$/);
```

menjadi:

```js
    await expect(page.getByRole('link', { name: '+ Transaksi baru' })).toHaveAttribute('href', '/transactions/create');

    // Menu Barang (masih Blade di tugas 44) terbuka dengan muat ulang penuh, tanpa galat. Ada di menu bawah sejak tugas 66.
    await page.getByRole('link', { name: 'Barang', exact: true }).click();
    await page.waitForURL(/\/products$/);
```

### 4. Tes baru

Tambahkan di akhir file:

`tests/e2e/hp-kecil.spec.js`:

Ganti:

```js
    });
});
```

menjadi:

```js
    });
});

test.describe('Tugas 88: menu Lainnya memakai Sheet', () => {
    test('Android: Sheet dari bawah, ditutup dengan Batal atau Escape', async ({ page }) => {
        await page.goto('/');
        const sheet = page.locator('#mainNav');
        await expect(sheet).toHaveCount(0);

        await page.getByRole('button', { name: 'Buka menu' }).click();
        await expect(page.getByRole('dialog', { name: 'Menu lainnya' })).toBeVisible();
        await expect(sheet).toHaveClass(/\bshow\b/);
        await expect(sheet.getByRole('link', { name: 'Laporan', exact: true })).toBeVisible();
        await expect(sheet.getByRole('link', { name: 'Input transaksi terlewat' })).toBeVisible();
        await expect(sheet.getByRole('button', { name: 'Keluar' })).toBeVisible();
        await sheet.getByRole('button', { name: 'Batal' }).click();
        await expect(sheet).toHaveCount(0);

        await page.getByRole('button', { name: 'Buka menu' }).click();
        await expect(sheet).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(sheet).toHaveCount(0);
    });

    test.describe('iPhone', () => {
        test.use(iphone);

        test('menu bawah sama dengan Android: label 12px, menu aktif berlatar biru muda', async ({ page }) => {
            await page.goto('/');
            const home = page
                .getByRole('navigation', { name: 'Menu bawah' })
                .getByRole('link', { name: 'Beranda', exact: true });
            await expect(home).toHaveCSS('font-size', '12px');
            // bg-accent = #e0f2fe.
            await expect(home.locator('span').first()).toHaveCSS('background-color', 'rgb(224, 242, 254)');
            await page.getByRole('button', { name: 'Buka menu' }).click();
            await page.locator('#mainNav').getByRole('button', { name: 'Batal' }).click();
            await expect(page.locator('#mainNav')).toHaveCount(0);
        });
    });
});
```

## Pemeriksaan manual

Di Chrome mode perangkat 320 x 568: ketuk "Lainnya". Lembar muncul dari bawah dengan latar gelap, tombol Batal menutupnya, mengetuk latar gelap juga menutupnya. Label menu bawah tidak bertumpuk.

## Kriteria selesai

- [ ] `grep -rn "eef2f9\|f9f9f9\|slate-50" resources` kosong.
- [ ] `grep -n "ios:" resources/js/layouts/app-layout.tsx` hanya menemukan tiga tempat: tombol Catat melayang (`ios:hidden`), tombol `+` di navbar (`ios:flex md:ios:hidden`), dan jarak bawah `main` (`max-md:ios:pb-...`).
- [ ] `npm run check` tanpa galat, peringatan tidak lebih dari 12.
- [ ] `npm run typecheck` lulus.
- [ ] `npm run test:unit` lulus (82 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus (393 tes).
- [ ] `npm run test:e2e` lulus (99 tes termasuk `setup`).

## Jangan lakukan

- Jangan memakai `forceMount` di Sheet agar `#mainNav` selalu ada di DOM: Radix akan memindahkan fokus ke lembar yang tersembunyi setiap halaman dibuka.
- Jangan mengubah isi menu, urutan menu, atau tujuan tautan.
- Jangan mengubah `lib/navigation.ts` atau `lib/platform.ts`.
