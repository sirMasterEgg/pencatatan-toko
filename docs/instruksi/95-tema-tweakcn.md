# Tugas 95: Tema tweakcn Modern Minimal dan Skrip Perbaikan Import cn

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, `00f-aturan-tanpa-offline.md`, `00g-aturan-tema-dan-hp-kecil.md`, lalu `00h-aturan-shadcn-resmi.md`.
Prasyarat: tugas 01 sampai 94 selesai.

## Tujuan

Pemilik memutuskan: komponen shadcn/ui resmi apa adanya, dengan gaya dari tema tweakcn saja (`00h` bagian 1 dan 2). Tugas ini menyiapkan dasarnya tanpa mengubah komponen:

| Bagian | Perubahan |
|---|---|
| Tema | `resources/css/tailwind.css` memakai nilai tweakcn "Modern Minimal" persis: warna oklch, bayangan, tracking, font, radius. Nilainya sama dengan hasil `npx shadcn@4.24.1 add https://tweakcn.com/r/themes/modern-minimal.json`, hanya ditulis rapi. Warna `--success` dan `--warning` tetap ada sebagai tambahan |
| Huruf | Tema memanggil nama huruf `Inter`, sedangkan `@fontsource-variable/inter` mendaftarkan `Inter Variable`. Paket diganti `@fontsource/inter` (bobot 400, 500, 600, 700) |
| Skrip | `scripts/shadcn-perbaiki-cn.mjs`: registry shadcn saat ini menulis `import { cn } from "cn"`. Skrip ini menggantinya menjadi `@/lib/utils`. Dipakai mulai tugas 96 |
| Tes | `tests/e2e/shadcn-resmi.spec.js` (baru). `helpers.js` mendapat `rgbOf()` dan `sameColor()`, karena build meringkas nilai oklch (`oklch(62.31% .188 259.815)`) sehingga warna dibandingkan sebagai RGB |

Tampilan hampir tidak berubah: warna tweakcn sama dengan warna heks sebelumnya. Varian `ios:` tetap ada sampai tugas 97.

### Tes lama yang diubah atau dihapus

- `tests/e2e/hp-kecil.spec.js`, describe "Tugas 87": `--primary` dan latar `body` dibandingkan sebagai RGB dengan `rgbOf()` dan `sameColor()`, huruf cukup mengandung "Inter". Alasan: warna tweakcn ditulis oklch.

## Yang dibuat

- `scripts/shadcn-perbaiki-cn.mjs`
- `tests/e2e/shadcn-resmi.spec.js`

## Yang diubah

- `resources/css/tailwind.css`
- `resources/js/app.tsx`
- `tests/e2e/helpers.js`
- `tests/e2e/hp-kecil.spec.js`
- `package.json`
- `package-lock.json`

## Langkah

### 1. Ganti paket huruf

```bash
npm uninstall @fontsource-variable/inter
npm install @fontsource/inter@^5.3.2
```

Tema tweakcn tidak perlu dipasang lewat CLI: isi `tailwind.css` di bawah sudah memuat nilainya.

### 2. Ubahan kode

Terapkan berurutan, file demi file (`00h` bagian 8).

#### `resources/css/tailwind.css`

Ganti seluruh isi file dengan:

