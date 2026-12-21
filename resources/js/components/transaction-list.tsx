import { Link } from '@inertiajs/react';
import { rupiah } from '@/lib/format';
import type { TransactionSummary } from '@/types';

// Daftar transaksi singkat: nomor, total, jam, pelanggan (beranda dan laporan harian, tugas 44).
// HP: dua baris per transaksi. Tablet dan laptop: satu baris berkolom jam, nomor, pelanggan, total (tugas 62).
export function TransactionList({ transactions }: { transactions: TransactionSummary[] }) {
    return (
        <div className="divide-y">
            {transactions.map((transaction) => (
                <Link
                    key={transaction.id}
                    href={`/transactions/${transaction.id}`}
                    className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 py-2 hover:bg-accent md:grid-cols-[3.5rem_minmax(0,11rem)_minmax(0,1fr)_auto] md:items-center"
                >
                    <span className="font-semibold md:col-start-2 md:row-start-1">{transaction.number}</span>
                    <span className="text-right whitespace-nowrap md:col-start-4 md:row-start-1 md:font-semibold">
                        {rupiah(transaction.total)}
                    </span>
                    <small className="col-span-2 wrap-anywhere text-muted-foreground md:contents">
                        <span className="md:col-start-1 md:row-start-1">{transaction.time}</span>
                        <span className="md:hidden"> · </span>
                        <span className="md:col-start-3 md:row-start-1 md:truncate">
                            {transaction.customer_name ?? 'Pembeli umum'}
                        </span>
                    </small>
                </Link>
            ))}
        </div>
    );
}
