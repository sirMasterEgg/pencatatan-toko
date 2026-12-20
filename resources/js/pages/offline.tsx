import { Head } from '@inertiajs/react';
import { ArrowLeft, WifiOff } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { BulkTransactionsForm } from '@/components/bulk-transactions-form';
import {
    LocalCustomerDetail,
    LocalCustomerForm,
    LocalCustomerList,
    LocalProductDetail,
    LocalProductForm,
    LocalProductList,
} from '@/components/offline/local-catalog';
import {
    LocalTransactionDetail,
    LocalTransactionEdit,
    LocalTransactionList,
} from '@/components/offline/local-transactions';
import type { OfflineNav, OfflineView } from '@/components/offline/offline-nav';
import { ProblemList } from '@/components/offline/problems';
import { SyncStatus } from '@/components/sync-status';
import { TransactionForm } from '@/components/transaction-form';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useLiveQuery } from '@/hooks/use-live-query';
import { useOnline } from '@/hooks/use-online';
import { db } from '@/lib/db';
import { settings as loadSettings, type Settings } from '@/lib/local-queries';
import { syncEngine } from '@/lib/sync-engine';

function MenuButton({ onClick, children, note }: { onClick: () => void; children: ReactNode; note?: string }) {
    return (
        <Button type="button" variant="outline" className="h-auto w-full justify-between py-3" onClick={onClick}>
            <span>{children}</span>
            {note && <span className="text-sm text-muted-foreground">{note}</span>}
        </Button>
    );
}

/**
 * Mode offline (tugas 52, diperluas tugas 57). Tampil dari cache service worker saat halaman yang dibuka butuh internet,
 * atau dibuka langsung di /offline. Semua isinya dibaca dan ditulis ke database lokal, lalu terkirim saat sinkron.
 * Sengaja tidak memakai AppLayout: menu di navbar butuh server.
 */
export default function Offline({ appName }: { appName: string }) {
    const online = useOnline();
    // /offline?view=problems membuka langsung daftar "Perlu ditinjau" (tugas 58).
    const [stack, setStack] = useState<OfflineView[]>(() =>
        new URLSearchParams(window.location.search).get('view') === 'problems'
            ? [{ name: 'home' }, { name: 'problems' }]
            : [{ name: 'home' }],
    );
    const [config, setConfig] = useState<Settings>({ units: [], decimal_units: [] });
    const counts = useLiveQuery(
        async () => ({
            transactions: await db.transactions.count(),
            products: await db.products.count(),
            customers: await db.customers.count(),
            problems: await db.problems.count(),
        }),
        [],
        { transactions: 0, products: 0, customers: 0, problems: 0 },
    );
    const view = stack[stack.length - 1];

    const nav: OfflineNav = {
        go: (next) => {
            setStack((current) => (next.name === 'home' ? [next] : [...current, next]));
            window.scrollTo({ top: 0 });
        },
        back: () => setStack((current) => (current.length > 1 ? current.slice(0, -1) : current)),
    };

    useEffect(() => {
        syncEngine.start();
        void loadSettings(db).then(setConfig);
    }, []);

    let content: ReactNode;
    switch (view.name) {
        case 'transaction-new':
            content = (
                <>
                    <h2 className="mb-3 text-xl font-semibold">Transaksi baru</h2>
                    <TransactionForm />
                </>
            );
            break;
        case 'bulk':
            content = (
                <>
                    <h2 className="mb-3 text-xl font-semibold">Input transaksi terlewat</h2>
                    <BulkTransactionsForm legacyDraft={null} />
                </>
            );
            break;
        case 'transactions':
            content = <LocalTransactionList nav={nav} />;
            break;
        case 'transaction':
            content = <LocalTransactionDetail uuid={view.uuid} nav={nav} />;
            break;
        case 'transaction-edit':
            content = <LocalTransactionEdit uuid={view.uuid} />;
            break;
        case 'products':
            content = <LocalProductList nav={nav} />;
            break;
        case 'product':
            content = <LocalProductDetail uuid={view.uuid} nav={nav} />;
            break;
        case 'product-form':
            content = <LocalProductForm uuid={view.uuid} settings={config} nav={nav} />;
            break;
        case 'customers':
            content = <LocalCustomerList nav={nav} />;
            break;
        case 'customer':
            content = <LocalCustomerDetail uuid={view.uuid} nav={nav} />;
            break;
        case 'customer-form':
            content = <LocalCustomerForm uuid={view.uuid} nav={nav} />;
            break;
        case 'problems':
            content = <ProblemList nav={nav} />;
            break;
        default:
            content = (
                <>
                    <Card className="mb-3">
                        <CardContent className="grid gap-3">
                            <div className="flex items-center gap-2">
                                <WifiOff className="size-5" />
                                <h1 className="text-xl font-semibold">
                                    {online ? 'Koneksi kembali' : 'Sedang offline'}
                                </h1>
                            </div>
                            <p className="text-muted-foreground">
                                {online
                                    ? 'Internet sudah tersambung lagi. Buka beranda untuk melanjutkan.'
                                    : 'Halaman ini butuh internet. Data yang sudah dicatat tetap aman. Menu di bawah bisa dipakai tanpa internet dan dikirim saat online.'}
                            </p>
                            <Button type="button" onClick={() => window.location.assign('/')}>
                                Buka beranda
                            </Button>
                        </CardContent>
                    </Card>
                    <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                        <MenuButton onClick={() => nav.go({ name: 'transaction-new' })}>Transaksi baru</MenuButton>
                        <MenuButton onClick={() => nav.go({ name: 'bulk' })}>Input transaksi terlewat</MenuButton>
                        <MenuButton onClick={() => nav.go({ name: 'transactions' })} note={`${counts.transactions}`}>
                            Transaksi di HP
                        </MenuButton>
                        <MenuButton onClick={() => nav.go({ name: 'products' })} note={`${counts.products}`}>
                            Barang
                        </MenuButton>
                        <MenuButton onClick={() => nav.go({ name: 'customers' })} note={`${counts.customers}`}>
                            Pelanggan
                        </MenuButton>
                        <MenuButton onClick={() => nav.go({ name: 'problems' })} note={`${counts.problems}`}>
                            Perlu ditinjau
                        </MenuButton>
                    </div>
                </>
            );
    }

    return (
        <>
            <Head title="Offline" />
            {/* Navbar terang di semua ukuran, sama seperti AppLayout (tugas 64, terang juga di HP sejak tugas 73). */}
            <nav className="border-b bg-slate-50/95 pt-[env(safe-area-inset-top)] text-foreground md:bg-background ios:bg-[#f9f9f9]/90">
                <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-2 px-3 py-2 md:px-6 xl:px-8">
                    <span className="text-lg font-semibold">{appName}</span>
                    <SyncStatus />
                </div>
            </nav>
            <main className="mx-auto w-full max-w-7xl px-3 py-3 md:px-6 md:py-5 xl:px-8">
                {view.name !== 'home' && (
                    <div className="mb-3 flex gap-2">
                        <Button type="button" variant="ghost" size="sm" onClick={nav.back}>
                            <ArrowLeft /> Kembali
                        </Button>
                        <Button type="button" variant="ghost" size="sm" onClick={() => nav.go({ name: 'home' })}>
                            Menu offline
                        </Button>
                    </div>
                )}
                {content}
            </main>
        </>
    );
}
