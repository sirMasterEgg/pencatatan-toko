import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useLiveQuery } from '@/hooks/use-live-query';
import { db } from '@/lib/db';
import { describeProblem, discardRejected, dismissProblem, type ProblemSummary } from '@/lib/problems';
import { localDateLabel } from './local-transactions';
import type { OfflineNav } from './offline-nav';

/** Buka data yang bermasalah di mode offline. */
function openTarget(summary: ProblemSummary, nav: OfflineNav): void {
    if (!summary.entityUuid) {
        return;
    }

    if (summary.entity === 'transaction') {
        nav.go(
            summary.rejectedCreate
                ? { name: 'transaction-edit', uuid: summary.entityUuid }
                : { name: 'transaction', uuid: summary.entityUuid },
        );
    } else if (summary.entity === 'product') {
        nav.go(
            summary.rejectedCreate
                ? { name: 'product-form', uuid: summary.entityUuid }
                : { name: 'product', uuid: summary.entityUuid },
        );
    } else if (summary.entity === 'customer') {
        nav.go(
            summary.rejectedCreate
                ? { name: 'customer-form', uuid: summary.entityUuid }
                : { name: 'customer', uuid: summary.entityUuid },
        );
    }
}

/**
 * Perlu ditinjau (tugas 58): perubahan dari HP ini yang ditolak server atau kalah konflik.
 * Konflik: data server sudah menggantikan data di HP; pemilik memutuskan apakah perlu mengulang perubahannya.
 * Ditolak: data buatan HP masih ada di HP; pemilik memperbaikinya lalu menyimpan lagi, atau membuangnya.
 */
export function ProblemList({ nav }: { nav: OfflineNav }) {
    const problems = useLiveQuery(() => db.problems.reverse().toArray(), [], []);

    return (
        <>
            <h2 className="mb-2 text-xl font-semibold">Perlu ditinjau</h2>
            <p className="mb-3 text-sm text-muted-foreground">
                Perubahan dari HP ini yang ditolak server atau sudah diubah dari perangkat lain lebih dulu. Data di
                server tidak ikut berubah.
            </p>
            {problems.length === 0 ? (
                <p className="text-muted-foreground">Tidak ada yang perlu ditinjau.</p>
            ) : (
                <div className="grid gap-3">
                    {problems.map((problem) => {
                        const summary = describeProblem(problem);

                        return (
                            <Card key={summary.id} data-problem>
                                <CardContent className="grid gap-2">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="font-semibold">{summary.title}</span>
                                        <Badge variant={problem.status === 'conflict' ? 'warning' : 'destructive'}>
                                            {summary.status}
                                        </Badge>
                                    </div>
                                    <p>{summary.message}</p>
                                    {summary.details.length > 0 && (
                                        <ul className="list-disc pl-5 text-sm text-muted-foreground">
                                            {summary.details.map((detail) => (
                                                <li key={detail}>{detail}</li>
                                            ))}
                                        </ul>
                                    )}
                                    <p className="text-xs text-muted-foreground">
                                        Dicatat {localDateLabel(problem.created_at)}
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {summary.entityUuid && summary.entity && (
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={() => openTarget(summary, nav)}
                                            >
                                                {summary.rejectedCreate ? 'Perbaiki' : 'Lihat data'}
                                            </Button>
                                        )}
                                        {summary.rejectedCreate && (
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                className="text-destructive"
                                                onClick={() => {
                                                    if (
                                                        window.confirm(
                                                            'Buang data ini dari HP? Data ini belum pernah tersimpan di server.',
                                                        )
                                                    ) {
                                                        void discardRejected(db, summary);
                                                    }
                                                }}
                                            >
                                                Buang dari HP
                                            </Button>
                                        )}
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="ghost"
                                            onClick={() => void dismissProblem(db, summary.id)}
                                        >
                                            Tutup
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}
        </>
    );
}
