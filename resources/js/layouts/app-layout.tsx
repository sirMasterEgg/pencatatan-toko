import { Link, router, usePage } from '@inertiajs/react';
import type { MouseEvent, ReactNode } from 'react';
import {
    ChartColumn,
    ChevronLeft,
    House,
    LogOut,
    Package,
    Plus,
    ReceiptText,
    Settings,
    UserRound,
    UserRoundCog,
    Users,
    type LucideIcon,
} from 'lucide-react';
import { FlashMessages } from '@/components/flash-messages';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { ConnectionBanner } from '@/components/connection-banner';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Toaster } from '@/components/ui/sonner';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarHeader,
    SidebarInset,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
    SidebarProvider,
    SidebarTrigger,
    useSidebar,
} from '@/components/ui/sidebar';
import { canGoBack, useBackClosesMenu } from '@/lib/back';
import { backTarget } from '@/lib/navigation';
import { useCan } from '@/hooks/use-can';
import type { Permission, SharedProps } from '@/types';

// needs: hak akses yang dibutuhkan. Menu tanpa hak akses tidak ditampilkan.
type MenuItem = {
    href: string;
    label: string;
    icon: LucideIcon;
    needs?: Permission[];
    subs?: { href: string; label: string; needs?: Permission[] }[];
};

// Lima tujuan utama (tugas 61), ditambah Pengaturan dan Pengguna. Transaksi dan Barang punya submenu (tugas 64).
const menu: MenuItem[] = [
    { href: '/', label: 'Beranda', icon: House },
    {
        href: '/transactions',
        label: 'Transaksi',
        icon: ReceiptText,
        needs: ['transactions.record'],
        subs: [{ href: '/transactions/bulk', label: 'Input transaksi terlewat', needs: ['transactions.bulk'] }],
    },
    {
        href: '/products',
        label: 'Barang',
        icon: Package,
        needs: ['products.view'],
        subs: [
            {
                href: '/products/bulk-price',
                label: 'Ubah harga massal',
                needs: ['products.manage', 'products.cost'],
            },
        ],
    },
    { href: '/customers', label: 'Pelanggan', icon: Users, needs: ['customers.manage'] },
    { href: '/reports/daily', label: 'Laporan', icon: ChartColumn, needs: ['reports.view'] },
    { href: '/settings', label: 'Pengaturan', icon: Settings, needs: ['settings.manage'] },
    {
        href: '/users',
        label: 'Pengguna',
        icon: UserRoundCog,
        needs: ['users.manage'],
        subs: [{ href: '/groups', label: 'Grup dan hak akses' }],
    },
];

