import { useOnline } from '@/hooks/use-online';

// Pita kecil di bawah navbar saat tidak ada internet (tugas 52), dengan tautan ke mode offline (tugas 57).
export function OfflineBanner() {
    const online = useOnline();

    if (online) {
        return null;
    }

    return (
        <div role="status" className="bg-warning px-3 py-1 text-center text-sm text-black" data-offline-banner>
            Sedang offline.{' '}
            <a href="/offline" className="font-semibold underline">
                Buka mode offline
            </a>{' '}
            untuk mencatat tanpa internet.
        </div>
    );
}
