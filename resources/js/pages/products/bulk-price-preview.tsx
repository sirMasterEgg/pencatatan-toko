import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Item, ItemGroup } from '@/components/ui/item';
import { rupiah } from '@/lib/format';

type Row = {
    group: number;
    product_id: number;
    name: string;
    unit: string;
    old_sell: number;
    new_sell: number;
    old_cost: number | null;
    new_cost: number | null;
    customer_price_count: number;
};

type Group = { number: number; sell_change: number | null; cost_change: number | null; count: number };

type Input = {
    groups: { product_ids: number[]; direction: string; sell_amount: string; cost_amount: string }[];
    effective_from: string;
    include_customer_prices: boolean;
};

const change = (amount: number) => `${amount >= 0 ? 'naik' : 'turun'} ${rupiah(Math.abs(amount))}`;

const summary = (group: Group) =>
    `${group.sell_change === null ? 'Harga jual tetap.' : `Harga jual ${change(group.sell_change)}.`} ` +
    `${group.cost_change === null ? 'Harga modal tetap.' : `Harga modal ${change(group.cost_change)}.`}`;

// Pratinjau ubah harga massal per kelompok (tugas 19, 76, 77; React sejak tugas 47).
// Belum ada yang tersimpan sampai tombol Simpan ditekan.
export default function BulkPricePreview({
    rows,
    groups,
    input,
    effectiveFrom,
}: {
    rows: Row[];
    groups: Group[];
    input: Input;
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
                <AlertDescription>Berlaku mulai {effectiveFrom}.</AlertDescription>
            </Alert>

            {groups.map((group) => (
                <section key={group.number} className="mb-3" data-preview-group={group.number}>
                    <h2 className="font-semibold">
                        Kelompok {group.number} <small className="font-normal">({group.count} barang)</small>
                    </h2>
                    <p className="mb-2 text-sm text-muted-foreground">{summary(group)}</p>
                    {group.count === 0 ? (
                        <p className="text-muted-foreground">Tidak ada harga yang berubah di kelompok ini.</p>
                    ) : (
                        <ItemGroup className="gap-2">
                            {rows
                                .filter((row) => row.group === group.number)
                                .map((row) => (
                                    <Item key={row.product_id} variant="outline" size="sm" className="block">
                                        <div className="font-semibold">
                                            {row.name}{' '}
                                            <small className="font-normal text-muted-foreground">({row.unit})</small>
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
                                    </Item>
                                ))}
                        </ItemGroup>
                    )}
                </section>
            ))}

            <div className="grid grid-cols-1 gap-2 md:flex">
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
