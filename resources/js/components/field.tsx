import type { ReactNode } from 'react';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

// Satu isian form: label, kolom (children), pesan galat, dan teks bantuan (tugas 43).
// id kolom wajib sama dengan htmlFor agar getByLabel() di tes e2e menemukannya.
export function Field({
    id,
    label,
    error,
    hint,
    className,
    children,
}: {
    id: string;
    label: ReactNode;
    error?: string;
    hint?: ReactNode;
    className?: string;
    children: ReactNode;
}) {
    return (
        <div className={cn('grid gap-1.5', className)}>
            <Label htmlFor={id}>{label}</Label>
            {children}
            {error ? (
                <p className="text-sm text-destructive">{error}</p>
            ) : hint ? (
                <p className="text-sm text-muted-foreground">{hint}</p>
            ) : null}
        </div>
    );
}
