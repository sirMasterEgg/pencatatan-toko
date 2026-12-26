import { Head, useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { withDraft } from '@/components/chip-input';
import { ProductFormFields, type ProductFormData } from '@/components/product-form-fields';
import { useCan } from '@/hooks/use-can';
import { useUnsavedGuard } from '@/lib/back';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Field, FieldGroup } from '@/components/ui/field';
import { thousands } from '@/lib/format';
import type { Product } from '@/types';

// Ubah barang (tugas 04, React sejak tugas 46). Harga diubah lewat "Tambah harga baru" di halaman detail.
export default function ProductEdit({
    product,
    units,
    tagOptions,
}: {
    product: Product;
    units: string[];
    tagOptions: string[];
}) {
    const form = useForm<ProductFormData>({
        name: product.name,
        unit: product.unit,
        tags: product.tags,
        code: product.code ?? '',
        sell_price: '',
        cost_price: '',
        status: product.status === 'inactive' ? 'inactive' : 'active',
        include_handling_cost: product.include_handling_cost,
        handling_cost_override: thousands(product.handling_cost_override),
    });
    const canSeeCost = useCan()('products.cost');
    const [tagDraft, setTagDraft] = useState('');
    useUnsavedGuard(form.isDirty || tagDraft.trim() !== '');
    const showStatus = product.status !== 'needs_review';

    function submit(event: FormEvent) {
        event.preventDefault();
        form.transform((data) => ({
            name: data.name,
            unit: data.unit,
            tags: withDraft(data.tags, tagDraft),
            code: data.code,
            include_handling_cost: data.include_handling_cost,
            handling_cost_override: data.handling_cost_override,
            ...(showStatus ? { status: data.status } : {}),
        }));
        form.put(`/products/${product.id}`);
    }

    return (
        <AppLayout>
            <Head title="Ubah Barang" />
            <h1 className="mb-3 text-2xl font-semibold">Ubah barang</h1>
            {/* Tablet dan laptop (tugas 64): form tidak melebar melebihi 42rem. */}
            <Card className="md:max-w-2xl">
                <CardContent>
                    <form onSubmit={submit}>
                        <FieldGroup>
                            <ProductFormFields
                                data={form.data}
                                setData={form.setData}
                                errors={form.errors}
                                units={units}
                                tagOptions={tagOptions}
                                tagDraft={tagDraft}
                                setTagDraft={setTagDraft}
                                defaultHandlingCost={canSeeCost ? product.default_handling_cost : undefined}
                                mode="edit"
                                showStatus={showStatus}
                            />
                            <Field>
                                <Button type="submit" disabled={form.processing}>
                                    Simpan
                                </Button>
                            </Field>
                        </FieldGroup>
                    </form>
                </CardContent>
            </Card>
        </AppLayout>
    );
}
