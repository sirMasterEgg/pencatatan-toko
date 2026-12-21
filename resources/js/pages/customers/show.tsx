import { Head, Link, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { askConfirm } from '@/components/confirm-dialog';
import { Field } from '@/components/field';
import { RupiahInput } from '@/components/rupiah-input';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FieldGroup, Field as FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ProductPicker } from '@/components/product-picker';
import { rupiah } from '@/lib/format';
import type { Customer } from '@/types';

type SpecialPrice = {
    product_id: number;
    name: string;
    unit: string;
    general_price: number | null;
    customer_price: number;
};
type SelectableProduct = { id: number; name: string; unit: string; code: string | null; sell_price: number | null };
type PriceHistoryRow = {
    id: number;
    effective_from: string;
    product_name: string;
    sell_price: number | null;
    note: string | null;
};
type CustomerTransaction = {
    id: number;
    number: string;
    transacted_at: string;
    total: number;
    status: string;
    status_label: string;
};

type Props = {
    customer: Customer;
    transactionCount: number;
    totalSpent: number;
    transactions: CustomerTransaction[];
    specialPrices: SpecialPrice[];
    selectableProducts: SelectableProduct[];
    priceHistory: PriceHistoryRow[];
};

function SpecialPriceForm({ customer, products }: { customer: Customer; products: SelectableProduct[] }) {
    const form = useForm({ product_id: '', sell_price: '', note: '' });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post(`/customers/${customer.id}/prices`, { preserveScroll: true, onSuccess: () => form.reset() });
    }

    return (
        <form onSubmit={submit}>
            <FieldGroup>
                <Field id="product_id" label="Barang" error={form.errors.product_id}>
                    <ProductPicker
                        id="product_id"
                        products={products.map((product) => ({
                            key: String(product.id),
                            name: product.name,
                            unit: product.unit,
                            code: product.code,
                            sell_price: product.sell_price,
                        }))}
                        value={form.data.product_id}
                        onChange={(key) => form.setData('product_id', key)}
                        invalid={!!form.errors.product_id}
                    />
                </Field>
                <Field id="special_sell_price" label="Harga pelanggan" error={form.errors.sell_price}>
                    <RupiahInput
                        id="special_sell_price"
                        value={form.data.sell_price}
                        onValueChange={(value) => form.setData('sell_price', value)}
                        aria-invalid={!!form.errors.sell_price}
                        required
                    />
                </Field>
                <Field
                    id="special_note"
                    label="Catatan"
                    error={form.errors.note}
                    hint="Jika barang sudah punya harga khusus, harga lama diganti mulai sekarang."
                >
                    <Input
                        id="special_note"
                        value={form.data.note}
                        onChange={(e) => form.setData('note', e.target.value)}
                    />
                </Field>
                <FieldRoot>
                    <Button type="submit" disabled={form.processing}>
                        Simpan harga khusus
                    </Button>
                </FieldRoot>
            </FieldGroup>
        </form>
    );
}

function statusVariant(status: string) {
    return status === 'confirmed' ? 'success' : status === 'cancelled' ? 'destructive' : 'secondary';
}

