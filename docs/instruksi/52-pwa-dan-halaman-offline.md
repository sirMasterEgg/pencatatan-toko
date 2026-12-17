# Tugas 52: PWA dan Halaman Offline

Baca dulu: `00-aturan-umum.md`, lalu `00b-aturan-react-offline.md`
Prasyarat: tugas 01 sampai 51 selesai.

## Tujuan

Aplikasi menjadi PWA: bisa dipasang di layar utama HP dan tetap membuka sesuatu saat tidak ada internet.

| Bagian | Isi |
|---|---|
| Manifest | `public/manifest.webmanifest` (file statis): nama "Catatan Toko", `start_url` "/", tampilan `standalone`, warna tema `#171717`, tiga ikon PNG |
| Ikon | `public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, dibuat oleh skrip `scripts/make-icons.mjs` (tanpa paket tambahan) |
| Service worker | Dibuat `vite-plugin-pwa` saat `npm run build`, ditulis ke `public/sw.js`. Menyimpan semua aset build, ikon, dan cangkang halaman offline. Halaman dari server **tidak** disimpan: selalu diminta ke server |
| Saat offline | Membuka atau pindah ke halaman yang butuh server menampilkan halaman offline ("Sedang offline"). Halaman React yang sedang terbuka menampilkan pita "Sedang offline" di bawah navbar |
| Halaman offline | Komponen React `offline`. Dilayani dari `/offline` saat online, dan dari cangkang `resources/offline.html` (dibangun Vite) saat offline. Belum ada fitur offline di halaman ini; tugas 53 sampai 58 menambahkannya |

Service worker hanya berjalan di HTTPS atau di `localhost` / `127.0.0.1`. Saat `npm run dev`, service worker tidak didaftarkan; pakai `npm run build` untuk mencobanya.

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 00, bagian 3 | Mode offline dan PWA tidak dibuat | Dibuat mulai tugas ini (lihat `00b-aturan-react-offline.md`) |
| 43, `vite.config.js` | Empat entri | Ditambah entri `resources/offline.html` dan plugin `VitePWA` |

Tidak ada tes lama yang diubah.

## Yang dibuat

- `scripts/make-icons.mjs`
- `public/icons/icon-192.png`, `public/icons/icon-512.png`, `public/icons/icon-maskable-512.png` (hasil skrip)
- `public/manifest.webmanifest`
- `resources/offline.html`
- `resources/js/hooks/use-online.ts`
- `resources/js/components/offline-banner.tsx`
- `resources/js/pages/offline.tsx`
- `tests/Feature/PwaTest.php`
- `tests/e2e/pwa-offline.spec.js`

## Yang diubah

- `package.json`, `package-lock.json` (lewat perintah di langkah 1)
- `.gitignore`
- `vite.config.js`
- `resources/js/app.tsx`
- `resources/js/layouts/app-layout.tsx`
- `resources/views/inertia.blade.php`
- `resources/views/layouts/app.blade.php`
- `routes/web.php`
- `README.md` di akar proyek

## Langkah

### 1. Pasang paket

```bash
npm install -D vite-plugin-pwa@^2.0
```

Paket ini sudah tercantum di tabel paket `00b-aturan-react-offline.md`.

### 2. Ikon

Buat `scripts/make-icons.mjs`:

```
// Membuat ikon PWA (tugas 52) tanpa paket tambahan: kotak gelap berisi gambar nota putih.
// Jalankan sekali: node scripts/make-icons.mjs. Hasilnya di public/icons/ dan ikut di-commit.
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
});

function crc32(buffer) {
    let c = 0xffffffff;
    for (const byte of buffer) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, crc]);
}

// paint(x, y) mengembalikan [r, g, b, a] untuk satu piksel, x dan y dari 0 sampai 1.
function png(size, paint) {
    const raw = Buffer.alloc((size * 4 + 1) * size);
    for (let y = 0; y < size; y++) {
        raw[y * (size * 4 + 1)] = 0;
        for (let x = 0; x < size; x++) {
            const [r, g, b, a] = paint((x + 0.5) / size, (y + 0.5) / size);
            const i = y * (size * 4 + 1) + 1 + x * 4;
            raw[i] = r;
            raw[i + 1] = g;
            raw[i + 2] = b;
            raw[i + 3] = a;
        }
    }
    const header = Buffer.alloc(13);
    header.writeUInt32BE(size, 0);
    header.writeUInt32BE(size, 4);
    header[8] = 8; // bit depth
    header[9] = 6; // RGBA
    return Buffer.concat([
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        chunk('IHDR', header),
        chunk('IDAT', deflateSync(raw)),
        chunk('IEND', Buffer.alloc(0)),
    ]);
}

