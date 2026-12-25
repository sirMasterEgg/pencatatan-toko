import type { ReactNode } from 'react';
import { usePage } from '@inertiajs/react';
import { Badge } from '@/components/ui/badge';
import { rupiah } from '@/lib/format';
import { badgeColors } from '@/lib/unit-color';
import { cn } from '@/lib/utils';
import type { SharedProps } from '@/types';

// Satuan barang sebagai lencana berwarna di depan nama barang, agar barang bernama sama (124P kg dan 124P sak)
// tidak tertukar. Warnanya diatur di halaman Pengaturan (shop.unit_colors). Satuan tanpa warna tampil abu-abu.
// color hanya untuk contoh di pemilih warna, sebelum warnanya disimpan.
export function UnitBadge({ unit, color }: { unit: string; color?: string | null }) {
    const { shop } = usePage<SharedProps>().props;
    const shown = color === undefined ? shop.unit_colors[unit] : color;

    return (
        <Badge
            variant="outline"
            data-unit={unit}
            className={cn('min-w-11 rounded-md font-bold uppercase', !shown && 'bg-secondary')}
            style={shown ? badgeColors(shown) : undefined}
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
