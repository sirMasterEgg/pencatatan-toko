# Tugas 82: Hapus Layar Mode Offline dan Service Worker

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, lalu `00f-aturan-tanpa-offline.md`
Prasyarat: tugas 01 sampai 81 selesai.

## Tujuan

- Halaman `/offline`, menu "Mode offline", dan daftar "Perlu ditinjau" dihapus.
- Service worker dihapus. Aplikasi tetap bisa dipasang di layar utama HP, karena manifest dan ikonnya dipertahankan.
- Perangkat yang pernah membuka versi lama membersihkan sendiri service worker dan cache-nya saat halaman dibuka.
- Saat internet putus, halaman tidak berpindah ke mana pun. Sebuah pita peringatan tampil di bawah navbar:

| Keadaan | Teks pita |
|---|---|
| Tidak ada internet | "Tidak ada internet. Data belum bisa disimpan sampai terhubung lagi." |
| Internet ada, server tidak menjawab | "Server tidak bisa dihubungi. Isian belum tersimpan, coba lagi sebentar lagi." |

Setelah tugas ini, form transaksi dan input transaksi terlewat masih menyimpan ke HP dulu lalu sinkron. Itu disengaja dan selesai di tugas 84. **Jangan memakai aplikasi untuk data sungguhan di antara tugas 82 dan 84**, karena daftar "Perlu ditinjau" sudah tidak ada.

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 52, service worker | `vite-plugin-pwa` membuat `public/sw.js` | Paket dan service worker dihapus. `public/manifest.webmanifest` dan `public/icons/` tetap |
| 52, koneksi gagal | Pindah ke `/offline` | Tetap di halaman, pita peringatan tampil |
| 57, mode offline | Barang, pelanggan, dan transaksi di perangkat | Dihapus |
| 58, "Perlu ditinjau" | Tampil di setiap halaman | Dihapus |
| 61, navigasi | Menu "Mode offline" di HP, rail, dan sidebar | Dihapus |
| 73, navbar | `nav.navbar` menempel sendiri di atas | Navbar dan pita koneksi menempel bersama di dalam satu `div` |

### Tes lama yang diubah atau dihapus

Tes berikut dihapus karena fiturnya dihapus. Ini bukan pelemahan tes:

- `tests/js/`: `catalog.test.ts`, `in-flight.test.ts`, `local-transactions.test.ts`, `offline-edit.test.ts`, `problems.test.ts`, `unsent.test.ts`
- `tests/e2e/`: `mode-offline.spec.js`, `perlu-ditinjau.spec.js`, `pwa-offline.spec.js`, `ubah-sebelum-terkirim.spec.js`

Tes berikut diubah: `limits.test.ts`, `parity.test.ts`, `AccessAndLoginTest.php`, `PwaTest.php`, `pemeriksaan-akhir.spec.js`, `tampilan-tiga-layar.spec.js`. Tes lain tidak boleh diubah.

## Yang dibuat

- `resources/js/components/connection-banner.tsx`
- `resources/js/lib/remove-offline-data.ts`
- `tests/e2e/tanpa-internet.spec.js`

## Yang diubah

- `.gitignore`
- `resources/css/tailwind.css`
- `resources/js/app.tsx`
- `resources/js/layouts/app-layout.tsx`
- `resources/js/layouts/guest-layout.tsx`
- `routes/web.php`
- `scripts/make-icons.mjs`
- `tests/Feature/AccessAndLoginTest.php`
- `tests/Feature/PwaTest.php`
- `tests/e2e/pemeriksaan-akhir.spec.js`
- `tests/e2e/tampilan-tiga-layar.spec.js`
- `tests/js/limits.test.ts`
- `tests/js/parity.test.ts`
- `vite.config.ts`
- `package-lock.json` (lewat perintah)
- `package.json` (lewat perintah)

## Yang dihapus

