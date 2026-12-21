# Tugas 43: Pasang Inertia, React, TypeScript, Tailwind, dan shadcn/ui

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, lalu `00b-aturan-react-offline.md`
Prasyarat: tugas 01 sampai 42 selesai.

## Tujuan

Ini tugas pertama rangkaian migrasi ke Inertia + React (tugas 43 sampai 50) dan offline-first (tugas 51 sampai 58). Gambaran besarnya ada di `00b-aturan-react-offline.md`.

Di tugas ini Anda memasang semua alat untuk halaman React, lalu memindahkan **satu** halaman saja sebagai bukti: halaman masuk (`/login`). Semua halaman lain tetap Blade dan tetap jalan seperti biasa.

| Hal | Aturan |
|---|---|
| Halaman React | Hanya `/login` (komponen `auth/login`) |
| Halaman Blade | Semua halaman lain, tidak diubah |
| Gaya halaman React | Tailwind CSS v4 dengan komponen shadcn/ui yang ditulis tangan (tanpa CLI shadcn) |
| Gaya halaman Blade | Tetap Bootstrap. Tailwind tidak dimuat di halaman Blade, Bootstrap tidak dimuat di halaman React |
| Pindah dari React ke Blade | Otomatis muat ulang penuh lewat middleware `FullReloadForBladePages` dan halaman kecil `full-reload` |
| SSR (server-side rendering) | Tidak dipakai. Jangan menjalankan `inertia:start-ssr` |

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 00, bagian 4 | Paket hanya `livewire/livewire`, `bootstrap`, `@popperjs/core` | Ditambah paket di langkah 1. Daftar lengkapnya di `00b-aturan-react-offline.md` |
| 00, bagian 13 | Jangan memakai Tailwind, jangan memakai starter kit React | Tailwind boleh, hanya di halaman React. Starter kit tetap dilarang: semua file ditulis sendiri sesuai tugas ini |
| 03, halaman login | `resources/views/auth/login.blade.php` | Diganti `resources/js/pages/auth/login.tsx`. File Blade dihapus |
| 40, judul tab | `<title>` ditulis Blade | Halaman React menulis judul lewat `<Head title="..." />`, hasilnya tetap "Masuk - Catatan Toko" |

Tes lama yang diubah (pengecualian yang diizinkan, karena halaman login tidak lagi berupa HTML Blade):

- `tests/Feature/LoginTest.php`: satu tes, `test_login_page_is_visible_to_guest`.
- `tests/Feature/AppTitleTest.php`: satu tes, `test_browser_tab_title_uses_catatan_toko`.

Tidak ada tes e2e lama yang diubah. Tes e2e dijalankan seperti di tugas 11. Lihat bagian "Tentang tes e2e" di `11-alur-tambah-barang-dan-pelanggan.md`.

## Yang dibuat

- `app/Http/Middleware/HandleInertiaRequests.php`
- `app/Http/Middleware/FullReloadForBladePages.php`
- `resources/views/inertia.blade.php`
- `tsconfig.json`
- `resources/css/tailwind.css`
- `resources/js/app.tsx`
- `resources/js/lib/utils.ts`
- `resources/js/lib/format.ts`
- `resources/js/types/index.ts`
- `resources/js/components/ui/button.tsx`
- `resources/js/components/ui/input.tsx`
- `resources/js/components/ui/textarea.tsx`
- `resources/js/components/ui/label.tsx`
- `resources/js/components/ui/native-select.tsx`
- `resources/js/components/ui/checkbox.tsx`
- `resources/js/components/ui/card.tsx`
- `resources/js/components/ui/badge.tsx`
- `resources/js/components/ui/alert.tsx`
- `resources/js/components/field.tsx`
- `resources/js/components/rupiah-input.tsx`
- `resources/js/components/flash-messages.tsx`
- `resources/js/layouts/guest-layout.tsx`
- `resources/js/pages/auth/login.tsx`
- `resources/js/pages/full-reload.tsx`
- `tests/Feature/InertiaSetupTest.php`
- `tests/e2e/inertia-react.spec.js`

## Yang diubah

- `composer.json`, `composer.lock`, `package.json`, `package-lock.json` (lewat perintah di langkah 1)
- `bootstrap/app.php`
- `vite.config.js`
- `app/Http/Controllers/Auth/LoginController.php`
- `tests/Feature/LoginTest.php`
- `tests/Feature/AppTitleTest.php`
- `README.md` di akar proyek

## Yang dihapus

- `resources/views/auth/login.blade.php` (folder `resources/views/auth` ikut dihapus karena kosong)

