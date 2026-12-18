import { Alert } from '@/components/ui/alert';
import { useLiveQuery } from '@/hooks/use-live-query';
import { db } from '@/lib/db';

// Peringatan di setiap halaman (tugas 58) jika ada perubahan dari HP ini yang perlu ditinjau.
export function ProblemsAlert() {
    const count = useLiveQuery(() => db.problems.count(), [], 0);

    if (count === 0) {
        return null;
    }

    return (
        <Alert variant="warning" className="mb-3" data-problems-alert>
            {count} perubahan dari HP ini perlu ditinjau.{' '}
            <a href="/offline?view=problems" className="font-semibold underline">
                Tinjau
            </a>
        </Alert>
    );
}
