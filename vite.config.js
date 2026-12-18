import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath } from 'node:url';

// Halaman cadangan saat offline (tugas 52). Dibangun Vite ke public/build/resources/offline.html.
const OFFLINE_PAGE = '/build/resources/offline.html';

export default defineConfig({
    plugins: [
        laravel({
            // app.css + app.js: halaman Blade lama (Bootstrap). tailwind.css + app.tsx: halaman React (sejak tugas 43).
            // offline.html: cangkang halaman offline (sejak tugas 52).
            input: ['resources/css/app.css', 'resources/js/app.js', 'resources/css/tailwind.css', 'resources/js/app.tsx', 'resources/offline.html'],
            refresh: true,
        }),
        react(),
        tailwindcss(),
        // PWA (tugas 52): service worker ditulis ke public/sw.js agar cakupannya seluruh situs ("/").
        VitePWA({
            outDir: 'public',
            base: '/',
            scope: '/',
            buildBase: '/build/',
            registerType: 'autoUpdate',
            injectRegister: false,
            // Manifest ditulis sendiri di public/manifest.webmanifest.
            manifest: false,
            workbox: {
                globDirectory: 'public',
                globPatterns: ['build/assets/*.{js,css}', 'build/resources/offline.html', 'icons/*.png'],
                clientsClaim: true,
                skipWaiting: true,
                // Halaman dari server tidak disimpan: selalu diminta ke server.
                // Jika gagal (offline), tampilkan cangkang halaman offline.
                navigateFallback: null,
                runtimeCaching: [
                    {
                        urlPattern: ({ request }) => request.mode === 'navigate',
                        handler: 'NetworkOnly',
                        options: { precacheFallback: { fallbackURL: OFFLINE_PAGE } },
                    },
                ],
            },
        }),
    ],
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./resources/js', import.meta.url)),
        },
    },
    server: {
        watch: {
            ignored: ['**/storage/framework/views/**'],
        },
    },
});
