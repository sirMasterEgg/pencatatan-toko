import { usePage } from '@inertiajs/react';
import { Alert } from '@/components/ui/alert';
import type { SharedProps } from '@/types';

// Pesan sukses dan galat dari session('success') dan session('error') (tugas 43).
export function FlashMessages() {
    const { flash } = usePage<SharedProps>().props;

    return (
        <>
            {flash.success && (
                <Alert variant="success" className="mb-3">
                    {flash.success}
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
