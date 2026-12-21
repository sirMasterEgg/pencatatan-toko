import { Link } from '@inertiajs/react';
import { PaymentBadge } from '@/components/payment-badge';
import { StatusAlert } from '@/components/status-alert';
import { AlertDescription, AlertTitle } from '@/components/ui/alert';
import { rupiah } from '@/lib/format';
import type { Outstanding } from '@/types';

// Peringatan transaksi belum lunas dari semua tanggal (tugas 36, padanan reports/_outstanding.blade.php).
// Sejak tugas 96: Alert resmi (lewat StatusAlert kuning) dengan AlertTitle dan AlertDescription.
export function OutstandingWarning({ outstanding }: { outstanding: Outstanding }) {
    if (outstanding.count === 0) {
        return null;
    }

    return (
        <StatusAlert variant="warning" className="mb-3" data-outstanding>
            <AlertTitle>{outstanding.count} transaksi belum lunas</AlertTitle>
            <AlertDescription>
                <p>
                    Total piutang semua tanggal: <strong>{rupiah(outstanding.total)}</strong>
                </p>
                <ul className="w-full">
                    {outstanding.transactions.map((transaction) => (
                        <li
                            key={transaction.id}
                            className="flex items-start justify-between gap-2 border-t border-warning/40 py-1"
                        >
                            <Link href={`/transactions/${transaction.id}`} className="min-w-0 wrap-anywhere">
                                {transaction.date} · {transaction.number}
                                <span className="block">{transaction.customer_name ?? 'Pembeli umum'}</span>
                            </Link>
                            <span className="flex shrink-0 flex-col items-end gap-1 text-right whitespace-nowrap">
                                <PaymentBadge
                                    status={transaction.payment_status}
                                    label={transaction.payment_status_label}
                                />
                                <span className="font-semibold">Kurang {rupiah(transaction.remaining)}</span>
                            </span>
                        </li>
                    ))}
                </ul>
                {outstanding.count > outstanding.transactions.length && (
                    <p className="w-full border-t border-warning/40 pt-1">
                        Menampilkan {outstanding.transactions.length} terlama. Lihat semua:{' '}
                        <Link href="/transactions?status=confirmed&payment_status=unpaid" className="underline">
                            Belum bayar
                        </Link>
                        {' · '}
                        <Link href="/transactions?status=confirmed&payment_status=partial" className="underline">
                            Sebagian
                        </Link>
                    </p>
                )}
            </AlertDescription>
        </StatusAlert>
    );
}
