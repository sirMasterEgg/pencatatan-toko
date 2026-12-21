import { Card, CardContent } from '@/components/ui/card';
import { rupiah } from '@/lib/format';
import type { DailyReport } from '@/types';

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
    return (
        <div className="min-w-0">
            <div className="text-sm text-muted-foreground">{label}</div>
            <div className="text-lg font-semibold wrap-anywhere md:text-xl xl:text-2xl">{value}</div>
            {note && <div className="text-sm text-muted-foreground">{note}</div>}
        </div>
    );
}

// Empat angka ringkasan laporan harian (padanan reports/_summary.blade.php).
// Sejak tugas 100: satu Card resmi berisi empat angka, 2 x 2 di HP dan tablet, satu baris di laptop.
// Empat Card terpisah tidak muat di HP 320px karena isi Card resmi berjarak 24px.
export function ReportSummary({ report }: { report: DailyReport }) {
    return (
        <>
            <Card className="mb-3">
                <CardContent className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                    <Stat label="Omzet" value={rupiah(report.revenue)} />
                    <Stat label="Transaksi" value={String(report.transaction_count)} />
                    <Stat label="Rata-rata nota" value={rupiah(report.average)} />
                    <Stat
                        label="Belum lunas"
                        value={rupiah(report.unpaid_total)}
                        note={`${report.unpaid_count} transaksi`}
                    />
                </CardContent>
            </Card>
            {report.cancelled_count > 0 && (
                <p className="mb-3 text-sm text-muted-foreground">{report.cancelled_count} transaksi dibatalkan</p>
            )}
        </>
    );
}
