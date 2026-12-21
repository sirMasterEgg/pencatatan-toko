import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { TransactionForm } from '@/components/transaction-form';
import { formFromTransaction } from '@/lib/transaction-form';
import type { FormCatalog, TransactionFormData } from '@/types';

// Ubah transaksi atau draf (tugas 15 dan 16, React sejak tugas 55, disimpan langsung ke server sejak tugas 83).
export default function TransactionEdit({
    transaction,
    catalog,
}: {
    transaction: TransactionFormData;
    catalog: FormCatalog;
}) {
    return (
        <AppLayout>
            <Head title={`Ubah ${transaction.number}`} />
            <h1 className="mb-3 text-2xl font-semibold">
                Ubah {transaction.status === 'draft' ? 'draf' : 'transaksi'} {transaction.number}
            </h1>
            <TransactionForm key={transaction.id} catalog={catalog} initial={formFromTransaction(transaction)} />
        </AppLayout>
    );
}
