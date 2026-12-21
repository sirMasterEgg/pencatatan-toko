import type { ComponentProps } from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

// Extend Badge resmi shadcn (tugas 96). Badge resmi tidak punya warna hijau dan kuning, jadi dua varian status
// ditambahkan di sini dari variabel --success dan --warning (00h bagian 2). Varian lain diteruskan apa adanya.
// File components/ui/badge.tsx tidak diubah.
export type StatusBadgeVariant = ComponentProps<typeof Badge>['variant'] | 'success' | 'warning';

const extra = {
    success: 'bg-success text-white [a&]:hover:bg-success/90',
    warning: 'bg-warning text-black [a&]:hover:bg-warning/90',
};

export function StatusBadge({
    variant,
    className,
    ...props
}: Omit<ComponentProps<typeof Badge>, 'variant'> & { variant?: StatusBadgeVariant }) {
    if (variant === 'success' || variant === 'warning') {
        return <Badge data-status={variant} className={cn(extra[variant], className)} {...props} />;
    }

    return <Badge variant={variant} className={className} {...props} />;
}
