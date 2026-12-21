# Tugas 87: Tema Modern Minimal

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, `00f-aturan-tanpa-offline.md`, lalu `00g-aturan-tema-dan-hp-kecil.md`. Desain: `DESIGN.md`.
Prasyarat: tugas 01 sampai 86 selesai.

## Tujuan

Rupa aplikasi diganti ke tema "Modern Minimal" (`DESIGN.md`): biru `#3b82f6` di atas putih, teks abu tua `#333333`, garis abu muda, huruf Inter, sudut tipis 6px. Android dan iPhone memakai gaya yang sama: tombol pil Android, sudut 16px iPhone, latar abu iOS, judul 34px iOS, dan kartu tanpa garis di iOS dihapus.

Navigasi (`AppLayout`) belum diubah di tugas ini; itu tugas 88.

### Tes lama yang diubah atau dihapus

| Tes | Perubahan | Alasan |
|---|---|---|
| `empat-tampilan.spec.js`, seluruh `test.describe('Tugas 72: ...')` (3 tes) | Dihapus | Warna `#1D4ED8` dan sudut per platform diganti. Penggantinya tes tugas 87 di `hp-kecil.spec.js` |
| `empat-tampilan.spec.js`, tes "judul besar, latar abu iOS, dan kartu tanpa garis" | Dihapus | Gaya iOS itu dihapus |
| `empat-tampilan.spec.js`, tes "Android: navbar terang, menu aktif berlatar pil biru muda" | `theme-color` diharapkan `#ffffff` | Navbar putih |
| `tests/Feature/PwaTest.php` | `theme-color` diharapkan `#ffffff` | Sama |

## Yang dibuat

- `tests/e2e/hp-kecil.spec.js`

## Yang diubah

- `package.json`, `package-lock.json` (lewat `npm install`)
- `resources/css/tailwind.css`
- `resources/js/app.tsx`
- `resources/js/components/ui/button.tsx`, `card.tsx`, `input.tsx`, `native-select.tsx`, `textarea.tsx`
- `resources/views/inertia.blade.php`
- `public/manifest.webmanifest`
- `tests/e2e/empat-tampilan.spec.js`
- `tests/Feature/PwaTest.php`

## Langkah

### 1. Pasang huruf Inter

```bash
npm install @fontsource-variable/inter@^5.3.2
```

Paket ini berisi file huruf yang ikut dibundel Vite. Tidak ada CDN.

### 2. Warna dan bentuk

Ganti **seluruh isi** file ini:

`resources/css/tailwind.css`:

```css
/* Gaya halaman React (sejak tugas 43): Tailwind CSS v4 dengan tema shadcn/ui.
   Sejak tugas 87: tema "Modern Minimal" dari docs/instruksi/DESIGN.md (biru #3b82f6 di atas putih, huruf Inter). */
@import 'tailwindcss';
@import 'tw-animate-css';

@source '../views/inertia.blade.php';
@source '../js';

@custom-variant dark (&:is(.dark *));

/* iPhone dan iPad (tugas 66). Sejak tugas 87 hanya dipakai untuk letak tombol Catat, bukan untuk bentuk atau warna. */
@custom-variant ios (&:where([data-platform="ios"] *));

/* Keyboard HP sedang terbuka (tugas 67). Atribut data-keyboard dipasang lib/keyboard.ts. */
@custom-variant keyboard (&:where([data-keyboard="open"] *));

:root {
    --radius: 0.375rem;
    --background: #ffffff;
    --foreground: #333333;
    --card: #ffffff;
    --card-foreground: #333333;
    --popover: #ffffff;
    --popover-foreground: #333333;
    --primary: #3b82f6;
    --primary-foreground: #ffffff;
    --secondary: #f3f4f6;
    --secondary-foreground: #4b5563;
    --muted: #f9fafb;
    --muted-foreground: #6b7280;
    --accent: #e0f2fe;
    --accent-foreground: #1e3a8a;
    --destructive: #ef4444;
    --success: oklch(0.527 0.154 150.069);
    --warning: oklch(0.769 0.188 70.08);
    --border: #e5e7eb;
    --input: #e5e7eb;
    --ring: #3b82f6;
    --sidebar: #f9fafb;
    --sidebar-foreground: #333333;
    --sidebar-primary: #3b82f6;
    --sidebar-primary-foreground: #ffffff;
    --sidebar-accent: #e0f2fe;
    --sidebar-accent-foreground: #1e3a8a;
    --sidebar-border: #e5e7eb;
}

@theme inline {
    --font-sans: 'Inter Variable', ui-sans-serif, system-ui, sans-serif;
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
    --color-sidebar: var(--sidebar);
    --color-sidebar-foreground: var(--sidebar-foreground);
    --color-sidebar-primary: var(--sidebar-primary);
    --color-sidebar-primary-foreground: var(--sidebar-primary-foreground);
    --color-sidebar-accent: var(--sidebar-accent);
    --color-sidebar-accent-foreground: var(--sidebar-accent-foreground);
    --color-sidebar-border: var(--sidebar-border);
}

@layer base {
    * {
        @apply border-border outline-ring/50;
    }
    body {
        @apply bg-background font-sans wrap-break-word text-foreground;
    }
}
```

