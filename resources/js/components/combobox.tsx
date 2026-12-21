import { useState } from 'react';
import { CheckIcon, ChevronsUpDownIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

export type ComboboxOption = { value: string; label: string };

// cmdk tidak bisa memakai nilai kosong untuk pilihan, jadi pilihan "semua" (value "") diberi nilai pengganti ini di daftar.
const EMPTY = '__kosong__';

// Combobox dari pola resmi shadcn (https://ui.shadcn.com/docs/components/combobox): Button + Popover + Command.
// Pengganti semua <select> bawaan (NativeSelect), yang daftar pilihannya berbeda di Safari, Chrome, dan Firefox.
// Tombolnya role="combobox" dengan data-value berisi nilai terpilih; pilihannya role="option" dengan data-value.
// Tes memakai chooseOption() di tests/e2e/helpers.js.
// className hanya untuk tata letak (lebar), sesuai aturan 00h bagian 6.
export function Combobox({
    id,
    value,
    options,
    onChange,
    placeholder = 'Pilih',
    searchPlaceholder = 'Cari...',
    emptyText = 'Tidak ditemukan.',
    className,
    contentClassName,
    'aria-label': ariaLabel,
    'aria-invalid': ariaInvalid,
}: {
    id?: string;
    value: string;
    options: readonly ComboboxOption[];
    onChange: (value: string) => void;
    placeholder?: string;
    searchPlaceholder?: string;
    emptyText?: string;
    className?: string;
    contentClassName?: string;
    'aria-label'?: string;
    'aria-invalid'?: boolean;
}) {
    const [open, setOpen] = useState(false);
    const selected = options.find((option) => option.value === value);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    id={id}
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    aria-label={ariaLabel}
                    aria-invalid={ariaInvalid}
                    data-value={value}
                    className={cn(
                        'w-full justify-between font-normal',
                        !selected && 'text-muted-foreground',
                        className,
                    )}
                >
                    <span className="truncate">{selected ? selected.label : placeholder}</span>
                    <ChevronsUpDownIcon className="opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent
                className={cn('w-(--radix-popover-trigger-width) min-w-40 p-0', contentClassName)}
                align="start"
                // Di HP keyboard tidak langsung muncul: pilihan cukup diketuk. Kolom cari tetap bisa diketuk.
                onOpenAutoFocus={(event) => event.preventDefault()}
            >
                <Command defaultValue={value || EMPTY}>
                    <CommandInput placeholder={searchPlaceholder} />
                    <CommandList>
                        <CommandEmpty>{emptyText}</CommandEmpty>
                        <CommandGroup>
                            {options.map((option) => (
                                <CommandItem
                                    key={option.value}
                                    value={option.value || EMPTY}
                                    keywords={[option.label]}
                                    onSelect={() => {
                                        onChange(option.value);
                                        setOpen(false);
                                    }}
                                >
                                    {option.label}
                                    <CheckIcon
                                        className={cn('ml-auto', option.value === value ? 'opacity-100' : 'opacity-0')}
                                    />
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}
