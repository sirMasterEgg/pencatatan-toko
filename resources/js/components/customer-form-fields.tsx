import { Field } from '@/components/field';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import type { Option } from '@/types';

export type CustomerFormData = {
    name: string;
    phone: string;
    address: string;
    sale_type: string;
    note: string;
};

// Isian form tambah dan ubah pelanggan (padanan customers/_form.blade.php, React sejak tugas 48).
export function CustomerFormFields({
    data,
    setData,
    errors,
    saleTypes,
}: {
    data: CustomerFormData;
    setData: <K extends keyof CustomerFormData>(key: K, value: CustomerFormData[K]) => void;
    errors: Partial<Record<string, string>>;
    saleTypes: Option[];
}) {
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
            <Field
                id="phone"
                label="Nomor HP"
                error={errors.phone}
                hint="Contoh: 0812-3456-7890. Disimpan dalam format 62812..."
            >
                <Input
                    id="phone"
                    type="tel"
                    inputMode="tel"
                    value={data.phone}
                    onChange={(e) => setData('phone', e.target.value)}
                    aria-invalid={!!errors.phone}
                />
            </Field>
            <Field id="address" label="Alamat" error={errors.address}>
                <Input
                    id="address"
                    className="uppercase"
                    autoCapitalize="characters"
                    value={data.address}
                    onChange={(e) => setData('address', e.target.value)}
                    aria-invalid={!!errors.address}
                />
            </Field>
            <Field
                id="sale_type"
                label="Jenis penjualan bawaan"
                error={errors.sale_type}
                hint="Otomatis dipilih di form transaksi saat pelanggan ini dipilih. Tetap bisa diganti per nota."
            >
                <NativeSelect
                    id="sale_type"
                    value={data.sale_type}
                    onChange={(e) => setData('sale_type', e.target.value)}
                >
                    {saleTypes.map((type) => (
                        <option key={type.value} value={type.value}>
                            {type.label}
                        </option>
                    ))}
                </NativeSelect>
            </Field>
            <Field id="note" label="Catatan" error={errors.note}>
                <Input
                    id="note"
                    value={data.note}
                    onChange={(e) => setData('note', e.target.value)}
                    aria-invalid={!!errors.note}
                />
            </Field>
        </>
    );
}
