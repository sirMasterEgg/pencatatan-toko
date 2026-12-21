# Tugas 72: Warna Biru dan Sudut Komponen per Platform

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, `00c-aturan-tampilan-tiga-layar.md`, lalu `00d-aturan-empat-tampilan.md`
Prasyarat: tugas 01 sampai 71 selesai.

## Tujuan

| Hal | Sebelum | Sesudah |
|---|---|---|
| Warna utama (`--primary`) | Hitam (`oklch(0.205 0 0)`) | Biru `#1D4ED8` (`oklch(0.488 0.243 264.376)`) |
| Warna teks, garis, latar sekunder | Abu netral | Abu kebiruan (slate) dan biru muda |
| `--radius` | `0.625rem` | `0.75rem` |
| Tombol | `rounded-md` di semua perangkat | Android: pil (bulat penuh). iPhone/iPad: `rounded-xl` (16px). Laptop dan lainnya: `rounded-lg` (12px) |
| Kartu | `rounded-xl`, `shadow-sm` | `rounded-2xl`, `shadow-xs` |
| Lencana (`Badge`) | `rounded-md` | `rounded-full` |
| Garis kemajuan Inertia | `#0f172a` | `#1d4ed8` |

Semua bagian yang memakai `bg-primary` ikut menjadi biru, termasuk navbar HP dan rail tablet. Di tugas 73 keduanya diganti terang; tampilan biru di antara tugas 72 dan 73 memang sementara.

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 43, tema shadcn | Warna netral | Warna biru (menggantikan baris "Warna dan komponen" di `00c` bagian 2) |
| 66, varian platform | Hanya `ios:` | Ditambah `android:` |
| 67, ukuran tombol | `h-11` di HP, `md:h-9` | Tidak berubah. Hanya sudut yang berubah |

### Tes lama yang diubah

Tidak ada.

## Yang dibuat

- `tests/e2e/empat-tampilan.spec.js`

## Yang diubah

- `resources/css/tailwind.css`
- `resources/js/app.tsx`
- `resources/js/components/ui/button.tsx`, `card.tsx`, `badge.tsx`

## Langkah

### 1. Tema dan varian Android

`resources/css/tailwind.css`:

Ganti (1 dari 3):

```css
/* Gaya halaman React (sejak tugas 43): Tailwind CSS v4 dengan tema shadcn/ui (warna netral). */
@import 'tailwindcss';
```

menjadi:

```css
/* Gaya halaman React (sejak tugas 43): Tailwind CSS v4 dengan tema shadcn/ui. Warna utama biru sejak tugas 72. */
@import 'tailwindcss';
```

Ganti (2 dari 3):

```css

/* Keyboard HP sedang terbuka (tugas 67). Atribut data-keyboard dipasang lib/keyboard.ts. */
```

menjadi:

```css

/* Gaya khusus Android (tugas 72), misalnya tombol berbentuk pil ala Material 3. */
@custom-variant android (&:where([data-platform="android"] *));

/* Keyboard HP sedang terbuka (tugas 67). Atribut data-keyboard dipasang lib/keyboard.ts. */
```

Ganti (3 dari 3):

```css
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
```

menjadi:

```css
:root {
    --radius: 0.75rem;
    --background: oklch(1 0 0);
    --foreground: oklch(0.208 0.042 265.755);
    --card: oklch(1 0 0);
    --card-foreground: oklch(0.208 0.042 265.755);
    --popover: oklch(1 0 0);
    --popover-foreground: oklch(0.208 0.042 265.755);
    --primary: oklch(0.488 0.243 264.376);
    --primary-foreground: oklch(1 0 0);
    --secondary: oklch(0.932 0.032 255.585);
    --secondary-foreground: oklch(0.379 0.146 265.522);
    --muted: oklch(0.968 0.007 247.896);
    --muted-foreground: oklch(0.446 0.043 257.281);
    --accent: oklch(0.97 0.014 254.604);
    --accent-foreground: oklch(0.379 0.146 265.522);
    --destructive: oklch(0.505 0.213 27.518);
    --success: oklch(0.527 0.154 150.069);
    --warning: oklch(0.769 0.188 70.08);
    --border: oklch(0.929 0.013 255.508);
    --input: oklch(0.869 0.022 252.894);
    --ring: oklch(0.623 0.214 259.815);
}
```


Jangan mengubah blok `@theme inline` dan varian `ios:`/`keyboard:`.

