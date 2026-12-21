import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Pagination } from '@/components/pagination';
import { ResponsiveList, listRowClass } from '@/components/responsive-list';
import { StatusBadge } from '@/components/status-badge';
import { groupChange, statusVariant, type BulkPriceLog } from '@/lib/bulk-price-log';
import type { Paginated } from '@/types';

const COLUMNS = 'xl:grid-cols-[4rem_9rem_9rem_minmax(0,1fr)_7rem_9rem]';

// Daftar log ubah harga massal, terbaru di atas (tugas 78).
export default function BulkPriceLogs({ logs }: { logs: Paginated<BulkPriceLog> }) {
    return (
        <AppLayout>
            <Head title="Log ubah harga massal" />
            <h1 className="mb-3 text-2xl font-semibold">Log ubah harga massal</h1>

            {logs.data.length === 0 ? (
                <p className="text-muted-foreground">Belum ada perubahan harga massal.</p>
            ) : (
                <>
                    <ResponsiveList
                        columns={COLUMNS}
                        header={
                            <>
                                <span>Nomor</span>
                                <span>Disimpan</span>
                                <span>Berlaku mulai</span>
                                <span>Perubahan</span>
                                <span>Barang</span>
                                <span>Status</span>
                            </>
                        }
                    >
                        {logs.data.map((log) => (
                            <Link
                                key={log.id}
                                href={`/products/bulk-price/logs/${log.id}`}
                                className={listRowClass(COLUMNS, 'hover:bg-accent')}
                                data-bulk-price-log
                            >
                                <div className="flex justify-between xl:contents">
                                    <span className="font-semibold xl:col-start-1 xl:row-start-1">#{log.id}</span>
                                    <span className="xl:col-start-6 xl:row-start-1">
                                        <StatusBadge variant={statusVariant(log.status)}>
                                            {log.status_label}
                                        </StatusBadge>
                                    </span>
                                </div>
                                <div className="text-sm text-muted-foreground xl:contents">
                                    <span className="block xl:col-start-2 xl:row-start-1">
                                        Disimpan {log.created_at}
                                    </span>
                                    <span className="block xl:col-start-3 xl:row-start-1">
                                        Berlaku {log.effective_from}
                                    </span>
                                    <span className="block xl:col-start-4 xl:row-start-1 xl:text-foreground">
                                        {log.groups.map((group) => (
                                            <span key={group.number} className="block">
                                                Kelompok {group.number}: {groupChange(group)}
                                            </span>
                                        ))}
                                    </span>
                                    <span className="block xl:col-start-5 xl:row-start-1">
                                        {log.product_count} barang
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </ResponsiveList>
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
