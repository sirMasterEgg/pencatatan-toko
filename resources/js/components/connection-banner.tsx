import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { useOnline } from '@/hooks/use-online';

// Pita di bawah navbar saat internet putus atau server tidak bisa dihubungi (tugas 82). Aplikasi butuh internet untuk menyimpan.
// Permintaan yang gagal tidak memindahkan halaman, jadi isian form tetap ada dan bisa dikirim lagi.
// Di AppLayout pita ini ikut menempel bersama navbar, agar terlihat juga saat menekan tombol simpan di bawah form yang panjang.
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
        <div role="status" className="bg-warning px-3 py-1 text-center text-sm text-black" data-connection-banner>
            {online
                ? 'Server tidak bisa dihubungi. Isian belum tersimpan, coba lagi sebentar lagi.'
                : 'Tidak ada internet. Data belum bisa disimpan sampai terhubung lagi.'}
        </div>
    );
}
