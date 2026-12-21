import { StatusBadge } from '@/components/status-badge';

// Lencana status barang (padanan products/_badge.blade.php). Sejak tugas 96 memakai StatusBadge (Badge resmi + warna status).
export function ProductStatusBadge({ status, label }: { status: string; label: string }) {
    const variant = status === 'active' ? 'success' : status === 'needs_review' ? 'warning' : 'secondary';

    return <StatusBadge variant={variant}>{label}</StatusBadge>;
}
