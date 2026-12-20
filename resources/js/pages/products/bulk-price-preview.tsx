import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { rupiah } from '@/lib/format';

type Row = {
    product_id: number;
    name: string;
    unit: string;
    old_sell: number;
    new_sell: number;
    old_cost: number | null;
    new_cost: number | null;
    customer_price_count: number;
};

type Input = {
    product_ids: number[];
    direction: string;
    sell_amount: string;
    cost_amount: string;
    effective_from: string;
    include_customer_prices: boolean;
};

const change = (amount: number) => `${amount >= 0 ? 'naik' : 'turun'} ${rupiah(Math.abs(amount))}`;

// Pratinjau ubah harga massal (tugas 19, React sejak tugas 47). Belum ada yang tersimpan sampai tombol Simpan ditekan.
// Harga jual boleh tidak diubah (tugas 76).
export default function BulkPricePreview({
    rows,
    input,
    sellChange,
    costChange,
    effectiveFrom,
}: {
    rows: Row[];
    input: Input;
    sellChange: number | null;
    costChange: number | null;
    effectiveFrom: string;
}) {
    const [saving, setSaving] = useState(false);

    function save() {
        router.post('/products/bulk-price', input, {
            onStart: () => setSaving(true),
            onFinish: () => setSaving(false),
        });
    }

    return (
        <AppLayout>
            <Head title="Pratinjau perubahan harga" />
            <h1 className="mb-3 text-2xl font-semibold">Pratinjau perubahan harga</h1>

            <Alert className="mb-3">
                {sellChange === null ? 'Harga jual tetap.' : `Harga jual ${change(sellChange)}.`}{' '}
                {costChange === null ? 'Harga modal tetap.' : `Harga modal ${change(costChange)}.`} Berlaku mulai{' '}
                {effectiveFrom}.
            </Alert>

            <ul className="mb-3 divide-y rounded-xl border bg-card">
                {rows.map((row) => (
                    <li key={row.product_id} className="p-3">
                        <div className="font-semibold">
                            {row.name} <small className="font-normal text-muted-foreground">({row.unit})</small>
                        </div>
                        <div>
                            Harga jual: {rupiah(row.old_sell)} → <strong>{rupiah(row.new_sell)}</strong>
                        </div>
                        {row.old_cost !== null && (
                            <div className="text-sm text-muted-foreground">
                                Harga modal: {rupiah(row.old_cost)} → {rupiah(row.new_cost)}
                            </div>
                        )}
                        {row.customer_price_count > 0 && (
                            <div className="text-sm text-muted-foreground">
                                Harga pelanggan ikut berubah: {row.customer_price_count} pelanggan
                            </div>
                        )}
                    </li>
                ))}
            </ul>

            <div className="grid gap-2">
                <Button type="button" onClick={save} disabled={saving}>
                    Simpan perubahan harga ({rows.length} barang)
                </Button>
                <Button asChild variant="outline">
                    <Link href="/products/bulk-price">Batal</Link>
                </Button>
            </div>
        </AppLayout>
    );
}
