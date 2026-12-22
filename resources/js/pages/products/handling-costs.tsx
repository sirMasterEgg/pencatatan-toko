import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Field } from '@/components/field';
import { RupiahInput } from '@/components/rupiah-input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FieldGroup, Field as FieldRoot } from '@/components/ui/field';
import { thousands } from '@/lib/format';

// Ongkos kirim + bongkar umum per satuan barang, satu nilai untuk seluruh toko.
// Dipakai barang yang menyalakan "Tambahkan ongkos kirim + bongkar" dan tidak punya ongkos khusus.
export default function HandlingCosts({
    amount,
    productCount,
    overrideCount,
}: {
    amount: number;
    productCount: number;
    overrideCount: number;
}) {
    const form = useForm({ amount: thousands(amount) });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.put('/products/handling-costs', { preserveScroll: true });
    }

    return (
        <AppLayout>
            <Head title="Ongkos Kirim & Bongkar" />
            <h1 className="mb-3 text-2xl font-semibold">Ongkos kirim &amp; bongkar</h1>
            <Card className="md:max-w-2xl">
                <CardHeader>
                    <CardTitle>
                        <h2>Ongkos umum per satuan barang</h2>
                    </CardTitle>
                    <CardDescription>
                        Dinyalakan di {productCount} barang, {overrideCount} di antaranya memakai ongkos khusus. Atur
                        per barang di form ubah barang.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={submit}>
                        <FieldGroup>
                            <Field id="amount" label="Ongkos kirim + bongkar" error={form.errors.amount}>
                                <RupiahInput
                                    id="amount"
                                    value={form.data.amount}
                                    onValueChange={(value) => form.setData('amount', value)}
                                    aria-invalid={!!form.errors.amount}
                                />
                            </Field>
                            <FieldRoot>
                                <Button type="submit" disabled={form.processing}>
                                    Simpan
                                </Button>
                            </FieldRoot>
                        </FieldGroup>
                    </form>
                </CardContent>
            </Card>
        </AppLayout>
    );
}
