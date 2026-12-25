import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { StatusAlert } from '@/components/status-alert';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Item, ItemGroup } from '@/components/ui/item';
import { UnitBadge } from '@/components/unit-badge';

type Row = {
    line: number;
    type: 'create' | 'update' | 'error';
    name: string;
    unit: string;
    changes: { label: string; from: string; to: string }[];
    errors: string[];
};

type Props = {
    csv: string;
    ignored: string[];
    counts: { create: number; update: number; unchanged: number; error: number };
    rows: Row[];
};

const SECTIONS: { type: Row['type']; title: string }[] = [
    { type: 'error', title: 'Dilewati karena bermasalah' },
    { type: 'update', title: 'Diperbarui' },
    { type: 'create', title: 'Barang baru' },
];

// Impor barang dari CSV, langkah kedua: periksa perubahan. Isi file dikirim ulang saat disimpan,
// dan server menghitung ulang semuanya dari data terbaru.
export default function ProductImportPreview({ csv, ignored, counts, rows }: Props) {
    const [saving, setSaving] = useState(false);
    const total = counts.create + counts.update;

    function save() {
        router.post('/products/import', { csv }, { onStart: () => setSaving(true), onFinish: () => setSaving(false) });
    }

    return (
        <AppLayout>
            <Head title="Pratinjau impor barang" />
            <h1 className="mb-3 text-2xl font-semibold">Pratinjau impor barang</h1>

            <div className="mb-3 grid gap-2">
                <Alert>
                    <AlertTitle>{total === 0 ? 'Tidak ada yang perlu disimpan' : 'Belum ada yang disimpan'}</AlertTitle>
                    <AlertDescription>
                        {counts.create} barang baru, {counts.update} diperbarui, {counts.unchanged} tidak berubah,{' '}
                        {counts.error} dilewati.
                    </AlertDescription>
                </Alert>
                {ignored.length > 0 && (
                    <StatusAlert variant="warning">
                        <AlertTitle>Ada kolom yang tidak dikenal</AlertTitle>
                        <AlertDescription className="wrap-anywhere">
                            Kolom ini tidak ikut diimpor: {ignored.join(', ')}.
                        </AlertDescription>
                    </StatusAlert>
                )}
            </div>

            {SECTIONS.filter(({ type }) => counts[type] > 0).map(({ type, title }) => (
                <section key={type} className="mb-3" data-import-section={type}>
                    <h2 className="mb-2 font-semibold">
                        {title} <small className="font-normal">({counts[type]} barang)</small>
                    </h2>
                    <ItemGroup className="gap-2">
                        {rows
                            .filter((row) => row.type === type)
                            .map((row) => (
                                <Item key={row.line} variant="outline" size="sm" className="block">
                                    <div className="font-semibold wrap-anywhere">
                                        {row.unit && (
                                            <>
                                                <UnitBadge unit={row.unit} />{' '}
                                            </>
                                        )}
                                        {row.name || '(tanpa nama)'}{' '}
                                        <small className="font-normal text-muted-foreground">baris {row.line}</small>
                                    </div>
                                    {row.errors.map((error) => (
                                        <div key={error} className="text-sm wrap-anywhere text-destructive">
                                            {error}
                                        </div>
                                    ))}
                                    {row.changes.map((change) => (
                                        <div key={change.label} className="text-sm wrap-anywhere">
                                            {change.label}:{' '}
                                            {type === 'update' && (
                                                <span className="text-muted-foreground">
                                                    {change.from || 'kosong'} →{' '}
                                                </span>
                                            )}
                                            {change.to}
                                        </div>
                                    ))}
                                </Item>
                            ))}
                    </ItemGroup>
                </section>
            ))}

            <div className="grid grid-cols-1 gap-2 md:flex">
                {total > 0 && (
                    <Button type="button" onClick={save} disabled={saving}>
                        Simpan {total} barang
                    </Button>
                )}
                <Button asChild variant="outline">
                    <Link href="/products/import">Pilih file lain</Link>
                </Button>
            </div>
        </AppLayout>
    );
}