const DARK = [23, 23, 23, 255];
const WHITE = [255, 255, 255, 255];
const CLEAR = [0, 0, 0, 0];

function insideRoundedSquare(x, y, margin, radius) {
    const min = margin;
    const max = 1 - margin;
    if (x < min || x > max || y < min || y > max) return false;
    const cx = Math.min(Math.max(x, min + radius), max - radius);
    const cy = Math.min(Math.max(y, min + radius), max - radius);
    return (x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2;
}

// Gambar nota: kertas putih dengan tiga garis gelap.
function receipt(x, y, scale) {
    const left = 0.5 - 0.2 * scale;
    const right = 0.5 + 0.2 * scale;
    const top = 0.5 - 0.27 * scale;
    const bottom = 0.5 + 0.27 * scale;
    if (x < left || x > right || y < top || y > bottom) return null;
    for (const line of [0.38, 0.5, 0.62]) {
        const ly = 0.5 + (line - 0.5) * scale * 1.5;
        if (Math.abs(y - ly) < 0.02 * scale && x > left + 0.05 * scale && x < right - 0.05 * scale) return DARK;
    }
    return WHITE;
}

mkdirSync('public/icons', { recursive: true });

for (const size of [192, 512]) {
    writeFileSync(`public/icons/icon-${size}.png`, png(size, (x, y) => {
        if (!insideRoundedSquare(x, y, 0.02, 0.18)) return CLEAR;
        return receipt(x, y, 1) ?? DARK;
    }));
}

// Maskable: penuh sampai tepi, gambar di zona aman tengah.
writeFileSync('public/icons/icon-maskable-512.png', png(512, (x, y) => receipt(x, y, 0.75) ?? DARK));

console.log('Ikon dibuat di public/icons/');
```

Jalankan sekali:

```bash
node scripts/make-icons.mjs
```

Tiga file PNG di `public/icons/` ikut di-commit.

### 3. Manifest

Buat `public/manifest.webmanifest` dengan isi persis ini:

```
{
    "name": "Catatan Toko",
    "short_name": "Catatan Toko",
    "description": "Pencatatan penjualan toko",
    "lang": "id",
    "start_url": "/",
    "scope": "/",
    "display": "standalone",
    "background_color": "#ffffff",
    "theme_color": "#171717",
    "icons": [
        {
            "src": "/icons/icon-192.png",
            "sizes": "192x192",
            "type": "image/png"
        },
        {
            "src": "/icons/icon-512.png",
            "sizes": "512x512",
            "type": "image/png"
        },
        {
            "src": "/icons/icon-maskable-512.png",
            "sizes": "512x512",
            "type": "image/png",
            "purpose": "maskable"
        }
    ]
}
```

### 4. Cangkang halaman offline

Buat `resources/offline.html`:

```
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="application-name" content="Catatan Toko">
    <meta name="theme-color" content="#171717">
    <link rel="manifest" href="/manifest.webmanifest">
    <title>Offline - Catatan Toko</title>
    <link rel="stylesheet" href="/resources/css/tailwind.css">
</head>
<!--
    Cangkang halaman offline (tugas 52). Disimpan service worker dan ditampilkan saat browser
    tidak bisa menghubungi server. Isinya halaman React "offline" tanpa data dari server.
-->
<body class="bg-muted/40 text-foreground antialiased">
    <script data-page="app" type="application/json">{"component":"offline","props":{"errors":{},"appName":"Catatan Toko","auth":{"user":null},"flash":{"success":null,"error":null}},"url":"/offline","version":null}</script>
    <div id="app"></div>
    <script type="module" src="/resources/js/app.tsx"></script>
</body>
</html>
```

### 5. Vite dan service worker

Ganti seluruh isi `vite.config.js` dengan:

```js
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
```

Di `.gitignore`, di bawah baris `/public/build`, tambahkan:

```
# Hasil build PWA (tugas 52)
/public/sw.js
/public/sw.js.map
/public/workbox-*.js
/public/workbox-*.js.map
```

### 6. Manifest di view Blade

Di `resources/views/inertia.blade.php` dan `resources/views/layouts/app.blade.php`, tepat di bawah baris `<meta name="csrf-token" ...>` (di `inertia.blade.php`: di bawah `<meta name="application-name" ...>`), tambahkan:

```blade
    <meta name="theme-color" content="#171717">
    <link rel="manifest" href="/manifest.webmanifest">
    <link rel="apple-touch-icon" href="/icons/icon-192.png">
```

### 7. React

Buat `resources/js/hooks/use-online.ts`:

```ts
import { useEffect, useState } from 'react';

// true jika browser merasa terhubung ke internet (tugas 52). Berubah saat koneksi putus atau kembali.
export function useOnline(): boolean {
    const [online, setOnline] = useState(() => navigator.onLine);

    useEffect(() => {
        const update = () => setOnline(navigator.onLine);
        window.addEventListener('online', update);
        window.addEventListener('offline', update);

        return () => {
            window.removeEventListener('online', update);
            window.removeEventListener('offline', update);
        };
    }, []);

    return online;
}
```

Buat `resources/js/components/offline-banner.tsx`:

```tsx
import { useOnline } from '@/hooks/use-online';

// Pita kecil di bawah navbar saat tidak ada internet (tugas 52).
export function OfflineBanner() {
    const online = useOnline();

    if (online) {
        return null;
    }

    return (
        <div role="status" className="bg-warning px-3 py-1 text-center text-sm text-black" data-offline-banner>
            Sedang offline. Halaman yang butuh internet akan diganti halaman offline.
        </div>
    );
}
```

Buat `resources/js/pages/offline.tsx`:

```tsx
import { Head } from '@inertiajs/react';
import { WifiOff } from 'lucide-react';
import { useOnline } from '@/hooks/use-online';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

// Halaman offline (tugas 52). Ditampilkan service worker jika halaman yang dibuka butuh internet
// dan browser sedang offline. Juga bisa dibuka langsung di /offline.
// Sengaja tidak memakai AppLayout: menu di navbar butuh server.
export default function Offline({ appName }: { appName: string }) {
    const online = useOnline();

    return (
        <>
            <Head title="Offline" />
            <nav className="bg-primary text-primary-foreground">
                <div className="mx-auto flex w-full max-w-5xl items-center px-3 py-2">
                    <span className="text-lg font-semibold">{appName}</span>
                </div>
            </nav>
            <main className="mx-auto w-full max-w-5xl px-3 py-3">
                <Card>
                    <CardContent className="grid gap-3">
                        <div className="flex items-center gap-2">
                            <WifiOff className="size-5" />
                            <h1 className="text-xl font-semibold">{online ? 'Koneksi kembali' : 'Sedang offline'}</h1>
                        </div>
                        <p className="text-muted-foreground">
                            {online
                                ? 'Internet sudah tersambung lagi. Buka beranda untuk melanjutkan.'
                                : 'Halaman ini butuh internet. Data yang sudah dicatat tetap aman.'}
                        </p>
                        <Button type="button" onClick={() => window.location.assign('/')}>
                            Buka beranda
                        </Button>
                    </CardContent>
                </Card>
            </main>
        </>
    );
}
```

Ganti seluruh isi `resources/js/app.tsx` dengan:

```tsx
// Titik masuk halaman React (sejak tugas 43). Halaman ada di resources/js/pages/<Nama>.tsx,
// dipanggil dari controller dengan Inertia::render('<Nama>', [...]).
import { createInertiaApp, router } from '@inertiajs/react';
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

// Service worker untuk PWA dan halaman offline (tugas 52). Hanya di hasil build, bukan saat npm run dev.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
    navigator.serviceWorker.register('/sw.js', { scope: '/' });
}

