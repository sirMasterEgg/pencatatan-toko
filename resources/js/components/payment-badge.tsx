import { Badge } from '@/components/ui/badge';

// Lencana status bayar (padanan transactions/_payment_badge.blade.php).
export function PaymentBadge({ status, label }: { status: 'paid' | 'partial' | 'unpaid'; label: string }) {
    const variant = status === 'paid' ? 'success' : status === 'partial' ? 'warning' : 'destructive';

    return <Badge variant={variant}>{label}</Badge>;
}