- `resources/js/components/offline-banner.tsx`
- `resources/js/components/offline/local-catalog.tsx`
- `resources/js/components/offline/local-transactions.tsx`
- `resources/js/components/offline/offline-nav.ts`
- `resources/js/components/offline/problems.tsx`
- `resources/js/components/problems-alert.tsx`
- `resources/js/lib/catalog-save.ts`
- `resources/js/lib/problems.ts`
- `resources/js/pages/offline.tsx`
- `resources/offline.html`
- `tests/e2e/mode-offline.spec.js`
- `tests/e2e/perlu-ditinjau.spec.js`
- `tests/e2e/pwa-offline.spec.js`
- `tests/e2e/ubah-sebelum-terkirim.spec.js`
- `tests/js/catalog.test.ts`
- `tests/js/in-flight.test.ts`
- `tests/js/local-transactions.test.ts`
- `tests/js/offline-edit.test.ts`
- `tests/js/problems.test.ts`
- `tests/js/unsent.test.ts`

## Langkah

Kerjakan berurutan. Setiap potongan "Ganti ... menjadi ..." harus cocok persis dan hanya ada di satu tempat. Jika tidak cocok, berhenti dan laporkan.

### 1. Hapus file

```bash
git rm resources/js/components/offline-banner.tsx
git rm resources/js/components/offline/local-catalog.tsx
git rm resources/js/components/offline/local-transactions.tsx
git rm resources/js/components/offline/offline-nav.ts
git rm resources/js/components/offline/problems.tsx
git rm resources/js/components/problems-alert.tsx
git rm resources/js/lib/catalog-save.ts
git rm resources/js/lib/problems.ts
git rm resources/js/pages/offline.tsx
git rm resources/offline.html
git rm tests/e2e/mode-offline.spec.js
git rm tests/e2e/perlu-ditinjau.spec.js
git rm tests/e2e/pwa-offline.spec.js
git rm tests/e2e/ubah-sebelum-terkirim.spec.js
git rm tests/js/catalog.test.ts
git rm tests/js/in-flight.test.ts
git rm tests/js/local-transactions.test.ts
git rm tests/js/offline-edit.test.ts
git rm tests/js/problems.test.ts
git rm tests/js/unsent.test.ts
```

### 2. Copot paket dan hasil build lama

```bash
npm uninstall vite-plugin-pwa
```

Hapus juga hasil build lama di folder `public/` jika ada: `sw.js`, `sw.js.map`, dan semua file berawalan `workbox-`. File itu tidak masuk git.

`vite.config.ts`:

Ganti (1 dari 4):

```ts
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig, lazyPlugins } from 'vite-plus';

// Halaman cadangan saat offline (tugas 52). Dibangun Vite ke public/build/resources/offline.html.
const OFFLINE_PAGE = '/build/resources/offline.html';
```

menjadi:

```ts
import { defineConfig, lazyPlugins } from 'vite-plus';
```

Ganti (2 dari 4):

```ts
            // tailwind.css + app.tsx: semua halaman React. offline.html: cangkang halaman offline (tugas 52).
            input: ['resources/css/tailwind.css', 'resources/js/app.tsx', 'resources/offline.html'],
```

menjadi:

```ts
            // tailwind.css + app.tsx: semua halaman React.
            input: ['resources/css/tailwind.css', 'resources/js/app.tsx'],
```

Ganti (3 dari 4):

```ts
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
                        urlPattern: ({ request }: { request: Request }) => request.mode === 'navigate',
                        handler: 'NetworkOnly' as const,
                        options: { precacheFallback: { fallbackURL: OFFLINE_PAGE } },
                    },
                ],
            },
        }),
```

menjadi:

```ts
        tailwindcss(),
```

Ganti (4 dari 4):

```ts
            'resources/views/**',
            // Cangkang offline (tugas 52): isinya diperiksa persis oleh PwaTest.
            'resources/offline.html',
```

menjadi:

