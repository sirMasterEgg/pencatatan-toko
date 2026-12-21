# Tugas 98: Pesan Flash Menjadi Toast Sonner, Peringatan Koneksi Memakai Alert

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, `00f-aturan-tanpa-offline.md`, `00g-aturan-tema-dan-hp-kecil.md`, lalu `00h-aturan-shadcn-resmi.md`.
Prasyarat: tugas 01 sampai 97 selesai.

## Tujuan

| Sebelum | Sesudah |
|---|---|
| Pesan sukses/galat (`session('success')`, `session('error')`) tampil sebagai Alert di atas halaman | Toast Sonner resmi (`toast.success`, `toast.error`), muncul di bawah layar lalu hilang sendiri. `<Toaster theme="light" />` dipasang di `AppLayout` dan `GuestLayout`, sebelum `<FlashMessages />` |
| Pita kuning buatan sendiri saat internet putus | `StatusAlert variant="warning"` dengan ikon `WifiOff`, teks sama persis |

CLI memasang paket `sonner` dan `next-themes` (dipakai `components/ui/sonner.tsx` resmi). Aplikasi tidak memakai `ThemeProvider`; `theme="light"` dikirim langsung ke `Toaster`.

Tes "Tugas 96" di `shadcn-resmi.spec.js` ikut diperbaiki: tes itu sekarang membuat barangnya sendiri, agar tetap lulus saat dijalankan sendirian di database kosong.

### Tes lama yang diubah atau dihapus

Tidak ada. Tes lama mencari pesan dengan `getByText()`, dan toast tetap tampil cukup lama untuk itu.

## Yang dibuat

- Tidak ada

## Yang diubah

- `resources/js/components/connection-banner.tsx`
- `resources/js/components/flash-messages.tsx`
- `resources/js/layouts/app-layout.tsx`
- `resources/js/layouts/guest-layout.tsx`
- `tests/e2e/shadcn-resmi.spec.js`
- `package.json`
- `package-lock.json`

## Komponen resmi dari CLI

Jangan ditulis atau diubah dengan tangan (`00h` bagian 3).

- `resources/js/components/ui/sonner.tsx` (baru)

## Langkah

### 1. Pasang Sonner resmi

```bash
npx shadcn@4.24.1 add sonner --overwrite -y
node scripts/shadcn-perbaiki-cn.mjs
npm uninstall cn
```

CLI menambah `sonner` dan `next-themes` ke `package.json`. Periksa: `grep -rn 'from "cn"' resources/js` harus kosong.

### 2. Ubahan kode

Terapkan berurutan, file demi file (`00h` bagian 8).

#### `resources/js/components/connection-banner.tsx`

Ganti (1 dari 2):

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
```

menjadi:

```tsx
import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { StatusAlert } from '@/components/status-alert';
import { AlertDescription } from '@/components/ui/alert';
import { useOnline } from '@/hooks/use-online';

