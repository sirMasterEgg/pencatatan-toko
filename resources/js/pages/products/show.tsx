import { Head, Link, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Field } from '@/components/field';
import { ProductStatusBadge } from '@/components/product-status-badge';
import { RupiahInput } from '@/components/rupiah-input';
import { TagList } from '@/components/tag-list';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { FieldGroup, Field as FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from '@/components/ui/item';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useCan } from '@/hooks/use-can';
import { quantity, rupiah, thousands } from '@/lib/format';
import type { Product } from '@/types';
import { UnitBadge, UnitPrice } from '@/components/unit-badge';

type Price = { id: number; effective_from: string; sell_price: number; cost_price: number | null; note: string | null };
type Sale = {
    id: number;
    transaction_id: number;
    date: string;
    number: string;
    quantity: number;
    unit: string;
    unit_price: number;
};

function NewPriceForm({ product, canSeeCost }: { product: Product; canSeeCost: boolean }) {
    const form = useForm({ sell_price: '', cost_price: thousands(product.cost_price), note: '' });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post(`/products/${product.id}/prices`, { preserveScroll: true });
    }

    return (
        <form onSubmit={submit}>
            <FieldGroup>
                <Field
                    id="sell_price"
                    label="Harga jual"
                    error={form.errors.sell_price}
                    hint={
                        product.sell_price === null || !canSeeCost
                            ? undefined
                            : `Kosongkan jika hanya harga modal yang berubah. Harga jual tetap ${rupiah(product.sell_price)}.`
                    }
                >
                    <RupiahInput
                        id="sell_price"
                        value={form.data.sell_price}
                        onValueChange={(value) => form.setData('sell_price', value)}
                        aria-invalid={!!form.errors.sell_price}
                        required={product.sell_price === null || !canSeeCost}
                    />
                </Field>
                {canSeeCost && (
                    <Field id="cost_price" label="Harga modal" error={form.errors.cost_price}>
                        <RupiahInput
                            id="cost_price"
                            value={form.data.cost_price}
                            onValueChange={(value) => form.setData('cost_price', value)}
                        />
                    </Field>
                )}
                <Field id="note" label="Catatan" error={form.errors.note}>
                    <Input id="note" value={form.data.note} onChange={(e) => form.setData('note', e.target.value)} />
                </Field>
                <FieldRoot>
                    <Button type="submit" disabled={form.processing}>
                        Simpan harga
                    </Button>
                </FieldRoot>
            </FieldGroup>
        </form>
    );
}

