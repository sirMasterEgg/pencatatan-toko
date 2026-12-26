import { Head, Link, router, useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { CheckIcon, FileTextIcon, SkipForwardIcon } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { withDraft } from '@/components/chip-input';
import { HandlingCostFields, ProductFormFields, type ProductFormData } from '@/components/product-form-fields';
import { StatusBadge } from '@/components/status-badge';
import { useUnsavedGuard } from '@/lib/back';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { Field } from '@/components/field';
import { RupiahInput } from '@/components/rupiah-input';
import { FieldGroup } from '@/components/ui/field';
import { parseRupiah, rupiah } from '@/lib/format';
import type { Product } from '@/types';
import { UnitName, UnitPrice } from '@/components/unit-badge';

/** Hasil App\Support\Props::productCompletion(). */
type CompletionProduct = {
    product: Product;
    missing: string[];
    used_in_transactions: boolean;
    is_draft: boolean;
    was_skipped: boolean;
    form: {
        name: string;
        unit: string;
        code: string;
        tags: string[];
        cost_price: string;
        include_handling_cost: boolean;
        handling_cost_override: string;
    };
};

type Counts = { remaining: number; drafts: number; skipped: number };

// Halaman sementara "Lengkapi data barang": satu barang yang datanya belum lengkap disodorkan per layar.
// Lewati = pindah ke paling belakang. Simpan draf = isian disimpan tanpa mengubah barang, muncul lagi nanti.
// Simpan = isian dipakai, barang "Perlu dirapikan" menjadi aktif. Setelah tiap tombol, barang berikutnya muncul.
export default function ProductComplete({
    product,
    counts,
    units,
    tagOptions,
}: {
    product: CompletionProduct | null;
    counts: Counts;
    units: string[];
    tagOptions: string[];
}) {
    return (
        <AppLayout>
            <Head title="Lengkapi Data Barang" />
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                <div className="min-w-0">
                    <h1 className="text-2xl font-semibold">Lengkapi data barang</h1>
                    <p className="text-sm text-muted-foreground" data-counts>
                        Sisa {counts.remaining} barang · {counts.drafts} draf · {counts.skipped} dilewati
                    </p>
                </div>
                <Button asChild variant="outline" size="sm">
                    <Link href="/products/complete/drafts">Lihat draf ({counts.drafts})</Link>
                </Button>
            </div>

            {product === null ? (
                <Empty className="border md:max-w-2xl">
                    <EmptyHeader>
                        <EmptyTitle>Semua barang sudah lengkap.</EmptyTitle>
                        <EmptyDescription>Tidak ada barang yang perlu dirapikan atau belum punya tag.</EmptyDescription>
                    </EmptyHeader>
                    <EmptyContent>
                        <Button asChild variant="outline">
                            <Link href="/products">Kembali ke daftar barang</Link>
                        </Button>
                    </EmptyContent>
                </Empty>
            ) : (
                // key: setiap barang baru mendapat form baru dan animasi masuk.
                <CompletionCard key={product.product.id} item={product} units={units} tagOptions={tagOptions} />
            )}
        </AppLayout>
    );
}

function CompletionCard({
    item,
    units,
    tagOptions,
}: {
    item: CompletionProduct;
    units: string[];
    tagOptions: string[];
}) {
    const { product } = item;
    const form = useForm<ProductFormData>({
        name: item.form.name,
        unit: item.form.unit,
        tags: item.form.tags,
        code: item.form.code,
        sell_price: '',
        cost_price: item.form.cost_price,
        status: '',
        include_handling_cost: item.form.include_handling_cost,
        handling_cost_override: item.form.handling_cost_override,
    });
    const [tagDraft, setTagDraft] = useState('');
    useUnsavedGuard(form.isDirty || tagDraft.trim() !== '');
    const [skipping, setSkipping] = useState(false);
    const busy = form.processing || skipping;
    const errors: Partial<Record<string, string>> = form.errors;
    const handlingTotal = parseRupiah(form.data.handling_cost_override) ?? product.default_handling_cost;
    const typedCost = parseRupiah(form.data.cost_price);
    const handlingHint =
        `Ongkos ${rupiah(handlingTotal)} per ${form.data.unit || product.unit}.` +
        (form.data.include_handling_cost && typedCost !== null
            ? ` Harga modal + ongkos: ${rupiah(typedCost + handlingTotal)}.`
            : '');

    function payload(data: ProductFormData) {
        return {
            name: data.name,
            unit: data.unit,
            code: data.code,
            tags: withDraft(data.tags, tagDraft),
            cost_price: data.cost_price,
            include_handling_cost: data.include_handling_cost,
            handling_cost_override: data.handling_cost_override,
        };
    }

    function save(event: FormEvent) {
        event.preventDefault();
        form.transform(payload);
        form.put(`/products/complete/${product.id}`, { preserveScroll: false });
    }

    function saveDraft() {
        form.transform(payload);
        form.put(`/products/complete/${product.id}/draft`, { preserveScroll: false });
    }

    function skip() {
        router.post(
            `/products/complete/${product.id}/skip`,
            {},
            { onStart: () => setSkipping(true), onFinish: () => setSkipping(false) },
        );
    }

    return (
        <Card
            className="animate-in duration-300 fade-in-0 slide-in-from-right-8 md:max-w-2xl"
            data-product-id={product.id}
        >
            <CardHeader>
                <CardTitle>
                    <h2 className="flex items-center gap-2 text-lg">
                        <UnitName unit={product.unit}>{product.name}</UnitName>
                    </h2>
                </CardTitle>
                <CardDescription className="flex flex-col gap-2">
                    <span>
                        Harga jual <UnitPrice price={product.sell_price} unit={product.unit} />
                        {product.code ? ` · Kode ${product.code}` : ''}
                    </span>
                    <span className="flex flex-wrap gap-1">
                        {item.missing.map((reason) => (
                            <StatusBadge key={reason} variant="warning">
                                {reason}
                            </StatusBadge>
                        ))}
                        {item.is_draft && <StatusBadge variant="secondary">Draf</StatusBadge>}
                        {!item.is_draft && item.was_skipped && (
                            <StatusBadge variant="outline">Pernah dilewati</StatusBadge>
                        )}
                    </span>
                </CardDescription>
            </CardHeader>
            <form onSubmit={save} className="contents">
                <CardContent>
                    <FieldGroup>
                        <ProductFormFields
                            data={form.data}
                            setData={form.setData}
                            errors={errors}
                            units={units}
                            tagOptions={tagOptions}
                            tagDraft={tagDraft}
                            setTagDraft={setTagDraft}
                            mode="edit"
                        />
                        <Field
                            id="cost_price"
                            label="Harga modal"
                            error={errors.cost_price}
                            hint="Jika diubah, riwayat harga bertambah dengan harga jual yang sama."
                        >
                            <RupiahInput
                                id="cost_price"
                                value={form.data.cost_price}
                                onValueChange={(value) => form.setData('cost_price', value)}
                                aria-invalid={!!errors.cost_price}
                            />
                        </Field>
                        <HandlingCostFields
                            data={form.data}
                            setData={form.setData}
                            error={errors.handling_cost_override}
                            defaultHandlingCost={product.default_handling_cost}
                            description={handlingHint}
                        />
                    </FieldGroup>
                    {item.used_in_transactions && (
                        <p className="mt-3 text-sm text-muted-foreground">
                            Barang ini sudah dipakai di transaksi, jadi satuannya tidak bisa diubah.
                        </p>
                    )}
                </CardContent>
                {/* HP: Simpan selebar kartu di atas, Lewati dan Draf berdampingan. Tablet ke atas: satu baris. */}
                <CardFooter className="grid grid-cols-2 gap-2 md:grid-cols-3">
                    <Button type="submit" disabled={busy} className="col-span-2 md:order-last md:col-span-1">
                        <CheckIcon />
                        Simpan
                    </Button>
                    <Button type="button" variant="outline" onClick={skip} disabled={busy}>
                        <SkipForwardIcon />
                        Lewati
                    </Button>
                    <Button type="button" variant="secondary" onClick={saveDraft} disabled={busy}>
                        <FileTextIcon />
                        Simpan draf
                    </Button>
                </CardFooter>
            </form>
        </Card>
    );
}
