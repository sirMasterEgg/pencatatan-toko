import { useEffect, useState } from 'react';
import { PaymentBadge } from '@/components/payment-badge';
import { TransactionForm } from '@/components/transaction-form';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useLiveQuery } from '@/hooks/use-live-query';
import { db } from '@/lib/db';
import { quantity, rupiah } from '@/lib/format';
import { customerDisplayName, recentTransactions } from '@/lib/local-queries';
import { enqueue } from '@/lib/sync';
import type { FormState } from '@/lib/transaction-form';
import { formFromTransaction } from '@/lib/transaction-load';
import type { LocalTransaction } from '@/types/local';
import type { OfflineNav } from './offline-nav';

const PAYMENT_LABELS = { paid: 'Lunas', partial: 'Sebagian', unpaid: 'Belum bayar' } as const;
const STATUS_LABELS = { draft: 'Draf', confirmed: 'Dikonfirmasi', cancelled: 'Dibatalkan' } as const;

/** Tanggal ISO menjadi "dd/mm/yyyy hh:mm" (zona perangkat). */
export function localDateLabel(iso: string): string {
    return new Date(iso)
        .toLocaleString('id-ID', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        })
        .replace(/\./g, ':')
        .replace(',', '');
}

/** Transaksi masih dianggap bisa diubah: draf, atau dikonfirmasi dan belum dibayar (Transaction::isEditable). */
export function isEditable(transaction: LocalTransaction): boolean {
    return (
        transaction.status === 'draft' ||
        (transaction.status === 'confirmed' && transaction.payment_status === 'unpaid')
    );
}

function usePendingUuids(): Set<string> {
    return useLiveQuery(
        async () => new Set((await db.outbox.toArray()).map((op) => op.entity_uuid)),
        [],
        new Set<string>(),
    );
}

/** Daftar transaksi yang tersimpan di perangkat (tugas 57), terbaru di atas. */
export function LocalTransactionList({ nav }: { nav: OfflineNav }) {
    const transactions = useLiveQuery(() => recentTransactions(db), [], [] as LocalTransaction[]);
    const customers = useLiveQuery(
        async () => new Map((await db.customers.toArray()).map((c) => [c.uuid, customerDisplayName(c)])),
        [],
        new Map<string, string>(),
    );
    const pending = usePendingUuids();

    return (
        <>
            <h2 className="mb-2 text-xl font-semibold">Transaksi di HP</h2>
            <p className="mb-3 text-sm text-muted-foreground">
                90 hari terakhir, ditambah semua yang belum lunas dan draf.
            </p>
            {transactions.length === 0 ? (
                <p className="text-muted-foreground">Belum ada transaksi di HP ini.</p>
            ) : (
                <div className="divide-y rounded-xl border bg-card">
                    {transactions.map((transaction) => (
                        <button
                            key={transaction.uuid}
                            type="button"
                            className="block w-full p-3 text-left hover:bg-accent"
                            onClick={() => nav.go({ name: 'transaction', uuid: transaction.uuid })}
                            data-local-transaction
                        >
                            <div className="flex justify-between gap-2">
                                <span className="font-semibold">{transaction.number ?? 'Nomor menyusul'}</span>
                                <span>{rupiah(transaction.total)}</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                                <span>{localDateLabel(transaction.transacted_at)}</span>
                                <span>
                                    {transaction.customer_uuid
                                        ? (customers.get(transaction.customer_uuid) ?? '-')
                                        : 'Pembeli umum'}
                                </span>
                                {transaction.status === 'draft' && <Badge variant="secondary">Draf</Badge>}
                                <PaymentBadge
                                    status={transaction.payment_status}
                                    label={PAYMENT_LABELS[transaction.payment_status]}
                                />
                                {pending.has(transaction.uuid) && <Badge variant="outline">Menunggu dikirim</Badge>}
                            </div>
                        </button>
                    ))}
                </div>
            )}
        </>
    );
}