```css
/* Gaya halaman React (sejak tugas 43): Tailwind CSS v4 dengan tema shadcn/ui.
   Sejak tugas 95: tema tweakcn "Modern Minimal" apa adanya, dari
   npx shadcn@4.24.1 add https://tweakcn.com/r/themes/modern-minimal.json
   Satu-satunya tambahan di luar tweakcn: warna status --success dan --warning (lihat 00h bagian 2). */
@import 'tailwindcss';
@import 'tw-animate-css';

@source '../views/inertia.blade.php';
@source '../js';

@custom-variant dark (&:is(.dark *));

/* iPhone dan iPad (tugas 66). Hanya untuk letak tombol Catat. Dihapus di tugas 97. */
@custom-variant ios (&:where([data-platform="ios"] *));

/* Keyboard HP sedang terbuka (tugas 67). Atribut data-keyboard dipasang lib/keyboard.ts. */
@custom-variant keyboard (&:where([data-keyboard="open"] *));

:root {
    --background: oklch(1 0 0);
    --foreground: oklch(0.3211 0 0);
    --card: oklch(1 0 0);
    --card-foreground: oklch(0.3211 0 0);
    --popover: oklch(1 0 0);
    --popover-foreground: oklch(0.3211 0 0);
    --primary: oklch(0.6231 0.188 259.8145);
    --primary-foreground: oklch(1 0 0);
    --secondary: oklch(0.967 0.0029 264.5419);
    --secondary-foreground: oklch(0.4461 0.0263 256.8018);
    --muted: oklch(0.9846 0.0017 247.8389);
    --muted-foreground: oklch(0.551 0.0234 264.3637);
    --accent: oklch(0.9514 0.025 236.8242);
    --accent-foreground: oklch(0.3791 0.1378 265.5222);
    --destructive: oklch(0.6368 0.2078 25.3313);
    --destructive-foreground: oklch(1 0 0);
    --border: oklch(0.9276 0.0058 264.5313);
    --input: oklch(0.9276 0.0058 264.5313);
    --ring: oklch(0.6231 0.188 259.8145);
    --chart-1: oklch(0.6231 0.188 259.8145);
    --chart-2: oklch(0.5461 0.2152 262.8809);
    --chart-3: oklch(0.4882 0.2172 264.3763);
    --chart-4: oklch(0.4244 0.1809 265.6377);
    --chart-5: oklch(0.3791 0.1378 265.5222);
    --radius: 0.375rem;
    --sidebar: oklch(0.9846 0.0017 247.8389);
    --sidebar-foreground: oklch(0.3211 0 0);
    --sidebar-primary: oklch(0.6231 0.188 259.8145);
    --sidebar-primary-foreground: oklch(1 0 0);
    --sidebar-accent: oklch(0.9514 0.025 236.8242);
    --sidebar-accent-foreground: oklch(0.3791 0.1378 265.5222);
    --sidebar-border: oklch(0.9276 0.0058 264.5313);
    --sidebar-ring: oklch(0.6231 0.188 259.8145);
    --font-sans: Inter, sans-serif;
    --font-serif: Source Serif 4, serif;
    --font-mono: JetBrains Mono, monospace;
    --shadow-color: oklch(0 0 0);
    --shadow-opacity: 0.1;
    --shadow-blur: 3px;
    --shadow-spread: 0px;
    --shadow-offset-x: 0;
    --shadow-offset-y: 1px;
    --letter-spacing: 0em;
    --spacing: 0.25rem;
    --shadow-2xs: 0 1px 3px 0px hsl(0 0% 0% / 0.05);
    --shadow-xs: 0 1px 3px 0px hsl(0 0% 0% / 0.05);
    --shadow-sm: 0 1px 3px 0px hsl(0 0% 0% / 0.1), 0 1px 2px -1px hsl(0 0% 0% / 0.1);
    --shadow: 0 1px 3px 0px hsl(0 0% 0% / 0.1), 0 1px 2px -1px hsl(0 0% 0% / 0.1);
    --shadow-md: 0 1px 3px 0px hsl(0 0% 0% / 0.1), 0 2px 4px -1px hsl(0 0% 0% / 0.1);
    --shadow-lg: 0 1px 3px 0px hsl(0 0% 0% / 0.1), 0 4px 6px -1px hsl(0 0% 0% / 0.1);
    --shadow-xl: 0 1px 3px 0px hsl(0 0% 0% / 0.1), 0 8px 10px -1px hsl(0 0% 0% / 0.1);
    --shadow-2xl: 0 1px 3px 0px hsl(0 0% 0% / 0.25);
    --tracking-normal: 0em;

    /* Tambahan di luar tweakcn (keputusan pemilik, tugas 95): warna status untuk lencana dan peringatan saja. */
    --success: oklch(0.527 0.154 150.069);
    --warning: oklch(0.769 0.188 70.08);
}

/* Mode gelap dari tweakcn. Aplikasi belum punya tombol mode gelap (di luar lingkup), jadi blok ini belum terpakai. */
.dark {
    --background: oklch(0.2046 0 0);
    --foreground: oklch(0.9219 0 0);
    --card: oklch(0.2686 0 0);
    --card-foreground: oklch(0.9219 0 0);
    --popover: oklch(0.2686 0 0);
    --popover-foreground: oklch(0.9219 0 0);
    --primary: oklch(0.6231 0.188 259.8145);
    --primary-foreground: oklch(1 0 0);
    --secondary: oklch(0.2686 0 0);
    --secondary-foreground: oklch(0.9219 0 0);
    --muted: oklch(0.2393 0 0);
    --muted-foreground: oklch(0.7155 0 0);
    --accent: oklch(0.3791 0.1378 265.5222);
    --accent-foreground: oklch(0.8823 0.0571 254.1284);
    --destructive: oklch(0.6368 0.2078 25.3313);
    --destructive-foreground: oklch(1 0 0);
    --border: oklch(0.3715 0 0);
    --input: oklch(0.3715 0 0);
    --ring: oklch(0.6231 0.188 259.8145);
    --chart-1: oklch(0.7137 0.1434 254.624);
    --chart-2: oklch(0.6231 0.188 259.8145);
    --chart-3: oklch(0.5461 0.2152 262.8809);
    --chart-4: oklch(0.4882 0.2172 264.3763);
    --chart-5: oklch(0.4244 0.1809 265.6377);
    --radius: 0.375rem;
    --sidebar: oklch(0.2046 0 0);
    --sidebar-foreground: oklch(0.9219 0 0);
    --sidebar-primary: oklch(0.6231 0.188 259.8145);
    --sidebar-primary-foreground: oklch(1 0 0);
    --sidebar-accent: oklch(0.3791 0.1378 265.5222);
    --sidebar-accent-foreground: oklch(0.8823 0.0571 254.1284);
    --sidebar-border: oklch(0.3715 0 0);
    --sidebar-ring: oklch(0.6231 0.188 259.8145);
    --font-sans: Inter, sans-serif;
    --font-serif: Source Serif 4, serif;
    --font-mono: JetBrains Mono, monospace;
    --shadow-color: oklch(0 0 0);
    --shadow-opacity: 0.1;
    --shadow-blur: 3px;
    --shadow-spread: 0px;
    --shadow-offset-x: 0;
    --shadow-offset-y: 1px;
    --letter-spacing: 0em;
    --spacing: 0.25rem;
    --shadow-2xs: 0 1px 3px 0px hsl(0 0% 0% / 0.05);
    --shadow-xs: 0 1px 3px 0px hsl(0 0% 0% / 0.05);
    --shadow-sm: 0 1px 3px 0px hsl(0 0% 0% / 0.1), 0 1px 2px -1px hsl(0 0% 0% / 0.1);
    --shadow: 0 1px 3px 0px hsl(0 0% 0% / 0.1), 0 1px 2px -1px hsl(0 0% 0% / 0.1);
    --shadow-md: 0 1px 3px 0px hsl(0 0% 0% / 0.1), 0 2px 4px -1px hsl(0 0% 0% / 0.1);
    --shadow-lg: 0 1px 3px 0px hsl(0 0% 0% / 0.1), 0 4px 6px -1px hsl(0 0% 0% / 0.1);
    --shadow-xl: 0 1px 3px 0px hsl(0 0% 0% / 0.1), 0 8px 10px -1px hsl(0 0% 0% / 0.1);
    --shadow-2xl: 0 1px 3px 0px hsl(0 0% 0% / 0.25);
}

@theme inline {
    --color-background: var(--background);
    --color-foreground: var(--foreground);
    --color-card: var(--card);
    --color-card-foreground: var(--card-foreground);
    --color-popover: var(--popover);
    --color-popover-foreground: var(--popover-foreground);
    --color-primary: var(--primary);
    --color-primary-foreground: var(--primary-foreground);
    --color-secondary: var(--secondary);
    --color-secondary-foreground: var(--secondary-foreground);
    --color-muted: var(--muted);
    --color-muted-foreground: var(--muted-foreground);
    --color-accent: var(--accent);
    --color-accent-foreground: var(--accent-foreground);
    --color-destructive: var(--destructive);
    --color-destructive-foreground: var(--destructive-foreground);
    --color-border: var(--border);
    --color-input: var(--input);
    --color-ring: var(--ring);
    --color-chart-1: var(--chart-1);
    --color-chart-2: var(--chart-2);
    --color-chart-3: var(--chart-3);
    --color-chart-4: var(--chart-4);
    --color-chart-5: var(--chart-5);
    --color-sidebar: var(--sidebar);
    --color-sidebar-foreground: var(--sidebar-foreground);
    --color-sidebar-primary: var(--sidebar-primary);
    --color-sidebar-primary-foreground: var(--sidebar-primary-foreground);
    --color-sidebar-accent: var(--sidebar-accent);
    --color-sidebar-accent-foreground: var(--sidebar-accent-foreground);
    --color-sidebar-border: var(--sidebar-border);
    --color-sidebar-ring: var(--sidebar-ring);

    --font-sans: var(--font-sans);
    --font-mono: var(--font-mono);
    --font-serif: var(--font-serif);

    --radius-sm: calc(var(--radius) - 4px);
    --radius-md: calc(var(--radius) - 2px);
    --radius-lg: var(--radius);
    --radius-xl: calc(var(--radius) + 4px);

    --shadow-2xs: var(--shadow-2xs);
    --shadow-xs: var(--shadow-xs);
    --shadow-sm: var(--shadow-sm);
    --shadow: var(--shadow);
    --shadow-md: var(--shadow-md);
    --shadow-lg: var(--shadow-lg);
    --shadow-xl: var(--shadow-xl);
    --shadow-2xl: var(--shadow-2xl);

    --tracking-tighter: calc(var(--tracking-normal) - 0.05em);
    --tracking-tight: calc(var(--tracking-normal) - 0.025em);
    --tracking-normal: var(--tracking-normal);
    --tracking-wide: calc(var(--tracking-normal) + 0.025em);
    --tracking-wider: calc(var(--tracking-normal) + 0.05em);
    --tracking-widest: calc(var(--tracking-normal) + 0.1em);

    /* Tambahan di luar tweakcn: kelas bg-success, bg-warning, border-warning, dan seterusnya. */
    --color-success: var(--success);
    --color-warning: var(--warning);
}

@layer base {
    * {
        @apply border-border outline-ring/50;
    }
    body {
        @apply bg-background font-sans wrap-break-word text-foreground;
        letter-spacing: var(--tracking-normal);
    }
}

/* Tabel bertumpuk di HP (tugas 90): <Table data-stack> dengan <TableCell data-label="...">.
   Dihapus di tugas 100 (tabel resmi shadcn digulir ke samping di HP). */
@media (width < 48rem) {
    [data-slot='table'][data-stack] thead {
        @apply sr-only;
    }
    [data-slot='table'][data-stack] tbody,
    [data-slot='table'][data-stack] tr {
        display: block;
    }
    [data-slot='table'][data-stack] tr {
        @apply px-3 py-2;
    }
    [data-slot='table'][data-stack] td {
        @apply flex items-start justify-between gap-3 px-0 py-1 text-right wrap-anywhere whitespace-normal;
    }
    [data-slot='table'][data-stack] td[data-label]::before {
        content: attr(data-label) / '';
        @apply shrink-0 text-left font-medium text-muted-foreground;
    }
}
```

