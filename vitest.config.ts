import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

// Tes unit TypeScript (sejak tugas 53): npm run test:unit. Berjalan di Node dengan IndexedDB tiruan (fake-indexeddb).
export default defineConfig({
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./resources/js', import.meta.url)),
        },
    },
    test: {
        include: ['tests/js/**/*.test.ts'],
        environment: 'node',
        setupFiles: ['fake-indexeddb/auto'],
    },
});
