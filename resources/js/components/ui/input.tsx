import * as React from 'react';
import { cn } from '@/lib/utils';

// Di HP tinggi kolom 44px (h-11), ukuran sentuh minimal iOS (tugas 67). Teks 16px di HP agar iPhone tidak memperbesar layar saat mengetik.
function Input({ className, type = 'text', ...props }: React.ComponentProps<'input'>) {
    return (
        <input
            type={type}
            data-slot="input"
            className={cn(
                'h-11 w-full min-w-0 rounded-lg border border-input bg-background px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 md:h-9 md:text-sm',
                'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
                'aria-invalid:border-destructive aria-invalid:ring-destructive/20',
                className,
            )}
            {...props}
        />
    );
}

export { Input };
