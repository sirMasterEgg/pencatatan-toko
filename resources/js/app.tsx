// Titik masuk halaman React (sejak tugas 43). Halaman ada di resources/js/pages/<Nama>.tsx,
// dipanggil dari controller dengan Inertia::render('<Nama>', [...]).
import { createInertiaApp, router } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';
import type { ComponentType } from 'react';
import { watchKeyboard } from '@/lib/keyboard';
import { applyPlatform } from '@/lib/platform';

// Tandai platform di <html data-platform> sebelum halaman pertama digambar (tugas 66).
applyPlatform();
// Tandai <html data-keyboard="open"> selama keyboard HP terbuka (tugas 67).
watchKeyboard();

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
        createRoot(el).render(<App {...props} />);
    },
    progress: { color: '#0f172a' },
});

// Service worker untuk PWA dan halaman offline (tugas 52). Hanya di hasil build, bukan saat npm run dev.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
    navigator.serviceWorker.register('/sw.js', { scope: '/' });
}

// Pindah halaman gagal karena tidak ada koneksi: buka /offline (service worker menampilkan halaman offline).
router.on('networkError', (event) => {
    event.preventDefault();
    window.location.assign('/offline');
});
