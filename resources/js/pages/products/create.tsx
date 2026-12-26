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

const empty: ProductFormData = {
    name: '',
    unit: '',
    tags: [],
    code: '',
    sell_price: '',
    cost_price: '',
    status: 'active',
    include_handling_cost: false,
    handling_cost_override: '',
};

// Tambah barang (tugas 04 dan 11, React sejak tugas 46).
// "Simpan" kembali ke daftar barang, "Simpan dan tambah lagi" membuka form kosong lagi.
export default function ProductCreate({
    units,
    tagOptions,
    defaultHandlingCost,
}: {
    units: string[];
    tagOptions: string[];
    defaultHandlingCost: number;
}) {
    const form = useForm(empty);
    const canSeeCost = useCan()('products.cost');
    const [tagDraft, setTagDraft] = useState('');
    useUnsavedGuard(form.isDirty || tagDraft.trim() !== '');

    function save(afterSave: 'index' | 'add_another') {
        form.transform((data) => ({
            name: data.name,
            unit: data.unit,
            tags: withDraft(data.tags, tagDraft),
            code: data.code,
            sell_price: data.sell_price,
            cost_price: data.cost_price,
            include_handling_cost: data.include_handling_cost,
            handling_cost_override: data.handling_cost_override,
            after_save: afterSave,
        }));
        form.post('/products', {
            onSuccess: () => {
                form.reset();
                setTagDraft('');
            },
        });
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        save('index');
    }

    return (
        <AppLayout>
            <Head title="Tambah Barang" />
            <h1 className="mb-3 text-2xl font-semibold">Tambah barang</h1>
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
                                defaultHandlingCost={canSeeCost ? defaultHandlingCost : undefined}
                                showCost={canSeeCost}
                                mode="create"
                            />
                            <Field>
                                <Button type="submit" disabled={form.processing}>
                                    Simpan
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={form.processing}
                                    onClick={() => save('add_another')}
                                >
                                    Simpan dan tambah lagi
                                </Button>
                            </Field>
                        </FieldGroup>
                    </form>
                </CardContent>
            </Card>
        </AppLayout>
    );
}