Yang berubah dibanding sebelumnya: warna dari `DESIGN.md` (heks), `--radius` 6px, warna `sidebar-*` baru (dipakai tugas 88), huruf `Inter Variable`, latar `<body>` putih dari `@layer base`. Varian `android:` dan aturan judul 34px iOS dihapus. Varian `ios:` dan `keyboard:` tetap.

### 3. Komponen dasar

`resources/js/components/ui/button.tsx`:

Ganti:

```tsx
// Tombol shadcn/ui. Pakai asChild untuk membungkus <Link> atau <a>.
// Sudut per platform (tugas 72): Android berbentuk pil (Material 3), iPhone/iPad rounded-xl, laptop dan lainnya rounded-lg.
// Di HP tinggi tombol 44px (h-11), ukuran sentuh minimal iOS dan mendekati 48dp Android (tugas 67). Mulai tablet kembali ke ukuran shadcn.
const buttonVariants = cva(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg android:rounded-full ios:rounded-xl text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
    {
        variants: {
```

menjadi:

```tsx
// Tombol shadcn/ui. Pakai asChild untuk membungkus <Link> atau <a>.
// Sudut 6px (rounded-lg) di semua perangkat sejak tugas 87 (tema Modern Minimal).
// Di HP tinggi tombol 44px (h-11), ukuran sentuh minimal iOS dan mendekati 48dp Android (tugas 67). Mulai tablet kembali ke ukuran shadcn.
const buttonVariants = cva(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
    {
        variants: {
```

`resources/js/components/ui/card.tsx`:

Ganti:

```tsx
function Card({ className, ...props }: React.ComponentProps<'div'>) {
    return <div data-slot="card" className={cn('flex flex-col gap-4 rounded-2xl border bg-card py-4 text-card-foreground shadow-xs ios:rounded-xl ios:border-transparent ios:shadow-none', className)} {...props} />;
}
```

menjadi:

```tsx
function Card({ className, ...props }: React.ComponentProps<'div'>) {
    return <div data-slot="card" className={cn('flex flex-col gap-4 rounded-xl border bg-card py-4 text-card-foreground', className)} {...props} />;
}
```

`resources/js/components/ui/input.tsx`:

Ganti:

```tsx
            data-slot="input"
            className={cn(
                'h-11 w-full min-w-0 rounded-md border border-input bg-background px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 md:h-9 md:text-sm',
                'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
                'aria-invalid:border-destructive aria-invalid:ring-destructive/20',
```

menjadi:

```tsx
            data-slot="input"
            className={cn(
                'h-11 w-full min-w-0 rounded-lg border border-input bg-background px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 md:h-9 md:text-sm',
                'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
                'aria-invalid:border-destructive aria-invalid:ring-destructive/20',
```

