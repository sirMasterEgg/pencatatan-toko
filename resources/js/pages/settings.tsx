import { Head, router, useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { askConfirm } from '@/components/confirm-dialog';
import { Field } from '@/components/field';
import { HandlingCostCard, type HandlingCostSettings } from '@/components/handling-cost-card';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FieldGroup, FieldLabel, Field as FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from '@/components/ui/item';
import { Switch } from '@/components/ui/switch';
import { UnitBadge } from '@/components/unit-badge';
import { UnitColorPicker } from '@/components/unit-color-picker';
import { suggestColor } from '@/lib/unit-color';

type UnitRow = { id: number; name: string; allows_decimal: boolean; color: string | null; product_count: number };

// Halaman Pengaturan: ongkos kirim + bongkar umum, dan daftar satuan yang bisa dipilih di form barang, form transaksi, filter, dan impor CSV.
export default function Settings({ units, handlingCost }: { units: UnitRow[]; handlingCost: HandlingCostSettings }) {
    const form = useForm({ name: '', allows_decimal: false });
    // Warna satuan baru: undefined berarti belum dipilih, jadi dipakai rekomendasi pertama yang belum dipakai.
    const [pickedColor, setPickedColor] = useState<string | null | undefined>(undefined);
    const newColor = pickedColor === undefined ? suggestColor(units.map((unit) => unit.color)) : pickedColor;
    // Satu perubahan dalam satu waktu, agar ketukan ganda tidak mengirim dua permintaan.
    const [busy, setBusy] = useState(false);
    const options = {
        preserveScroll: true,
        onStart: () => setBusy(true),
        onFinish: () => setBusy(false),
    };

    function add(event: FormEvent) {
        event.preventDefault();
        form.transform((data) => ({ ...data, color: newColor }));
        form.post('/settings/units', {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                setPickedColor(undefined);
            },
        });
    }

    async function remove(unit: UnitRow) {
        if (!(await askConfirm(`Hapus satuan ${unit.name}?`))) return;
        router.delete(`/settings/units/${unit.id}`, options);
    }

    return (
        <AppLayout>
            <Head title="Pengaturan" />
            <h1 className="mb-3 text-2xl font-semibold">Pengaturan</h1>
            <div className="flex flex-col gap-3">
                <HandlingCostCard settings={handlingCost} />
                <Card className="md:max-w-2xl">
                    <CardHeader>
                        <CardTitle>
                            <h2>Satuan</h2>
                        </CardTitle>
                        <CardDescription>
                            Pilihan satuan untuk barang. Satuan yang masih dipakai barang tidak bisa dihapus.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-6">
                        <ItemGroup className="gap-2">
                            {units.map((unit) => (
                                <Item key={unit.id} variant="outline" size="sm" data-unit-row={unit.name}>
                                    <ItemContent className="min-w-0 basis-24">
                                        <ItemTitle>
                                            <UnitBadge unit={unit.name} />
                                        </ItemTitle>
                                        <ItemDescription>
                                            {unit.product_count > 0
                                                ? `Dipakai ${unit.product_count} barang`
                                                : 'Belum dipakai'}
                                        </ItemDescription>
                                    </ItemContent>
                                    <UnitColorPicker
                                        unit={unit.name}
                                        label={`Warna satuan ${unit.name}`}
                                        value={unit.color}
                                        usedBy={units.filter((other) => other.id !== unit.id)}
                                        disabled={busy}
                                        onSave={(color) => router.put(`/settings/units/${unit.id}`, { color }, options)}
                                    />
                                    <ItemActions className="ml-auto">
                                        <FieldLabel htmlFor={`decimal-${unit.id}`} className="font-normal">
                                            Desimal
                                        </FieldLabel>
                                        <Switch
                                            id={`decimal-${unit.id}`}
                                            aria-label={`Jumlah ${unit.name} boleh desimal`}
                                            checked={unit.allows_decimal}
                                            disabled={busy}
                                            onCheckedChange={(checked) =>
                                                router.put(
                                                    `/settings/units/${unit.id}`,
                                                    { allows_decimal: checked },
                                                    options,
                                                )
                                            }
                                        />
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            aria-label={`Hapus satuan ${unit.name}`}
                                            disabled={busy || unit.product_count > 0 || units.length === 1}
                                            onClick={() => remove(unit)}
                                        >
                                            Hapus
                                        </Button>
                                    </ItemActions>
                                </Item>
                            ))}
                        </ItemGroup>
                        <form onSubmit={add}>
                            <FieldGroup>
                                <Field id="unit-name" label="Satuan baru" error={form.errors.name}>
                                    <Input
                                        id="unit-name"
                                        value={form.data.name}
                                        maxLength={20}
                                        autoComplete="off"
                                        autoCapitalize="none"
                                        placeholder="contoh: botol"
                                        onChange={(event) => form.setData('name', event.target.value)}
                                        aria-invalid={!!form.errors.name}
                                    />
                                </Field>
                                <div className="flex items-center gap-3">
                                    <UnitColorPicker
                                        unit={form.data.name.trim() || 'contoh'}
                                        label="Warna satuan baru"
                                        value={newColor}
                                        usedBy={units}
                                        saveLabel="Pakai warna ini"
                                        onSave={setPickedColor}
                                    />
                                    <UnitBadge unit={form.data.name.trim() || 'contoh'} color={newColor} />
                                </div>
                                <FieldRoot orientation="horizontal">
                                    <Switch
                                        id="unit-decimal"
                                        checked={form.data.allows_decimal}
                                        onCheckedChange={(checked) => form.setData('allows_decimal', checked)}
                                    />
                                    <FieldLabel htmlFor="unit-decimal">Jumlah boleh desimal (contoh 0,5)</FieldLabel>
                                </FieldRoot>
                                <FieldRoot>
                                    <Button type="submit" disabled={form.processing}>
                                        Tambah satuan
                                    </Button>
                                </FieldRoot>
                            </FieldGroup>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
