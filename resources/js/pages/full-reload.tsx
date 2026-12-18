import { useEffect } from 'react';

// Halaman sementara (tugas 43 sampai 59): tujuan link masih halaman Blade, jadi muat ulang penuh ke sana.
// Dipakai oleh middleware FullReloadForBladePages. Jangan dipakai dari controller.
export default function FullReload({ url }: { url: string }) {
    useEffect(() => {
        window.location.replace(url);
    }, [url]);

    return null;
}
