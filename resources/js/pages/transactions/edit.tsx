import { Head } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { TransactionForm } from '@/components/transaction-form';
import { db } from '@/lib/db';
import { syncEngine } from '@/lib/sync-engine';
import type { FormState } from '@/lib/transaction-form';
import { ensureLocalTransaction, formFromTransaction } from '@/lib/transaction-load';
import type { LocalTransaction } from '@/types/local';

// Ubah transaksi atau draf (tugas 15 dan 16, React dan offline-first sejak tugas 55).
// Server mengirim transaksi dalam bentuk yang sama dengan /sync/pull. Form dibaca dari database lokal.
export default function TransactionEdit({ transaction }: { transaction: LocalTransaction }) {
    const [form, setForm] = useState<FormState | null>(null);
    const title = `Ubah ${transaction.status === 'draft' ? 'draf' : 'transaksi'} ${transaction.number}`;

    useEffect(() => {
        void ensureLocalTransaction(db, transaction, () => syncEngine.syncNow()).then(async (local) => {
            setForm(await formFromTransaction(db, local ?? transaction));
        });
    }, [transaction]);

    return (
        <AppLayout>
            <Head title={`Ubah ${transaction.number}`} />
            <h1 className="mb-3 text-2xl font-semibold">{title}</h1>
            {form ? (
                <TransactionForm key={form.uuid} initial={form} />
            ) : (
                <p className="text-muted-foreground">Memuat...</p>
            )}
        </AppLayout>
    );
}