## Langkah

### 1. Pasang paket

Jalankan tiga perintah ini persis, satu per satu:

```bash
composer require inertiajs/inertia-laravel:^3.8
```

```bash
npm install @inertiajs/react@^3.11 react@^19.3 react-dom@^19.3 radix-ui@^1.9 class-variance-authority@^0.7 clsx@^2.1 tailwind-merge@^3.7 lucide-react@^1.94
```

```bash
npm install -D typescript@^7.0 @types/react@^19.3 @types/react-dom@^19.3 @vitejs/plugin-react@^6.3 tailwindcss@^4.3 @tailwindcss/vite@^4.3 tw-animate-css@^1.5
```

Jangan menjalankan `npx shadcn` atau `npx shadcn init`. CLI itu mengambil berkas dari internet dan menulis file dengan gaya yang berbeda. Semua komponen shadcn/ui yang dibutuhkan ditulis lengkap di tugas ini.

Jangan menjalankan `php artisan vendor:publish` untuk Inertia. Konfigurasi bawaan paket sudah cukup.

Lalu tambahkan skrip `typecheck` di bagian `"scripts"` pada `package.json`, sehingga bagian itu menjadi:

```json
    "scripts": {
        "build": "vite build",
        "dev": "vite",
        "test:e2e": "playwright test",
        "typecheck": "tsc --noEmit"
    },
```

### 2. Middleware Inertia

Buat `app/Http/Middleware/HandleInertiaRequests.php` dengan isi persis ini:

```php
<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * View Blade pembungkus halaman React (tugas 43).
     */
    protected $rootView = 'inertia';

    /**
     * Data yang tersedia di semua halaman React lewat usePage().props.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'appName' => config('shop.name'),
            'auth' => [
                'user' => $request->user()?->only('id', 'name'),
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
        ];
    }
}
```

Buat `app/Http/Middleware/FullReloadForBladePages.php` dengan isi persis ini. Middleware ini hanya dipakai selama masa campuran dan akan dihapus di tugas 59:

```php
<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

/**
 * Sementara, selama halaman Blade dan React masih bercampur (tugas 43 sampai 59).
 *
 * Jika <Link> atau router Inertia membuka halaman yang masih Blade, server membalas HTML biasa,
 * bukan data Inertia. Middleware ini mengganti balasan itu dengan halaman React kecil "full-reload"
 * yang langsung memuat ulang alamat itu secara penuh, sehingga browser membuka halaman Blade seperti biasa.
 * (Sengaja tidak memakai Inertia::location() / status 409, karena browser mencatatnya sebagai galat konsol.)
 */
class FullReloadForBladePages
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        if ($request->header('X-Inertia')
            && ! $response->headers->has('X-Inertia')
            && $response->getStatusCode() === 200
            && str_contains((string) $response->headers->get('Content-Type'), 'text/html')) {
            return Inertia::render('full-reload', ['url' => $request->fullUrl()])->toResponse($request);
        }

        return $response;
    }
}
```

Buat juga halaman pasangannya, `resources/js/pages/full-reload.tsx`, dengan isi persis ini:

```tsx
import { useEffect } from 'react';

// Halaman sementara (tugas 43 sampai 59): tujuan link masih halaman Blade, jadi muat ulang penuh ke sana.
// Dipakai oleh middleware FullReloadForBladePages. Jangan dipakai dari controller.
export default function FullReload({ url }: { url: string }) {
    useEffect(() => {
        window.location.replace(url);
    }, [url]);

    return null;
}
```

Di `bootstrap/app.php`, ganti:

```php
    ->withMiddleware(function (Middleware $middleware): void {
        //
    })
```

dengan:

```php
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->web(append: [
            \App\Http\Middleware\FullReloadForBladePages::class,
            \App\Http\Middleware\HandleInertiaRequests::class,
        ]);
    })
```

Urutannya penting: `FullReloadForBladePages` harus di atas `HandleInertiaRequests`.

### 3. View pembungkus halaman React

Buat `resources/views/inertia.blade.php` dengan isi persis ini. File ini satu-satunya view Blade untuk semua halaman React. Jangan memakai `@extends('layouts.app')` di sini:

```blade
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="application-name" content="{{ config('shop.name') }}">
    <title inertia>{{ config('shop.name') }}</title>
    @viteReactRefresh
    @vite(['resources/css/tailwind.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
    @inertiaHead
</head>
<body class="bg-muted/40 text-foreground antialiased">
    @inertia
</body>
</html>
```

