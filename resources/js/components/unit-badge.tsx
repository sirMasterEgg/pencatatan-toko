import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { rupiah } from '@/lib/format';
import { cn } from '@/lib/utils';

// Satuan barang sebagai lencana berwarna di depan nama barang, agar barang bernama sama (124P kg dan 124P sak)
// tidak tertukar. Warnanya dari variabel --unit-* di tailwind.css. Satuan tanpa warna sendiri tampil abu-abu.
const colors: Record<string, string> = {
    kg: 'border-unit-kg/40 bg-unit-kg/10 text-unit-kg',
    sak: 'border-unit-sak/40 bg-unit-sak/10 text-unit-sak',
    dus: 'border-unit-dus/40 bg-unit-dus/10 text-unit-dus',
    pak: 'border-unit-pak/40 bg-unit-pak/10 text-unit-pak',
};

export function UnitBadge({ unit, className }: { unit: string; className?: string }) {
    return (
        <Badge
            variant="outline"
            data-unit={unit}
            className={cn('min-w-11 rounded-md font-bold uppercase', colors[unit] ?? 'bg-secondary', className)}
        >
            {unit}
        </Badge>
    );
}

/** Lencana satuan lalu nama barang dalam satu alur teks: nama panjang turun ke bawah lencana, tidak terjepit di HP kecil. */
export function UnitName({ unit, children }: { unit: string; children: ReactNode }) {
    return (
        <span className="min-w-0 wrap-anywhere">
            <UnitBadge unit={unit} /> {children}
        </span>
    );
}

/** Harga beserta satuannya: "Rp410.000 / sak". Tanpa harga hanya "-". */
export function UnitPrice({ price, unit }: { price: number | null; unit: string }) {
    return (
        <span className="whitespace-nowrap">
            {price === null ? (
                '-'
            ) : (
                <>
                    {rupiah(price)} <span>/ {unit}</span>
                </>
            )}
        </span>
    );
}