`resources/js/components/ui/native-select.tsx`:

Ganti:

```tsx
            data-slot="native-select"
            className={cn(
                'h-11 w-full min-w-0 rounded-md border border-input bg-background px-3 py-1 text-base shadow-xs outline-none disabled:cursor-not-allowed disabled:opacity-50 md:h-9 md:text-sm',
                'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
                'aria-invalid:border-destructive',
```

menjadi:

```tsx
            data-slot="native-select"
            className={cn(
                'h-11 w-full min-w-0 rounded-lg border border-input bg-background px-3 py-1 text-base shadow-xs outline-none disabled:cursor-not-allowed disabled:opacity-50 md:h-9 md:text-sm',
                'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
                'aria-invalid:border-destructive',
```

`resources/js/components/ui/textarea.tsx`:

Ganti:

```tsx
            data-slot="textarea"
            className={cn(
                'flex min-h-16 w-full rounded-md border border-input bg-background px-3 py-2 text-base shadow-xs outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
                'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
                'aria-invalid:border-destructive aria-invalid:ring-destructive/20',
```

menjadi:

```tsx
            data-slot="textarea"
            className={cn(
                'flex min-h-16 w-full rounded-lg border border-input bg-background px-3 py-2 text-base shadow-xs outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
                'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
                'aria-invalid:border-destructive aria-invalid:ring-destructive/20',
```

### 4. Kerangka halaman, huruf, dan warna navbar HP

`resources/views/inertia.blade.php`:

Ganti:

```blade
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="application-name" content="{{ config('shop.name') }}">
    <meta name="theme-color" content="#f8fafc">
    <link rel="manifest" href="/manifest.webmanifest">
    <link rel="apple-touch-icon" href="/icons/icon-192.png">
    <title inertia>{{ config('shop.name') }}</title>
    @viteReactRefresh
    @vite(['resources/css/tailwind.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
    @inertiaHead
</head>
<body class="bg-muted/40 text-foreground antialiased ios:bg-[#f2f2f7]">
    @inertia
</body>
```

menjadi:

```blade
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="application-name" content="{{ config('shop.name') }}">
    <meta name="theme-color" content="#ffffff">
    <link rel="manifest" href="/manifest.webmanifest">
    <link rel="apple-touch-icon" href="/icons/icon-192.png">
    <title inertia>{{ config('shop.name') }}</title>
    @viteReactRefresh
    @vite(['resources/css/tailwind.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
    @inertiaHead
</head>
<body class="antialiased">
    @inertia
</body>
```

`public/manifest.webmanifest`:

Ganti:

```json
    "display": "standalone",
    "background_color": "#ffffff",
    "theme_color": "#f8fafc",
    "icons": [
        {
```

menjadi:

```json
    "display": "standalone",
    "background_color": "#ffffff",
    "theme_color": "#ffffff",
    "icons": [
        {
```

`resources/js/app.tsx`:

Ganti (1 dari 2):

```tsx
// Titik masuk halaman React (sejak tugas 43). Halaman ada di resources/js/pages/<Nama>.tsx,
// dipanggil dari controller dengan Inertia::render('<Nama>', [...]).
import { createInertiaApp } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';
```

menjadi:

```tsx
// Titik masuk halaman React (sejak tugas 43). Halaman ada di resources/js/pages/<Nama>.tsx,
// dipanggil dari controller dengan Inertia::render('<Nama>', [...]).
// Huruf Inter dari paket npm, tanpa CDN (tugas 87).
import '@fontsource-variable/inter';
import { createInertiaApp } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';
```

Ganti (2 dari 2):

```tsx
        createRoot(el).render(<App {...props} />);
    },
    progress: { color: '#1d4ed8' },
});
```

menjadi:

```tsx
        createRoot(el).render(<App {...props} />);
    },
    progress: { color: '#3b82f6' },
});
```

### 5. Tes lama

`tests/Feature/PwaTest.php`:

Ganti:

```php
        $this->get('/login')
            ->assertSee('<link rel="manifest" href="/manifest.webmanifest">', false)
            ->assertSee('<meta name="theme-color" content="#f8fafc">', false);

        $this->actingAs(User::factory()->create())
```

menjadi:

```php
        $this->get('/login')
            ->assertSee('<link rel="manifest" href="/manifest.webmanifest">', false)
            ->assertSee('<meta name="theme-color" content="#ffffff">', false);

        $this->actingAs(User::factory()->create())
```

`tests/e2e/empat-tampilan.spec.js`:

Ganti (1 dari 3):

```js
const tablet = { viewport: { width: 1024, height: 768 } };
const laptop = { userAgent: DESKTOP_UA, viewport: { width: 1440, height: 900 }, isMobile: false };

const radius = (locator) => locator.evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));

test.describe('Tugas 72: warna biru dan sudut per platform', () => {
    test('Android: warna utama biru, tombol berbentuk pil', async ({ page }) => {
        await page.goto('/transactions');
        const primary = await page.evaluate(() =>
            getComputedStyle(document.documentElement).getPropertyValue('--primary').trim(),
        );
        // Browser menulis ulang angkanya (misalnya 48.8%), jadi yang diperiksa rona birunya.
        expect(primary).toContain('264.376');
        expect(
            await radius(page.getByRole('main').getByRole('link', { name: 'Transaksi baru', exact: true })),
        ).toBeGreaterThan(100);
    });

    test.describe('iPhone', () => {
        test.use(iphone);

        test('tombol bersudut 16px', async ({ page }) => {
            await page.goto('/transactions');
            await expect(page.locator('html')).toHaveAttribute('data-platform', 'ios');
            expect(
                await radius(page.getByRole('main').getByRole('link', { name: 'Transaksi baru', exact: true })),
            ).toBe(16);
        });
    });

    test.describe('laptop', () => {
        test.use(laptop);

        test('tombol bersudut 12px', async ({ page }) => {
            await page.goto('/transactions');
            await expect(page.locator('html')).toHaveAttribute('data-platform', 'other');
            expect(
                await radius(page.getByRole('main').getByRole('link', { name: 'Transaksi baru', exact: true })),
            ).toBe(12);
        });
    });
});

test.describe('Tugas 73: navigasi terang dan form layar penuh di HP', () => {
```

menjadi:

```js
const tablet = { viewport: { width: 1024, height: 768 } };
const laptop = { userAgent: DESKTOP_UA, viewport: { width: 1440, height: 900 }, isMobile: false };

test.describe('Tugas 73: navigasi terang dan form layar penuh di HP', () => {
```

Ganti (2 dari 3):

```js
        await page.goto('/');
        expect(isLight(await rgb(page.locator('nav.navbar')))).toBe(true);
        await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f8fafc');
        const active = page.getByRole('navigation', { name: 'Menu bawah' }).getByRole('link', { name: 'Beranda' });
        // Pil biru muda: terang, tetapi kanal biru lebih tinggi dari merah.
```

menjadi:

```js
        await page.goto('/');
        expect(isLight(await rgb(page.locator('nav.navbar')))).toBe(true);
        await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#ffffff');
        const active = page.getByRole('navigation', { name: 'Menu bawah' }).getByRole('link', { name: 'Beranda' });
        // Pil biru muda: terang, tetapi kanal biru lebih tinggi dari merah.
```

Ganti (3 dari 3):

```js
        test.use(iphone);

        test('judul besar, latar abu iOS, dan kartu tanpa garis', async ({ page }) => {
            for (const url of ['/', '/transactions', '/products/create']) {
                await page.goto(url);
                expect(await fontSize(page.locator('main h1').first()), url).toBe('34px');
            }
            expect(await page.locator('body').evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
                'rgb(242, 242, 247)',
            );
            const card = page.locator('[data-slot="card"]').first();
            expect(await card.evaluate((el) => getComputedStyle(el).borderTopColor)).toBe('rgba(0, 0, 0, 0)');
        });

        test('lembar Lainnya bergaya action sheet, ditutup dengan Batal', async ({ page }) => {
            await page.goto('/');
```