### 4. Vite dan TypeScript

Ganti seluruh isi `vite.config.js` dengan:

```js
import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
    plugins: [
        laravel({
            // app.css + app.js: halaman Blade lama (Bootstrap). tailwind.css + app.tsx: halaman React (sejak tugas 43).
            input: ['resources/css/app.css', 'resources/js/app.js', 'resources/css/tailwind.css', 'resources/js/app.tsx'],
            refresh: true,
        }),
        react(),
        tailwindcss(),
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
```

Buat `tsconfig.json` di akar proyek dengan isi persis ini:

```json
{
    "compilerOptions": {
        "target": "ES2022",
        "module": "ESNext",
        "moduleResolution": "bundler",
        "jsx": "react-jsx",
        "strict": true,
        "noEmit": true,
        "skipLibCheck": true,
        "isolatedModules": true,
        "esModuleInterop": true,
        "resolveJsonModule": true,
        "lib": ["ES2022", "DOM", "DOM.Iterable"],
        "types": ["vite/client"],
        "paths": {
            "@/*": ["./resources/js/*"]
        }
    },
    "include": ["resources/js/**/*.ts", "resources/js/**/*.tsx"]
}
```

### 5. Tailwind dan tema shadcn/ui

Buat `resources/css/tailwind.css` dengan isi persis ini. Jangan mengubah `resources/css/app.css` (masih dipakai halaman Blade):

```css
/* Gaya halaman React (sejak tugas 43): Tailwind CSS v4 dengan tema shadcn/ui (warna netral). */
@import 'tailwindcss';
@import 'tw-animate-css';

@source '../views/inertia.blade.php';
@source '../js';

@custom-variant dark (&:is(.dark *));

:root {
    --radius: 0.625rem;
    --background: oklch(1 0 0);
    --foreground: oklch(0.145 0 0);
    --card: oklch(1 0 0);
    --card-foreground: oklch(0.145 0 0);
    --popover: oklch(1 0 0);
    --popover-foreground: oklch(0.145 0 0);
    --primary: oklch(0.205 0 0);
    --primary-foreground: oklch(0.985 0 0);
    --secondary: oklch(0.97 0 0);
    --secondary-foreground: oklch(0.205 0 0);
    --muted: oklch(0.97 0 0);
    --muted-foreground: oklch(0.556 0 0);
    --accent: oklch(0.97 0 0);
    --accent-foreground: oklch(0.205 0 0);
    --destructive: oklch(0.577 0.245 27.325);
    --success: oklch(0.527 0.154 150.069);
    --warning: oklch(0.769 0.188 70.08);
    --border: oklch(0.922 0 0);
    --input: oklch(0.922 0 0);
    --ring: oklch(0.708 0 0);
}

@theme inline {
    --radius-sm: calc(var(--radius) - 4px);
    --radius-md: calc(var(--radius) - 2px);
    --radius-lg: var(--radius);
    --radius-xl: calc(var(--radius) + 4px);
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
    --color-success: var(--success);
    --color-warning: var(--warning);
    --color-border: var(--border);
    --color-input: var(--input);
    --color-ring: var(--ring);
}

@layer base {
    * {
        @apply border-border outline-ring/50;
    }
}
```

### 6. Titik masuk React dan pustaka kecil

Buat `resources/js/app.tsx`:

```tsx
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
```

Buat `resources/js/lib/utils.ts`:

```ts
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Gabungkan kelas Tailwind tanpa bentrok (pola shadcn/ui).
export function cn(...inputs: ClassValue[]): string {
    return twMerge(clsx(inputs));
}
```

Buat `resources/js/lib/format.ts`. Fungsi-fungsi ini padanan `App\Support\Format` dan `App\Support\Parse`, dan dipakai semua halaman React berikutnya:

