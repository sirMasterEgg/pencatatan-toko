import { usePage } from '@inertiajs/react';
import { StatusAlert } from '@/components/status-alert';
import { Alert, AlertDescription } from '@/components/ui/alert';
import type { SharedProps } from '@/types';

// Pesan sukses dan galat dari session('success') dan session('error') (tugas 43).
export function FlashMessages() {
    const { flash } = usePage<SharedProps>().props;

    return (
        <>
            {flash.success && (
                <StatusAlert variant="success" className="mb-3">
                    <AlertDescription>{flash.success}</AlertDescription>
                </StatusAlert>
            )}
            {flash.error && (
                <Alert variant="destructive" className="mb-3">
                    <AlertDescription>{flash.error}</AlertDescription>
                </Alert>
            )}
        </>
    );
}
