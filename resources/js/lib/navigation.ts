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

// Halaman form: setelah disimpan, tombol kembali tidak membukanya lagi.
export function isFormUrl(url: string): boolean {
    const path = url.split(/[?#]/)[0];

    // Pengguna dan grup tidak punya halaman detail: /users/5 dan /groups/5 langsung form ubah.
    return /\/(create|edit|bulk|bulk-price|import|preview|complete)$|^\/(users|groups)\/\d+$/.test(path);
}

// Jumlah entri riwayat di belakang halaman sekarang yang dilepas setelah menyimpan. trail: alamat entri sebelumnya,
// yang terdekat paling akhir. Form yang berurutan dilepas (jika menyimpan dari form), lalu halaman yang sama dengan tujuan.
export function entriesToDrop(trail: string[], landing: string, fromForm: boolean): number {
    let drop = 0;

    if (fromForm && !isFormUrl(landing)) {
        while (drop < trail.length && isFormUrl(trail[trail.length - 1 - drop])) {
            drop++;
        }
    }

    return trail[trail.length - 1 - drop] === landing ? drop + 1 : drop;
}
