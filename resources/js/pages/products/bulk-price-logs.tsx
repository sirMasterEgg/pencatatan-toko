import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Pagination } from '@/components/pagination';
import { StatusBadge } from '@/components/status-badge';
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from '@/components/ui/item';
import { groupChange, statusVariant, type BulkPriceLog } from '@/lib/bulk-price-log';
import type { Paginated } from '@/types';

// Daftar log ubah harga massal, terbaru di atas (tugas 78).
export default function BulkPriceLogs({ logs }: { logs: Paginated<BulkPriceLog> }) {
    return (
        <AppLayout>
            <Head title="Log ubah harga massal" />
            <h1 className="mb-3 text-2xl font-semibold">Log ubah harga massal</h1>

            {logs.data.length === 0 ? (
                <Empty className="border">
                    <EmptyHeader>
                        <EmptyTitle>Belum ada perubahan harga massal.</EmptyTitle>
                    </EmptyHeader>
                </Empty>
            ) : (
                <>
                    {/* Sejak tugas 100: ItemGroup dan Item resmi shadcn. */}
                    <ItemGroup className="gap-2">
                        {logs.data.map((log) => (
                            <Item key={log.id} asChild variant="outline" size="sm" className="items-start">
                                <Link href={`/products/bulk-price/logs/${log.id}`} data-bulk-price-log>
                                    <ItemContent className="min-w-0">
                                        <ItemTitle>#{log.id}</ItemTitle>
                                        <ItemDescription>
                                            Disimpan {log.created_at} · Berlaku {log.effective_from} ·{' '}
                                            {log.product_count} barang
                                        </ItemDescription>
                                        <div className="text-sm">
                                            {log.groups.map((group) => (
                                                <span key={group.number} className="block">
                                                    Kelompok {group.number}: {groupChange(group)}
                                                </span>
                                            ))}
                                        </div>
                                    </ItemContent>
                                    <ItemActions>
                                        <StatusBadge variant={statusVariant(log.status)}>
                                            {log.status_label}
                                        </StatusBadge>
                                    </ItemActions>
                                </Link>
                            </Item>
                        ))}
                    </ItemGroup>
                    <Pagination
                        currentPage={logs.current_page}
                        lastPage={logs.last_page}
                        prevUrl={logs.prev_page_url}
                        nextUrl={logs.next_page_url}
                    />
                </>
            )}
        </AppLayout>
    );
}
