import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Field } from '@/components/field';
import { RupiahInput } from '@/components/rupiah-input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FieldGroup, Field as FieldRoot } from '@/components/ui/field';
import { parseRupiah, rupiah, thousands } from '@/lib/format';

// Ongkos bongkar dan ongkos kendaraan per satuan barang, satu nilai untuk seluruh toko.
// Barang yang menyalakan "Tambahkan ongkos bongkar + kendaraan" menampilkan harga modal + ongkos ini.
export default function HandlingCosts({
    unloadingCost,
    vehicleCost,
    productCount,
}: {
    unloadingCost: number;
    vehicleCost: number;
    productCount: number;
}) {
    const form = useForm({ unloading_cost: thousands(unloadingCost), vehicle_cost: thousands(vehicleCost) });
    const total = (parseRupiah(form.data.unloading_cost) ?? 0) + (parseRupiah(form.data.vehicle_cost) ?? 0);

    function submit(event: FormEvent) {
        event.preventDefault();
        form.put('/products/handling-costs', { preserveScroll: true });
    }

    return (
        <AppLayout>
            <Head title="Ongkos Bongkar & Kendaraan" />
            <h1 className="mb-3 text-2xl font-semibold">Ongkos bongkar &amp; kendaraan</h1>
            <Card className="md:max-w-2xl">
                <CardHeader>
                    <CardTitle>
                        <h2>Ongkos per satuan barang</h2>
                    </CardTitle>
                    <CardDescription>
                        Dipakai {productCount} barang. Nyalakan atau matikan ongkos ini di form ubah barang.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={submit}>
                        <FieldGroup>
                            <Field id="unloading_cost" label="Ongkos bongkar" error={form.errors.unloading_cost}>
                                <RupiahInput
                                    id="unloading_cost"
                                    value={form.data.unloading_cost}
                                    onValueChange={(value) => form.setData('unloading_cost', value)}
                                    aria-invalid={!!form.errors.unloading_cost}
                                />
                            </Field>
                            <Field id="vehicle_cost" label="Ongkos kendaraan" error={form.errors.vehicle_cost}>
                                <RupiahInput
                                    id="vehicle_cost"
                                    value={form.data.vehicle_cost}
                                    onValueChange={(value) => form.setData('vehicle_cost', value)}
                                    aria-invalid={!!form.errors.vehicle_cost}
                                />
                            </Field>
                            <p className="text-sm">
                                Total ongkos: <strong data-handling-total>{rupiah(total)}</strong>
                            </p>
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
