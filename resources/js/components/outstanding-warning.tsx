import { Link } from '@inertiajs/react';
import { PaymentBadge } from '@/components/payment-badge';
import { Alert } from '@/components/ui/alert';
import { rupiah } from '@/lib/format';
import type { Outstanding } from '@/types';

// Peringatan transaksi belum lunas dari semua tanggal (tugas 36, padanan reports/_outstanding.blade.php).
export function OutstandingWarning({ outstanding }: { outstanding: Outstanding }) {
    if (outstanding.count === 0) {
        return null;
    }

    return (
        <Alert variant="warning" className="mb-3" data-outstanding>
            <div className="font-semibold">{outstanding.count} transaksi belum lunas</div>
            <div className="text-sm">
                Total piutang semua tanggal: <strong>{rupiah(outstanding.total)}</strong>
            </div>
            <ul className="mt-2 text-sm">
                {outstanding.transactions.map((transaction) => (
                    <li
                        key={transaction.id}
                        className="flex items-start justify-between gap-2 border-t border-warning/40 py-1"
                    >
                        <Link href={`/transactions/${transaction.id}`} className="min-w-0 wrap-anywhere">
                            {transaction.date} · {transaction.number}
                            <span className="block text-muted-foreground">
                                {transaction.customer_name ?? 'Pembeli umum'}
                            </span>
                        </Link>
                        <span className="shrink-0 text-right whitespace-nowrap">
                            <PaymentBadge
                                status={transaction.payment_status}
                                label={transaction.payment_status_label}
                            />
                            <span className="block font-semibold">Kurang {rupiah(transaction.remaining)}</span>
                        </span>
                    </li>
                ))}
            </ul>
            {outstanding.count > outstanding.transactions.length && (
                <div className="border-t border-warning/40 pt-1 text-sm">
                    Menampilkan {outstanding.transactions.length} terlama. Lihat semua:{' '}
                    <Link href="/transactions?status=confirmed&payment_status=unpaid" className="underline">
                        Belum bayar
                    </Link>
                    {' · '}
                    <Link href="/transactions?status=confirmed&payment_status=partial" className="underline">
                        Sebagian
                    </Link>
                </div>
            )}
        </Alert>
    );
}
