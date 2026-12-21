import { Head, Link, router, usePage } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { OutstandingWarning } from '@/components/outstanding-warning';
import { ReportSummary } from '@/components/report-summary';
import { TransactionList } from '@/components/transaction-list';
import { StatusAlert } from '@/components/status-alert';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { quantity, rupiah } from '@/lib/format';
import type { DailyReport, Outstanding, SharedProps, TopProduct } from '@/types';

type Props = {
    report: DailyReport;
    outstanding: Outstanding;
    previousDate: string;
    nextDate: string;
    isToday: boolean;
};

function TopProductsCard({ title, rows }: { title: string; rows: TopProduct[] }) {
    return (
        <Card className="h-full">
            <CardContent>
                <h2 className="mb-2 font-semibold">{title}</h2>
                {rows.length === 0 ? (
                    <p className="text-muted-foreground">Belum ada penjualan.</p>
                ) : (
                    <Table data-stack>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="px-0">Barang</TableHead>
                                <TableHead>Jumlah</TableHead>
                                <TableHead className="px-0 text-right">Omzet</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {rows.map((row) => (
                                <TableRow key={row.product_id} className="max-md:px-0">
                                    <TableCell className="px-0 font-medium whitespace-normal max-md:text-left">
                                        {row.name}
                                    </TableCell>
                                    <TableCell data-label="Jumlah">
                                        {quantity(row.quantity)} {row.unit}
                                    </TableCell>
                                    <TableCell data-label="Omzet" className="px-0 text-right">
                                        {rupiah(row.revenue)}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </CardContent>
        </Card>
    );
}

// Laporan harian (tugas 09, React sejak tugas 44, tiga tampilan sejak tugas 62).
// Tablet dan laptop: daftar transaksi di kiri; peringatan dan barang terlaris di kanan.
export default function DailyReportPage({ report, outstanding, previousDate, nextDate, isToday }: Props) {
    const { errors } = usePage<SharedProps>().props;
    const [date, setDate] = useState(report.date);

    function submit(event: FormEvent) {
        event.preventDefault();
        router.get('/reports/daily', { date });
    }

    return (
        <AppLayout>
            <Head title="Laporan harian" />
            <div className="md:flex md:items-start md:justify-between md:gap-4">
                <h1 className="mb-3 text-2xl font-semibold xl:text-3xl">Laporan harian</h1>

                <form onSubmit={submit} className="mb-3 flex flex-wrap gap-2">
                    <Button asChild variant="outline">
                        <Link href={`/reports/daily?date=${previousDate}`}>‹ Sebelumnya</Link>
                    </Button>
                    <Input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-auto"
                        aria-label="Tanggal"
                    />
                    <Button type="submit">Lihat</Button>
                    {!isToday && (
                        <Button asChild variant="outline">
                            <Link href={`/reports/daily?date=${nextDate}`}>Berikutnya ›</Link>
                        </Button>
                    )}
                </form>
            </div>
            {errors.date && (
                <Alert variant="destructive" className="mb-3">
                    <AlertDescription>{errors.date}</AlertDescription>
                </Alert>
            )}

            <p className="mb-3 text-muted-foreground">{report.date_label}</p>

            <ReportSummary report={report} />

            <div className="md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:gap-x-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] xl:gap-x-6">
                <div className="md:col-start-2 md:row-start-1">
                    <OutstandingWarning outstanding={outstanding} />

                    {report.new_products_count > 0 && (
                        <StatusAlert variant="warning" className="mb-3">
                            <AlertDescription>
                                <p>
                                    {report.new_products_count} barang baru perlu dirapikan.{' '}
                                    <Link href="/products?status=needs_review" className="underline">
                                        Lihat
                                    </Link>
                                </p>
                            </AlertDescription>
                        </StatusAlert>
                    )}

                    {/* Barang terlaris dipisah per jenis penjualan (tugas 37). Bertumpuk, juga di kolom kanan tablet dan laptop. */}
                    <div className="mb-3 grid grid-cols-1 gap-3">
                        <TopProductsCard title="Barang terlaris eceran" rows={report.top_products_retail} />
                        <TopProductsCard title="Barang terlaris grosir" rows={report.top_products_wholesale} />
                    </div>
                </div>

                <Card className="mb-3 md:col-start-1 md:row-start-1">
                    <CardHeader>
                        <CardTitle>
                            <h2>Transaksi</h2>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {report.transactions.length === 0 ? (
                            <p className="text-sm text-muted-foreground">Belum ada transaksi pada tanggal ini.</p>
                        ) : (
                            <TransactionList transactions={report.transactions} />
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
