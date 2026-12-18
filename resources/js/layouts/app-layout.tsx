import { Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState, type ReactNode } from 'react';
import { ChartColumn, ClipboardList, House, LogOut, Menu, Package, Plus, ReceiptText, Tags, Users, WifiOff, type LucideIcon } from 'lucide-react';
import { FlashMessages } from '@/components/flash-messages';
import { ProblemsAlert } from '@/components/problems-alert';
import { OfflineBanner } from '@/components/offline-banner';
import { SyncStatus } from '@/components/sync-status';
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

// HP (di bawah 768px): menu bawah berisi Beranda, Transaksi, Catat, Barang, dan Lainnya.
// Tombol Lainnya tetap bernama "Buka menu" dan membuka lembar #mainNav (kelas show saat terbuka),
// penanda yang dipakai tes e2e lama.
function PhoneNav({ url, open, setOpen }: { url: string; open: boolean; setOpen: (open: boolean) => void }) {
    const item = (entry: MenuItem) => {
        const Icon = entry.icon;
        const active = isActive(url, entry.href);
        return (
            <Link
                href={entry.href}
                className={cn('flex flex-col items-center gap-0.5 py-2 text-[11px]', active ? 'font-semibold text-foreground' : 'text-muted-foreground')}
                aria-current={active ? 'page' : undefined}
            >
                <Icon className="size-5" />
                {entry.label}
            </Link>
        );
    };

    return (
        <>
            {open && <div className="fixed inset-0 z-30 bg-black/30 md:hidden" onClick={() => setOpen(false)} aria-hidden="true" />}
            <div
                id="mainNav"
                className={cn('fixed inset-x-0 bottom-16 z-40 rounded-t-xl border-t bg-background p-3 shadow-lg md:hidden', open ? 'show block' : 'hidden')}
            >
                <ul className="grid gap-1">
                    {[menu[3], menu[4], extra.bulk].map((entry) => {
                        const Icon = entry.icon;
                        return (
                            <li key={entry.href}>
                                <Link href={entry.href} className="flex items-center gap-3 rounded-md px-3 py-3 hover:bg-accent" onClick={() => setOpen(false)}>
                                    <Icon className="size-5 text-muted-foreground" />
                                    {entry.label}
                                </Link>
                            </li>
                        );
                    })}
                    <li>
                        <a href="/offline" className="flex items-center gap-3 rounded-md px-3 py-3 hover:bg-accent">
                            <WifiOff className="size-5 text-muted-foreground" />
                            Mode offline
                        </a>
                    </li>
                    <li className="border-t pt-1">
                        <button type="button" className="flex w-full items-center gap-3 rounded-md px-3 py-3 text-left hover:bg-accent" onClick={logout}>
                            <LogOut className="size-5 text-muted-foreground" />
                            Keluar
                        </button>
                    </li>
                </ul>
            </div>
            <nav
                aria-label="Menu bawah"
                className="fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-5 border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
            >
                {item(menu[0])}
                {item(menu[1])}
                <Link href="/transactions/create" className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-foreground">
                    <span className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Plus className="size-5" />
                    </span>
                    Catat
                </Link>
                {item(menu[2])}
                <button
                    type="button"
                    className={cn('flex flex-col items-center gap-0.5 py-2 text-[11px]', open ? 'font-semibold text-foreground' : 'text-muted-foreground')}
                    aria-controls="mainNav"
                    aria-expanded={open}
                    aria-label="Buka menu"
                    onClick={() => setOpen(!open)}
                >
                    <Menu className="size-5" />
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
        <nav aria-label="Menu samping" className="fixed inset-y-0 left-0 z-30 hidden w-20 flex-col items-center gap-1 bg-primary py-3 md:flex xl:hidden">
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
// terang berisi status sinkron saja di tablet dan laptop. SyncStatus juga hanya satu, karena tes mencarinya lewat [data-sync-status].
// HP: menu bawah. Tablet: rail kiri. Laptop: sidebar kiri. Lebar isi bertambah mengikuti layar.
export default function AppLayout({ children }: { children: ReactNode }) {
    const { props, url } = usePage<SharedProps>();
    const { appName } = props;
    const [open, setOpen] = useState(false);

    // Sinkron database lokal setiap kali halaman dibuka (tugas 53). Proses yang bersamaan digabung.
    useEffect(() => syncEngine.start(), []);

    // Lembar "Lainnya" tertutup setiap kali pindah halaman.
    useEffect(() => router.on('navigate', () => setOpen(false)), []);

    return (
        <>
            <PhoneNav url={url} open={open} setOpen={setOpen} />
            <TabletRail url={url} />
            <LaptopSidebar url={url} appName={appName} />

            {/* --bottom-nav-h: tinggi menu bawah HP, dipakai bagian yang menempel di bawah layar (tugas 63). */}
            <div className="[--bottom-nav-h:4rem] md:pl-20 md:[--bottom-nav-h:0px] xl:pl-60">
                <nav className="navbar sticky top-0 z-20 bg-primary text-primary-foreground md:border-b md:bg-background md:text-foreground">
                    <div className="flex h-14 items-center justify-between px-3 md:h-12 md:justify-end md:px-6 xl:px-8">
                        <Link href="/" className="navbar-brand text-lg font-semibold md:hidden">
                            {appName}
                        </Link>
                        <SyncStatus />
                    </div>
                </nav>
                <OfflineBanner />
                <main className="mx-auto w-full max-w-7xl px-3 pt-3 pb-24 md:px-6 md:pt-5 md:pb-8 xl:px-8">
                    <FlashMessages />
                    <ProblemsAlert />
                    {children}
                </main>
            </div>
        </>
    );
}