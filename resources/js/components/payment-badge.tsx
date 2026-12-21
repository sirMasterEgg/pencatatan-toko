import { StatusBadge } from '@/components/status-badge';

// Lencana status bayar (padanan transactions/_payment_badge.blade.php). Sejak tugas 96 memakai StatusBadge (Badge resmi + warna status).
export function PaymentBadge({ status, label }: { status: 'paid' | 'partial' | 'unpaid'; label: string }) {
    const variant = status === 'paid' ? 'success' : status === 'partial' ? 'warning' : 'destructive';

    return <StatusBadge variant={variant}>{label}</StatusBadge>;
}
