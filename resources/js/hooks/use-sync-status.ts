import { useSyncExternalStore } from 'react';
import { syncEngine } from '@/lib/sync-engine';

// Status sinkron terbaru (tugas 53): idle, syncing, atau error, beserta waktu sinkron terakhir.
export function useSyncStatus() {
    return useSyncExternalStore(
        (listener) => syncEngine.subscribe(listener),
        () => syncEngine.status,
    );
}
