// Halaman utama yang tampil di menu (tugas 61). Halaman ini tidak punya tombol kembali.
const TOP_LEVEL = [
    '/',
    '/transactions',
    '/products',
    '/customers',
    '/reports/daily',
    '/settings',
    '/users',
    '/groups',
    '/account',
];

// Tujuan tombol "Kembali" di navbar (tugas 66): satu tingkat di atas halaman sekarang.
// /products/5/edit -> /products/5, /transactions/create -> /transactions. Halaman utama: null (tanpa tombol).
export function backTarget(url: string): string | null {
    const path = url.split(/[?#]/)[0].replace(/\/+$/, '') || '/';

    if (TOP_LEVEL.includes(path)) {
        return null;
    }

    const parent = path.slice(0, path.lastIndexOf('/')) || '/';

    // /reports bukan halaman. Laporan harian dibuka dari beranda.
    return parent === '/reports' ? '/' : parent;
}
