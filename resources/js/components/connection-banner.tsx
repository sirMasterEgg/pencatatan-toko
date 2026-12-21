import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { StatusAlert } from '@/components/status-alert';
import { AlertDescription } from '@/components/ui/alert';
import { useOnline } from '@/hooks/use-online';

// Peringatan saat internet putus atau server tidak bisa dihubungi (tugas 82). Aplikasi butuh internet untuk menyimpan.
// Permintaan yang gagal tidak memindahkan halaman, jadi isian form tetap ada dan bisa dikirim lagi.
// Di AppLayout peringatan ini ikut menempel bersama navbar, agar terlihat juga saat menekan tombol simpan di bawah form yang panjang.
// Sejak tugas 98: Alert resmi (lewat StatusAlert kuning) dengan ikon, bukan pita buatan sendiri.
export function ConnectionBanner() {
    const online = useOnline();
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        const stopFailed = router.on('networkError', (event) => {
            event.preventDefault();
            setFailed(true);
        });
        const stopSuccess = router.on('success', () => setFailed(false));

        return () => {
            stopFailed();
            stopSuccess();
        };
    }, []);

    if (online && !failed) {
        return null;
    }

    return (
        <div className="px-4 py-2 md:px-6">
            <StatusAlert variant="warning" data-connection-banner>
                <WifiOff />
                <AlertDescription>
                    {online
                        ? 'Server tidak bisa dihubungi. Isian belum tersimpan, coba lagi sebentar lagi.'
                        : 'Tidak ada internet. Data belum bisa disimpan sampai terhubung lagi.'}
                </AlertDescription>
            </StatusAlert>
        </div>
    );
}
