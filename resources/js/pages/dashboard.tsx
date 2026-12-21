import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { OutstandingWarning } from '@/components/outstanding-warning';
import { ReportSummary } from '@/components/report-summary';
import { TransactionList } from '@/components/transaction-list';
import { StatusAlert } from '@/components/status-alert';
import { AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { DailyReport, Outstanding } from '@/types';

type Props = {
    report: DailyReport;
    outstanding: Outstanding;
    needsReviewCount: number;
};

// Beranda (tugas 01 dan 09, React sejak tugas 44, tiga tampilan sejak tugas 62).
// HP satu kolom. Tablet dan laptop dua kolom: ringkasan dan transaksi di kiri, peringatan di kanan.
export default function Dashboard({ report, outstanding, needsReviewCount }: Props) {
    return (
        <AppLayout>
            <Head title="Beranda" />
            <div className="mb-3 md:flex md:items-end md:justify-between md:gap-4">
                <div>
                    <h1 className="text-2xl font-semibold xl:text-3xl">Beranda</h1>
                    <h2 className="mb-3 text-sm text-muted-foreground md:mb-0">Hari ini, {report.date_label}</h2>
                </div>
                <Button asChild size="lg" className="mb-3 w-full md:mb-0 md:w-auto">
                    <Link href="/transactions/create">+ Transaksi baru</Link>
                </Button>
            </div>

            <div className="md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:gap-x-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] xl:gap-x-6">
                <div className="md:col-start-1">
                    <ReportSummary report={report} />
                </div>

                <div className="md:col-start-2 md:row-span-2 md:row-start-1">
                    <OutstandingWarning outstanding={outstanding} />

                    {needsReviewCount > 0 && (
                        <StatusAlert variant="warning" className="mb-3">
                            <AlertDescription>
                                <p>
                                    {needsReviewCount} barang perlu dirapikan.{' '}
                                    <Link href="/products?status=needs_review" className="underline">
                                        Lihat
                                    </Link>
                                </p>
                            </AlertDescription>
                        </StatusAlert>
                    )}
                </div>

                <div className="md:col-start-1">
                    <Card className="mb-3">
                        <CardHeader>
                            <CardTitle>
                                <h2>Transaksi terakhir hari ini</h2>
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {report.transactions.length === 0 ? (
                                <p className="text-sm text-muted-foreground">Belum ada transaksi.</p>
                            ) : (
                                <TransactionList transactions={report.transactions.slice(0, 5)} />
                            )}
                        </CardContent>
                    </Card>

                    <Link href="/reports/daily" className="underline">
                        Lihat laporan lengkap
                    </Link>
                </div>
            </div>
        </AppLayout>
    );
}
