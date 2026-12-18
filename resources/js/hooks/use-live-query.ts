import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';

// Hasil query Dexie yang ikut berubah saat data lokal berubah (tugas 53).
// Selama query pertama belum selesai, nilainya `initial`.
export function useLiveQuery<T>(query: () => Promise<T>, deps: unknown[], initial: T): T {
    const [value, setValue] = useState<T>(initial);

    useEffect(() => {
        const subscription = liveQuery(query).subscribe({ next: setValue, error: () => undefined });

        return () => subscription.unsubscribe();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);

    return value;
}
