import { Link } from '@inertiajs/react';
import { rupiah } from '@/lib/format';
import type { TransactionSummary } from '@/types';

// Daftar transaksi singkat: nomor, total, jam, pelanggan (beranda dan laporan harian, tugas 44).
export function TransactionList({ transactions }: { transactions: TransactionSummary[] }) {
    return (
        <div className="divide-y">
            {transactions.map((transaction) => (
                <Link key={transaction.id} href={`/transactions/${transaction.id}`} className="block py-2 hover:bg-accent">
                    <div className="flex justify-between">
                        <span className="font-semibold">{transaction.number}</span>
                        <span>{rupiah(transaction.total)}</span>
                    </div>
                    <small className="text-muted-foreground">
                        {transaction.time} · {transaction.customer_name ?? 'Pembeli umum'}
                    </small>
                </Link>
            ))}
        </div>
    );
}