```ts
// Padanan App\Support\Format dan App\Support\Parse untuk halaman React (tugas 43).
// Hasilnya harus sama persis dengan versi PHP.

type NumberLike = number | string | null | undefined;

function groupThousands(digits: string): string {
    return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function toNumber(value: NumberLike): number {
    const n = typeof value === 'number' ? value : Number(value ?? 0);

    return Number.isFinite(n) ? n : 0;
}

/** 248000 menjadi "Rp248.000", -5000 menjadi "Rp-5.000". Sama dengan Format::rupiah(). */
export function rupiah(amount: NumberLike): string {
    const n = Math.round(toNumber(amount));

    return 'Rp' + (n < 0 ? '-' : '') + groupThousands(String(Math.abs(n)));
}

/** 15000 menjadi "15.000", kosong tetap kosong. Sama dengan Format::thousands(). */
export function thousands(value: NumberLike): string {
    if (value === null || value === undefined || value === '') {
        return '';
    }

    if (typeof value === 'string' && !/^-?\d+(\.\d+)?$/.test(value)) {
        return value;
    }

    const n = Math.round(toNumber(value));

    return (n < 0 ? '-' : '') + groupThousands(String(Math.abs(n)));
}

/** 2 menjadi "2", 1234.5 menjadi "1.234,5". Sama dengan Format::quantity(). */
export function quantity(value: NumberLike): string {
    const [whole, fraction] = toNumber(value).toFixed(3).split('.');
    const text = `${groupThousands(whole)},${fraction}`;

    return text.replace(/0+$/, '').replace(/,$/, '');
}

/** Jumlah untuk kolom form: "0.500" menjadi "0,5", tanpa titik ribuan. Sama dengan Format::quantityInput(). */
export function quantityInput(value: NumberLike): string {
    return toNumber(value).toFixed(3).replace('.', ',').replace(/0+$/, '').replace(/,$/, '');
}

/** "15.000" menjadi 15000, kosong menjadi null, bukan angka menjadi NaN. Sama dengan Parse::rupiah(). */
export function parseRupiah(value: string | number | null | undefined): number | null {
    if (value === null || value === undefined) {
        return null;
    }

    const text = String(value).replace(/[.\s]/g, '');

    if (text === '') {
        return null;
    }

    return /^\d+$/.test(text) ? Number(text) : Number.NaN;
}

/** "0,5" dan "0.5" menjadi 0.5, kosong menjadi null, bukan angka menjadi NaN. Sama dengan Parse::quantity(). */
export function parseQuantity(value: string | number | null | undefined): number | null {
    if (value === null || value === undefined) {
        return null;
    }

    const text = String(value).replace(/\s/g, '').replace(',', '.');

    if (text === '') {
        return null;
    }

    return /^\d+(\.\d+)?$/.test(text) ? Number(text) : Number.NaN;
}

/** Isian uang saat diketik: "15000" menjadi "15.000" (padanan rupiah.js). */
export function formatRupiahTyping(text: string): string {
    const digits = text.replace(/\D/g, '').replace(/^0+(?=\d)/, '');

    return groupThousands(digits);
}
```

Buat `resources/js/types/index.ts`:

```ts
// Tipe data bersama halaman React (tugas 43).

export type SharedProps = {
    appName: string;
    auth: { user: { id: number; name: string } | null };
    flash: { success: string | null; error: string | null };
    errors: Record<string, string>;
};

/** Pilihan untuk <select>: nilai yang dikirim dan label di layar. */
export type Option = { value: string; label: string };

/** Hasil paginate() Laravel yang dikirim ke React. */
export type Paginated<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    total: number;
    prev_page_url: string | null;
    next_page_url: string | null;
};
```

### 7. Komponen shadcn/ui

Buat sembilan file berikut di `resources/js/components/ui/` dengan isi persis seperti di bawah. `native-select.tsx` dan `checkbox.tsx` sengaja memakai elemen bawaan browser, bukan versi Radix.

`resources/js/components/ui/button.tsx`:

```tsx
import * as React from 'react';
import { Slot } from 'radix-ui';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

// Tombol shadcn/ui. Pakai asChild untuk membungkus <Link> atau <a>.
const buttonVariants = cva(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
    {
        variants: {
            variant: {
                default: 'bg-primary text-primary-foreground shadow-xs hover:bg-primary/90',
                destructive: 'bg-destructive text-white shadow-xs hover:bg-destructive/90',
                outline: 'border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground',
                secondary: 'bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/80',
                ghost: 'hover:bg-accent hover:text-accent-foreground',
                link: 'text-primary underline-offset-4 hover:underline',
            },
            size: {
                default: 'h-9 px-4 py-2 has-[>svg]:px-3',
                sm: 'h-8 rounded-md gap-1.5 px-3 has-[>svg]:px-2.5',
                lg: 'h-11 rounded-md px-6 text-base has-[>svg]:px-4',
                icon: 'size-9',
            },
        },
        defaultVariants: {
            variant: 'default',
            size: 'default',
        },
    },
);

function Button({
    className,
    variant,
    size,
    asChild = false,
    ...props
}: React.ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
    const Comp = asChild ? Slot.Root : 'button';

    return <Comp data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}

export { Button, buttonVariants };
```