// Peringatan saat internet putus atau server tidak bisa dihubungi (tugas 82). Aplikasi butuh internet untuk menyimpan.
// Permintaan yang gagal tidak memindahkan halaman, jadi isian form tetap ada dan bisa dikirim lagi.
// Di AppLayout peringatan ini ikut menempel bersama navbar, agar terlihat juga saat menekan tombol simpan di bawah form yang panjang.
// Sejak tugas 98: Alert resmi (lewat StatusAlert kuning) dengan ikon, bukan pita buatan sendiri.
export function ConnectionBanner() {
    const online = useOnline();
    const [failed, setFailed] = useState(false);
```

Ganti (2 dari 2):

```tsx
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

menjadi:

```tsx
    }

    return (
        <div className="px-4 py-2 md:px-6">
            <StatusAlert variant="warning" data-connection-banner>
                <WifiOff />
                <AlertDescription>
                    {online
                        ? 'Server tidak bisa dihubungi. Isian belum tersimpan, coba lagi sebentar lagi.'
                        : 'Tidak ada internet. Data belum bisa disimpan sampai terhubung lagi.'}
                </AlertDescription>
            </StatusAlert>
        </div>
    );
}
```

#### `resources/js/components/flash-messages.tsx`

Ganti seluruh isi file dengan:

```tsx
import { usePage } from '@inertiajs/react';
import { useEffect } from 'react';
import { toast } from 'sonner';
import type { SharedProps } from '@/types';

// Pesan sukses dan galat dari session('success') dan session('error') (tugas 43).
// Sejak tugas 98 tampil sebagai toast Sonner resmi shadcn (toast.success, toast.error), bukan Alert di atas halaman.
// Setiap kunjungan halaman membawa objek flash baru, jadi satu pesan tampil sekali per kunjungan.
// <Toaster /> harus dipasang sebelum komponen ini di tata letak, agar toast pertama tidak terlewat.
export function FlashMessages() {
    const { flash } = usePage<SharedProps>().props;

    useEffect(() => {
        if (flash.success) {
            toast.success(flash.success);
        }
        if (flash.error) {
            toast.error(flash.error);
        }
    }, [flash]);

    return null;
}
```

#### `resources/js/layouts/app-layout.tsx`

Ganti (1 dari 2):

```tsx
import { ConnectionBanner } from '@/components/connection-banner';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
    Sidebar,
    SidebarContent,
```

menjadi:

```tsx
import { ConnectionBanner } from '@/components/connection-banner';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Toaster } from '@/components/ui/sonner';
import {
    Sidebar,
    SidebarContent,
```

Ganti (2 dari 2):

```tsx

    return (
        <SidebarProvider defaultOpen={defaultOpen}>
            <AppSidebar url={url} appName={appName} />
            <SidebarInset data-app-main>
                {/* Navbar dan pita koneksi menempel bersama di atas layar (tugas 82). */}
```

menjadi:

```tsx

    return (
        <SidebarProvider defaultOpen={defaultOpen}>
            {/* Toast resmi (tugas 98). Dipasang sebelum FlashMessages agar toast pertama tidak terlewat.
                theme="light": aplikasi belum punya mode gelap. */}
            <Toaster theme="light" />
            <AppSidebar url={url} appName={appName} />
            <SidebarInset data-app-main>
                {/* Navbar dan pita koneksi menempel bersama di atas layar (tugas 82). */}
```

#### `resources/js/layouts/guest-layout.tsx`

Ganti (1 dari 1):

```tsx
import type { ReactNode } from 'react';
import { ConnectionBanner } from '@/components/connection-banner';
import { FlashMessages } from '@/components/flash-messages';

// Tata letak halaman tamu (login), tanpa navbar (tugas 43).
// Di tablet dan laptop isinya di tengah layar (tugas 61).
export default function GuestLayout({ children }: { children: ReactNode }) {
    return (
        <main className="mx-auto w-full max-w-5xl px-3 py-3 md:flex md:min-h-svh md:flex-col md:justify-center md:py-10">
            <ConnectionBanner />
            <FlashMessages />
            {children}
```

menjadi:

```tsx
import type { ReactNode } from 'react';
import { ConnectionBanner } from '@/components/connection-banner';
import { FlashMessages } from '@/components/flash-messages';
import { Toaster } from '@/components/ui/sonner';

// Tata letak halaman tamu (login), tanpa navbar (tugas 43).
// Di tablet dan laptop isinya di tengah layar (tugas 61).
// Sejak tugas 98 pesan flash tampil sebagai toast: <Toaster /> dipasang sebelum FlashMessages.
export default function GuestLayout({ children }: { children: ReactNode }) {
    return (
        <main className="mx-auto w-full max-w-5xl px-3 py-3 md:flex md:min-h-svh md:flex-col md:justify-center md:py-10">
            <Toaster theme="light" />
            <ConnectionBanner />
            <FlashMessages />
            {children}
```

#### `tests/e2e/shadcn-resmi.spec.js`

Ganti (1 dari 2):

```js
    });
});

test.describe('Tugas 96: komponen resmi dipasang ulang', () => {
    const height = async (locator) => Math.round((await locator.boundingBox()).height);
    const radius = (locator) => locator.evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));
```

menjadi:

```js
    });
});

test.describe('Tugas 98: toast dan peringatan koneksi', () => {
    test('pesan berhasil tampil sebagai toast Sonner lalu hilang sendiri', async ({ page }) => {
        await page.goto('/customers/create');
        await page.getByLabel('Nama').fill(`Pelanggan Toast ${Date.now()}`);
        await page.getByRole('button', { name: 'Simpan', exact: true }).click();
        await page.waitForURL(/\/customers$/);
        const toast = page.locator('[data-sonner-toast]').first();
        await expect(toast).toBeVisible();
        await expect(toast).toHaveAttribute('data-type', 'success');
        // Bukan Alert di atas halaman lagi.
        await expect(page.getByRole('main').locator('[data-slot="alert"]')).toHaveCount(0);
        await expect(toast).toBeHidden({ timeout: 10_000 });
    });

    test('internet putus: peringatan memakai Alert resmi', async ({ page, context }) => {
        await page.goto('/');
        await context.setOffline(true);
        const banner = page.locator('[data-connection-banner]');
        await expect(banner).toHaveAttribute('data-slot', 'alert');
        await expect(banner).toHaveAttribute('data-status', 'warning');
        await context.setOffline(false);
    });
});

test.describe('Tugas 96: komponen resmi dipasang ulang', () => {
    const height = async (locator) => Math.round((await locator.boundingBox()).height);
    const radius = (locator) => locator.evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));
```

Ganti (2 dari 2):

```js
    });

    test('lencana status hijau dan kuning dari StatusBadge, kotak centang Radix', async ({ page }) => {
        await page.goto('/products');
        const badge = page.locator('[data-slot="badge"][data-status]').first();
        await expect(badge).toBeVisible();
        await expect(page.getByRole('checkbox', { name: 'Pilih semua di halaman ini' })).toHaveAttribute(
```

menjadi:

```js
    });

    test('lencana status hijau dan kuning dari StatusBadge, kotak centang Radix', async ({ page }) => {
        await page.goto('/products/create');
        await page.getByLabel('Nama').fill(`Lencana Status ${Date.now()}`);
        await page.getByLabel('Satuan').selectOption('pcs');
        await page.getByLabel('Harga jual').fill('1500');
        await page.getByRole('button', { name: 'Simpan', exact: true }).click();
        await page.waitForURL(/\/products$/);
        const badge = page.locator('[data-slot="badge"][data-status]').first();
        await expect(badge).toBeVisible();
        await expect(page.getByRole('checkbox', { name: 'Pilih semua di halaman ini' })).toHaveAttribute(
```


### 3. Rapikan format

```bash
npx vp fmt resources/js/components/connection-banner.tsx resources/js/components/flash-messages.tsx resources/js/layouts/app-layout.tsx resources/js/layouts/guest-layout.tsx tests/e2e/shadcn-resmi.spec.js
```

## Pemeriksaan manual

Tambah pelanggan: setelah kembali ke daftar, toast "berhasil" muncul di bawah layar lalu hilang. Matikan internet (DevTools, Offline): peringatan kuning dengan ikon muncul di bawah navbar.

## Kriteria selesai

- [ ] `grep -rn "variant=\"success\"" resources/js/components/flash-messages.tsx` kosong.
- [ ] `npm run check` tanpa galat, peringatan tidak lebih dari 12.
- [ ] `npm run typecheck` lulus.
- [ ] `npm run test:unit` lulus (77 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus (393 tes).
- [ ] `npm run test:e2e` lulus (110 tes termasuk `setup`).

## Jangan lakukan

- Jangan memasang `ThemeProvider` atau tombol mode gelap.
- Jangan mengubah durasi atau posisi toast.