menjadi:

```js
        test.use(iphone);

        test('lembar Lainnya bergaya action sheet, ditutup dengan Batal', async ({ page }) => {
            await page.goto('/');
```

### 6. Tes baru

`tests/e2e/hp-kecil.spec.js`:

```js
import { test, expect } from '@playwright/test';

// Tugas 87 sampai 94: tema Modern Minimal, komponen shadcn, dan tampilan rapi di HP kecil (320px).
// Proyek e2e memakai Pixel 5 (Android). iPhone ditiru dengan user agent saja (tanpa WebKit).
const IPHONE_UA =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const DESKTOP_UA =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const iphone = { userAgent: IPHONE_UA };
const laptop = { userAgent: DESKTOP_UA, viewport: { width: 1440, height: 900 }, isMobile: false };

const radius = (locator) => locator.evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));
const css = (locator, property) => locator.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), property);

test.describe('Tugas 87: tema Modern Minimal', () => {
    test('Android: warna biru #3b82f6, huruf Inter, sudut 6px, latar putih', async ({ page }) => {
        await page.goto('/transactions');
        expect((await css(page.locator('html'), '--primary')).trim()).toBe('#3b82f6');
        expect(await css(page.locator('body'), 'font-family')).toContain('Inter Variable');
        expect(await css(page.locator('body'), 'background-color')).toBe('rgb(255, 255, 255)');
        await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#ffffff');
        const button = page.getByRole('main').getByRole('link', { name: 'Transaksi baru', exact: true });
        expect(await radius(button)).toBe(6);
        expect(await radius(page.locator('[data-slot="card"]').first())).toBe(10);
    });

    test.describe('iPhone', () => {
        test.use(iphone);

        test('gaya sama dengan Android: sudut 6px, judul 24px, kartu bergaris', async ({ page }) => {
            await page.goto('/transactions');
            await expect(page.locator('html')).toHaveAttribute('data-platform', 'ios');
            const button = page.getByRole('main').getByRole('link', { name: 'Transaksi baru', exact: true });
            expect(await radius(button)).toBe(6);
            expect(await css(page.locator('main h1'), 'font-size')).toBe('24px');
            expect(await css(page.locator('body'), 'background-color')).toBe('rgb(255, 255, 255)');
            await page.goto('/products/create');
            expect(await css(page.locator('[data-slot="card"]').first(), 'border-top-color')).not.toBe(
                'rgba(0, 0, 0, 0)',
            );
        });
    });

    test.describe('laptop', () => {
        test.use(laptop);

        test('sudut tombol 6px', async ({ page }) => {
            await page.goto('/transactions');
            const button = page.getByRole('main').getByRole('link', { name: 'Transaksi baru', exact: true });
            expect(await radius(button)).toBe(6);
        });
    });
});
```

## Pemeriksaan manual

Buka aplikasi di Chrome dengan mode perangkat (iPhone SE, 320 x 568 atau 375 x 667) dan laptop. Laporkan apa adanya:

- Tombol biru terang bersudut tipis, latar halaman putih, kartu bergaris abu muda.
- Huruf tampak sama di semua perangkat (Inter), tidak berganti ke Roboto atau San Francisco.

## Kriteria selesai

- [ ] `grep -rn "android:" resources` kosong.
- [ ] `grep -rn --exclude-dir=build "f2f2f7\|f8fafc\|1d4ed8" resources public` kosong.
- [ ] `npm run check` tanpa galat, peringatan tidak lebih dari 12.
- [ ] `npm run typecheck` lulus.
- [ ] `npm run test:unit` lulus (82 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus (393 tes).
- [ ] `npm run test:e2e` lulus (99 tes termasuk `setup`).

## Jangan lakukan

- Jangan mengubah `resources/js/layouts/app-layout.tsx` (tugas 88).
- Jangan menambah mode gelap atau warna `dark-*`.
- Jangan memakai `npx shadcn add`.