`resources/js/components/ui/input.tsx`:

```tsx
import * as React from 'react';
import { cn } from '@/lib/utils';

function Input({ className, type = 'text', ...props }: React.ComponentProps<'input'>) {
    return (
        <input
            type={type}
            data-slot="input"
            className={cn(
                'h-9 w-full min-w-0 rounded-md border border-input bg-background px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
                'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
                'aria-invalid:border-destructive aria-invalid:ring-destructive/20',
                className,
            )}
            {...props}
        />
    );
}

export { Input };
```

`resources/js/components/ui/textarea.tsx`:

```tsx
import * as React from 'react';
import { cn } from '@/lib/utils';

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
    return (
        <textarea
            data-slot="textarea"
            className={cn(
                'flex min-h-16 w-full rounded-md border border-input bg-background px-3 py-2 text-base shadow-xs outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
                'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
                'aria-invalid:border-destructive aria-invalid:ring-destructive/20',
                className,
            )}
            {...props}
        />
    );
}

export { Textarea };
```

`resources/js/components/ui/label.tsx`:

```tsx
import * as React from 'react';
import { Label as LabelPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

function Label({ className, ...props }: React.ComponentProps<typeof LabelPrimitive.Root>) {
    return (
        <LabelPrimitive.Root
            data-slot="label"
            className={cn('flex items-center gap-2 text-sm leading-none font-medium select-none peer-disabled:opacity-50', className)}
            {...props}
        />
    );
}

export { Label };
```

`resources/js/components/ui/native-select.tsx`:

```tsx
import * as React from 'react';
import { cn } from '@/lib/utils';

// <select> bawaan browser dengan gaya shadcn/ui. Sengaja bukan Select Radix:
// di HP pilihan bawaan lebih nyaman, dan tes e2e memakai selectOption().
function NativeSelect({ className, ...props }: React.ComponentProps<'select'>) {
    return (
        <select
            data-slot="native-select"
            className={cn(
                'h-9 w-full min-w-0 rounded-md border border-input bg-background px-3 py-1 text-base shadow-xs outline-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
                'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
                'aria-invalid:border-destructive',
                className,
            )}
            {...props}
        />
    );
}

export { NativeSelect };
```

`resources/js/components/ui/checkbox.tsx`:

```tsx
import * as React from 'react';
import { cn } from '@/lib/utils';

// Kotak centang bawaan browser dengan gaya shadcn/ui. Sengaja bukan Checkbox Radix,
// agar tetap <input type="checkbox"> (tes e2e memakai check() dan getByLabel()).
function Checkbox({ className, ...props }: Omit<React.ComponentProps<'input'>, 'type'>) {
    return (
        <input
            type="checkbox"
            data-slot="checkbox"
            className={cn('size-4 shrink-0 rounded border-input accent-primary disabled:cursor-not-allowed disabled:opacity-50', className)}
            {...props}
        />
    );
}

export { Checkbox };
```

`resources/js/components/ui/card.tsx`:

```tsx
import * as React from 'react';
import { cn } from '@/lib/utils';

function Card({ className, ...props }: React.ComponentProps<'div'>) {
    return <div data-slot="card" className={cn('flex flex-col gap-4 rounded-xl border bg-card py-4 text-card-foreground shadow-sm', className)} {...props} />;
}

function CardHeader({ className, ...props }: React.ComponentProps<'div'>) {
    return <div data-slot="card-header" className={cn('flex flex-col gap-1 px-4', className)} {...props} />;
}

function CardTitle({ className, ...props }: React.ComponentProps<'div'>) {
    return <div data-slot="card-title" className={cn('leading-none font-semibold', className)} {...props} />;
}

function CardDescription({ className, ...props }: React.ComponentProps<'div'>) {
    return <div data-slot="card-description" className={cn('text-sm text-muted-foreground', className)} {...props} />;
}

function CardContent({ className, ...props }: React.ComponentProps<'div'>) {
    return <div data-slot="card-content" className={cn('px-4', className)} {...props} />;
}

function CardFooter({ className, ...props }: React.ComponentProps<'div'>) {
    return <div data-slot="card-footer" className={cn('flex items-center px-4', className)} {...props} />;
}

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter };
```

`resources/js/components/ui/badge.tsx`:

```tsx
import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
    'inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
    {
        variants: {
            variant: {
                default: 'border-transparent bg-primary text-primary-foreground',
                secondary: 'border-transparent bg-secondary text-secondary-foreground',
                destructive: 'border-transparent bg-destructive text-white',
                outline: 'text-foreground',
                success: 'border-transparent bg-success text-white',
                warning: 'border-transparent bg-warning text-black',
            },
        },
        defaultVariants: { variant: 'default' },
    },
);

function Badge({ className, variant, ...props }: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
    return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
```

