import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { TransactionForm } from '@/components/transaction-form';

// Transaksi baru (tugas 07, React dan offline-first sejak tugas 55).
export default function TransactionCreate() {
    return (
        <AppLayout>
            <Head title="Transaksi baru" />
            <h1 className="mb-3 text-2xl font-semibold">Transaksi baru</h1>
            <TransactionForm />
        </AppLayout>
    );
}
