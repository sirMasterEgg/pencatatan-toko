import type { ComponentProps } from 'react';
import { Input } from '@/components/ui/input';
import { formatRupiahTyping } from '@/lib/format';

// Kolom uang (padanan data-rupiah dan rupiah.js, tugas 13): titik ribuan muncul saat diketik.
// Nilai yang dikirim ke server tetap teks berformat ("15.000"); server merapikannya dengan Parse::rupiah().
export function RupiahInput({
    value,
    onValueChange,
    ...props
}: Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'type'> & {
    value: string;
    onValueChange: (value: string) => void;
}) {
    return (
        <Input
            {...props}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={value}
            onChange={(event) => onValueChange(formatRupiahTyping(event.target.value))}
        />
    );
}