#### `resources/js/app.tsx`

Ganti (1 dari 1):

```tsx
// Titik masuk halaman React (sejak tugas 43). Halaman ada di resources/js/pages/<Nama>.tsx,
// dipanggil dari controller dengan Inertia::render('<Nama>', [...]).
// Huruf Inter dari paket npm, tanpa CDN (tugas 87).
import '@fontsource-variable/inter';
import { createInertiaApp } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';
import type { ComponentType } from 'react';
```

menjadi:

```tsx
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
```

#### `scripts/shadcn-perbaiki-cn.mjs` (file baru)

Isi lengkap:

```js
// Jalankan setelah setiap `npx shadcn@4.24.1 add ...` (sejak tugas 95): node scripts/shadcn-perbaiki-cn.mjs
//
// Registry resmi shadcn (gaya new-york-v4) saat ini menulis `import { cn } from "cn"` di setiap komponen
// dan memasang paket npm asing bernama "cn". Proyek ini memakai cn() dari @/lib/utils.
// Skrip ini hanya mengganti baris import itu. Isi komponen tidak diubah.
// Paket "cn" dicopot terpisah: npm uninstall cn
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const folders = ['resources/js/components/ui', 'resources/js/hooks'];
const pattern = /from\s+["']cn["']/g;
let changed = 0;

function visit(path) {
    if (statSync(path).isDirectory()) {
        readdirSync(path).forEach((name) => visit(join(path, name)));

        return;
    }

    if (!/\.(ts|tsx)$/.test(path)) {
        return;
    }

    const text = readFileSync(path, 'utf8');

    if (text.match(pattern)) {
        writeFileSync(path, text.replaceAll(pattern, 'from "@/lib/utils"'));
        console.log(`diperbaiki: ${path}`);
        changed++;
    }
}

folders.filter((folder) => existsSync(folder)).forEach(visit);
console.log(changed === 0 ? 'Tidak ada import "cn" yang perlu diperbaiki.' : `${changed} file diperbaiki.`);
```

