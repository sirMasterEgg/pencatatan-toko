import { Badge } from '@/components/ui/badge';

// Lencana status barang (padanan products/_badge.blade.php).
export function ProductStatusBadge({ status, label }: { status: string; label: string }) {
    const variant = status === 'active' ? 'success' : status === 'needs_review' ? 'warning' : 'secondary';

    return <Badge variant={variant}>{label}</Badge>;
}