```ts
            'resources/views/**',
```

`.gitignore`:

Ganti:

```
/public/build
# Hasil build PWA (tugas 52)
/public/sw.js
/public/sw.js.map
/public/workbox-*.js
/public/workbox-*.js.map
```

menjadi:

```
/public/build
```

### 3. Pita koneksi dan pembersih perangkat

Buat `resources/js/components/connection-banner.tsx` dengan isi persis ini:

```tsx
import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { useOnline } from '@/hooks/use-online';

// Pita di bawah navbar saat internet putus atau server tidak bisa dihubungi (tugas 82). Aplikasi butuh internet untuk menyimpan.
// Permintaan yang gagal tidak memindahkan halaman, jadi isian form tetap ada dan bisa dikirim lagi.
// Di AppLayout pita ini ikut menempel bersama navbar, agar terlihat juga saat menekan tombol simpan di bawah form yang panjang.
export function ConnectionBanner() {
    const online = useOnline();
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        const stopFailed = router.on('networkError', (event) => {
            event.preventDefault();
            setFailed(true);
        });
        const stopSuccess = router.on('success', () => setFailed(false));

        return () => {
            stopFailed();
            stopSuccess();
        };
    }, []);

    if (online && !failed) {
        return null;
    }

    return (
        <div role="status" className="bg-warning px-3 py-1 text-center text-sm text-black" data-connection-banner>
            {online
                ? 'Server tidak bisa dihubungi. Isian belum tersimpan, coba lagi sebentar lagi.'
                : 'Tidak ada internet. Data belum bisa disimpan sampai terhubung lagi.'}
        </div>
    );
}
```

Buat `resources/js/lib/remove-offline-data.ts` dengan isi persis ini:

```ts
// Membersihkan sisa mode offline (tugas 52 sampai 81) dari browser yang pernah membuka versi lama (tugas 82).
// Service worker lama tetap terpasang di HP sampai dicopot dari halaman, walaupun file sw.js di server sudah dihapus.
export async function removeOfflineData(): Promise<void> {
    if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map((registration) => registration.unregister()));
    }

    if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
    }
}
```

`resources/js/app.tsx`:

Ganti (1 dari 3):

```tsx
import { createInertiaApp, router } from '@inertiajs/react';
```

menjadi:

```tsx
import { createInertiaApp } from '@inertiajs/react';
```

Ganti (2 dari 3):

```tsx
import { applyPlatform } from '@/lib/platform';
```

menjadi:

```tsx
import { applyPlatform } from '@/lib/platform';
import { removeOfflineData } from '@/lib/remove-offline-data';
```

Ganti (3 dari 3):

```tsx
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

menjadi:

```tsx
// Copot service worker lama dari perangkat yang pernah memakai mode offline (tugas 82).
removeOfflineData().catch(() => undefined);
```

### 4. Tata letak

Di `app-layout.tsx`, potongan yang membungkus navbar terlihat panjang karena seluruh isinya menjorok satu tingkat lebih dalam. Isi navbar sendiri tidak berubah.

`resources/js/layouts/app-layout.tsx`:

Ganti (1 dari 6):

```tsx
    WifiOff,
    type LucideIcon,
} from 'lucide-react';
import { FlashMessages } from '@/components/flash-messages';
import { ProblemsAlert } from '@/components/problems-alert';
import { OfflineBanner } from '@/components/offline-banner';
```

menjadi:

```tsx
    type LucideIcon,
} from 'lucide-react';
import { FlashMessages } from '@/components/flash-messages';
import { ConnectionBanner } from '@/components/connection-banner';
```

Ganti (2 dari 6):

```tsx
                    })}
                    <li>
                        <a
                            href="/offline"
                            className="flex min-h-12 items-center gap-3 rounded-md px-3 hover:bg-accent ios:min-h-14 ios:justify-center ios:rounded-none ios:border-b ios:text-lg ios:text-primary"
                        >
                            <WifiOff className="size-5 text-muted-foreground ios:hidden" />
                            Mode offline
                        </a>
                    </li>