`resources/js/components/ui/alert.tsx`:

```tsx
import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const alertVariants = cva('relative w-full rounded-lg border px-4 py-3 text-sm', {
    variants: {
        variant: {
            default: 'bg-card text-card-foreground',
            destructive: 'border-destructive/40 bg-destructive/5 text-destructive',
            success: 'border-success/40 bg-success/10 text-foreground',
            warning: 'border-warning/60 bg-warning/15 text-foreground',
        },
    },
    defaultVariants: { variant: 'default' },
});

function Alert({ className, variant, ...props }: React.ComponentProps<'div'> & VariantProps<typeof alertVariants>) {
    return <div data-slot="alert" role="alert" className={cn(alertVariants({ variant }), className)} {...props} />;
}

function AlertTitle({ className, ...props }: React.ComponentProps<'div'>) {
    return <div data-slot="alert-title" className={cn('font-medium', className)} {...props} />;
}

function AlertDescription({ className, ...props }: React.ComponentProps<'div'>) {
    return <div data-slot="alert-description" className={cn('text-sm', className)} {...props} />;
}

export { Alert, AlertTitle, AlertDescription };
```

### 8. Komponen bersama dan tata letak tamu

`resources/js/components/field.tsx`:

```tsx
import type { ReactNode } from 'react';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

// Satu isian form: label, kolom (children), pesan galat, dan teks bantuan (tugas 43).
// id kolom wajib sama dengan htmlFor agar getByLabel() di tes e2e menemukannya.
export function Field({
    id,
    label,
    error,
    hint,
    className,
    children,
}: {
    id: string;
    label: ReactNode;
    error?: string;
    hint?: ReactNode;
    className?: string;
    children: ReactNode;
}) {
    return (
        <div className={cn('grid gap-1.5', className)}>
            <Label htmlFor={id}>{label}</Label>
            {children}
            {error ? (
                <p className="text-sm text-destructive">{error}</p>
            ) : hint ? (
                <p className="text-sm text-muted-foreground">{hint}</p>
            ) : null}
        </div>
    );
}
```

`resources/js/components/rupiah-input.tsx` (belum dipakai di tugas ini, dipakai mulai tugas 45):

```tsx
import type { ComponentProps } from 'react';
import { Input } from '@/components/ui/input';
import { formatRupiahTyping } from '@/lib/format';

// Kolom uang (padanan data-rupiah dan rupiah.js, tugas 13): titik ribuan muncul saat diketik.
// Nilai yang dikirim ke server tetap teks berformat ("15.000"); server merapikannya dengan Parse::rupiah().
export function RupiahInput({
    value,
    onValueChange,
    ...props
}: Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'type'> & {
    value: string;
    onValueChange: (value: string) => void;
}) {
    return (
        <Input
            {...props}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={value}
            onChange={(event) => onValueChange(formatRupiahTyping(event.target.value))}
        />
    );
}
```

`resources/js/components/flash-messages.tsx`:

```tsx
import { usePage } from '@inertiajs/react';
import { Alert } from '@/components/ui/alert';
import type { SharedProps } from '@/types';

// Pesan sukses dan galat dari session('success') dan session('error') (tugas 43).
export function FlashMessages() {
    const { flash } = usePage<SharedProps>().props;

    return (
        <>
            {flash.success && (
                <Alert variant="success" className="mb-3">
                    {flash.success}
                </Alert>
            )}
            {flash.error && (
                <Alert variant="destructive" className="mb-3">
                    {flash.error}
                </Alert>
            )}
        </>
    );
}
```

`resources/js/layouts/guest-layout.tsx`:

```tsx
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
```

### 9. Halaman login React

Buat `resources/js/pages/auth/login.tsx`:

```tsx
import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import GuestLayout from '@/layouts/guest-layout';
import { Field } from '@/components/field';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

// Halaman masuk (tugas 03, React sejak tugas 43).
export default function Login() {
    const form = useForm({ email: '', password: '', remember: false });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post('/login', { onFinish: () => form.reset('password') });
    }

    return (
        <GuestLayout>
            <Head title="Masuk" />
            <Card className="mx-auto mt-4 max-w-sm">
                <CardContent>
                    <h1 className="mb-4 text-xl font-semibold">Masuk</h1>
                    <form onSubmit={submit} className="grid gap-4">
                        <Field id="email" label="Email" error={form.errors.email}>
                            <Input
                                id="email"
                                type="email"
                                value={form.data.email}
                                onChange={(e) => form.setData('email', e.target.value)}
                                aria-invalid={!!form.errors.email}
                                required
                                autoFocus
                            />
                        </Field>
                        <Field id="password" label="Kata sandi" error={form.errors.password}>
                            <Input
                                id="password"
                                type="password"
                                value={form.data.password}
                                onChange={(e) => form.setData('password', e.target.value)}
                                aria-invalid={!!form.errors.password}
                                required
                            />
                        </Field>
                        <div className="flex items-center gap-2">
                            <Checkbox
                                id="remember"
                                checked={form.data.remember}
                                onChange={(e) => form.setData('remember', e.target.checked)}
                            />
                            <Label htmlFor="remember">Ingat saya</Label>
                        </div>
                        <Button type="submit" className="w-full" disabled={form.processing}>
                            Masuk
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </GuestLayout>
    );
}
```

Di `app/Http/Controllers/Auth/LoginController.php`, ganti:

```php
use Illuminate\View\View;
```

dengan:

```php
use Inertia\Inertia;
use Inertia\Response;
```

Masih di file itu, ganti:

```php
    public function create(): View
    {
        return view('auth.login');
    }
```

dengan:

```php
    public function create(): Response
    {
        return Inertia::render('auth/login');
    }
```

Method `store` dan `destroy` tidak diubah.

Hapus `resources/views/auth/login.blade.php`, lalu hapus folder `resources/views/auth` yang sudah kosong.

### 10. README proyek

Perbarui `README.md` di akar proyek: pada baris `Status`, ganti `Tugas 01 sampai 42` menjadi `Tugas 01 sampai 43`. Bagian lain README tidak diubah.

## Tes yang wajib ada

### Tes lama yang diubah

Di `tests/Feature/LoginTest.php`, ganti:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
```

dengan:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
```

Masih di file itu, ganti:

```php
        $this->get('/login')->assertOk()->assertSee('Masuk');
```

dengan:

```php
        // Sejak tugas 43 halaman login adalah halaman React.
        $this->get('/login')->assertOk()->assertInertia(fn (Assert $page) => $page->component('auth/login'));
```

Di `tests/Feature/AppTitleTest.php`, ganti:

```php
            ->assertSee('<title>Masuk - Catatan Toko</title>', false)
            ->assertDontSee('pencatatan-toko');
```

dengan:

```php
            // Halaman React (sejak tugas 43): judul awal dan nama aplikasi dari config('shop.name').
            // "Masuk - " ditambahkan di browser lewat <Head title="Masuk" /> (diperiksa di tes e2e).
            ->assertSee('<title inertia>Catatan Toko</title>', false)
            ->assertSee('<meta name="application-name" content="Catatan Toko">', false)
            ->assertDontSee('pencatatan-toko');
```

### Tes baru

Buat `tests/Feature/InertiaSetupTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 43: Inertia + React terpasang berdampingan dengan halaman Blade.
class InertiaSetupTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_page_is_rendered_by_inertia_root_view(): void
    {
        $this->get('/login')
            ->assertOk()
            ->assertSee('<div id="app"></div>', false)
            ->assertSee('data-page="app"', false)
            ->assertInertia(fn (Assert $page) => $page
                ->component('auth/login')
                ->where('appName', 'Catatan Toko')
                ->where('auth.user', null)
                ->where('flash.success', null)
                ->where('flash.error', null));
    }

    public function test_shared_props_contain_logged_in_user_and_flash(): void
    {
        $user = User::factory()->create(['name' => 'Pemilik']);

        // Halaman tamu dibuka dengan sesi berisi pesan sukses: pesan ikut dikirim ke React.
        $this->withSession(['success' => 'Tersimpan.'])
            ->get('/login')
            ->assertInertia(fn (Assert $page) => $page->where('flash.success', 'Tersimpan.'));

        $this->actingAs($user)
            ->get('/login')
            ->assertRedirect('/');
    }

    public function test_inertia_visit_to_blade_page_becomes_full_reload(): void
    {
        $user = User::factory()->create();

        // Halaman input transaksi terlewat masih Blade (sampai tugas 56): kunjungan Inertia dijawab
        // halaman React "full-reload" yang memuat ulang alamat itu secara penuh.
        $version = app(\App\Http\Middleware\HandleInertiaRequests::class)->version(request());

        $this->actingAs($user)
            ->get('/transactions/bulk?x=1', ['X-Inertia' => 'true', 'X-Inertia-Version' => $version, 'X-Requested-With' => 'XMLHttpRequest'])
            ->assertOk()
            ->assertHeader('X-Inertia', 'true')
            ->assertJsonPath('component', 'full-reload')
            ->assertJsonPath('props.url', url('/transactions/bulk?x=1'));
    }

    public function test_normal_visit_to_blade_page_is_unchanged(): void
    {
        $this->actingAs(User::factory()->create())
            ->get('/transactions/bulk')
            ->assertOk()
            ->assertSee('<html lang="id">', false);
    }

    public function test_login_validation_error_is_shared_with_react(): void
    {
        $this->from('/login')
            ->post('/login', ['email' => 'bukan-email', 'password' => ''])
            ->assertRedirect('/login')
            ->assertSessionHasErrors(['email', 'password']);
    }
}
```