// Pindah halaman gagal karena tidak ada koneksi: buka /offline (service worker menampilkan halaman offline).
router.on('networkError', (event) => {
    event.preventDefault();
    window.location.assign('/offline');
});
```

Di `resources/js/layouts/app-layout.tsx`, tambahkan import:

```tsx
import { OfflineBanner } from '@/components/offline-banner';
```

lalu tambahkan `<OfflineBanner />` tepat di antara `</nav>` dan `<main ...>`:

```tsx
            </nav>
            <OfflineBanner />
            <main className="mx-auto w-full max-w-5xl px-3 py-3">
```

### 8. Rute

Di `routes/web.php`, di dalam grup `auth`, tepat di atas komentar `// Sinkronisasi database lokal di perangkat (tugas 51).`, tambahkan:

```php
    // Halaman offline (tugas 52). Saat offline, service worker menampilkan salinan halaman ini.
    Route::inertia('/offline', 'offline')->name('offline');

```

### 9. README proyek

Perbarui `README.md` di akar proyek: pada baris `Status`, ganti `Tugas 01 sampai 51` menjadi `Tugas 01 sampai 52`.

## Tes yang wajib ada

Buat `tests/Feature/PwaTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 52: PWA dan halaman offline.
class PwaTest extends TestCase
{
    use RefreshDatabase;

    public function test_offline_page_is_a_react_page_behind_login(): void
    {
        $this->get('/offline')->assertRedirect('/login');

        $this->actingAs(User::factory()->create())
            ->get('/offline')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('offline')->where('appName', 'Catatan Toko'));
    }

    public function test_pages_link_the_manifest(): void
    {
        $this->get('/login')
            ->assertSee('<link rel="manifest" href="/manifest.webmanifest">', false)
            ->assertSee('<meta name="theme-color" content="#171717">', false);

        $this->actingAs(User::factory()->create())
            ->get('/transactions/bulk')
            ->assertSee('<link rel="manifest" href="/manifest.webmanifest">', false);
    }

    public function test_icons_and_offline_shell_exist(): void
    {
        foreach (['icon-192.png', 'icon-512.png', 'icon-maskable-512.png'] as $icon) {
            $this->assertFileExists(public_path("icons/{$icon}"));
        }

        $shell = file_get_contents(resource_path('offline.html'));
        $this->assertStringContainsString('"component":"offline"', $shell);
        $this->assertStringContainsString('<div id="app"></div>', $shell);
    }
}
```