```

menjadi:

```tsx
                    })}
```

Ganti (3 dari 6):

```tsx
            })}
            <a href="/offline" className={linkClass(false)}>
                <WifiOff className="size-5" />
                Offline
            </a>
```

menjadi:

```tsx
            })}
```

Ganti (4 dari 6):

```tsx
                {link(menu[4])}
                <a href="/offline" className={linkClass(false)}>
                    <WifiOff className="size-4" />
                    Mode offline
                </a>
```

menjadi:

```tsx
                {link(menu[4])}
```

Ganti (5 dari 6):

```tsx
                {/* Navbar terang di semua ukuran sejak tugas 73. HP Android: abu sangat muda tanpa garis (Material 3).
                    iPhone: tembus pandang dengan garis bawah (iOS). */}
                <nav className="navbar sticky top-0 z-20 bg-slate-50/95 pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] text-foreground backdrop-blur max-md:pl-[env(safe-area-inset-left)] md:border-b md:bg-background md:backdrop-blur-none ios:border-b ios:bg-[#f9f9f9]/90">
                    <div className="flex h-14 items-center gap-2 px-3 md:h-12 md:px-6 xl:px-8">
                        {back && (
                            <Link
                                href={back}
                                className="-ml-2 flex min-h-11 items-center gap-0.5 rounded-md pr-2 text-base font-medium md:min-h-9 md:text-sm ios:text-primary"
                            >
                                <ChevronLeft className="size-6 md:size-5" />
                                Kembali
                            </Link>
                        )}
                        <Link
                            href="/"
                            className={cn(
                                'navbar-brand text-[22px] font-normal md:hidden ios:text-[17px] ios:font-semibold',
                                back && 'hidden',
                            )}
                        >
                            {appName}
                        </Link>
                        <div className="ml-auto flex items-center gap-1">
                            <SyncStatus />
                            <Link
                                href="/transactions/create"
                                aria-label="Catat transaksi baru"
                                className="hidden size-11 items-center justify-center rounded-md text-primary ios:flex md:ios:hidden"
                            >
                                <Plus className="size-6" />
                            </Link>
                        </div>
                    </div>
                </nav>
                <OfflineBanner />
```

menjadi:

```tsx
                <div className="sticky top-0 z-20">
                    {/* Navbar dan pita koneksi menempel bersama di atas layar (tugas 82). Navbar terang di semua ukuran sejak tugas 73. HP Android: abu sangat muda tanpa garis (Material 3).
                        iPhone: tembus pandang dengan garis bawah (iOS). */}
                    <nav className="navbar bg-slate-50/95 pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] text-foreground backdrop-blur max-md:pl-[env(safe-area-inset-left)] md:border-b md:bg-background md:backdrop-blur-none ios:border-b ios:bg-[#f9f9f9]/90">
                        <div className="flex h-14 items-center gap-2 px-3 md:h-12 md:px-6 xl:px-8">
                            {back && (
                                <Link
                                    href={back}
                                    className="-ml-2 flex min-h-11 items-center gap-0.5 rounded-md pr-2 text-base font-medium md:min-h-9 md:text-sm ios:text-primary"
                                >
                                    <ChevronLeft className="size-6 md:size-5" />
                                    Kembali
                                </Link>
                            )}
                            <Link
                                href="/"
                                className={cn(
                                    'navbar-brand text-[22px] font-normal md:hidden ios:text-[17px] ios:font-semibold',
                                    back && 'hidden',
                                )}
                            >
                                {appName}
                            </Link>
                            <div className="ml-auto flex items-center gap-1">
                                <SyncStatus />
                                <Link
                                    href="/transactions/create"
                                    aria-label="Catat transaksi baru"
                                    className="hidden size-11 items-center justify-center rounded-md text-primary ios:flex md:ios:hidden"
                                >
                                    <Plus className="size-6" />
                                </Link>
                            </div>
                        </div>
                    </nav>
                    <ConnectionBanner />
                </div>
