import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { fileURLToPath } from 'node:url';
import { defineConfig, lazyPlugins } from 'vite-plus';

// Plugin aplikasi untuk vp dev dan vp build.
function appPlugins() {
    return [
        laravel({
            // tailwind.css + app.tsx: semua halaman React.
            input: ['resources/css/tailwind.css', 'resources/js/app.tsx'],
            refresh: true,
        }),
        react(),
        tailwindcss(),
    ];
}

export default defineConfig({
    // Tes unit (vp test) tidak memuat plugin aplikasi, sama seperti vitest.config.ts dulu.
    // Plugin Laravel menolak berjalan di dev server saat CI=true, dan vp test memakai dev server.
    plugins: lazyPlugins(() => (process.env.VITEST ? [] : appPlugins())),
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
    // Tes unit TypeScript (sejak tugas 53): npm run test:unit (vp test).
    test: {
        include: ['tests/js/**/*.test.ts'],
        environment: 'node',
    },
    lint: {
        ignorePatterns: [
            'vendor/**',
            'node_modules/**',
            'public/**',
            'storage/**',
            'resources/js/components/ui/*',
            // Hook resmi shadcn dari Sidebar (tugas 97), sama seperti components/ui: tidak dilint.
            'resources/js/hooks/use-mobile.ts',
        ],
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
            'resources/js/components/ui/*',
            'resources/js/hooks/use-mobile.ts',
        ],
        sortTailwindcss: {
            functions: ['clsx', 'cn', 'cva'],
            stylesheet: 'resources/css/tailwind.css',
        },
    },
});