Buat `tests/e2e/pwa-offline.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

// Tugas 52: PWA (manifest, ikon, service worker) dan halaman offline.
test('manifest dan ikon PWA tersedia', async ({ page, request }) => {
    await page.goto('/');
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/manifest.webmanifest');

    const manifest = await (await request.get('/manifest.webmanifest')).json();
    expect(manifest.name).toBe('Catatan Toko');
    expect(manifest.start_url).toBe('/');
    expect(manifest.display).toBe('standalone');
    expect(manifest.icons.map((icon) => icon.sizes)).toEqual(['192x192', '512x512', '512x512']);

    for (const icon of manifest.icons) {
        const response = await request.get(icon.src);
        expect(response.status(), icon.src).toBe(200);
        expect(response.headers()['content-type']).toContain('image/png');
    }
});

test('saat offline, halaman yang butuh internet diganti halaman offline', async ({ page, context }) => {
    await page.goto('/');
    // Tunggu service worker aktif dan mengendalikan halaman.
    await page.evaluate(async () => {
        await navigator.serviceWorker.ready;
        if (!navigator.serviceWorker.controller) {
            await new Promise((resolve) => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }));
        }
    });

    await context.setOffline(true);

    // Pita offline muncul di halaman React yang sedang terbuka.
    await expect(page.locator('[data-offline-banner]')).toBeVisible();

    // Pindah halaman lewat menu: koneksi gagal, halaman offline tampil.
    await page.getByRole('button', { name: 'Buka menu' }).click();
    await page.getByRole('link', { name: 'Barang', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Sedang offline' })).toBeVisible();
    await expect(page).toHaveTitle('Offline - Catatan Toko');

    // Membuka alamat langsung juga menampilkan halaman offline.
    await page.goto('/customers');
    await expect(page.getByRole('heading', { name: 'Sedang offline' })).toBeVisible();

    // Koneksi kembali: halaman memberi tahu dan tombol membuka beranda.
    await context.setOffline(false);
    await expect(page.getByRole('heading', { name: 'Koneksi kembali' })).toBeVisible();
    await page.getByRole('button', { name: 'Buka beranda' }).click();
    await expect(page.getByRole('heading', { name: 'Beranda', level: 1 })).toBeVisible();
});
```

## Kriteria selesai

- [ ] `npm run typecheck` berhasil.
- [ ] `npm run build` berhasil dan mencetak baris `PWA v2...` serta `precache ... entries`. File `public/sw.js` ada.
- [ ] `php artisan test` lulus semua: 446 tes (bertambah 3).
- [ ] `npm run test:e2e` lulus semua: 62 tes (bertambah 2).
- [ ] Di Chrome HP (lewat HTTPS), menu browser menawarkan "Instal aplikasi" / "Tambahkan ke layar utama".
- [ ] `README.md` proyek sudah diperbarui.

## Jangan lakukan

- Jangan menyimpan halaman HTML dari server di cache service worker. Data halaman bisa basi dan milik sesi lain.
- Jangan memakai `navigateFallback` workbox. Pakai `runtimeCaching` dengan `precacheFallback` seperti di atas.
- Jangan membiarkan `vite-plugin-pwa` membuat manifest sendiri (`manifest: false`). Manifest buatan plugin tersimpan di alamat yang salah untuk Laravel.
- Jangan meng-commit `public/sw.js` dan `public/workbox-*.js`.
- Jangan menghapus atau melemahkan tes.
