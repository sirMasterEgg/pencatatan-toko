import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { TransactionForm } from '@/components/transaction-form';
import type { FormCatalog } from '@/types';

// Transaksi baru (tugas 07, React sejak tugas 55, disimpan langsung ke server sejak tugas 83).
export default function TransactionCreate({
    catalog,
    savedTransaction,
}: {
    catalog: FormCatalog;
    savedTransaction: { id: number; number: string } | null;
}) {
    return (
        <AppLayout>
            <Head title="Transaksi baru" />
            <h1 className="mb-3 text-2xl font-semibold">Transaksi baru</h1>
            {savedTransaction && (
                <p className="mb-3">
                    <Link href={`/transactions/${savedTransaction.id}`} className="underline">
                        Lihat {savedTransaction.number}
                    </Link>
                </p>
            )}
            <TransactionForm catalog={catalog} />
        </AppLayout>
    );
}
