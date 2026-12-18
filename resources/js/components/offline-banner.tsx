import { useOnline } from '@/hooks/use-online';

// Pita kecil di bawah navbar saat tidak ada internet (tugas 52).
export function OfflineBanner() {
    const online = useOnline();

    if (online) {
        return null;
    }

    return (
        <div role="status" className="bg-warning px-3 py-1 text-center text-sm text-black" data-offline-banner>
            Sedang offline. Halaman yang butuh internet akan diganti halaman offline.
        </div>
    );
}
