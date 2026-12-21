import { useState } from 'react';
import { CheckIcon, ChevronsUpDownIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

export type ComboboxOption = { value: string; label: string };

// Combobox dari pola resmi shadcn (https://ui.shadcn.com/docs/components/combobox): Button + Popover + Command.
// Dipakai TimePicker untuk jam dan menit, pengganti <input type="time"> yang rupanya berbeda di Safari, Chrome, dan Firefox.
// Tombolnya role="combobox" dan pilihannya role="option", jadi tes cukup klik tombol lalu klik pilihan.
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
    options: ComboboxOption[];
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
                    className={cn('justify-between font-normal', className)}
                >
                    {selected ? selected.label : placeholder}
                    <ChevronsUpDownIcon className="opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent
                className={cn('p-0', contentClassName)}
                align="start"
                // Di HP keyboard tidak langsung muncul: pilihan cukup diketuk. Kolom cari tetap bisa diketuk.
                onOpenAutoFocus={(event) => event.preventDefault()}
            >
                <Command defaultValue={value}>
                    <CommandInput placeholder={searchPlaceholder} />
                    <CommandList>
                        <CommandEmpty>{emptyText}</CommandEmpty>
                        <CommandGroup>
                            {options.map((option) => (
                                <CommandItem
                                    key={option.value}
                                    value={option.value}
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
