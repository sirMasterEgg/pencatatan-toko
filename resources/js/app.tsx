// Titik masuk halaman React (sejak tugas 43). Halaman ada di resources/js/pages/<Nama>.tsx,
// dipanggil dari controller dengan Inertia::render('<Nama>', [...]).
import { createInertiaApp } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';
import type { ComponentType } from 'react';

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
