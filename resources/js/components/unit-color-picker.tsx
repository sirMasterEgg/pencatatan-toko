import { useState } from 'react';
import { CheckIcon } from 'lucide-react';
import { UnitBadge } from '@/components/unit-badge';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { RECOMMENDED_COLORS } from '@/lib/unit-color';
import { cn } from '@/lib/utils';

const GRAY = { name: 'Abu-abu', value: null };

function Dot({ color, className }: { color: string | null; className?: string }) {
    return (
        <span
            className={cn('size-4 shrink-0 rounded-full border bg-secondary', className)}
            style={color === null ? undefined : { backgroundColor: color, borderColor: color }}
        />
    );
}

// Pemilih warna lencana satuan di halaman Pengaturan (permintaan pemilik; shadcn tidak punya color picker).
// Berisi rekomendasi warna, "Warna lain" (pemilih warna bawaan HP atau browser), dan contoh lencananya.
// Warna baru dipakai setelah tombol simpan ditekan. null berarti abu-abu.
export function UnitColorPicker({
    unit,
    value,
    usedBy,
    onSave,
    saveLabel = 'Simpan warna',
    label,
    disabled,
}: {
    unit: string;
    value: string | null;
    /** Satuan lain dan warnanya, untuk menandai rekomendasi yang sudah dipakai. */
    usedBy: { name: string; color: string | null }[];
    onSave: (color: string | null) => void;
    saveLabel?: string;
    label: string;
    disabled?: boolean;
}) {
    const [open, setOpen] = useState(false);
    const [draft, setDraft] = useState(value);
    const choices = [...RECOMMENDED_COLORS, GRAY];
    const custom = choices.every((choice) => choice.value !== draft);

    return (
        <Popover
            open={open}
            onOpenChange={(next) => {
                if (next) setDraft(value);
                setOpen(next);
            }}
        >
            <PopoverTrigger asChild>
                <Button type="button" variant="outline" size="sm" aria-label={label} disabled={disabled}>
                    <Dot color={value} />
                    Warna
                </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="flex w-72 flex-col gap-3" data-color-picker>
                <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-medium">Rekomendasi warna</span>
                    <UnitBadge unit={unit} color={draft} />
                </div>
                <div role="radiogroup" aria-label="Rekomendasi warna" className="grid grid-cols-3 gap-1">
                    {choices.map((choice) => {
                        const user = usedBy.find((other) => other.color !== null && other.color === choice.value);
                        const selected = choice.value === draft;

                        return (
                            <button
                                key={choice.name}
                                type="button"
                                role="radio"
                                aria-checked={selected}
                                aria-label={user ? `${choice.name}, dipakai ${user.name}` : choice.name}
                                onClick={() => setDraft(choice.value)}
                                className={cn(
                                    'flex min-w-0 flex-col items-center gap-1 rounded-md border border-transparent p-1.5 text-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                                    selected && 'border-primary bg-accent',
                                )}
                            >
                                <span className="relative">
                                    <Dot color={choice.value} className="block size-8" />
                                    {selected && (
                                        <CheckIcon
                                            className={cn(
                                                'absolute inset-0 m-auto size-4',
                                                choice.value === null ? 'text-foreground' : 'text-white',
                                            )}
                                        />
                                    )}
                                </span>
                                <span>{choice.name}</span>
                                {user && <span className="text-muted-foreground">dipakai {user.name}</span>}
                            </button>
                        );
                    })}
                </div>
                <label
                    className={cn(
                        'flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm',
                        custom && 'border-primary bg-accent',
                    )}
                >
                    Warna lain
                    <input
                        type="color"
                        className="h-7 w-12 cursor-pointer"
                        value={draft ?? '#6b7280'}
                        onChange={(event) => setDraft(event.target.value.toLowerCase())}
                    />
                </label>
                <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                        setOpen(false);
                        if (draft !== value) onSave(draft);
                    }}
                >
                    {saveLabel}
                </Button>
            </PopoverContent>
        </Popover>
    );
}
