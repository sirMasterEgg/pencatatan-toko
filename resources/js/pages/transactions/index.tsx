import { Head, Link, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Field } from '@/components/field';
import { Pagination } from '@/components/pagination';
import { PaymentBadge } from '@/components/payment-badge';
import { ResponsiveList, listRowClass } from '@/components/responsive-list';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FieldGroup, Field as FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { NativeSelect } from '@/components/ui/native-select';
import { rupiah } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Option, Paginated, TransactionRow } from '@/types';

type Filters = { q: string; from: string; to: string; status: string; payment_status: string };

// Kolom tabel di laptop (tugas 64): nomor, tanggal, pelanggan, status, total.
const COLUMNS = 'xl:grid-cols-[minmax(0,11rem)_9rem_minmax(0,1fr)_minmax(0,1.2fr)_8rem]';

// Daftar transaksi (tugas 08 dan 35, React sejak tugas 49). Arsip hanya tampil dengan status "Arsip".
// Tiga tampilan sejak tugas 64: kartu di HP, dua kolom di tablet, tabel di laptop.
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
                <div className="flex flex-wrap gap-2">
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
                    {/* Sejak tugas 99: FieldGroup dan InputGroup resmi shadcn. */}
                    <form key={JSON.stringify(filters)} onSubmit={submit}>
                        <FieldGroup>
                            <InputGroup>
                                <InputGroupInput
                                    value={values.q}
                                    onChange={(e) => set('q', e.target.value)}
                                    placeholder="Cari nomor atau nama pelanggan"
                                    aria-label="Cari"
                                />
                                <InputGroupAddon>
                                    <Search />
                                </InputGroupAddon>
                            </InputGroup>
                            <div className="grid grid-cols-2 items-end gap-3 md:grid-cols-4">
                                <Field id="from" label="Dari">
                                    <Input
                                        id="from"
                                        type="date"
                                        value={values.from}
                                        onChange={(e) => set('from', e.target.value)}
                                    />
                                </Field>
                                <Field id="to" label="Sampai">
                                    <Input
                                        id="to"
                                        type="date"
                                        value={values.to}
                                        onChange={(e) => set('to', e.target.value)}
                                    />
                                </Field>
                                <Field id="filter-status" label="Status" hideLabel>
                                    <NativeSelect
                                        id="filter-status"
                                        value={values.status}
                                        onChange={(e) => set('status', e.target.value)}
                                    >
                                        <option value="">Semua status</option>
                                        {statuses.map((status) => (
                                            <option key={status.value} value={status.value}>
                                                {status.label}
                                            </option>
                                        ))}
                                    </NativeSelect>
                                </Field>
                                <Field id="filter-payment-status" label="Status bayar" hideLabel>
                                    <NativeSelect
                                        id="filter-payment-status"
                                        value={values.payment_status}
                                        onChange={(e) => set('payment_status', e.target.value)}
                                    >
                                        <option value="">Semua status bayar</option>
                                        {paymentStatuses.map((status) => (
                                            <option key={status.value} value={status.value}>
                                                {status.label}
                                            </option>
                                        ))}
                                    </NativeSelect>
                                </Field>
                            </div>
                            <FieldRoot orientation="horizontal">
                                <Button type="submit" variant="outline">
                                    Terapkan
                                </Button>
                                <Button asChild variant="link">
                                    <Link href="/transactions">Reset</Link>
                                </Button>
                            </FieldRoot>
                        </FieldGroup>
                    </form>
                </CardContent>
            </Card>

            {transactions.data.length === 0 ? (
                <p className="text-muted-foreground">Belum ada transaksi.</p>
            ) : (
                <>
                    <ResponsiveList
                        columns={COLUMNS}
                        header={
                            <>
                                <span>Nomor</span>
                                <span>Tanggal</span>
                                <span>Pelanggan</span>
                                <span>Status</span>
                                <span className="text-right">Total</span>
                            </>
                        }
                    >
                        {transactions.data.map((transaction) => {
                            const cancelled = transaction.status === 'cancelled';

                            return (
                                <Link
                                    key={transaction.id}
                                    href={`/transactions/${transaction.id}`}
                                    className={listRowClass(COLUMNS, 'hover:bg-accent')}
                                    data-transaction-row
                                >
                                    <div className="flex justify-between gap-2 xl:contents">
                                        <span className="font-semibold xl:col-start-1 xl:row-start-1">
                                            {transaction.number}
                                        </span>
                                        <span
                                            className={cn(
                                                'xl:col-start-5 xl:row-start-1 xl:text-right xl:font-semibold',
                                                cancelled && 'line-through',
                                            )}
                                        >
                                            {rupiah(transaction.total)}
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground xl:contents">
                                        <span className="xl:col-start-2 xl:row-start-1">
                                            {transaction.transacted_at}
                                        </span>
                                        <span className="min-w-0 wrap-anywhere xl:col-start-3 xl:row-start-1 xl:truncate xl:text-foreground">
                                            {transaction.customer_name ?? 'Pembeli umum'}
                                        </span>
                                        <span className="flex flex-wrap items-center gap-2 xl:col-start-4 xl:row-start-1">
                                            {transaction.archived && <Badge className="bg-foreground">Arsip</Badge>}
                                            {cancelled && (
                                                <Badge variant="destructive">{transaction.status_label}</Badge>
                                            )}
                                            {transaction.status === 'draft' && (
                                                <Badge variant="secondary">{transaction.status_label}</Badge>
                                            )}
                                            {transaction.sale_type === 'wholesale' && (
                                                <Badge variant="outline">{transaction.sale_type_label}</Badge>
                                            )}
                                            <PaymentBadge
                                                status={transaction.payment_status}
                                                label={transaction.payment_status_label}
                                            />
                                            {transaction.payment_status === 'partial' && !cancelled && (
                                                <span>Kurang {rupiah(transaction.remaining)}</span>
                                            )}
                                        </span>
                                    </div>
                                </Link>
                            );
                        })}
                    </ResponsiveList>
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
