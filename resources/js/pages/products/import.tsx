import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Field } from '@/components/field';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FieldGroup, Field as FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

// Impor barang dari CSV, langkah pertama: pilih file. Belum ada yang tersimpan sampai pratinjau disetujui.
export default function ProductImport({
    units,
    statuses,
    maxRows,
}: {
    units: string[];
    statuses: string[];
    maxRows: number;
}) {
    const form = useForm<{ file: File | null }>({ file: null });

    const columns = [
        ['Nama', 'Wajib.'],
        ['Satuan', `Wajib. Pilihan: ${units.join(', ')}.`],
        ['Kode', 'Tidak boleh sama dengan barang lain.'],
        ['Harga jual', 'Wajib untuk barang baru.'],
        ['Harga modal', 'Tanpa ongkos kirim + bongkar.'],
        ['Tag', 'Pisahkan dengan koma. Menggantikan semua tag barang itu.'],
        ['Status', `Pilihan: ${statuses.join(', ')}. Barang baru bawaannya Aktif.`],
        ['Tambahkan ongkos', 'Ya atau Tidak.'],
        ['Ongkos khusus', 'Ongkos kirim + bongkar khusus barang itu.'],
    ];

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post('/products/import/preview', { forceFormData: true });
    }

    return (
        <AppLayout>
            <Head title="Impor Barang" />
            <h1 className="mb-3 text-2xl font-semibold">Impor barang dari CSV</h1>
            <div className="grid gap-3 md:max-w-2xl">
                <Card>
                    <CardHeader>
                        <CardTitle>
                            <h2>Pilih file</h2>
                        </CardTitle>
                        <CardDescription>
                            Perubahan ditampilkan dulu untuk diperiksa sebelum disimpan. Paling banyak{' '}
                            {maxRows.toLocaleString('id-ID')} barang per file.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={submit}>
                            <FieldGroup>
                                <Field id="file" label="File CSV" error={form.errors.file}>
                                    <Input
                                        id="file"
                                        type="file"
                                        accept=".csv,.txt,text/csv,text/comma-separated-values,text/plain,application/vnd.ms-excel"
                                        onChange={(e) => form.setData('file', e.target.files?.[0] ?? null)}
                                        aria-invalid={!!form.errors.file}
                                    />
                                </Field>
                                <FieldRoot>
                                    <Button type="submit" disabled={form.data.file === null || form.processing}>
                                        Periksa file
                                    </Button>
                                </FieldRoot>
                            </FieldGroup>
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>
                            <h2>Isi file</h2>
                        </CardTitle>
                        <CardDescription>
                            Cara termudah: tekan &quot;Ekspor CSV&quot; di daftar barang, ubah isinya, lalu impor lagi.
                            Barang dengan nama dan satuan yang sama diperbarui, yang belum ada ditambahkan. Sel kosong
                            tidak mengubah data, dan barang yang tidak ada di file dibiarkan.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Kolom</TableHead>
                                    <TableHead>Keterangan</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {columns.map(([name, description]) => (
                                    <TableRow key={name}>
                                        <TableCell className="align-top">{name}</TableCell>
                                        <TableCell className="whitespace-normal">{description}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
