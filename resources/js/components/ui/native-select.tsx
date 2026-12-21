import * as React from 'react';
import { cn } from '@/lib/utils';

// <select> bawaan browser dengan gaya shadcn/ui. Sengaja bukan Select Radix:
// di HP pilihan bawaan lebih nyaman, dan tes e2e memakai selectOption().
// Di HP tinggi 44px (h-11), ukuran sentuh minimal iOS (tugas 67).
function NativeSelect({ className, ...props }: React.ComponentProps<'select'>) {
    return (
        <select
            data-slot="native-select"
            className={cn(
                'h-11 w-full min-w-0 rounded-lg border border-input bg-background px-3 py-1 text-base shadow-xs outline-none disabled:cursor-not-allowed disabled:opacity-50 md:h-9 md:text-sm',
                'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
                'aria-invalid:border-destructive',
                className,
            )}
            {...props}
        />
    );
}

export { NativeSelect };
