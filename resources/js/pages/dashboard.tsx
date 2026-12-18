import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { OutstandingWarning } from '@/components/outstanding-warning';
import { ReportSummary } from '@/components/report-summary';
import { TransactionList } from '@/components/transaction-list';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { DailyReport, Outstanding } from '@/types';

type Props = {
    report: DailyReport;
    outstanding: Outstanding;
    needsReviewCount: number;
};

// Beranda (tugas 01 dan 09, React sejak tugas 44).
export default function Dashboard({ report, outstanding, needsReviewCount }: Props) {
    return (
        <AppLayout>
            <Head title="Beranda" />
            <h1 className="mb-3 text-2xl font-semibold">Beranda</h1>

            <Button asChild size="lg" className="mb-3 w-full">
                <Link href="/transactions/create">+ Transaksi baru</Link>
            </Button>

            <h2 className="mb-2 text-sm text-muted-foreground">Hari ini, {report.date_label}</h2>

            <ReportSummary report={report} />

            <OutstandingWarning outstanding={outstanding} />

            {needsReviewCount > 0 && (
                <Alert variant="warning" className="mb-3">
                    {needsReviewCount} barang perlu dirapikan.{' '}
                    <Link href="/products?status=needs_review" className="underline">
                        Lihat
                    </Link>
                </Alert>
            )}

            <Card className="mb-3">
                <CardContent>
                    <h2 className="mb-2 font-semibold">Transaksi terakhir hari ini</h2>
                    {report.transactions.length === 0 ? (
                        <p className="text-muted-foreground">Belum ada transaksi.</p>
                    ) : (
                        <TransactionList transactions={report.transactions.slice(0, 5)} />
                    )}
                </CardContent>
            </Card>

            <Link href="/reports/daily" className="underline">
                Lihat laporan lengkap
            </Link>
        </AppLayout>
    );
}