// Detail pelanggan dan harga khusus (tugas 05, 17, 34; React sejak tugas 48).
export default function CustomerShow({
    customer,
    transactionCount,
    totalSpent,
    transactions,
    specialPrices,
    selectableProducts,
    priceHistory,
}: Props) {
    async function destroy() {
        if (await askConfirm('Hapus pelanggan ini?')) {
            router.delete(`/customers/${customer.id}`);
        }
    }

    async function stop(productId: number) {
        if (await askConfirm('Hentikan harga khusus barang ini?')) {
            router.post(`/customers/${customer.id}/prices/${productId}/stop`, {}, { preserveScroll: true });
        }
    }

    return (
        <AppLayout>
            <Head title={customer.display_name} />
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <h1 className="min-w-0 text-2xl font-semibold wrap-anywhere">{customer.display_name}</h1>
                <div className="flex flex-wrap gap-2">
                    <Button asChild variant="outline" size="sm">
                        <Link href={`/customers/${customer.id}/edit`}>Ubah</Link>
                    </Button>
                    <Button type="button" variant="outline" size="sm" className="text-destructive" onClick={destroy}>
                        Hapus
                    </Button>
                </div>
            </div>

            {/* Laptop (tugas 64): data pelanggan dan harga khusus di kiri; transaksi terakhir di kanan. */}
            <div className="xl:grid xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:items-start xl:gap-x-6">
                <div>
                    <Card className="mb-3">
                        <CardContent>
                            <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-3 gap-y-2 [&>dd]:wrap-anywhere">
                                <dt className="font-medium">Nomor HP</dt>
                                <dd>{customer.phone || '-'}</dd>
                                <dt className="font-medium">Alamat</dt>
                                <dd>{customer.address || '-'}</dd>
                                <dt className="font-medium">Jenis penjualan bawaan</dt>
                                <dd>{customer.sale_type_label}</dd>
                                <dt className="font-medium">Catatan</dt>
                                <dd>{customer.note || '-'}</dd>
                                <dt className="font-medium">Jumlah transaksi</dt>
                                <dd>{transactionCount}</dd>
                                <dt className="font-medium">Total belanja</dt>
                                <dd>{rupiah(totalSpent)}</dd>
                            </dl>
                        </CardContent>
                    </Card>

                    <Card className="mb-3">
                        <CardContent>
                            <h2 className="mb-2 font-semibold">Harga khusus</h2>
                            {specialPrices.length === 0 ? (
                                <p className="mb-3 text-muted-foreground">Belum ada harga khusus.</p>
                            ) : (
                                <ul className="mb-3 divide-y rounded-md border">
                                    {specialPrices.map((price) => (
                                        <li
                                            key={price.product_id}
                                            className="flex items-center justify-between gap-2 p-2"
                                            data-special-price
                                        >
                                            <div className="min-w-0 wrap-anywhere">
                                                <Link
                                                    href={`/products/${price.product_id}`}
                                                    className="font-semibold underline"
                                                >
                                                    {price.name}
                                                </Link>{' '}
                                                <small className="text-muted-foreground">({price.unit})</small>
                                                <div className="text-sm text-muted-foreground">
                                                    Harga umum:{' '}
                                                    {price.general_price === null ? '-' : rupiah(price.general_price)}
                                                </div>
                                            </div>
                                            <div className="shrink-0 text-right">
                                                <div className="font-semibold">{rupiah(price.customer_price)}</div>
                                                <Button
                                                    type="button"
                                                    variant="link"
                                                    size="sm"
                                                    className="h-auto p-0 text-destructive"
                                                    onClick={() => stop(price.product_id)}
                                                >
                                                    Hentikan
                                                </Button>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            )}
                            {/* key: form kembali kosong setelah harga tersimpan. */}
                            <SpecialPriceForm
                                key={priceHistory.length}
                                customer={customer}
                                products={selectableProducts}
                            />
                        </CardContent>
                    </Card>

                    {priceHistory.length > 0 && (
                        <>
                            <h2 className="mb-2 font-semibold">Riwayat harga khusus</h2>
                            <div className="mb-3 rounded-xl border bg-card">
                                <Table data-stack>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Berlaku sejak</TableHead>
                                            <TableHead>Barang</TableHead>
                                            <TableHead>Harga</TableHead>
                                            <TableHead>Catatan</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {priceHistory.map((row) => (
                                            <TableRow key={row.id}>
                                                <TableCell data-label="Berlaku sejak">{row.effective_from}</TableCell>
                                                <TableCell data-label="Barang" className="md:whitespace-normal">
                                                    {row.product_name}
                                                </TableCell>
                                                <TableCell data-label="Harga">
                                                    {row.sell_price === null ? 'Dihentikan' : rupiah(row.sell_price)}
                                                </TableCell>
                                                <TableCell data-label="Catatan" className="md:whitespace-normal">
                                                    {row.note || '-'}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        </>
                    )}
                </div>
                <div>
                    <h2 className="mb-2 font-semibold">Transaksi terakhir</h2>
                    {transactions.length === 0 ? (
                        <p className="text-muted-foreground">Belum ada transaksi.</p>
                    ) : (
                        <div className="rounded-xl border bg-card">
                            <Table data-stack>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Tanggal</TableHead>
                                        <TableHead>Nomor</TableHead>
                                        <TableHead>Total</TableHead>
                                        <TableHead>Status</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {transactions.map((transaction) => (
                                        <TableRow key={transaction.id}>
                                            <TableCell data-label="Tanggal">{transaction.transacted_at}</TableCell>
                                            <TableCell data-label="Nomor">
                                                <Link
                                                    href={`/transactions/${transaction.id}`}
                                                    className="text-primary underline"
                                                >
                                                    {transaction.number}
                                                </Link>
                                            </TableCell>
                                            <TableCell data-label="Total">{rupiah(transaction.total)}</TableCell>
                                            <TableCell data-label="Status">
                                                <StatusBadge variant={statusVariant(transaction.status)}>
                                                    {transaction.status_label}
                                                </StatusBadge>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
