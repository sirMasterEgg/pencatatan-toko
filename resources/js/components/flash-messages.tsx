import { usePage } from '@inertiajs/react';
import { useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { takeLocalFlash } from '@/lib/local-flash';
import type { SharedProps } from '@/types';

// Pesan sukses dan galat dari session('success') dan session('error') (tugas 43),
// ditambah pesan dari proses di browser seperti simpan transaksi lokal (tugas 55).
export function FlashMessages() {
    const { flash } = usePage<SharedProps>().props;
    const [local] = useState(() => takeLocalFlash());
    const success = flash.success ?? local;

    return (
        <>
            {success && (
                <Alert variant="success" className="mb-3">
                    {success}
                </Alert>
            )}
            {flash.error && (
                <Alert variant="destructive" className="mb-3">
                    {flash.error}
                </Alert>
            )}
        </>
    );
}
