import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { askConfirm } from '@/components/confirm-dialog';
import { Field } from '@/components/field';
import { PaymentBadge } from '@/components/payment-badge';
import { RupiahInput } from '@/components/rupiah-input';
import { StatusBadge } from '@/components/status-badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FieldGroup, Field as FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Combobox } from '@/components/combobox';
import { useCan } from '@/hooks/use-can';
import { LinkIf } from '@/components/link-if';
import { quantity, rupiah, thousands } from '@/lib/format';
import type { Option, SharedProps, TransactionDetail } from '@/types';
import { UnitBadge } from '@/components/unit-badge';

function PaymentForm({ transaction, paymentStatuses }: { transaction: TransactionDetail; paymentStatuses: Option[] }) {
    const form = useForm({
        payment_status: transaction.payment_status as string,
        paid_amount: transaction.payment_status === 'partial' ? thousands(transaction.paid_amount) : '',
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post(`/transactions/${transaction.id}/payment-status`, { preserveScroll: true });
    }

    return (
        <form onSubmit={submit} className="mb-6">
            <FieldGroup>
                <Field id="payment_status" label="Status bayar">
                    <Combobox
                        id="payment_status"
                        value={form.data.payment_status}
                        options={paymentStatuses}
                        onChange={(value) => form.setData('payment_status', value)}
                    />
                </Field>
                <Field
                    id="paid_amount"
                    label="Nominal dibayar"
                    error={form.errors.paid_amount}
                    hint="Wajib diisi jika status bayar Sebagian. Isi total yang sudah dibayar sampai sekarang."
                >
                    <RupiahInput
                        id="paid_amount"
                        value={form.data.paid_amount}
                        onValueChange={(value) => form.setData('paid_amount', value)}
                        aria-invalid={!!form.errors.paid_amount}
                    />
                </Field>
                <FieldRoot>
                    <Button type="submit" variant="outline" disabled={form.processing}>
                        Simpan status bayar
                    </Button>
                </FieldRoot>
            </FieldGroup>
        </form>
    );
}

function CancelForm({ transaction }: { transaction: TransactionDetail }) {
    const [reason, setReason] = useState('');

    async function submit(event: FormEvent) {
        event.preventDefault();

        if (await askConfirm('Batalkan transaksi ini? Tindakan ini tidak bisa dibatalkan.')) {
            router.post(`/transactions/${transaction.id}/cancel`, { reason }, { preserveScroll: true });
        }
    }

    return (
        <form onSubmit={submit}>
            <FieldGroup>
                <Field id="cancel_reason" label="Alasan pembatalan" hideLabel>
                    <Input
                        id="cancel_reason"
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Alasan pembatalan (opsional)"
                    />
                </Field>
                <FieldRoot>
                    <Button type="submit" variant="destructive">
                        Batalkan transaksi
                    </Button>
                </FieldRoot>
            </FieldGroup>
        </form>
    );
}

// Detail transaksi (tugas 08, 15, 18, 26, 35; React sejak tugas 49).
export default function TransactionShow({
    transaction,
    paymentStatuses,
}: {
    transaction: TransactionDetail;
    paymentStatuses: Option[];
}) {
    const { errors } = usePage<SharedProps>().props;
    const can = useCan();
    const canCancel = can('transactions.cancel');
    const cancelled = transaction.status === 'cancelled';
    const draft = transaction.status === 'draft';
    const errorMessages = Object.entries(errors)
        .filter(([key]) => key !== 'paid_amount')
        .map(([, message]) => message);

    async function destroyDraft() {
        if (await askConfirm('Hapus draf ini? Tindakan ini tidak bisa dibatalkan.')) {
            router.delete(`/transactions/${transaction.id}`);
        }
    }

    return (
        <AppLayout>
            <Head title={transaction.number} />
            <h1 className="mb-3 text-2xl font-semibold">{transaction.number}</h1>

            {draft && (
                <Alert className="mb-3">
                    <AlertDescription>
                        Ini draf. Draf belum masuk laporan sampai disimpan sebagai transaksi.
                    </AlertDescription>
                </Alert>
            )}
            {cancelled && (
                <Alert variant="destructive" className="mb-3">
                    <AlertDescription>
                        Dibatalkan pada {transaction.cancelled_at}
                        {transaction.cancel_reason ? `: ${transaction.cancel_reason}` : ''}
                    </AlertDescription>
                </Alert>
            )}
            {transaction.archived && (
                <Alert className="mb-3">
                    <AlertDescription>
                        Diarsipkan pada {transaction.archived_at}. Transaksi ini tidak tampil di daftar transaksi.
                    </AlertDescription>
                </Alert>
            )}
            {errorMessages.length > 0 && (
                <Alert variant="destructive" className="mb-3">
                    <AlertDescription>
                        {errorMessages.map((message) => (
                            <p key={message}>{message}</p>
                        ))}
                    </AlertDescription>
                </Alert>
            )}

            {/* Tablet dan laptop (tugas 64): daftar barang di kiri; data transaksi dan tombol aksi di kanan. */}
            <div className="md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:grid-rows-[auto_1fr] md:items-start md:gap-x-4 xl:gap-x-6">
                <Card className="mb-3 md:col-start-2 md:row-start-1">
                    <CardContent>
                        <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-3 gap-y-2 text-sm [&>dd]:wrap-anywhere">
                            <dt className="font-medium">Tanggal</dt>
                            <dd>{transaction.transacted_at}</dd>
                            <dt className="font-medium">Jenis penjualan</dt>
                            <dd>{transaction.sale_type_label}</dd>
                            <dt className="font-medium">Status</dt>
                            <dd>{transaction.status_label}</dd>
                            <dt className="font-medium">Status bayar</dt>
                            <dd>
                                <PaymentBadge
                                    status={transaction.payment_status}
                                    label={transaction.payment_status_label}
                                />
                            </dd>
                            {transaction.payment_status === 'partial' && (
                                <>
                                    <dt className="font-medium">Dibayar</dt>
                                    <dd>{rupiah(transaction.paid_amount)}</dd>
                                </>
                            )}
                            {transaction.payment_status !== 'paid' && !cancelled && (
                                <>
                                    <dt className="font-medium">Kurang</dt>
                                    <dd className="font-semibold text-destructive">{rupiah(transaction.remaining)}</dd>
                                </>
                            )}
                            <dt className="font-medium">Pelanggan</dt>
                            <dd>
                                {transaction.customer ? (
                                    <>
                                        <LinkIf
                                            allowed={can('customers.manage')}
                                            href={`/customers/${transaction.customer.id}`}
                                            className="underline"
                                        >
                                            {transaction.customer.display_name}
                                        </LinkIf>
                                        {transaction.customer.phone && (
                                            <div className="text-sm text-muted-foreground">
                                                {transaction.customer.phone}
                                            </div>
                                        )}
                                    </>
                                ) : (
                                    'Pembeli umum'
                                )}
                            </dd>
                            {transaction.created_by && (
                                <>
                                    <dt className="font-medium">Dicatat oleh</dt>
                                    <dd>{transaction.created_by}</dd>
                                </>
                            )}
                            {transaction.note && (
                                <>
                                    <dt className="font-medium">Catatan</dt>
                                    <dd>{transaction.note}</dd>
                                </>
                            )}
                        </dl>
                    </CardContent>
                </Card>

                {/* Isi nota (sejak tugas 101): Table resmi shadcn, digulir ke samping di HP jika nama barang panjang. */}
                <div className="mb-3 rounded-md border md:col-start-1 md:row-span-2 md:row-start-1">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Barang</TableHead>
                                <TableHead className="text-right">Jumlah</TableHead>
                                <TableHead className="text-right">Harga</TableHead>
                                <TableHead className="text-right">Subtotal</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {transaction.items.map((item) => (
                                <TableRow key={item.id} data-transaction-item>
                                    <TableCell>
                                        <UnitBadge unit={item.unit} />{' '}
                                        <LinkIf
                                            allowed={can('products.view')}
                                            href={`/products/${item.product_id}`}
                                            className="font-medium underline"
                                            textClassName="font-medium"
                                        >
                                            {item.product_name}
                                        </LinkIf>
                                        {item.list_price === null ? (
                                            <div>
                                                <StatusBadge variant="warning">Barang baru</StatusBadge>
                                            </div>
                                        ) : item.customer_price !== null ? (
                                            <div className="text-muted-foreground">
                                                Harga pelanggan: {rupiah(item.customer_price)} · Harga umum:{' '}
                                                {rupiah(item.list_price)}
                                            </div>
                                        ) : item.list_price !== item.unit_price ? (
                                            <div className="text-muted-foreground">
                                                Harga daftar: {rupiah(item.list_price)}
                                            </div>
                                        ) : null}
                                        {item.discount > 0 && (
                                            <div className="text-muted-foreground">Diskon: {rupiah(item.discount)}</div>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {quantity(item.quantity)} {item.unit}
                                    </TableCell>
                                    <TableCell className="text-right">{rupiah(item.unit_price)}</TableCell>
                                    <TableCell className="text-right font-medium">{rupiah(item.subtotal)}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                        <TableFooter>
                            <TableRow>
                                <TableCell colSpan={3}>Total</TableCell>
                                <TableCell className="text-right">{rupiah(transaction.total)}</TableCell>
                            </TableRow>
                        </TableFooter>
                    </Table>
                </div>

                <div className="md:col-start-2">
                    {transaction.editable && (
                        <Button asChild className="mb-3 w-full">
                            <Link href={`/transactions/${transaction.id}/edit`}>Ubah transaksi</Link>
                        </Button>
                    )}

                    {cancelled &&
                        canCancel &&
                        (transaction.archived ? (
                            <Button
                                type="button"
                                variant="outline"
                                className="w-full"
                                onClick={() => router.post(`/transactions/${transaction.id}/unarchive`)}
                            >
                                Keluarkan dari arsip
                            </Button>
                        ) : (
                            <>
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="w-full"
                                    onClick={() => router.post(`/transactions/${transaction.id}/archive`)}
                                >
                                    Arsipkan
                                </Button>
                                <p className="mt-2 text-sm text-muted-foreground">
                                    Transaksi yang diarsipkan tidak tampil di daftar transaksi. Lihat lagi lewat status
                                    "Arsip".
                                </p>
                            </>
                        ))}

                    {draft ? (
                        <Button type="button" variant="destructive" className="w-full" onClick={destroyDraft}>
                            Hapus draf
                        </Button>
                    ) : (
                        !cancelled && (
                            <Card className="mb-3">
                                <CardContent>
                                    {/* key: isian kembali sesuai data terbaru setelah status bayar disimpan. */}
                                    <PaymentForm
                                        key={`${transaction.payment_status}-${transaction.paid_amount}`}
                                        transaction={transaction}
                                        paymentStatuses={paymentStatuses}
                                    />
                                    {canCancel && <CancelForm transaction={transaction} />}
                                    <p className="mt-2 text-sm text-muted-foreground">
                                        {transaction.editable
                                            ? 'Transaksi ini masih bisa diubah selama status bayarnya Belum bayar.'
                                            : `Transaksi yang sudah dibayar tidak bisa diubah. Untuk koreksi, ubah status bayar ke Belum bayar${canCancel ? ', atau batalkan lalu buat transaksi baru' : ''}.`}
                                    </p>
                                </CardContent>
                            </Card>
                        )
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
