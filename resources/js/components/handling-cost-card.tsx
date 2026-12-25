import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Field } from '@/components/field';
import { RupiahInput } from '@/components/rupiah-input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FieldGroup, Field as FieldRoot } from '@/components/ui/field';
import { thousands } from '@/lib/format';

export type HandlingCostSettings = { amount: number; product_count: number; override_count: number };

// Ongkos kirim + bongkar umum per satuan barang di halaman Pengaturan, satu nilai untuk seluruh toko.
// Dipakai barang yang menyalakan "Tambahkan ongkos kirim + bongkar" dan tidak punya ongkos khusus.
export function HandlingCostCard({ settings }: { settings: HandlingCostSettings }) {
    const form = useForm({ amount: thousands(settings.amount) });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.put('/settings/handling-costs', { preserveScroll: true });
    }

    return (
        <Card className="md:max-w-2xl">
            <CardHeader>
                <CardTitle>
                    <h2>Ongkos kirim &amp; bongkar</h2>
                </CardTitle>
                <CardDescription>
                    Ongkos umum per satuan barang. Dinyalakan di {settings.product_count} barang,{' '}
                    {settings.override_count} di antaranya memakai ongkos khusus. Atur per barang di form ubah barang.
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
    );
}
