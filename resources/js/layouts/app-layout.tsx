import { Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState, type ReactNode } from 'react';
import { Menu } from 'lucide-react';
import { FlashMessages } from '@/components/flash-messages';
import { ProblemsAlert } from '@/components/problems-alert';
import { OfflineBanner } from '@/components/offline-banner';
import { SyncStatus } from '@/components/sync-status';
import { syncEngine } from '@/lib/sync-engine';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { SharedProps } from '@/types';

const menu = [
    { href: '/transactions', label: 'Transaksi' },
    { href: '/products', label: 'Barang' },
    { href: '/customers', label: 'Pelanggan' },
    { href: '/reports/daily', label: 'Laporan' },
];

// Tata letak halaman setelah masuk (tugas 44): navbar dan pesan flash.
// Kelas navbar, navbar-brand, dan id mainNav (dengan kelas show saat terbuka) sengaja dipertahankan
// sebagai penanda untuk tes e2e lama. Tailwind tidak memberi gaya apa pun pada kelas itu.
export default function AppLayout({ children }: { children: ReactNode }) {
    const { appName } = usePage<SharedProps>().props;
    const [open, setOpen] = useState(false);

    // Sinkron database lokal setiap kali halaman dibuka (tugas 53). Proses yang bersamaan digabung.
    useEffect(() => syncEngine.start(), []);

    return (
        <>
            <nav className="navbar bg-primary text-primary-foreground">
                <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-3 py-2">
                    <Link href="/" className="navbar-brand text-lg font-semibold">
                        {appName}
                    </Link>
                    <div className="ml-auto md:order-last">
                        <SyncStatus />
                    </div>
                    <button
                        type="button"
                        className="rounded-md border border-primary-foreground/30 p-1.5 md:hidden"
                        aria-controls="mainNav"
                        aria-expanded={open}
                        aria-label="Buka menu"
                        onClick={() => setOpen(!open)}
                    >
                        <Menu className="size-5" />
                    </button>
                    <div
                        id="mainNav"
                        className={cn(
                            'w-full flex-col gap-2 pb-2 md:flex md:w-auto md:flex-1 md:flex-row md:items-center md:pb-0',
                            open ? 'show flex' : 'hidden',
                        )}
                    >
                        <ul className="flex flex-col gap-1 md:flex-row md:gap-4">
                            {menu.map((item) => (
                                <li key={item.href}>
                                    <Link
                                        href={item.href}
                                        className="block py-1 text-primary-foreground/80 hover:text-primary-foreground"
                                        onClick={() => setOpen(false)}
                                    >
                                        {item.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="w-fit border-primary-foreground/40 bg-transparent text-primary-foreground md:ml-auto"
                            onClick={() => router.post('/logout')}
                        >
                            Keluar
                        </Button>
                    </div>
                </div>
            </nav>
            <OfflineBanner />
            <main className="mx-auto w-full max-w-5xl px-3 py-3">
                <FlashMessages />
                <ProblemsAlert />
                {children}
            </main>
        </>
    );
}
