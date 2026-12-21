import type { ReactNode } from 'react';
import { ConnectionBanner } from '@/components/connection-banner';
import { FlashMessages } from '@/components/flash-messages';

// Tata letak halaman tamu (login), tanpa navbar (tugas 43).
// Di tablet dan laptop isinya di tengah layar (tugas 61).
export default function GuestLayout({ children }: { children: ReactNode }) {
    return (
        <main className="mx-auto w-full max-w-5xl px-3 py-3 md:flex md:min-h-svh md:flex-col md:justify-center md:py-10">
            <ConnectionBanner />
            <FlashMessages />
            {children}
        </main>
    );
}
