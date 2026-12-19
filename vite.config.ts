import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { fileURLToPath } from 'node:url';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig, lazyPlugins } from 'vite-plus';

// Halaman cadangan saat offline (tugas 52). Dibangun Vite ke public/build/resources/offline.html.
const OFFLINE_PAGE = '/build/resources/offline.html';

export default defineConfig({
    plugins: lazyPlugins(() => [
        laravel({
            // tailwind.css + app.tsx: semua halaman React. offline.html: cangkang halaman offline (tugas 52).
            input: ['resources/css/tailwind.css', 'resources/js/app.tsx', 'resources/offline.html'],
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
    ]),
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./resources/js', import.meta.url)),
        },
    },
    server: {
        watch: {
            ignored: ['**/storage/framework/views/**', '**/vendor/**', '**/.claude/**'],
        },
    },
    // Tes unit TypeScript (sejak tugas 53): npm run test:unit (vp test). Berjalan di Node dengan IndexedDB tiruan (fake-indexeddb).
    test: {
        include: ['tests/js/**/*.test.ts'],
        environment: 'node',
        setupFiles: ['fake-indexeddb/auto'],
    },
    lint: {
        ignorePatterns: ['vendor/**', 'node_modules/**', 'public/**', 'storage/**', 'resources/js/components/ui/*'],
        options: {
            typeAware: true,
        },
    },
    fmt: {
        printWidth: 120,
        tabWidth: 4,
        singleQuote: true,
        semi: true,
        singleAttributePerLine: false,
        htmlWhitespaceSensitivity: 'css',
        ignorePatterns: [
            '.github/**',
            '**/*.md',
            'composer.json',
            'composer.lock',
            'package-lock.json',
            'public/**',
            'storage/**',
            'resources/views/**',
            // Cangkang offline (tugas 52): isinya diperiksa persis oleh PwaTest.
            'resources/offline.html',
            'resources/js/components/ui/*',
        ],
        sortTailwindcss: {
            functions: ['clsx', 'cn', 'cva'],
            stylesheet: 'resources/css/tailwind.css',
        },
    },
});
