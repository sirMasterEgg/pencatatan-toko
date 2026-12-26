import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';

// Tautan yang berubah menjadi teks biasa jika pengguna tidak boleh membuka halamannya.
export function LinkIf({
    allowed,
    href,
    className,
    textClassName,
    children,
}: {
    allowed: boolean;
    href: string;
    className?: string;
    textClassName?: string;
    children: ReactNode;
}) {
    return allowed ? (
        <Link href={href} className={className}>
            {children}
        </Link>
    ) : (
        <span className={textClassName}>{children}</span>
    );
}
