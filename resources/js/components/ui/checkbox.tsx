import * as React from 'react';
import { cn } from '@/lib/utils';

// Kotak centang bawaan browser dengan gaya shadcn/ui. Sengaja bukan Checkbox Radix,
// agar tetap <input type="checkbox"> (tes e2e memakai check() dan getByLabel()).
// Di HP sedikit lebih besar (20px, tugas 67). Labelnya ikut bisa diketuk.
function Checkbox({ className, ...props }: Omit<React.ComponentProps<'input'>, 'type'>) {
    return (
        <input
            type="checkbox"
            data-slot="checkbox"
            className={cn('size-5 shrink-0 md:size-4 rounded border-input accent-primary disabled:cursor-not-allowed disabled:opacity-50', className)}
            {...props}
        />
    );
}

export { Checkbox };