/** Detail satu transaksi dari perangkat. Ubah dan hapus draf bekerja offline. */
export function LocalTransactionDetail({ uuid, nav }: { uuid: string; nav: OfflineNav }) {
    const transaction = useLiveQuery(
        () => db.transactions.get(uuid),
        [uuid],
        undefined as LocalTransaction | undefined,
    );
    const products = useLiveQuery(
        async () => new Map((await db.products.toArray()).map((p) => [p.uuid, p.name])),
        [],
        new Map<string, string>(),
    );
    const customer = useLiveQuery(
        async () => (transaction?.customer_uuid ? db.customers.get(transaction.customer_uuid) : undefined),
        [transaction?.customer_uuid],
        undefined,
    );
    const pending = usePendingUuids();

    if (!transaction) {
        return <p className="text-muted-foreground">Transaksi tidak ada di HP ini.</p>;
    }

    async function deleteDraft() {
        if (!transaction || !window.confirm('Hapus draf ini? Tindakan ini tidak bisa dibatalkan.')) {
            return;
        }

        await db.transaction('rw', [db.transactions, db.outbox], async () => {
            await enqueue(db, 'transaction.delete_draft', transaction.uuid, {
                uuid: transaction.uuid,
                base_version: transaction.version,
            });
            await db.transactions.delete(transaction.uuid);
        });
        nav.go({ name: 'transactions' });
    }

    return (
        <>
            <h2 className="mb-1 text-xl font-semibold">{transaction.number ?? 'Nomor menyusul'}</h2>
            {pending.has(transaction.uuid) && (
                <p className="mb-2 text-sm text-muted-foreground">Menunggu dikirim ke server.</p>
            )}
            <Card className="mb-3">
                <CardContent>
                    <dl className="grid grid-cols-[2fr_3fr] gap-y-2">
                        <dt className="font-medium">Tanggal</dt>
                        <dd>{localDateLabel(transaction.transacted_at)}</dd>
                        <dt className="font-medium">Status</dt>
                        <dd>{STATUS_LABELS[transaction.status]}</dd>
                        <dt className="font-medium">Status bayar</dt>
                        <dd>
                            <PaymentBadge
                                status={transaction.payment_status}
                                label={PAYMENT_LABELS[transaction.payment_status]}
                            />
                        </dd>
                        <dt className="font-medium">Pelanggan</dt>
                        <dd>{customer ? customerDisplayName(customer) : 'Pembeli umum'}</dd>
                    </dl>
                </CardContent>
            </Card>
            <ul className="mb-3 divide-y rounded-xl border bg-card">
                {transaction.items.map((item, index) => (
                    <li key={index} className="flex justify-between gap-2 p-3">
                        <div>
                            <div className="font-semibold">{products.get(item.product_uuid) ?? '-'}</div>
                            <div>
                                {quantity(item.quantity)} {item.unit} × {rupiah(item.unit_price)}
                            </div>
                        </div>
                        <div className="font-semibold">{rupiah(item.subtotal)}</div>
                    </li>
                ))}
                <li className="flex justify-between p-3">
                    <strong>Total</strong>
                    <strong>{rupiah(transaction.total)}</strong>
                </li>
            </ul>
            {isEditable(transaction) && (
                <Button
                    type="button"
                    className="mb-2 w-full"
                    onClick={() => nav.go({ name: 'transaction-edit', uuid })}
                >
                    Ubah transaksi
                </Button>
            )}
            {transaction.status === 'draft' && (
                <Button
                    type="button"
                    variant="outline"
                    className="w-full text-destructive"
                    onClick={() => void deleteDraft()}
                >
                    Hapus draf
                </Button>
            )}
        </>
    );
}

/** Form ubah transaksi atau draf dari perangkat. */
export function LocalTransactionEdit({ uuid }: { uuid: string }) {
    const [form, setForm] = useState<FormState | null>(null);

    useEffect(() => {
        void db.transactions
            .get(uuid)
            .then(async (transaction) => setForm(transaction ? await formFromTransaction(db, transaction) : null));
    }, [uuid]);

    return form ? (
        <TransactionForm key={form.uuid} initial={form} />
    ) : (
        <p className="text-muted-foreground">Memuat...</p>
    );
}