#### `tests/e2e/helpers.js`

Ganti (1 dari 1):

```js
    await dialog.waitFor({ state: 'hidden' });
}

// Tugas 90 sampai 94: elemen yang keluar dari tepi kiri atau kanan layar, juga yang tidak membuat halaman bisa digulir
// mendatar (misalnya terpotong overflow-hidden). Elemen di dalam wadah gulir mendatar (overflow-x auto/scroll) diabaikan,
// begitu juga bilah progres Inertia (#nprogress) yang meluncur dari kiri layar sesaat setelah pindah halaman.
```

menjadi:

```js
    await dialog.waitFor({ state: 'hidden' });
}

// Tugas 95: warna sebagai [r, g, b] (0 sampai 255). Warna tema tweakcn ditulis browser sebagai oklch, dan nilainya
// diringkas saat build, jadi dibandingkan setelah digambar ke kanvas. property boleh variabel CSS, misalnya '--primary'.
export function rgbOf(locator, property = 'background-color') {
    return locator.evaluate((el, p) => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.fillStyle = getComputedStyle(el).getPropertyValue(p).trim();
        ctx.fillRect(0, 0, 1, 1);
        return Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3));
    }, property);
}

// Tugas 95: dua warna [r, g, b] dianggap sama jika setiap kanal berbeda paling banyak 2 (pembulatan oklch ke RGB).
export function sameColor(actual, expected) {
    return actual.every((value, i) => Math.abs(value - expected[i]) <= 2);
}

// Tugas 90 sampai 94: elemen yang keluar dari tepi kiri atau kanan layar, juga yang tidak membuat halaman bisa digulir
// mendatar (misalnya terpotong overflow-hidden). Elemen di dalam wadah gulir mendatar (overflow-x auto/scroll) diabaikan,
// begitu juga bilah progres Inertia (#nprogress) yang meluncur dari kiri layar sesaat setelah pindah halaman.
```

