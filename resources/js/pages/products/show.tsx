import { Head, Link, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Field } from '@/components/field';
import { ProductStatusBadge } from '@/components/product-status-badge';
import { RupiahInput } from '@/components/rupiah-input';
import { TagList } from '@/components/tag-list';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { quantity, rupiah, thousands } from '@/lib/format';
import type { Product } from '@/types';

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

function NewPriceForm({ product }: { product: Product }) {
    const form = useForm({ sell_price: '', cost_price: thousands(product.cost_price), note: '' });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post(`/products/${product.id}/prices`, { preserveScroll: true });
    }

    return (
        <form onSubmit={submit} className="grid gap-3">
            <Field id="sell_price" label="Harga jual" error={form.errors.sell_price}>
                <RupiahInput
                    id="sell_price"
                    value={form.data.sell_price}
                    onValueChange={(value) => form.setData('sell_price', value)}
                    aria-invalid={!!form.errors.sell_price}
                    required
                />
            </Field>
            <Field id="cost_price" label="Harga modal" error={form.errors.cost_price}>
                <RupiahInput
                    id="cost_price"
                    value={form.data.cost_price}
                    onValueChange={(value) => form.setData('cost_price', value)}
                />
            </Field>
            <Field id="note" label="Catatan" error={form.errors.note}>
                <Input id="note" value={form.data.note} onChange={(e) => form.setData('note', e.target.value)} />
            </Field>
            <Button type="submit" disabled={form.processing}>
                Simpan harga
            </Button>
        </form>
    );
}

// Detail barang (tugas 04, React sejak tugas 46).
export default function ProductShow({
    product,
    prices,
    recentItems,
}: {
    product: Product;
    prices: Price[];
    recentItems: Sale[];
}) {
    return (
        <AppLayout>
            <Head title={product.name} />
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <div>
                    <h1 className="mb-1 text-2xl font-semibold break-words">{product.name}</h1>
                    <ProductStatusBadge status={product.status} label={product.status_label} />
                </div>
                <Button asChild variant="outline" size="sm">
                    <Link href={`/products/${product.id}/edit`}>Ubah</Link>
                </Button>
            </div>

            {/* Laptop (tugas 64): data barang dan tambah harga di kiri; riwayat harga dan transaksi di kanan. */}
            <div className="xl:grid xl:grid-cols-2 xl:items-start xl:gap-x-6">
                <div>
                    <Card className="mb-3">
                        <CardContent>
                            <dl className="grid grid-cols-[2fr_3fr] gap-y-2">
                                <dt className="font-medium">Satuan</dt>
                                <dd>{product.unit}</dd>
                                <dt className="font-medium">Tag</dt>
                                <dd>{product.tags.length === 0 ? '-' : <TagList tags={product.tags} />}</dd>
                                <dt className="font-medium">Kode</dt>
                                <dd>{product.code || '-'}</dd>
                                <dt className="font-medium">Harga jual saat ini</dt>
                                <dd>{product.sell_price === null ? '-' : rupiah(product.sell_price)}</dd>
                            </dl>
                            {product.status === 'needs_review' && (
                                <Button
                                    type="button"
                                    className="mt-3 w-full bg-warning text-black hover:bg-warning/90"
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
                            )}
                        </CardContent>
                    </Card>

                    <Card className="mb-3">
                        <CardContent>
                            <h2 className="mb-2 font-semibold">Tambah harga baru</h2>
                            {/* key: form kembali kosong setelah harga baru tersimpan. */}
                            <NewPriceForm key={prices.length} product={product} />
                        </CardContent>
                    </Card>
                </div>
                <div>
                    <h2 className="mb-2 font-semibold">Riwayat harga</h2>
                    <div className="mb-3 overflow-x-auto rounded-xl border bg-card">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b text-left">
                                    <th className="p-2">Berlaku sejak</th>
                                    <th className="p-2">Harga jual</th>
                                    <th className="p-2">Harga modal</th>
                                    <th className="p-2">Catatan</th>
                                </tr>
                            </thead>
                            <tbody>
                                {prices.length === 0 && (
                                    <tr>
                                        <td colSpan={4} className="p-2 text-muted-foreground">
                                            Belum ada harga.
                                        </td>
                                    </tr>
                                )}
                                {prices.map((price) => (
                                    <tr key={price.id} className="border-b last:border-0">
                                        <td className="p-2">{price.effective_from}</td>
                                        <td className="p-2">{rupiah(price.sell_price)}</td>
                                        <td className="p-2">
                                            {price.cost_price === null ? '-' : rupiah(price.cost_price)}
                                        </td>
                                        <td className="p-2">{price.note || '-'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <h2 className="mb-2 font-semibold">Transaksi terakhir</h2>
                    {recentItems.length === 0 ? (
                        <p className="text-muted-foreground">Belum ada transaksi.</p>
                    ) : (
                        <div className="overflow-x-auto rounded-xl border bg-card">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b text-left">
                                        <th className="p-2">Tanggal</th>
                                        <th className="p-2">Nomor</th>
                                        <th className="p-2">Jumlah</th>
                                        <th className="p-2">Harga satuan</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recentItems.map((item) => (
                                        <tr key={item.id} className="border-b last:border-0">
                                            <td className="p-2">{item.date}</td>
                                            <td className="p-2">
                                                <Link
                                                    href={`/transactions/${item.transaction_id}`}
                                                    className="underline"
                                                >
                                                    {item.number}
                                                </Link>
                                            </td>
                                            <td className="p-2">
                                                {quantity(item.quantity)} {item.unit}
                                            </td>
                                            <td className="p-2">{rupiah(item.unit_price)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
