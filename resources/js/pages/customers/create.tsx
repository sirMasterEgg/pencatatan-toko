import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { CustomerFormFields, type CustomerFormData } from '@/components/customer-form-fields';
import { useUnsavedGuard } from '@/lib/back';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Field, FieldGroup } from '@/components/ui/field';
import type { Option } from '@/types';

const empty: CustomerFormData = { name: '', phone: '', address: '', sale_type: 'retail', note: '' };

// Tambah pelanggan (tugas 05 dan 11, React sejak tugas 48).
export default function CustomerCreate({ saleTypes }: { saleTypes: Option[] }) {
    const form = useForm(empty);
    useUnsavedGuard(form.isDirty);

    function save(afterSave: 'index' | 'add_another') {
        form.transform((data) => ({ ...data, after_save: afterSave }));
        form.post('/customers', { onSuccess: () => form.reset() });
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        save('index');
    }

    return (
        <AppLayout>
            <Head title="Tambah Pelanggan" />
            <h1 className="mb-3 text-2xl font-semibold">Tambah pelanggan</h1>
            {/* Tablet dan laptop (tugas 64): form tidak melebar melebihi 42rem. */}
            <Card className="md:max-w-2xl">
                <CardContent>
                    <form onSubmit={submit}>
                        <FieldGroup>
                            <CustomerFormFields
                                data={form.data}
                                setData={form.setData}
                                errors={form.errors}
                                saleTypes={saleTypes}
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
