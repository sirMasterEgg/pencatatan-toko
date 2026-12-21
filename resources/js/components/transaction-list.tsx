import { Link } from '@inertiajs/react';
import { Fragment } from 'react';
import {
    Item,
    ItemActions,
    ItemContent,
    ItemDescription,
    ItemGroup,
    ItemSeparator,
    ItemTitle,
} from '@/components/ui/item';
import { rupiah } from '@/lib/format';
import type { TransactionSummary } from '@/types';

// Daftar transaksi singkat: nomor, total, jam, pelanggan (beranda dan laporan harian, tugas 44).
// Sejak tugas 100: ItemGroup resmi shadcn, setiap transaksi satu Item berupa tautan, dipisah ItemSeparator.
export function TransactionList({ transactions }: { transactions: TransactionSummary[] }) {
    return (
        <ItemGroup>
            {transactions.map((transaction, index) => (
                <Fragment key={transaction.id}>
                    {index > 0 && <ItemSeparator />}
                    <Item asChild size="sm" className="px-0">
                        <Link href={`/transactions/${transaction.id}`}>
                            <ItemContent className="min-w-0">
                                <ItemTitle>{transaction.number}</ItemTitle>
                                <ItemDescription className="wrap-anywhere">
                                    {transaction.time} · {transaction.customer_name ?? 'Pembeli umum'}
                                </ItemDescription>
                            </ItemContent>
                            <ItemActions>
                                <span className="text-sm font-semibold whitespace-nowrap">
                                    {rupiah(transaction.total)}
                                </span>
                            </ItemActions>
                        </Link>
                    </Item>
                </Fragment>
            ))}
        </ItemGroup>
    );
}
