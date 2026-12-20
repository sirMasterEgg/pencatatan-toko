import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

// Daftar tiga tampilan (tugas 64).
// HP: satu kartu berisi baris-baris bergaris pemisah.
// Tablet: kartu kecil dua kolom.
// Laptop: satu kartu berbentuk tabel, dengan baris judul kolom. Lebar kolom ditentukan halaman lewat `columns`
// (kelas xl:grid-cols-[...]) yang dipakai sama persis di judul dan di setiap baris (lewat listRowClass).
export function ResponsiveList({
    columns,
    header,
    children,
}: {
    columns: string;
    header: ReactNode;
    children: ReactNode;
}) {
    return (
        <div className="mb-3 divide-y overflow-hidden rounded-xl border bg-card md:grid md:grid-cols-2 md:gap-3 md:divide-y-0 md:overflow-visible md:border-0 md:bg-transparent xl:block xl:divide-y xl:overflow-hidden xl:border xl:bg-card">
            <div
                className={cn(
                    'hidden gap-3 bg-muted/60 px-4 py-2 text-xs font-medium text-muted-foreground xl:grid',
                    columns,
                )}
            >
                {header}
            </div>
            {children}
        </div>
    );
}

// Kelas untuk setiap baris di dalam ResponsiveList.
export function listRowClass(columns: string, className?: string): string {
    return cn(
        'block p-3 md:rounded-xl md:border md:bg-card xl:grid xl:items-center xl:gap-3 xl:rounded-none xl:border-0 xl:bg-transparent xl:px-4 xl:py-2.5',
        columns,
        className,
    );
}