### 2. Garis kemajuan

`resources/js/app.tsx`:

Ganti:

```tsx
    },
    progress: { color: '#0f172a' },
});
```

menjadi:

```tsx
    },
    progress: { color: '#1d4ed8' },
});
```


### 3. Komponen `ui/`

Hanya kelas yang diganti. File di `components/ui/` dikecualikan dari lint dan format, jadi tidak perlu dirapikan.

`resources/js/components/ui/button.tsx`:

Ganti (1 dari 2):

```tsx
// Tombol shadcn/ui. Pakai asChild untuk membungkus <Link> atau <a>.
// Di HP tinggi tombol 44px (h-11), ukuran sentuh minimal iOS dan mendekati 48dp Android (tugas 67). Mulai tablet kembali ke ukuran shadcn.
const buttonVariants = cva(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
    {
```

menjadi:

```tsx
// Tombol shadcn/ui. Pakai asChild untuk membungkus <Link> atau <a>.
// Sudut per platform (tugas 72): Android berbentuk pil (Material 3), iPhone/iPad rounded-xl, laptop dan lainnya rounded-lg.
// Di HP tinggi tombol 44px (h-11), ukuran sentuh minimal iOS dan mendekati 48dp Android (tugas 67). Mulai tablet kembali ke ukuran shadcn.
const buttonVariants = cva(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg android:rounded-full ios:rounded-xl text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
    {
```

Ganti (2 dari 2):

```tsx
                default: 'h-11 px-4 py-2 has-[>svg]:px-3 md:h-9',
                sm: 'h-11 rounded-md gap-1.5 px-3 has-[>svg]:px-2.5 md:h-8',
                lg: 'h-11 rounded-md px-6 text-base has-[>svg]:px-4',
                icon: 'size-11 md:size-9',
```

menjadi:

```tsx
                default: 'h-11 px-4 py-2 has-[>svg]:px-3 md:h-9',
                sm: 'h-11 gap-1.5 px-3 has-[>svg]:px-2.5 md:h-8',
                lg: 'h-11 px-6 text-base has-[>svg]:px-4',
                icon: 'size-11 md:size-9',
```


`resources/js/components/ui/card.tsx`:

Ganti:

```tsx
function Card({ className, ...props }: React.ComponentProps<'div'>) {
    return <div data-slot="card" className={cn('flex flex-col gap-4 rounded-xl border bg-card py-4 text-card-foreground shadow-sm', className)} {...props} />;
}
```

menjadi:

```tsx
function Card({ className, ...props }: React.ComponentProps<'div'>) {
    return <div data-slot="card" className={cn('flex flex-col gap-4 rounded-2xl border bg-card py-4 text-card-foreground shadow-xs', className)} {...props} />;
}
```


`resources/js/components/ui/badge.tsx`:

Ganti:

```tsx
const badgeVariants = cva(
    'inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
    {
```

menjadi:

```tsx
const badgeVariants = cva(
    'inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
    {
```


## Tes yang wajib ada

Buat file baru, lalu rapikan dengan `npx vp fmt tests/e2e/empat-tampilan.spec.js`:

```js
import { test, expect } from '@playwright/test';

// Tugas 72 sampai 75: empat tampilan sesuai desain (HP Android, HP iPhone, tablet, laptop).
// Proyek e2e memakai Pixel 5 (Android). iPhone ditiru dengan user agent saja (tanpa WebKit),
// laptop dengan user agent desktop dan layar 1440px.
const IPHONE_UA =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const DESKTOP_UA =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const iphone = { userAgent: IPHONE_UA };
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
```

Tombol "Transaksi baru" dicari di dalam `main`, karena di laptop sidebar juga punya tombol bernama sama.

## Kriteria selesai

- [ ] `npm run check` tanpa galat (peringatan lama boleh tetap ada, jumlahnya tidak bertambah).
- [ ] `npm run typecheck` lulus.
- [ ] `npm run test:unit` lulus (129 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus (377 tes).
- [ ] `npm run test:e2e` lulus (88 tes termasuk `setup`).
- [ ] Di HP Android tombol berbentuk pil, di iPhone sudutnya 16px, di laptop 12px.

## Jangan lakukan

- Jangan mengubah navbar, rail, atau sidebar di tugas ini. Itu tugas 73.
- Jangan menambah variabel warna baru atau mode gelap.
- Jangan mengubah ukuran (tinggi) tombol dari tugas 67.
