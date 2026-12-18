import { Head } from '@inertiajs/react';
import { WifiOff } from 'lucide-react';
import { useOnline } from '@/hooks/use-online';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

// Halaman offline (tugas 52). Ditampilkan service worker jika halaman yang dibuka butuh internet
// dan browser sedang offline. Juga bisa dibuka langsung di /offline.
// Sengaja tidak memakai AppLayout: menu di navbar butuh server.
export default function Offline({ appName }: { appName: string }) {
    const online = useOnline();

    return (
        <>
            <Head title="Offline" />
            <nav className="bg-primary text-primary-foreground">
                <div className="mx-auto flex w-full max-w-5xl items-center px-3 py-2">
                    <span className="text-lg font-semibold">{appName}</span>
                </div>
            </nav>
            <main className="mx-auto w-full max-w-5xl px-3 py-3">
                <Card>
                    <CardContent className="grid gap-3">
                        <div className="flex items-center gap-2">
                            <WifiOff className="size-5" />
                            <h1 className="text-xl font-semibold">{online ? 'Koneksi kembali' : 'Sedang offline'}</h1>
                        </div>
                        <p className="text-muted-foreground">
                            {online
                                ? 'Internet sudah tersambung lagi. Buka beranda untuk melanjutkan.'
                                : 'Halaman ini butuh internet. Data yang sudah dicatat tetap aman.'}
                        </p>
                        <Button type="button" onClick={() => window.location.assign('/')}>
                            Buka beranda
                        </Button>
                    </CardContent>
                </Card>
            </main>
        </>
    );
}