#### `tests/e2e/hp-kecil.spec.js`

Ganti (1 dari 4):

```js
import { test, expect } from '@playwright/test';
import { answerConfirm, overflowingElements } from './helpers.js';

// Tugas 87 sampai 94: tema Modern Minimal, komponen shadcn, dan tampilan rapi di HP kecil (320px).
// Proyek e2e memakai Pixel 5 (Android). iPhone ditiru dengan user agent saja (tanpa WebKit).
```

menjadi:

```js
import { test, expect } from '@playwright/test';
import { answerConfirm, overflowingElements, rgbOf, sameColor } from './helpers.js';

// Tugas 87 sampai 94: tema Modern Minimal, komponen shadcn, dan tampilan rapi di HP kecil (320px).
// Proyek e2e memakai Pixel 5 (Android). iPhone ditiru dengan user agent saja (tanpa WebKit).
```

Ganti (2 dari 4):

```js
test.describe('Tugas 87: tema Modern Minimal', () => {
    test('Android: warna biru #3b82f6, huruf Inter, sudut 6px, latar putih', async ({ page }) => {
        await page.goto('/transactions');
        expect((await css(page.locator('html'), '--primary')).trim()).toBe('#3b82f6');
        expect(await css(page.locator('body'), 'font-family')).toContain('Inter Variable');
        expect(await css(page.locator('body'), 'background-color')).toBe('rgb(255, 255, 255)');
        await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#ffffff');
        const button = page.getByRole('main').getByRole('link', { name: 'Transaksi baru', exact: true });
        expect(await radius(button)).toBe(6);
```

