import { Head, Link, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Field } from '@/components/field';
import { Pagination } from '@/components/pagination';
import { PaymentBadge } from '@/components/payment-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { rupiah } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Option, Paginated, TransactionRow } from '@/types';

type Filters = { q: string; from: string; to: string; status: string; payment_status: string };

// Daftar transaksi (tugas 08 dan 35, React sejak tugas 49). Arsip hanya tampil dengan status "Arsip".
export default function TransactionIndex({
    transactions,
    filters,
    statuses,
    paymentStatuses,
}: {
    transactions: Paginated<TransactionRow>;
    filters: Filters;
    statuses: Option[];
    paymentStatuses: Option[];
}) {
    const [values, setValues] = useState<Filters>(filters);
    const set = (key: keyof Filters, value: string) => setValues((current) => ({ ...current, [key]: value }));

    function submit(event: FormEvent) {
        event.preventDefault();
        router.get('/transactions', Object.fromEntries(Object.entries(values).filter(([, value]) => value !== '')));
    }

    return (
        <AppLayout>
            <Head title="Transaksi" />
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-2xl font-semibold">Transaksi</h1>
                <div className="flex gap-2">
                    <Button asChild variant="outline" size="sm">
                        <Link href="/transactions/bulk">Input terlewat</Link>
                    </Button>
                    <Button asChild size="sm">
                        <Link href="/transactions/create">Transaksi baru</Link>
                    </Button>
                </div>
            </div>

            <Card className="mb-3">
                <CardContent>
                    <form key={JSON.stringify(filters)} onSubmit={submit} className="grid grid-cols-2 gap-2">
                        <Input
                            className="col-span-2"
                            value={values.q}
                            onChange={(e) => set('q', e.target.value)}
                            placeholder="Cari nomor atau nama pelanggan"
                            aria-label="Cari"
                        />
                        <Field id="from" label="Dari">
                            <Input id="from" type="date" value={values.from} onChange={(e) => set('from', e.target.value)} />
                        </Field>
                        <Field id="to" label="Sampai">
                            <Input id="to" type="date" value={values.to} onChange={(e) => set('to', e.target.value)} />
                        </Field>
                        <NativeSelect value={values.status} onChange={(e) => set('status', e.target.value)} aria-label="Status">
                            <option value="">Semua status</option>
                            {statuses.map((status) => (
                                <option key={status.value} value={status.value}>
                                    {status.label}
                                </option>
                            ))}
                        </NativeSelect>
                        <NativeSelect value={values.payment_status} onChange={(e) => set('payment_status', e.target.value)} aria-label="Status bayar">
                            <option value="">Semua status bayar</option>
                            {paymentStatuses.map((status) => (
                                <option key={status.value} value={status.value}>
                                    {status.label}
                                </option>
                            ))}
                        </NativeSelect>
                        <div className="col-span-2 flex items-center gap-2">
                            <Button type="submit" variant="outline">
                                Terapkan
                            </Button>
                            <Link href="/transactions" className="text-sm underline">
                                Reset
                            </Link>
                        </div>
                    </form>
                </CardContent>
            </Card>

            {transactions.data.length === 0 ? (
                <p className="text-muted-foreground">Belum ada transaksi.</p>
            ) : (
                <>
                    <div className="mb-3 divide-y rounded-xl border bg-card">
                        {transactions.data.map((transaction) => {
                            const cancelled = transaction.status === 'cancelled';

                            return (
                                <Link key={transaction.id} href={`/transactions/${transaction.id}`} className="block p-3 hover:bg-accent" data-transaction-row>
                                    <div className="flex justify-between">
                                        <span className="font-semibold">{transaction.number}</span>
                                        <span className={cn(cancelled && 'line-through')}>{rupiah(transaction.total)}</span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                                        <span>{transaction.transacted_at}</span>
                                        <span>{transaction.customer_name ?? 'Pembeli umum'}</span>
                                        {transaction.archived && <Badge className="bg-foreground">Arsip</Badge>}
                                        {cancelled && <Badge variant="destructive">{transaction.status_label}</Badge>}
                                        {transaction.status === 'draft' && <Badge variant="secondary">{transaction.status_label}</Badge>}
                                        {transaction.sale_type === 'wholesale' && <Badge variant="outline">{transaction.sale_type_label}</Badge>}
                                        <PaymentBadge status={transaction.payment_status} label={transaction.payment_status_label} />
                                        {transaction.payment_status === 'partial' && !cancelled && <span>Kurang {rupiah(transaction.remaining)}</span>}
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                    <Pagination
                        currentPage={transactions.current_page}
                        lastPage={transactions.last_page}
                        prevUrl={transactions.prev_page_url}
                        nextUrl={transactions.next_page_url}
                    />
                </>
            )}
        </AppLayout>
    );
}