```

Ganti (6 dari 6):

```tsx
                    <FlashMessages />
                    <ProblemsAlert />
```

menjadi:

```tsx
                    <FlashMessages />
```

`resources/js/layouts/guest-layout.tsx`:

Ganti (1 dari 2):

```tsx
import type { ReactNode } from 'react';
```

menjadi:

```tsx
import type { ReactNode } from 'react';
import { ConnectionBanner } from '@/components/connection-banner';
```

Ganti (2 dari 2):

```tsx
        <main className="mx-auto w-full max-w-5xl px-3 py-3 md:flex md:min-h-svh md:flex-col md:justify-center md:py-10">
```

menjadi:

```tsx
        <main className="mx-auto w-full max-w-5xl px-3 py-3 md:flex md:min-h-svh md:flex-col md:justify-center md:py-10">
            <ConnectionBanner />
```

### 5. Rute dan komentar

`routes/web.php`:

Ganti:

```php
    Route::post('/logout', [LoginController::class, 'destroy'])->name('logout');

    // Halaman offline (tugas 52). Saat offline, service worker menampilkan salinan halaman ini.
    Route::inertia('/offline', 'offline')->name('offline');
```

menjadi:

```php
    Route::post('/logout', [LoginController::class, 'destroy'])->name('logout');
```

`resources/css/tailwind.css`:

Ganti:

```css
   data-app-main hanya ada di <main> milik AppLayout, jadi halaman offline dan login tidak terpengaruh. */
```

menjadi:

```css
   data-app-main hanya ada di <main> milik AppLayout, jadi halaman login tidak terpengaruh. */
```

`scripts/make-icons.mjs`:

Ganti:

```js
// Membuat ikon PWA (tugas 52) tanpa paket tambahan: kotak gelap berisi gambar nota putih.
```

menjadi:

```js
// Membuat ikon aplikasi untuk layar utama HP (tugas 52) tanpa paket tambahan: kotak gelap berisi gambar nota putih.
```

### 6. Tes

`tests/Feature/PwaTest.php`:

Ganti (1 dari 3):

```php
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
```

menjadi:

```php
use Tests\TestCase;

// Tugas 52: aplikasi bisa dipasang di layar utama HP. Sejak tugas 82 tanpa mode offline dan service worker.
class PwaTest extends TestCase
{
    use RefreshDatabase;
```

Ganti (2 dari 3):

```php
    public function test_icons_and_offline_shell_exist(): void
```

menjadi:

```php
    public function test_icons_exist(): void
```

Ganti (3 dari 3):

```php
        }

        $shell = file_get_contents(resource_path('offline.html'));
        $this->assertStringContainsString('"component":"offline"', $shell);
        $this->assertStringContainsString('<div id="app"></div>', $shell);
