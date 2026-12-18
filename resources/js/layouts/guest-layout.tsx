import type { ReactNode } from 'react';
import { FlashMessages } from '@/components/flash-messages';

// Tata letak halaman tamu (login), tanpa navbar (tugas 43).
export default function GuestLayout({ children }: { children: ReactNode }) {
    return (
        <main className="mx-auto w-full max-w-5xl px-3 py-3">
            <FlashMessages />
            {children}
        </main>
    );
}
