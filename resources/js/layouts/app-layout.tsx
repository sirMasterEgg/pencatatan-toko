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
import { ConfirmDialog } from '@/components/confirm-dialog';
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
            <ConfirmDialog />
        </>
    );
}
