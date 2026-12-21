import type { ComponentProps } from 'react';
import { Alert } from '@/components/ui/alert';
import { cn } from '@/lib/utils';

// Extend Alert resmi shadcn (tugas 96). Alert resmi hanya punya default dan destructive, jadi dua varian status
// ditambahkan di sini dari variabel --success dan --warning (00h bagian 2). Varian lain diteruskan apa adanya.
// Isi tetap memakai AlertTitle dan AlertDescription resmi. File components/ui/alert.tsx tidak diubah.
export type StatusAlertVariant = ComponentProps<typeof Alert>['variant'] | 'success' | 'warning';

const extra = {
    success: 'border-success/40 bg-success/10',
    warning: 'border-warning/60 bg-warning/15',
};

export function StatusAlert({
    variant,
    className,
    ...props
}: Omit<ComponentProps<typeof Alert>, 'variant'> & { variant?: StatusAlertVariant }) {
    if (variant === 'success' || variant === 'warning') {
        return <Alert data-status={variant} className={cn(extra[variant], className)} {...props} />;
    }

    return <Alert variant={variant} className={className} {...props} />;
}
