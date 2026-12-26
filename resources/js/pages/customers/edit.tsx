import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { CustomerFormFields, type CustomerFormData } from '@/components/customer-form-fields';
import { useUnsavedGuard } from '@/lib/back';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Field, FieldGroup } from '@/components/ui/field';
import type { Customer, Option } from '@/types';

// Ubah pelanggan (tugas 05, React sejak tugas 48).
export default function CustomerEdit({ customer, saleTypes }: { customer: Customer; saleTypes: Option[] }) {
    const form = useForm<CustomerFormData>({
        name: customer.name,
        phone: customer.phone ?? '',
        address: customer.address ?? '',
        sale_type: customer.sale_type,
        note: customer.note ?? '',
    });
    useUnsavedGuard(form.isDirty);

    function submit(event: FormEvent) {
        event.preventDefault();
        form.put(`/customers/${customer.id}`);
    }

    return (
        <AppLayout>
            <Head title="Ubah Pelanggan" />
            <h1 className="mb-3 text-2xl font-semibold">Ubah pelanggan</h1>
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
                            </Field>
                        </FieldGroup>
                    </form>
                </CardContent>
            </Card>
        </AppLayout>
    );
}
