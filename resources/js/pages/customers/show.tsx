import { Head, Link, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { askConfirm } from '@/components/confirm-dialog';
import { Field } from '@/components/field';
import { RupiahInput } from '@/components/rupiah-input';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FieldGroup, Field as FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from '@/components/ui/item';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ProductPicker } from '@/components/product-picker';
import { useCan } from '@/hooks/use-can';
import { LinkIf } from '@/components/link-if';
import { rupiah } from '@/lib/format';
import type { Customer } from '@/types';
import { UnitName, UnitPrice } from '@/components/unit-badge';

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
    /** null: tanpa hak akses laporan. */
    totalSpent: number | null;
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
// Sejak tugas 101: Card resmi dengan CardHeader, harga khusus dan transaksi terakhir memakai ItemGroup resmi,
// riwayat harga khusus memakai Table resmi (digulir ke samping di HP).
export default function CustomerShow({
    customer,
    transactionCount,
    totalSpent,
    transactions,
    specialPrices,
    selectableProducts,
    priceHistory,
}: Props) {
    const can = useCan();
    const canManagePrices = can('customers.prices');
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
                    {canManagePrices && (
                        <Button type="button" variant="destructive" size="sm" onClick={destroy}>
                            Hapus
                        </Button>
                    )}
                </div>
            </div>

            {/* Laptop (tugas 64): data pelanggan dan harga khusus di kiri; transaksi terakhir di kanan. */}
            <div className="xl:grid xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:items-start xl:gap-x-6">
                <div>
                    <Card className="mb-3">
                        <CardContent>
                            <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-3 gap-y-2 text-sm [&>dd]:wrap-anywhere">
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
                                {totalSpent !== null && (
                                    <>
                                        <dt className="font-medium">Total belanja</dt>
                                        <dd>{rupiah(totalSpent)}</dd>
                                    </>
                                )}
                            </dl>
                        </CardContent>
                    </Card>

                    <Card className="mb-3">
                        <CardHeader>
                            <CardTitle>
                                <h2>Harga khusus</h2>
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="flex flex-col gap-6">
                            {specialPrices.length === 0 ? (
                                <p className="text-sm text-muted-foreground">Belum ada harga khusus.</p>
                            ) : (
                                <ItemGroup className="gap-2">
                                    {specialPrices.map((price) => (
                                        <Item key={price.product_id} variant="outline" size="sm" data-special-price>
                                            <ItemContent className="min-w-0">
                                                <ItemTitle>
                                                    <UnitName unit={price.unit}>
                                                        <LinkIf
                                                            allowed={can('products.view')}
                                                            href={`/products/${price.product_id}`}
                                                        >
                                                            {price.name}
                                                        </LinkIf>
                                                    </UnitName>
                                                </ItemTitle>
                                                <ItemDescription>
                                                    Harga umum:{' '}
                                                    <UnitPrice price={price.general_price} unit={price.unit} />
                                                </ItemDescription>
                                            </ItemContent>
                                            <ItemActions className="flex-col items-end gap-1">
                                                <span className="text-sm font-semibold whitespace-nowrap">
                                                    <UnitPrice price={price.customer_price} unit={price.unit} />
                                                </span>
                                                {canManagePrices && (
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => stop(price.product_id)}
                                                    >
                                                        Hentikan
                                                    </Button>
                                                )}
                                            </ItemActions>
                                        </Item>
                                    ))}
                                </ItemGroup>
                            )}
                            {/* key: form kembali kosong setelah harga tersimpan. */}
                            {canManagePrices && (
                                <SpecialPriceForm
                                    key={priceHistory.length}
                                    customer={customer}
                                    products={selectableProducts}
                                />
                            )}
                        </CardContent>
                    </Card>

                    {priceHistory.length > 0 && (
                        <>
                            <h2 className="mb-2 font-semibold">Riwayat harga khusus</h2>
                            <div className="mb-3 rounded-md border">
                                <Table>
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
                                                <TableCell>{row.effective_from}</TableCell>
                                                <TableCell>{row.product_name}</TableCell>
                                                <TableCell>
                                                    {row.sell_price === null ? 'Dihentikan' : rupiah(row.sell_price)}
                                                </TableCell>
                                                <TableCell>{row.note || '-'}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        </>
                    )}
                </div>
                {can('transactions.record') && (
                    <div>
                        <h2 className="mb-2 font-semibold">Transaksi terakhir</h2>
                        {transactions.length === 0 ? (
                            <p className="text-sm text-muted-foreground">Belum ada transaksi.</p>
                        ) : (
                            <ItemGroup className="gap-2">
                                {transactions.map((transaction) => (
                                    <Item key={transaction.id} asChild variant="outline" size="sm">
                                        <Link href={`/transactions/${transaction.id}`}>
                                            <ItemContent>
                                                <ItemTitle>{transaction.number}</ItemTitle>
                                                <ItemDescription>{transaction.transacted_at}</ItemDescription>
                                            </ItemContent>
                                            <ItemActions className="flex-col items-end gap-1">
                                                <span className="text-sm font-semibold whitespace-nowrap">
                                                    {rupiah(transaction.total)}
                                                </span>
                                                <StatusBadge variant={statusVariant(transaction.status)}>
                                                    {transaction.status_label}
                                                </StatusBadge>
                                            </ItemActions>
                                        </Link>
                                    </Item>
                                ))}
                            </ItemGroup>
                        )}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