```

menjadi:

```php
        }
    }

    public function test_offline_page_and_service_worker_are_removed(): void
    {
        $this->actingAs(User::factory()->create())->get('/offline')->assertNotFound();

        $this->assertFileDoesNotExist(resource_path('offline.html'));
        $this->assertFileDoesNotExist(resource_path('js/pages/offline.tsx'));
        $this->assertStringNotContainsString('vite-plugin-pwa', (string) file_get_contents(base_path('package.json')));
```

`tests/Feature/AccessAndLoginTest.php`:

Ganti:

```php
            if (! str_starts_with($route->getActionName(), 'App\\') && $name !== 'offline') {
```

menjadi:

```php
            if (! str_starts_with($route->getActionName(), 'App\\')) {
```

`tests/js/limits.test.ts`:

Ganti (1 dari 2):

```ts
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { newRow, validateNota } from '@/lib/bulk-form';
import { addProductPrice, saveProduct, setCustomerPrice } from '@/lib/catalog-save';
import { LocalDatabase } from '@/lib/db';
import { emptyForm, emptyRow, validateForm, type FormRow } from '@/lib/transaction-form';

// Tugas 68: batas jumlah dan harga di perangkat. Pesannya sama dengan server (LimitsAndServerErrorTest).

const QUANTITY = 'Kolom jumlah tidak boleh lebih dari 999.999.';
const price = (label: string) => `Kolom ${label} tidak boleh lebih dari Rp999.999.999.`;

let db: LocalDatabase;
let counter = 0;

beforeEach(async () => {
    db = new LocalDatabase(`tes-batas-${++counter}`);
    await db.open();
});
```

menjadi:

```ts
import { describe, expect, it } from 'vite-plus/test';
import { newRow, validateNota } from '@/lib/bulk-form';
import { emptyForm, emptyRow, validateForm, type FormRow } from '@/lib/transaction-form';

// Tugas 68: batas jumlah dan harga di form. Pesannya sama dengan server (TransactionStoreTest).

const QUANTITY = 'Kolom jumlah tidak boleh lebih dari 999.999.';
const price = (label: string) => `Kolom ${label} tidak boleh lebih dari Rp999.999.999.`;
```

Ganti (2 dari 2):

```ts
    });

    it('barang baru, harga baru, dan harga pelanggan', async () => {
        const high = '1.000.000.000';
        const input = {
            name: 'teh',
            unit: 'pcs',
            tags: [],
            code: '',
            sell_price: high,
            cost_price: high,
            status: 'active',
        };
        expect((await saveProduct(db, input, ['pcs'], null)).errors).toEqual({
            sell_price: price('harga jual'),
            cost_price: price('harga modal'),
        });
        expect(await addProductPrice(db, 'p', { sell_price: high, cost_price: '', note: '' })).toEqual({
            sell_price: price('harga jual'),
        });
        expect(await addProductPrice(db, 'p', { sell_price: '1', cost_price: high, note: '' })).toEqual({
            cost_price: price('harga modal'),
        });
        expect(await setCustomerPrice(db, 'c', 'p', { sell_price: high, note: '' })).toEqual({
            sell_price: price('harga pelanggan'),
        });
        expect(await db.outbox.count()).toBe(0);
    });
```

menjadi:

```ts
    });
```

`tests/js/parity.test.ts`:

Ganti (1 dari 2):

```ts
import { describe, expect, it } from 'vite-plus/test';
import { normalizeTags } from '@/lib/catalog-save';
```

menjadi:

```ts
import { describe, expect, it } from 'vite-plus/test';
```

Ganti (2 dari 2):

```ts
        ['phone', parity.phone, normalizePhone],
        ['tags', parity.tags, normalizeTags],
```

menjadi:

```ts
        ['phone', parity.phone, normalizePhone],
```

Buat `tests/e2e/tanpa-internet.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

// Tugas 82: aplikasi butuh internet. Saat internet putus, halaman yang terbuka tetap ada dan pita peringatan tampil.