menjadi:

```js
test.describe('Tugas 87: tema Modern Minimal', () => {
    test('Android: warna biru #3b82f6, huruf Inter, sudut 6px, latar putih', async ({ page }) => {
        await page.goto('/transactions');
        // Sejak tugas 95 warna ditulis tweakcn sebagai oklch (sama dengan #3b82f6), jadi dibandingkan sebagai RGB.
        expect(sameColor(await rgbOf(page.locator('html'), '--primary'), [59, 130, 246])).toBe(true);
        expect(await css(page.locator('body'), 'font-family')).toContain('Inter');
        expect(sameColor(await rgbOf(page.locator('body')), [255, 255, 255])).toBe(true);
        await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#ffffff');
        const button = page.getByRole('main').getByRole('link', { name: 'Transaksi baru', exact: true });
        expect(await radius(button)).toBe(6);
```

Ganti (3 dari 4):

```js
            const button = page.getByRole('main').getByRole('link', { name: 'Transaksi baru', exact: true });
            expect(await radius(button)).toBe(6);
            expect(await css(page.locator('main h1'), 'font-size')).toBe('24px');
            expect(await css(page.locator('body'), 'background-color')).toBe('rgb(255, 255, 255)');
            await page.goto('/products/create');
            expect(await css(page.locator('[data-slot="card"]').first(), 'border-top-color')).not.toBe(
                'rgba(0, 0, 0, 0)',
```

menjadi:

```js
            const button = page.getByRole('main').getByRole('link', { name: 'Transaksi baru', exact: true });
            expect(await radius(button)).toBe(6);
            expect(await css(page.locator('main h1'), 'font-size')).toBe('24px');
            expect(sameColor(await rgbOf(page.locator('body')), [255, 255, 255])).toBe(true);
            await page.goto('/products/create');
            expect(await css(page.locator('[data-slot="card"]').first(), 'border-top-color')).not.toBe(
                'rgba(0, 0, 0, 0)',
```

Ganti (4 dari 4):

