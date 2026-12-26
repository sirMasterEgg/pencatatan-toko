import { usePage } from '@inertiajs/react';
import type { Permission, SharedProps } from '@/types';

// Hak akses pengguna yang sedang masuk: const can = useCan(); can('products.manage').
// Hanya untuk menyembunyikan menu dan tombol. Penolakan sebenarnya ada di server (routes/web.php).
export function useCan(): (...needed: Permission[]) => boolean {
    const { permissions } = usePage<SharedProps>().props.auth;

    return (...needed) => needed.every((permission) => permissions.includes(permission));
}
