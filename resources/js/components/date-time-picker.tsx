import { useState } from 'react';
import { ChevronDownIcon } from 'lucide-react';
import { id as localeId } from 'react-day-picker/locale';
import { Combobox, type ComboboxOption } from '@/components/combobox';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

// Date picker, time picker, dan gabungannya, dari pola resmi shadcn (https://ui.shadcn.com/docs/components/date-picker):
// Button + Popover + Calendar untuk tanggal, Combobox (Button + Popover + Command) untuk jam dan menit.
// Pengganti <input type="date">, <input type="time">, dan <input type="datetime-local"> bawaan browser,
// yang rupa dan cara pakainya berbeda di Safari, Chrome, dan Firefox.
// Nilainya tetap teks yang sama dengan kolom bawaan: tanggal "2026-12-21", jam "15:04", gabungan "2026-12-21T15:04".
// Tombol tanggal dan wadah DateTimePicker membawa data-value berisi nilai itu, untuk tes e2e.

const pad = (n: number) => String(n).padStart(2, '0');

const HOURS: ComboboxOption[] = Array.from({ length: 24 }, (_, i) => ({ value: pad(i), label: pad(i) }));
const MINUTES: ComboboxOption[] = Array.from({ length: 60 }, (_, i) => ({ value: pad(i), label: pad(i) }));

/** "2026-12-21" menjadi Date setempat; kosong atau tidak sah menjadi undefined. */
function parseDate(value: string): Date | undefined {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
    if (!match) {
        return undefined;
    }
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));

    return Number.isNaN(date.getTime()) ? undefined : date;
}

/** Date menjadi "2026-12-21". */
function toDateValue(date: Date): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** "2026-12-21" menjadi "21/12/2026", sama dengan format tanggal di layar lain. */
function dateLabel(value: string): string {
    const [y, m, d] = value.split('-');

    return `${d}/${m}/${y}`;
}

export function DatePicker({
    id,
    value,
    onChange,
    placeholder = 'Pilih tanggal',
    max,
    clearable = false,
    className,
    'aria-label': ariaLabel,
    'aria-invalid': ariaInvalid,
}: {
    id?: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    /** Tanggal paling akhir yang boleh dipilih, "2026-12-21". */
    max?: string;
    /** Tampilkan tombol "Kosongkan" (untuk saringan yang boleh kosong). */
    clearable?: boolean;
    className?: string;
    'aria-label'?: string;
    'aria-invalid'?: boolean;
}) {
    const [open, setOpen] = useState(false);
    const selected = parseDate(value);
    const maxDate = max ? parseDate(max) : undefined;
    const today = new Date();
    const pick = (next: string) => {
        onChange(next);
        setOpen(false);
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    id={id}
                    type="button"
                    variant="outline"
                    aria-label={ariaLabel}
                    aria-invalid={ariaInvalid}
                    data-value={value}
                    className={cn('justify-between font-normal', !selected && 'text-muted-foreground', className)}
                >
                    {selected ? dateLabel(value) : placeholder}
                    <ChevronDownIcon />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto overflow-hidden p-0" align="start">
                <Calendar
                    mode="single"
                    locale={localeId}
                    captionLayout="dropdown"
                    formatters={{ formatMonthDropdown: (date) => date.toLocaleString('id-ID', { month: 'short' }) }}
                    selected={selected}
                    defaultMonth={selected ?? maxDate ?? today}
                    startMonth={new Date(2000, 0)}
                    endMonth={maxDate ?? new Date(today.getFullYear() + 5, 11)}
                    disabled={maxDate ? { after: maxDate } : undefined}
                    onSelect={(date) => date && pick(toDateValue(date))}
                />
                <div className="flex justify-between gap-2 border-t p-2">
                    <Button type="button" variant="ghost" size="sm" onClick={() => pick(toDateValue(today))}>
                        Hari ini
                    </Button>
                    {clearable && value !== '' && (
                        <Button type="button" variant="ghost" size="sm" onClick={() => pick('')}>
                            Kosongkan
                        </Button>
                    )}
                </div>
            </PopoverContent>
        </Popover>
    );
}

// Jam dan menit dari dua Combobox. Pilihannya bisa dicari dengan mengetik, misalnya "45".
export function TimePicker({
    id,
    value,
    onChange,
    className,
    'aria-invalid': ariaInvalid,
}: {
    id?: string;
    value: string;
    onChange: (value: string) => void;
    className?: string;
    'aria-invalid'?: boolean;
}) {
    const [hour = '', minute = ''] = value.split(':');

    return (
        <div className={cn('flex shrink-0 items-center gap-1', className)}>
            <Combobox
                id={id}
                aria-label="Jam"
                aria-invalid={ariaInvalid}
                value={hour}
                options={HOURS}
                onChange={(next) => onChange(`${next}:${minute || '00'}`)}
                placeholder="--"
                searchPlaceholder="Jam"
                emptyText="-"
                className="w-20"
                contentClassName="w-32"
            />
            <span aria-hidden="true">:</span>
            <Combobox
                aria-label="Menit"
                aria-invalid={ariaInvalid}
                value={minute}
                options={MINUTES}
                onChange={(next) => onChange(`${hour || '00'}:${next}`)}
                placeholder="--"
                searchPlaceholder="Menit"
                emptyText="-"
                className="w-20"
                contentClassName="w-32"
            />
        </div>
    );
}

// Tanggal dan jam, nilai "2026-12-21T15:04" seperti <input type="datetime-local">.
// Di layar sempit jam turun ke baris kedua (flex-wrap) agar tanggal tidak terpotong di HP 320px.
export function DateTimePicker({
    id,
    value,
    onChange,
    max,
    className,
    'aria-invalid': ariaInvalid,
}: {
    id?: string;
    value: string;
    onChange: (value: string) => void;
    max?: string;
    className?: string;
    'aria-invalid'?: boolean;
}) {
    const [date = '', time = ''] = value.split('T');
    const combine = (nextDate: string, nextTime: string) =>
        onChange(nextDate === '' ? '' : `${nextDate}T${nextTime || '00:00'}`);

    return (
        <div className={cn('flex flex-wrap items-center gap-2', className)} data-value={value}>
            <DatePicker
                id={id}
                value={date}
                max={max}
                aria-invalid={ariaInvalid}
                onChange={(next) => combine(next, time)}
                className="min-w-36 flex-1"
            />
            <TimePicker
                value={time.slice(0, 5)}
                aria-invalid={ariaInvalid}
                onChange={(next) => combine(date || toDateValue(new Date()), next)}
            />
        </div>
    );
}