Buat `tests/e2e/inertia-react.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';
import { owner } from './helpers.js';

// Tugas 43: halaman login sudah React (Inertia + Tailwind), halaman lain masih Blade.
test.describe('Tugas 43: Inertia dan React', () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test('halaman login dirender React dengan Tailwind', async ({ page }) => {
        const errors = [];
        page.on('pageerror', (e) => errors.push(e.message));
        page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

        await page.goto('/login');

        await expect(page).toHaveTitle('Masuk - Catatan Toko');
        await expect(page.locator('#app [data-slot="card"]')).toBeVisible();
        // Tailwind termuat: tombol utama berwarna gelap (bg-primary), bukan biru Bootstrap.
        const bg = await page.getByRole('button', { name: 'Masuk' }).evaluate((el) => getComputedStyle(el).backgroundColor);
        expect(bg).not.toBe('rgb(13, 110, 253)');
        expect(errors).toEqual([]);
    });

    test('login lewat React lalu pindah ke beranda Blade', async ({ page }) => {
        await page.goto('/login');
        await page.getByLabel('Email').fill(owner.email);
        await page.getByLabel('Kata sandi').fill(owner.password);
        await page.getByLabel('Ingat saya').check();
        await page.getByRole('button', { name: 'Masuk' }).click();

        await page.waitForURL('/');
        await expect(page.getByRole('heading', { name: 'Beranda', level: 1 })).toBeVisible();
        await expect(page).toHaveTitle('Beranda - Catatan Toko');
    });

    test('galat validasi tampil tanpa muat ulang', async ({ page }) => {
        await page.goto('/login');
        await page.getByLabel('Email').fill(owner.email);
        await page.getByLabel('Kata sandi').fill('salah-sekali');
        await page.getByRole('button', { name: 'Masuk' }).click();

        await expect(page.getByText('Email atau kata sandi salah.')).toBeVisible();
        // Kata sandi dikosongkan kembali, email tetap.
        await expect(page.getByLabel('Kata sandi')).toHaveValue('');
        await expect(page.getByLabel('Email')).toHaveValue(owner.email);
    });
});
```

## Kriteria selesai

- [ ] `npm run typecheck` berhasil tanpa galat.
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua: 391 tes (bertambah 5).
- [ ] `npm run test:e2e` lulus semua: 55 tes (bertambah 3).
- [ ] `/login` di browser tampil dengan gaya baru (kartu putih, tombol gelap), judul tab "Masuk - Catatan Toko".
- [ ] Setelah masuk, beranda (masih Blade, Bootstrap) tampil normal.
- [ ] `resources/views/auth/login.blade.php` sudah tidak ada.
- [ ] `README.md` proyek sudah diperbarui.

Pada laporan selesai, tambahkan baris `Hasil npm run typecheck: <berhasil atau gagal>` dan `Hasil npm run test:e2e: <jumlah lulus dan gagal, atau "tidak dijalankan" beserta alasannya>` di bawah `Hasil npm run build`.

## Jangan lakukan

- Jangan menjalankan `npx shadcn`, `php artisan vendor:publish` untuk Inertia, atau perintah starter kit apa pun.
- Jangan mengubah halaman Blade lain, `resources/css/app.css`, atau `resources/js/app.js`.
- Jangan memuat Bootstrap di halaman React atau Tailwind di halaman Blade.
- Jangan memakai `Select` atau `Checkbox` versi Radix. Pakai `NativeSelect` dan `Checkbox` dari tugas ini.
- Jangan mengaktifkan SSR.
- Jangan menghapus atau melemahkan tes selain dua perubahan yang disebut di atas.
