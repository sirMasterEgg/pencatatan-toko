import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { askConfirm } from '@/components/confirm-dialog';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Item, ItemGroup } from '@/components/ui/item';
import { rupiah } from '@/lib/format';
import { groupChange, statusVariant, type BulkPriceLog } from '@/lib/bulk-price-log';
import { UnitBadge } from '@/components/unit-badge';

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
    cancelled_at: string | null;
    cancel_note: string | null;
    cancel_blocker: string | null;
};

// Detail log ubah harga massal: barang per kelompok, harga lama → baru (tugas 78), dan pembatalan (tugas 79).
export default function BulkPriceLogShow({ log, items }: { log: BulkPriceLog; items: BulkPriceLogItem[] }) {
    const cancellable = items.filter((item) => item.cancelled_at === null && item.cancel_blocker === null).length;

    async function cancelAll() {
        if (await askConfirm('Batalkan semua perubahan harga di log ini?')) {
            router.post(`/products/bulk-price/logs/${log.id}/cancel`, {}, { preserveScroll: true });
        }
    }

    async function cancelItem(item: BulkPriceLogItem) {
        if (await askConfirm('Batalkan perubahan harga barang ini?')) {
            router.post(`/products/bulk-price/logs/${log.id}/items/${item.id}/cancel`, {}, { preserveScroll: true });
        }
    }

    return (
        <AppLayout>
            <Head title={`Log ubah harga massal #${log.id}`} />
            <div className="mb-3 flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold">Log ubah harga massal #{log.id}</h1>
                <StatusBadge variant={statusVariant(log.status)}>{log.status_label}</StatusBadge>
            </div>

            <Card className="mb-3">
                <CardContent>
                    <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-3 gap-y-2 [&>dd]:wrap-anywhere">
                        <dt className="font-medium">Disimpan</dt>
                        <dd>{log.created_at}</dd>
                        <dt className="font-medium">Berlaku mulai</dt>
                        <dd>{log.effective_from}</dd>
                        <dt className="font-medium">Harga pelanggan</dt>
                        <dd>{log.include_customer_prices ? 'Ikut diubah' : 'Tidak diubah'}</dd>
                        <dt className="font-medium">Jumlah barang</dt>
                        <dd>{log.product_count}</dd>
                    </dl>
                    {cancellable > 0 && (
                        <div className="mt-3 grid gap-2 border-t pt-3">
                            <p className="text-sm text-muted-foreground">
                                {log.status === 'scheduled'
                                    ? 'Perubahan ini belum berlaku. Membatalkan akan menghapus jadwal harganya.'
                                    : 'Membatalkan akan mengembalikan harga sebelum perubahan, mulai sekarang.'}
                            </p>
                            <Button type="button" variant="destructive" onClick={cancelAll}>
                                Batalkan semua ({cancellable} barang)
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>

            {log.groups.map((group) => (
                <section key={group.number} className="mb-3" data-log-group={group.number}>
                    <h2 className="font-semibold">
                        Kelompok {group.number} <small className="font-normal">({group.count} barang)</small>
                    </h2>
                    <p className="mb-2 text-sm text-muted-foreground">{groupChange(group)}</p>
                    <ItemGroup className="gap-2">
                        {items
                            .filter((item) => item.group === group.number)
                            .map((item) => (
                                <Item key={item.id} variant="outline" size="sm" className="block" data-log-item>
                                    <UnitBadge unit={item.unit} />{' '}
                                    <Link href={`/products/${item.product_id}`} className="font-semibold underline">
                                        {item.name}
                                    </Link>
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
                                    {item.cancelled_at !== null ? (
                                        <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                                            <Badge variant="destructive">Dibatalkan</Badge>
                                            <span className="text-muted-foreground">
                                                {item.cancelled_at}. {item.cancel_note}
                                            </span>
                                        </div>
                                    ) : item.cancel_blocker === null ? (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="mt-2"
                                            onClick={() => cancelItem(item)}
                                        >
                                            Batalkan
                                        </Button>
                                    ) : (
                                        <div className="mt-1 text-sm text-muted-foreground">{item.cancel_blocker}</div>
                                    )}
                                </Item>
                            ))}
                    </ItemGroup>
                </section>
            ))}
        </AppLayout>
    );
}