function pathOf(url: string): string {
    return url.split(/[?#]/)[0];
}

// Menu yang aktif: Beranda hanya untuk "/", yang lain untuk alamat yang diawali href-nya, kecuali submenunya sendiri.
function isActive(url: string, entry: MenuItem): boolean {
    const path = pathOf(url);

    if (entry.href === '/') {
        return path === '/';
    }

    const inside = path === entry.href || path.startsWith(`${entry.href}/`);
    const inSub = (entry.subs ?? []).some((sub) => path === sub.href || path.startsWith(`${sub.href}/`));

    return inside && !inSub;
}

// Sidebar resmi shadcn (tugas 97), satu untuk semua ukuran layar:
// - HP (di bawah 768px): tersembunyi, dibuka tombol "Buka menu" di navbar sebagai Sheet dari kiri.
// - Tablet dan laptop: tampil di kiri. Bisa diciutkan menjadi ikon (collapsible="icon") lewat tombol yang sama.
// Submenu tidak tampil saat diciutkan; tujuannya tetap bisa dibuka dari halaman induknya.
function AppSidebar({ url, appName }: { url: string; appName: string }) {
    const { openMobile, setOpenMobile } = useSidebar();
    const can = useCan();
    const { user } = usePage<SharedProps>().props.auth;
    const visibleMenu = menu
        .filter((entry) => can(...(entry.needs ?? [])))
        .map((entry) => ({ ...entry, subs: entry.subs?.filter((sub) => can(...(sub.needs ?? []))) }));
    const accountActive = pathOf(url) === '/account';

    // Lembar menu di HP tertutup sendiri saat pindah halaman, karena tata letak dipasang ulang.
    useBackClosesMenu(openMobile, setOpenMobile);

    return (
        <Sidebar collapsible="icon">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href="/">
                                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                                    <ReceiptText className="size-4" />
                                </div>
                                <span className="truncate font-semibold">{appName}</span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                    {can('transactions.record') && (
                        <SidebarMenuItem>
                            {/* Tombol utama di sidebar, pola "Quick Create" dari blok resmi dashboard-01. */}
                            <SidebarMenuButton
                                asChild
                                tooltip="Transaksi baru"
                                className="min-w-8 bg-primary text-primary-foreground duration-200 ease-linear hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground"
                            >
                                <Link href="/transactions/create">
                                    <Plus />
                                    <span>Transaksi baru</span>
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    )}
                </SidebarMenu>
            </SidebarHeader>
            <SidebarContent>
                <nav aria-label="Menu samping">
                    <SidebarGroup>
                        <SidebarGroupContent>
                            <SidebarMenu>
                                {visibleMenu.map((entry) => {
                                    const Icon = entry.icon;
                                    const active = isActive(url, entry);

                                    return (
                                        <SidebarMenuItem key={entry.href}>
                                            <SidebarMenuButton asChild isActive={active} tooltip={entry.label}>
                                                <Link href={entry.href} aria-current={active ? 'page' : undefined}>
                                                    <Icon />
                                                    <span>{entry.label}</span>
                                                </Link>
                                            </SidebarMenuButton>
                                            {entry.subs && entry.subs.length > 0 && (
                                                <SidebarMenuSub>
                                                    {entry.subs.map((sub) => {
                                                        const subActive = pathOf(url) === sub.href;

                                                        return (
                                                            <SidebarMenuSubItem key={sub.href}>
                                                                <SidebarMenuSubButton asChild isActive={subActive}>
                                                                    <Link
                                                                        href={sub.href}
                                                                        aria-current={subActive ? 'page' : undefined}
                                                                    >
                                                                        <span>{sub.label}</span>
                                                                    </Link>
                                                                </SidebarMenuSubButton>
                                                            </SidebarMenuSubItem>
                                                        );
                                                    })}
                                                </SidebarMenuSub>
                                            )}
                                        </SidebarMenuItem>
                                    );
                                })}
                            </SidebarMenu>
                        </SidebarGroupContent>
                    </SidebarGroup>
                </nav>
            </SidebarContent>
            <SidebarFooter>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton asChild isActive={accountActive} tooltip="Akun saya">
                            <Link href="/account" aria-current={accountActive ? 'page' : undefined}>
                                <UserRound />
                                <span className="truncate">{user?.name ?? 'Akun saya'}</span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                        <SidebarMenuButton tooltip="Keluar" onClick={() => router.post('/logout')}>
                            <LogOut />
                            <span>Keluar</span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarFooter>
        </Sidebar>
    );
}

// "Kembali" menuju halaman asal, sama dengan tombol kembali HP. Halaman yang dibuka langsung dari alamatnya tidak punya
// halaman asal, jadi href (satu tingkat di atasnya) yang dibuka.
function goBack(event: MouseEvent) {
    if (canGoBack() && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
        event.preventDefault();
        window.history.back();
    }
}

// Tata letak halaman setelah masuk (tugas 44). Sejak tugas 97: SidebarProvider + Sidebar + SidebarInset resmi shadcn.
// Navbar (header.navbar, penanda tes e2e) hanya satu: tombol menu, lalu nama aplikasi (halaman utama, HP saja) atau tombol
// "Kembali" (tugas 66, lihat goBack), lalu tombol Catat di kanan (halaman utama menu saja).
// SidebarInset adalah <main data-app-main>; navbar dan isi halaman ada di dalamnya, seperti blok resmi sidebar-07.
export default function AppLayout({ children }: { children: ReactNode }) {
    const { props, url } = usePage<SharedProps>();
    const { appName } = props;
    const can = useCan();
    const back = backTarget(url);
    // Sidebar yang diciutkan tetap ciut di halaman berikutnya: SidebarProvider menyimpan keadaannya di cookie sidebar_state.
    const defaultOpen = !document.cookie.split('; ').includes('sidebar_state=false');

    return (
        <SidebarProvider defaultOpen={defaultOpen}>
            {/* Toast resmi (tugas 98). Dipasang sebelum FlashMessages agar toast pertama tidak terlewat.
                theme="light": aplikasi belum punya mode gelap. */}
            <Toaster theme="light" />
            <AppSidebar url={url} appName={appName} />
            <SidebarInset data-app-main>
                {/* Navbar dan pita koneksi menempel bersama di atas layar (tugas 82). */}
                <div className="sticky top-0 z-10 bg-background">
                    <header className="navbar flex h-16 shrink-0 items-center gap-2 border-b px-4 pt-[env(safe-area-inset-top)]">
                        <SidebarTrigger className="-ml-1" aria-label="Buka menu" />
                        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
                        {back ? (
                            <Button asChild variant="ghost" size="sm" className="-ml-2">
                                <Link href={back} replace onClick={goBack}>
                                    <ChevronLeft />
                                    Kembali
                                </Link>
                            </Button>
                        ) : (
                            <Link href="/" className="navbar-brand text-sm font-semibold md:hidden">
                                {appName}
                            </Link>
                        )}
                        {!back && can('transactions.record') && (
                            <Button asChild size="sm" className="ml-auto">
                                <Link href="/transactions/create" aria-label="Catat transaksi baru">
                                    <Plus />
                                    Catat
                                </Link>
                            </Button>
                        )}
                    </header>
                    <ConnectionBanner />
                </div>
                <div className="mx-auto w-full max-w-7xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:p-6">
                    <FlashMessages />
                    {children}
                </div>
            </SidebarInset>
            <ConfirmDialog />
        </SidebarProvider>
    );
}
