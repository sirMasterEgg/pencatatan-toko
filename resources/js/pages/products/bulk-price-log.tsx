import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { rupiah } from '@/lib/format';
import { groupChange, statusVariant, type BulkPriceLog } from '@/lib/bulk-price-log';

export type BulkPriceLogItem = {
    id: number;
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

// Detail log ubah harga massal: barang per kelompok, harga lama → baru (tugas 78).
export default function BulkPriceLogShow({ log, items }: { log: BulkPriceLog; items: BulkPriceLogItem[] }) {
    return (
        <AppLayout>
            <Head title={`Log ubah harga massal #${log.id}`} />
            <div className="mb-3 flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold">Log ubah harga massal #{log.id}</h1>
                <Badge variant={statusVariant(log.status)}>{log.status_label}</Badge>
            </div>

            <Card className="mb-3">
                <CardContent>
                    <dl className="grid grid-cols-[2fr_3fr] gap-y-2">
                        <dt className="font-medium">Disimpan</dt>
                        <dd>{log.created_at}</dd>
                        <dt className="font-medium">Berlaku mulai</dt>
                        <dd>{log.effective_from}</dd>
                        <dt className="font-medium">Harga pelanggan</dt>
                        <dd>{log.include_customer_prices ? 'Ikut diubah' : 'Tidak diubah'}</dd>
                        <dt className="font-medium">Jumlah barang</dt>
                        <dd>{log.product_count}</dd>
                    </dl>
                </CardContent>
            </Card>

            {log.groups.map((group) => (
                <section key={group.number} className="mb-3" data-log-group={group.number}>
                    <h2 className="font-semibold">
                        Kelompok {group.number} <small className="font-normal">({group.count} barang)</small>
                    </h2>
                    <p className="mb-2 text-sm text-muted-foreground">{groupChange(group)}</p>
                    <ul className="divide-y rounded-xl border bg-card">
                        {items
                            .filter((item) => item.group === group.number)
                            .map((item) => (
                                <li key={item.id} className="p-3" data-log-item>
                                    <Link href={`/products/${item.product_id}`} className="font-semibold underline">
                                        {item.name}
                                    </Link>{' '}
                                    <small className="text-muted-foreground">({item.unit})</small>
                                    <div>
                                        Harga jual: {rupiah(item.old_sell)} → <strong>{rupiah(item.new_sell)}</strong>
                                    </div>
                                    {item.old_cost !== null && (
                                        <div className="text-sm text-muted-foreground">
                                            Harga modal: {rupiah(item.old_cost)} → {rupiah(item.new_cost)}
                                        </div>
                                    )}
                                    {item.customer_price_count > 0 && (
                                        <div className="text-sm text-muted-foreground">
                                            Harga pelanggan ikut berubah: {item.customer_price_count} pelanggan
                                        </div>
                                    )}
                                </li>
                            ))}
                    </ul>
                </section>
            ))}
        </AppLayout>
    );
}
