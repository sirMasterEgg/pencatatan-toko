import { usePage } from '@inertiajs/react';
import { useEffect } from 'react';
import { toast } from 'sonner';
import type { SharedProps } from '@/types';

// Pesan sukses dan galat dari session('success') dan session('error') (tugas 43).
// Sejak tugas 98 tampil sebagai toast Sonner resmi shadcn (toast.success, toast.error), bukan Alert di atas halaman.
// Setiap kunjungan halaman membawa objek flash baru, jadi satu pesan tampil sekali per kunjungan.
// <Toaster /> harus dipasang sebelum komponen ini di tata letak, agar toast pertama tidak terlewat.
export function FlashMessages() {
    const { flash } = usePage<SharedProps>().props;

    useEffect(() => {
        if (flash.success) {
            toast.success(flash.success);
        }
        if (flash.error) {
            toast.error(flash.error);
        }
    }, [flash]);

    return null;
}
