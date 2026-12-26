// Titik masuk halaman React (sejak tugas 43). Halaman ada di resources/js/pages/<Nama>.tsx,
// dipanggil dari controller dengan Inertia::render('<Nama>', [...]).
// Huruf Inter dari paket npm, tanpa CDN (tugas 87). Sejak tugas 95 paket @fontsource/inter, karena tema tweakcn
// memanggil nama huruf "Inter" (paket @fontsource-variable/inter mendaftarkan "Inter Variable").
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import { createInertiaApp } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';
import type { ComponentType } from 'react';
import { watchBackButton } from '@/lib/back';
import { waitForFonts } from '@/lib/fonts';
import { watchKeyboard } from '@/lib/keyboard';
import { removeOfflineData } from '@/lib/remove-offline-data';

// Tandai <html data-keyboard="open"> selama keyboard HP terbuka (tugas 67).
watchKeyboard();

// Sebelum createInertiaApp: tombol kembali diperiksa di sini dulu, baru diteruskan ke Inertia.
watchBackButton();

const appName = document.querySelector('meta[name="application-name"]')?.getAttribute('content') ?? 'Catatan Toko';
const pages = import.meta.glob<{ default: ComponentType }>('./pages/**/*.tsx');

createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    resolve: async (name) => {
        const page = pages[`./pages/${name}.tsx`];

        if (!page) {
            throw new Error(`Halaman tidak ditemukan: ${name}`);
        }

        return (await page()).default;
    },
    setup({ el, App, props }) {
        // Halaman pertama digambar setelah huruf Inter siap, agar tidak berkedip saat aplikasi dibuka.
        void waitForFonts(document.fonts).then(() => createRoot(el).render(<App {...props} />));
    },
    progress: { color: '#3b82f6' },
});

// Copot service worker lama dari perangkat yang pernah memakai mode offline (tugas 82).
removeOfflineData().catch(() => undefined);
