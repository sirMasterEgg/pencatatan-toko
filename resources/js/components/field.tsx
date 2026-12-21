import type { ReactNode } from 'react';
import { FieldDescription, FieldError, FieldLabel, Field as FieldRoot } from '@/components/ui/field';

// Satu isian form: label, kolom (children), pesan galat, dan teks bantuan (tugas 43).
// Sejak tugas 96 disusun dari komponen resmi shadcn: Field, FieldLabel, FieldError, FieldDescription.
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
        <FieldRoot className={className} data-invalid={error ? true : undefined}>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            {children}
            {error ? <FieldError>{error}</FieldError> : hint ? <FieldDescription>{hint}</FieldDescription> : null}
        </FieldRoot>
    );
}
