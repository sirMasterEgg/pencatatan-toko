import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { BulkTransactionsForm, type BulkDraft } from '@/components/bulk-transactions-form';
import type { FormCatalog } from '@/types';

// Input transaksi terlewat (tugas 30, React sejak tugas 56, disimpan langsung ke server sejak tugas 84).
// Prop result (hasil simpan jika ada nota yang tertahan) dibaca BulkTransactionsForm setelah kirim.
export default function BulkTransactions({ catalog, draft }: { catalog: FormCatalog; draft: BulkDraft | null }) {
    return (
        <AppLayout>
            <Head title="Input transaksi terlewat" />
            <h1 className="mb-3 text-2xl font-semibold">Input transaksi terlewat</h1>
            <BulkTransactionsForm catalog={catalog} draft={draft} />
        </AppLayout>
    );
}
