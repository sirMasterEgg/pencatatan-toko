import { RefreshCw } from 'lucide-react';
import { db } from '@/lib/db';
import { syncEngine } from '@/lib/sync-engine';
import { useLiveQuery } from '@/hooks/use-live-query';
import { useSyncStatus } from '@/hooks/use-sync-status';
import { cn } from '@/lib/utils';

function time(iso: string): string {
    return new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
}

// Tombol kecil di navbar (tugas 53): keadaan sinkron dan jumlah perubahan yang belum terkirim.
// Diketuk untuk sinkron sekarang. Di tablet dan laptop navbar berlatar terang, jadi warnanya ikut berubah (tugas 61).
export function SyncStatus() {
    const status = useSyncStatus();
    const pending = useLiveQuery(() => db.outbox.count(), [], 0);

    let text = 'Belum sinkron';
    if (status.state === 'syncing') {
        text = 'Menyinkronkan...';
    } else if (pending > 0) {
        text = `${pending} menunggu dikirim`;
    } else if (status.state === 'error') {
        text = 'Gagal sinkron';
    } else if (status.lastSyncAt) {
        text = `Tersinkron ${time(status.lastSyncAt)}`;
    }

    return (
        <button
            type="button"
            className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-primary-foreground/80 hover:text-primary-foreground md:text-muted-foreground md:hover:text-foreground"
            title={status.error ?? undefined}
            onClick={() => void syncEngine.syncNow()}
            data-sync-status={status.state}
        >
            <RefreshCw className={cn('size-3', status.state === 'syncing' && 'animate-spin')} />
            <span>{text}</span>
        </button>
    );
}