// Detail barang (tugas 04, React sejak tugas 46).
// Sejak tugas 101: Card resmi dengan CardHeader, riwayat harga memakai Table resmi (digulir ke samping di HP),
// transaksi terakhir memakai ItemGroup resmi.
export default function ProductShow({
    product,
    prices,
    recentItems,
}: {
    product: Product;
    prices: Price[];
    recentItems: Sale[];
}) {
    const can = useCan();
    const canManage = can('products.manage');
    const canSeeCost = can('products.cost');

    return (
        <AppLayout>
            <Head title={product.name} />
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                    <h1 className="mb-1 text-2xl font-semibold wrap-anywhere">{product.name}</h1>
                    <ProductStatusBadge status={product.status} label={product.status_label} />
                </div>
                {canManage && (
                    <Button asChild variant="outline" size="sm">
                        <Link href={`/products/${product.id}/edit`}>Ubah</Link>
                    </Button>
                )}
            </div>

            {/* Laptop (tugas 64): data barang dan tambah harga di kiri; riwayat harga dan transaksi di kanan. */}
            <div className="xl:grid xl:grid-cols-2 xl:items-start xl:gap-x-6">
                <div>
                    <Card className="mb-3">
                        <CardContent>
                            <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-3 gap-y-2 text-sm [&>dd]:wrap-anywhere">
                                <dt className="font-medium">Satuan</dt>
                                <dd>
                                    <UnitBadge unit={product.unit} />
                                </dd>
                                <dt className="font-medium">Tag</dt>
                                <dd>{product.tags.length === 0 ? '-' : <TagList tags={product.tags} />}</dd>
                                <dt className="font-medium">Kode</dt>
                                <dd>{product.code || '-'}</dd>
                                <dt className="font-medium">Harga jual saat ini</dt>
                                <dd>
                                    <UnitPrice price={product.sell_price} unit={product.unit} />
                                </dd>
                                {canSeeCost && (
                                    <>
                                        <dt className="font-medium">Harga modal</dt>
                                        <dd>{product.cost_price === null ? '-' : rupiah(product.cost_price)}</dd>
                                        <dt className="font-medium">Ongkos kirim + bongkar</dt>
                                        <dd data-handling-cost>
                                            {product.include_handling_cost ? (
                                                <>
                                                    {rupiah(product.handling_cost)}
                                                    <span className="block text-xs text-muted-foreground">
                                                        {product.handling_cost_override === null
                                                            ? 'Ongkos umum'
                                                            : 'Ongkos khusus barang ini'}
                                                    </span>
                                                </>
                                            ) : (
                                                <span className="text-muted-foreground">Tidak dipakai</span>
                                            )}
                                        </dd>
                                        <dt className="font-medium">Harga modal + ongkos</dt>
                                        <dd data-cost-with-handling className="font-semibold">
                                            {product.cost_with_handling === null
                                                ? '-'
                                                : rupiah(product.cost_with_handling)}
                                        </dd>
                                    </>
                                )}
                            </dl>
                        </CardContent>
                        {canManage && product.status === 'needs_review' && (
                            <CardFooter>
                                <Button
                                    type="button"
                                    className="w-full"
                                    onClick={() =>
                                        router.post(
                                            `/products/${product.id}/mark-reviewed`,
                                            {},
                                            { preserveScroll: true },
                                        )
                                    }
                                >
                                    Tandai sudah diperiksa
                                </Button>
                            </CardFooter>
                        )}
                    </Card>

                    {canManage && (
                        <Card className="mb-3">
                            <CardHeader>
                                <CardTitle>
                                    <h2>Tambah harga baru</h2>
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {/* key: form kembali kosong setelah harga baru tersimpan. */}
                                <NewPriceForm key={prices.length} product={product} canSeeCost={canSeeCost} />
                            </CardContent>
                        </Card>
                    )}
                </div>
                <div>
                    <h2 className="mb-2 font-semibold">Riwayat harga</h2>
                    <div className="mb-3 rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Berlaku sejak</TableHead>
                                    <TableHead>Harga jual</TableHead>
                                    {canSeeCost && <TableHead>Harga modal</TableHead>}
                                    <TableHead>Catatan</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {prices.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={canSeeCost ? 4 : 3} className="text-muted-foreground">
                                            Belum ada harga.
                                        </TableCell>
                                    </TableRow>
                                )}
                                {prices.map((price) => (
                                    <TableRow key={price.id}>
                                        <TableCell>{price.effective_from}</TableCell>
                                        <TableCell>{rupiah(price.sell_price)}</TableCell>
                                        {canSeeCost && (
                                            <TableCell>
                                                {price.cost_price === null ? '-' : rupiah(price.cost_price)}
                                            </TableCell>
                                        )}
                                        <TableCell>{price.note || '-'}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>

                    {can('transactions.record') && (
                        <>
                            <h2 className="mb-2 font-semibold">Transaksi terakhir</h2>
                            {recentItems.length === 0 ? (
                                <p className="text-sm text-muted-foreground">Belum ada transaksi.</p>
                            ) : (
                                <ItemGroup className="gap-2">
                                    {recentItems.map((item) => (
                                        <Item key={item.id} asChild variant="outline" size="sm">
                                            <Link href={`/transactions/${item.transaction_id}`}>
                                                <ItemContent>
                                                    <ItemTitle>{item.number}</ItemTitle>
                                                    <ItemDescription>{item.date}</ItemDescription>
                                                </ItemContent>
                                                <ItemActions className="text-sm whitespace-nowrap">
                                                    {quantity(item.quantity)} {item.unit} × {rupiah(item.unit_price)}
                                                </ItemActions>
                                            </Link>
                                        </Item>
                                    ))}
                                </ItemGroup>
                            )}
                        </>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