```js
                .getByRole('link', { name: 'Beranda', exact: true });
            await expect(home).toHaveCSS('font-size', '12px');
            // bg-accent = #e0f2fe.
            await expect(home.locator('span').first()).toHaveCSS('background-color', 'rgb(224, 242, 254)');
            await page.getByRole('button', { name: 'Buka menu' }).click();
            await page.locator('#mainNav').getByRole('button', { name: 'Batal' }).click();
            await expect(page.locator('#mainNav')).toHaveCount(0);
```

menjadi:

```js
                .getByRole('link', { name: 'Beranda', exact: true });
            await expect(home).toHaveCSS('font-size', '12px');
            // bg-accent = #e0f2fe.
            expect(sameColor(await rgbOf(home.locator('span').first()), [224, 242, 254])).toBe(true);
            await page.getByRole('button', { name: 'Buka menu' }).click();
            await page.locator('#mainNav').getByRole('button', { name: 'Batal' }).click();
            await expect(page.locator('#mainNav')).toHaveCount(0);
```

#### `tests/e2e/shadcn-resmi.spec.js` (file baru)

Isi lengkap:

```js
import { test, expect } from '@playwright/test';
import { rgbOf, sameColor } from './helpers.js';

// Tugas 95 sampai 102: komponen shadcn resmi apa adanya dan tema tweakcn "Modern Minimal".
// Proyek e2e memakai Pixel 5 (Android, lebar 393px).
const css = (locator, property) => locator.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), property);

test.describe('Tugas 95: tema tweakcn Modern Minimal', () => {
    test('warna, bayangan, dan huruf dari tweakcn, ditambah warna status', async ({ page }) => {
        await page.goto('/');
        const root = page.locator('html');
        // Nilai tweakcn: primary oklch(0.6231 0.188 259.8145) = #3b82f6, foreground oklch(0.3211 0 0) = #333333.
        expect(sameColor(await rgbOf(root, '--primary'), [59, 130, 246])).toBe(true);
        expect(sameColor(await rgbOf(root, '--foreground'), [51, 51, 51])).toBe(true);
        expect(sameColor(await rgbOf(root, '--accent'), [224, 242, 254])).toBe(true);
        expect((await css(root, '--shadow-color')).trim()).not.toBe('');
        expect((await css(root, '--tracking-normal')).trim()).not.toBe('');
        // Tambahan di luar tweakcn: warna status.
        expect(sameColor(await rgbOf(root, '--success'), [0, 0, 0])).toBe(false);
        expect(sameColor(await rgbOf(root, '--warning'), [0, 0, 0])).toBe(false);

        expect(await css(page.locator('body'), 'font-family')).toContain('Inter');
        const loaded = await page.evaluate(async () => {
            await document.fonts.ready;
            return [...document.fonts].some(
                (font) => font.family.replace(/"/g, '') === 'Inter' && font.status === 'loaded',
            );
        });
        expect(loaded).toBe(true);
    });
});
```


### 3. Rapikan format

```bash
npx vp fmt scripts/shadcn-perbaiki-cn.mjs tests/e2e/shadcn-resmi.spec.js resources/js/app.tsx tests/e2e/helpers.js tests/e2e/hp-kecil.spec.js
```

## Pemeriksaan manual

Buka beranda di HP dan laptop. Warna biru, latar putih, dan huruf Inter sama seperti sebelumnya. Di tab Network, file huruf `inter-latin-400-normal` (dan 500, 600, 700) termuat.

## Kriteria selesai

- [ ] `grep -rn "fontsource-variable" resources package.json` kosong.
- [ ] `npm run check` tanpa galat, peringatan tidak lebih dari 12.
- [ ] `npm run typecheck` lulus.
- [ ] `npm run test:unit` lulus (82 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus (393 tes).
- [ ] `npm run test:e2e` lulus (107 tes termasuk `setup`).

## Jangan lakukan

- Jangan mengubah nilai warna, bayangan, atau radius di `tailwind.css`. Semuanya dari tweakcn.
- Jangan memasang komponen shadcn di tugas ini.
- Jangan menghapus varian `ios:` (masih dipakai `app-layout.tsx` sampai tugas 97).