test('manifest dan ikon untuk layar utama HP tersedia', async ({ page, request }) => {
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

test('internet putus: pita tampil dan halaman tidak berpindah', async ({ page, context }) => {
    await page.goto('/');
    const banner = page.locator('[data-connection-banner]');
    await expect(banner).toHaveCount(0);

    await context.setOffline(true);
    await expect(banner).toHaveText('Tidak ada internet. Data belum bisa disimpan sampai terhubung lagi.');

    // Pindah halaman gagal: tetap di beranda, tanpa halaman offline.
    await page.getByRole('navigation', { name: 'Menu bawah' }).getByRole('link', { name: 'Barang' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: 'Beranda', level: 1 })).toBeVisible();

    await context.setOffline(false);
    await page.getByRole('navigation', { name: 'Menu bawah' }).getByRole('link', { name: 'Barang' }).click();
    await expect(page).toHaveURL(/\/products$/);
    await expect(banner).toHaveCount(0);
});

test('service worker dan cache versi lama dicopot', async ({ page, context }) => {
    // Meniru HP yang pernah membuka versi lama: service worker terpasang dan cache terisi.
    await context.route('**/sw.js', (route) =>
        route.fulfill({
            contentType: 'text/javascript',
            body: "self.addEventListener('install', () => self.skipWaiting());",
        }),
    );
    await page.goto('/');
    await page.evaluate(async () => {
        await navigator.serviceWorker.register('/sw.js');
        await navigator.serviceWorker.ready;
        await caches.open('lama');
    });

    await page.reload();

    await expect
        .poll(() =>
            page.evaluate(async () => [
                (await navigator.serviceWorker.getRegistrations()).length,
                (await caches.keys()).length,
            ]),
        )
        .toEqual([0, 0]);
    await expect(page.getByRole('link', { name: 'Mode offline' })).toHaveCount(0);
});
```

Ganti seluruh isi `tests/e2e/pemeriksaan-akhir.spec.js` dengan:

```js
import { test, expect } from '@playwright/test';

// Tugas 60: pemeriksaan akhir migrasi React. Sejak tugas 82 tanpa mode offline.

test('halaman form rapi di 375px tanpa galat konsol', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(`${page.url()} ${m.text()}`));
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);

    for (const [url, title] of [
        ['/transactions/create', 'Transaksi baru - Catatan Toko'],
        ['/transactions/bulk', 'Input transaksi terlewat - Catatan Toko'],
    ]) {
        await page.goto(url);
        await expect(page).toHaveTitle(title);
        expect(await overflow(), url).toBe(false);
    }

    expect(errors).toEqual([]);
});

test('dua perangkat: data dari HP langsung tampil di laptop', async ({ page, browser }) => {
    const suffix = Date.now();
    const customer = `Dua Perangkat ${suffix}`;

    await page.goto('/customers/create');
    await page.getByLabel('Nama').fill(customer);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/customers$/);

    const laptop = await browser.newContext({ storageState: 'tests/e2e/.auth/owner.json' });
    const other = await laptop.newPage();
    await other.goto(`/customers?q=${suffix}`);
    await expect(other.getByRole('link', { name: customer.toUpperCase() })).toBeVisible();
    await laptop.close();
});
```

`tests/e2e/tampilan-tiga-layar.spec.js`:

Ganti:

```js
            transactionUrl,
            '/offline',
```

menjadi:

```js
            transactionUrl,
```

## Kriteria selesai

- [ ] `/offline` menjawab 404, dan tidak ada menu "Mode offline" di HP, tablet, maupun laptop.
- [ ] `public/sw.js` tidak dibuat lagi oleh `npm run build`.
- [ ] `public/manifest.webmanifest` dan `public/icons/` tidak berubah.
- [ ] `composer lint:check` dan `composer types:check` lulus.
- [ ] `npm run check` tanpa galat (16 peringatan, berkurang dari 23 karena file yang dihapus).
- [ ] `npm run typecheck` lulus.
- [ ] `npm run test:unit` lulus (95 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus (427 tes).
- [ ] `npm run test:e2e` lulus (98 tes termasuk `setup`).

## Jangan lakukan

- Jangan menghapus `dexie`, `lib/db.ts`, `lib/sync.ts`, `lib/local-queries.ts`, `lib/unsent.ts`, atau `SyncStatus`. Form masih memakainya sampai tugas 84.
- Jangan menghapus manifest, ikon, atau `scripts/make-icons.mjs`.
- Jangan menghapus `lib/remove-offline-data.ts` walaupun tampak tidak berguna. Tanpa file itu, HP lama tetap menjalankan service worker lama.
- Jangan membuat service worker baru, termasuk yang kosong.
