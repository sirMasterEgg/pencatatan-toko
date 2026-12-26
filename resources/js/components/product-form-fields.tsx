import { ChipInput } from '@/components/chip-input';
import { Field } from '@/components/field';
import { RupiahInput } from '@/components/rupiah-input';
import { FieldContent, FieldDescription, FieldLabel, Field as FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { rupiah } from '@/lib/format';
import { Combobox } from '@/components/combobox';

export type ProductFormData = {
    name: string;
    unit: string;
    tags: string[];
    code: string;
    sell_price: string;
    cost_price: string;
    status: string;
    include_handling_cost: boolean;
    handling_cost_override: string;
};

// Isian form tambah dan ubah barang (padanan products/_form.blade.php, React sejak tugas 46).
// Harga jual dan harga modal hanya tampil saat menambah. Status hanya saat mengubah barang yang bukan "Perlu dirapikan".
export function ProductFormFields({
    data,
    setData,
    errors,
    units,
    tagOptions,
    tagDraft,
    setTagDraft,
    mode,
    showStatus = false,
    showCost = true,
    defaultHandlingCost,
}: {
    data: ProductFormData;
    setData: <K extends keyof ProductFormData>(key: K, value: ProductFormData[K]) => void;
    errors: Partial<Record<string, string>>;
    units: string[];
    tagOptions: string[];
    tagDraft: string;
    setTagDraft: (draft: string) => void;
    mode: 'create' | 'edit';
    showStatus?: boolean;
    /** false: tanpa hak akses "Lihat harga modal". */
    showCost?: boolean;
    /** Ongkos umum toko. Jika tidak diisi, pilihan ongkos tidak ditampilkan. */
    defaultHandlingCost?: number;
}) {
    const tagError = errors.tags ?? Object.entries(errors).find(([key]) => key.startsWith('tags.'))?.[1];

    return (
        <>
            <Field id="name" label="Nama" error={errors.name}>
                <Input
                    id="name"
                    className="uppercase"
                    autoCapitalize="characters"
                    value={data.name}
                    onChange={(e) => setData('name', e.target.value)}
                    aria-invalid={!!errors.name}
                    required
                />
            </Field>
            <Field id="unit" label="Satuan" error={errors.unit}>
                <Combobox
                    id="unit"
                    aria-invalid={!!errors.unit}
                    value={data.unit}
                    options={[
                        { value: '', label: 'Pilih satuan' },
                        ...units.map((unit) => ({ value: unit, label: unit })),
                    ]}
                    onChange={(value) => setData('unit', value)}
                />
            </Field>
            <Field
                id="tag-input"
                label="Tag"
                error={tagError}
                hint="Bisa lebih dari satu. Ketik lalu pilih saran, atau tekan Enter untuk menambah tag baru."
            >
                <ChipInput
                    id="tag-input"
                    tags={data.tags}
                    onTagsChange={(tags) => setData('tags', tags)}
                    draft={tagDraft}
                    onDraftChange={setTagDraft}
                    options={tagOptions}
                    invalid={!!tagError}
                />
            </Field>
            <Field id="code" label="Kode" error={errors.code}>
                <Input
                    id="code"
                    value={data.code}
                    onChange={(e) => setData('code', e.target.value)}
                    aria-invalid={!!errors.code}
                />
            </Field>
            {mode === 'create' && (
                <>
                    <Field id="sell_price" label="Harga jual" error={errors.sell_price}>
                        <RupiahInput
                            id="sell_price"
                            value={data.sell_price}
                            onValueChange={(value) => setData('sell_price', value)}
                            aria-invalid={!!errors.sell_price}
                            required
                        />
                    </Field>
                    {showCost && (
                        <Field id="cost_price" label="Harga modal" error={errors.cost_price}>
                            <RupiahInput
                                id="cost_price"
                                value={data.cost_price}
                                onValueChange={(value) => setData('cost_price', value)}
                                aria-invalid={!!errors.cost_price}
                            />
                        </Field>
                    )}
                </>
            )}
            {defaultHandlingCost !== undefined && (
                <HandlingCostFields
                    data={data}
                    setData={setData}
                    error={errors.handling_cost_override}
                    defaultHandlingCost={defaultHandlingCost}
                />
            )}
            {showStatus && (
                <Field id="status" label="Status" error={errors.status}>
                    <Combobox
                        id="status"
                        value={data.status}
                        options={[
                            { value: 'active', label: 'Aktif' },
                            { value: 'inactive', label: 'Nonaktif' },
                        ]}
                        onChange={(value) => setData('status', value)}
                    />
                </Field>
            )}
        </>
    );
}

// Sakelar "Tambahkan ongkos kirim + bongkar" ke harga modal, dan ongkos khusus barang ini jika berbeda dari ongkos umum.
// Dipakai form barang dan halaman Lengkapi data.
export function HandlingCostFields({
    data,
    setData,
    error,
    defaultHandlingCost,
    description = 'Harga modal ditambah ongkos ini, jadi harga modal tidak perlu ditambah ongkir lagi.',
}: {
    data: Pick<ProductFormData, 'include_handling_cost' | 'handling_cost_override'>;
    setData: <K extends 'include_handling_cost' | 'handling_cost_override'>(key: K, value: ProductFormData[K]) => void;
    error?: string;
    defaultHandlingCost: number;
    description?: string;
}) {
    return (
        <>
            <FieldRoot orientation="horizontal">
                <Switch
                    id="include_handling_cost"
                    checked={data.include_handling_cost}
                    onCheckedChange={(checked) => setData('include_handling_cost', checked)}
                />
                <FieldContent>
                    <FieldLabel htmlFor="include_handling_cost">Tambahkan ongkos kirim + bongkar</FieldLabel>
                    <FieldDescription>{description}</FieldDescription>
                </FieldContent>
            </FieldRoot>
            {(data.include_handling_cost || error) && (
                <Field
                    id="handling_cost_override"
                    label="Ongkos khusus barang ini"
                    error={error}
                    hint={`Kosongkan untuk memakai ongkos umum ${rupiah(defaultHandlingCost)}.`}
                >
                    <RupiahInput
                        id="handling_cost_override"
                        value={data.handling_cost_override}
                        onValueChange={(value) => setData('handling_cost_override', value)}
                        aria-invalid={!!error}
                    />
                </Field>
            )}
        </>
    );
}
