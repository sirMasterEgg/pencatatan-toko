import { rupiah } from '@/lib/format';

// Tipe dan bantuan tampilan untuk log ubah harga massal (tugas 78).

export type BulkPriceLogGroup = {
    number: number;
    sell_change: number | null;
    cost_change: number | null;
    count: number;
};

export type BulkPriceLog = {
    id: number;
    created_at: string;
    effective_from: string;
    include_customer_prices: boolean;
    product_count: number;
    status: string;
    status_label: string;
    groups: BulkPriceLogGroup[];
};

const amount = (change: number) => `${change >= 0 ? '+' : '-'}${rupiah(Math.abs(change))}`;

/** "jual +Rp500, modal tetap" untuk satu kelompok. */
export function groupChange(group: BulkPriceLogGroup): string {
    const sell = group.sell_change === null ? 'jual tetap' : `jual ${amount(group.sell_change)}`;
    const cost = group.cost_change === null ? 'modal tetap' : `modal ${amount(group.cost_change)}`;

    return `${sell}, ${cost}`;
}

/** Warna lencana status log. cancelled dan partially_cancelled dipakai sejak tugas 79. */
export function statusVariant(status: string): 'destructive' | 'outline' | 'secondary' | 'success' {
    if (status === 'cancelled') return 'destructive';
    if (status === 'partially_cancelled') return 'outline';
    if (status === 'scheduled') return 'secondary';

    return 'success';
}
