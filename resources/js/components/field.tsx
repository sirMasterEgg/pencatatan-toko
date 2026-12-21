import type { ReactNode } from 'react';
import { FieldDescription, FieldError, FieldLabel, Field as FieldRoot } from '@/components/ui/field';

// Satu isian form: label, kolom (children), pesan galat, dan teks bantuan (tugas 43).
// Sejak tugas 96 disusun dari komponen resmi shadcn: Field, FieldLabel, FieldError, FieldDescription.
// Beberapa Field ditaruh di dalam FieldGroup resmi (tugas 99), bukan di div grid.
// id kolom wajib sama dengan htmlFor agar getByLabel() di tes e2e menemukannya.
// hideLabel (tugas 99): label hanya untuk pembaca layar dan tes (kelas sr-only resmi), misalnya kolom filter
// yang dulu hanya punya aria-label. Teks di layar tetap sama.
export function Field({
    id,
    label,
    error,
    hint,
    hideLabel = false,
    className,
    children,
}: {
    id: string;
    label: ReactNode;
    error?: string;
    hint?: ReactNode;
    hideLabel?: boolean;
    className?: string;
    children: ReactNode;
}) {
    return (
        <FieldRoot className={className} data-invalid={error ? true : undefined}>
            <FieldLabel htmlFor={id} className={hideLabel ? 'sr-only' : undefined}>
                {label}
            </FieldLabel>
            {children}
            {error ? <FieldError>{error}</FieldError> : hint ? <FieldDescription>{hint}</FieldDescription> : null}
        </FieldRoot>
    );
}
