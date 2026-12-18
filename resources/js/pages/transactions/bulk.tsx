import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { BulkTransactionsForm } from '@/components/bulk-transactions-form';
import type { StoredDraft } from '@/lib/bulk-save';

// Input transaksi terlewat (tugas 30, React dan offline-first sejak tugas 56). Isi tabelnya di BulkTransactionsForm (tugas 57).
export default function BulkTransactions({ legacyDraft }: { legacyDraft: StoredDraft | null }) {
    return (
        <AppLayout>
            <Head title="Input transaksi terlewat" />
            <h1 className="mb-3 text-2xl font-semibold">Input transaksi terlewat</h1>
            <BulkTransactionsForm legacyDraft={legacyDraft} />
        </AppLayout>
    );
}
