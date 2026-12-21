import { Card, CardContent } from '@/components/ui/card';
import { rupiah } from '@/lib/format';
import type { DailyReport } from '@/types';

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
    return (
        <Card className="py-3">
            <CardContent className="px-3">
                <div className="text-sm text-muted-foreground">{label}</div>
                <div className="text-lg font-semibold wrap-anywhere md:text-xl xl:text-2xl">{value}</div>
                {note && <div className="text-sm text-muted-foreground">{note}</div>}
            </CardContent>
        </Card>
    );
}

// Empat angka ringkasan laporan harian (padanan reports/_summary.blade.php).
// 2 x 2 di HP dan tablet, satu baris berisi empat di laptop (tugas 62).
export function ReportSummary({ report }: { report: DailyReport }) {
    return (
        <>
            <div className="mb-3 grid grid-cols-2 gap-2 md:gap-3 xl:grid-cols-4">
                <Stat label="Omzet" value={rupiah(report.revenue)} />
                <Stat label="Transaksi" value={String(report.transaction_count)} />
                <Stat label="Rata-rata nota" value={rupiah(report.average)} />
                <Stat
                    label="Belum lunas"
                    value={rupiah(report.unpaid_total)}
                    note={`${report.unpaid_count} transaksi`}
                />
            </div>
            {report.cancelled_count > 0 && (
                <p className="mb-3 text-sm text-muted-foreground">{report.cancelled_count} transaksi dibatalkan</p>
            )}
        </>
    );
}
