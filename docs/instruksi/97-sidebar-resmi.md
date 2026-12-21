# Tugas 97: Navigasi Sidebar Resmi

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, `00f-aturan-tanpa-offline.md`, `00g-aturan-tema-dan-hp-kecil.md`, lalu `00h-aturan-shadcn-resmi.md`.
Prasyarat: tugas 01 sampai 96 selesai.

## Tujuan

Menu bawah HP, rail tablet, sidebar laptop, lembar "Lainnya", dan tombol Catat melayang diganti satu Sidebar resmi (keputusan pemilik):

| Ukuran | Tampilan |
|---|---|
| HP (di bawah 768px) | Navbar: tombol menu ("Buka menu"), nama aplikasi atau "Kembali", tombol "Catat" di kanan (halaman utama saja). Menu terbuka sebagai Sheet dari kiri, tertutup dengan ketukan di luar menu atau setelah pindah halaman |
| Tablet dan laptop | Sidebar di kiri (`collapsible="icon"`). Tombol "Buka menu" menciutkannya menjadi ikon (tooltip berisi nama menu); keadaannya disimpan di cookie `sidebar_state` dan dibaca lagi di halaman berikutnya |

Isi Sidebar: nama aplikasi, tombol "Transaksi baru" (pola resmi dashboard-01), menu Beranda, Transaksi (submenu Input transaksi terlewat), Barang (submenu Ubah harga massal), Pelanggan, Laporan, lalu Keluar. `SidebarInset` resmi adalah `<main data-app-main>`, berisi navbar (`header.navbar`) dan isi halaman (jarak 16px di HP, 24px mulai tablet).

Ikut dihapus: varian `ios:` di `tailwind.css`, `lib/platform.ts` dan `applyPlatform()`, `isFullScreenForm()`, serta `--bottom-nav-h`. Panel simpan form transaksi dan input transaksi terlewat sekarang `sticky bottom-0 -mx-4`. `hooks/use-mobile.ts` resmi dikecualikan dari lint dan format di `vite.config.ts`.

Catatan perilaku resmi: setelah menu HP terbuka, fokus bisa jatuh di tombol bertooltip, dan Escape pertama menutup tooltip itu, bukan menu. Di HP menu ditutup dengan ketukan di luar menu.

### Tes lama yang diubah atau dihapus

Semua karena menu bawah, lembar "Lainnya", tombol melayang, dan `data-platform` dihapus:

- `tests/js/navigation.test.ts`: 5 tes `detectPlatform` dan `isFullScreenForm` dihapus (Vitest 82 menjadi 77).
- `tests/e2e/platform-hp.spec.js`: ditulis ulang (Android dan iPhone sekarang sama).
- `tests/e2e/empat-tampilan.spec.js`: tes menu bawah dan action sheet iPhone diganti tes navbar terang, panel simpan, dan menu samping tablet.
- `tests/e2e/hp-kecil.spec.js`: describe "Tugas 88" dihapus, baris `data-platform` di tes iPhone dihapus.
- `tests/e2e/keyboard-dan-sentuh.spec.js`: tes menu bawah 48px dihapus, pemeriksaan menu bawah di tes keyboard dihapus.
- `tests/e2e/tampilan-tiga-layar.spec.js`, `halaman-hp.spec.js`, `halaman-react.spec.js`, `login.spec.js`, `beranda-laporan-react.spec.js`, `tanpa-internet.spec.js`: menu dibuka dengan "Buka menu" lebih dulu; `#mainNav` diganti `[data-slot="sidebar"][data-mobile="true"]`; `nav.navbar` menjadi `header.navbar`.
- `tests/e2e/setup-proyek.spec.js`: `nav.navbar` menjadi `header.navbar`.

## Yang dibuat

- Tidak ada

## Yang diubah

- `resources/css/tailwind.css`
- `resources/js/app.tsx`
- `resources/js/components/bulk-transactions-form.tsx`
- `resources/js/components/transaction-form.tsx`
- `resources/js/layouts/app-layout.tsx`
- `resources/js/lib/navigation.ts`
- `tests/e2e/beranda-laporan-react.spec.js`
- `tests/e2e/empat-tampilan.spec.js`
- `tests/e2e/halaman-hp.spec.js`
- `tests/e2e/halaman-react.spec.js`
- `tests/e2e/helpers.js`
- `tests/e2e/hp-kecil.spec.js`
- `tests/e2e/keyboard-dan-sentuh.spec.js`
- `tests/e2e/login.spec.js`
- `tests/e2e/platform-hp.spec.js`
- `tests/e2e/setup-proyek.spec.js`
- `tests/e2e/shadcn-resmi.spec.js`
- `tests/e2e/tampilan-tiga-layar.spec.js`
- `tests/e2e/tanpa-internet.spec.js`
- `tests/js/navigation.test.ts`
- `vite.config.ts`

## Komponen resmi dari CLI

Jangan ditulis atau diubah dengan tangan (`00h` bagian 3).

- `resources/js/components/ui/sidebar.tsx` (baru)
- `resources/js/components/ui/skeleton.tsx` (baru)
- `resources/js/components/ui/tooltip.tsx` (baru)
- `resources/js/hooks/use-mobile.ts` (baru)

## Yang dihapus

- `resources/js/lib/platform.ts`

## Langkah

### 1. Pasang Sidebar resmi

```bash
npx shadcn@4.24.1 add sidebar --overwrite -y
node scripts/shadcn-perbaiki-cn.mjs
npm uninstall cn
```

CLI ikut membuat `tooltip.tsx`, `skeleton.tsx`, dan `hooks/use-mobile.ts`, dan menimpa `button`, `input`, `separator`, `sheet` dengan versi resmi yang sama. Periksa: `grep -rn 'from "cn"' resources/js` harus kosong.

### 2. Ubahan kode

Terapkan berurutan, file demi file (`00h` bagian 8).

#### `resources/css/tailwind.css`

Ganti (1 dari 1):

```css

@custom-variant dark (&:is(.dark *));

/* iPhone dan iPad (tugas 66). Hanya untuk letak tombol Catat. Dihapus di tugas 97. */
@custom-variant ios (&:where([data-platform="ios"] *));

/* Keyboard HP sedang terbuka (tugas 67). Atribut data-keyboard dipasang lib/keyboard.ts. */
@custom-variant keyboard (&:where([data-keyboard="open"] *));
```

menjadi:

```css

@custom-variant dark (&:is(.dark *));

/* Keyboard HP sedang terbuka (tugas 67). Atribut data-keyboard dipasang lib/keyboard.ts. */
@custom-variant keyboard (&:where([data-keyboard="open"] *));
```

#### `resources/js/app.tsx`

Ganti (1 dari 1):

```tsx
import { createRoot } from 'react-dom/client';
import type { ComponentType } from 'react';
import { watchKeyboard } from '@/lib/keyboard';
import { applyPlatform } from '@/lib/platform';
import { removeOfflineData } from '@/lib/remove-offline-data';

// Tandai platform di <html data-platform> sebelum halaman pertama digambar (tugas 66).
applyPlatform();
// Tandai <html data-keyboard="open"> selama keyboard HP terbuka (tugas 67).
watchKeyboard();
```

menjadi:

```tsx
import { createRoot } from 'react-dom/client';
import type { ComponentType } from 'react';
import { watchKeyboard } from '@/lib/keyboard';
import { removeOfflineData } from '@/lib/remove-offline-data';

// Tandai <html data-keyboard="open"> selama keyboard HP terbuka (tugas 67).
watchKeyboard();
```

#### `resources/js/components/bulk-transactions-form.tsx`

Ganti (1 dari 1):

```tsx

            {/* Menempel di atas menu bawah HP (tugas 63). Di tablet dan laptop berbentuk kartu.
                Selama keyboard HP terbuka (tugas 67) diringkas menjadi satu baris tanpa "Simpan draf". */}
            <div className="sticky bottom-[var(--bottom-nav-h,0px)] z-10 -mx-3 border-t bg-background p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:mx-0 md:rounded-xl md:border md:shadow-sm max-md:keyboard:flex max-md:keyboard:items-center max-md:keyboard:gap-3 max-md:keyboard:py-2">
                <div className="mb-2 flex items-center justify-between max-md:keyboard:mb-0 max-md:keyboard:flex-1 max-md:keyboard:gap-2">
                    <span>
                        {notaCount(state.rows)} nota, {filledRowCount(state.rows)} baris
```

menjadi:

```tsx

            {/* Menempel di atas menu bawah HP (tugas 63). Di tablet dan laptop berbentuk kartu.
                Selama keyboard HP terbuka (tugas 67) diringkas menjadi satu baris tanpa "Simpan draf". */}
            <div className="sticky bottom-0 z-10 -mx-4 border-t bg-background p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:mx-0 md:rounded-xl md:border md:shadow-sm max-md:keyboard:flex max-md:keyboard:items-center max-md:keyboard:gap-3 max-md:keyboard:py-2">
                <div className="mb-2 flex items-center justify-between max-md:keyboard:mb-0 max-md:keyboard:flex-1 max-md:keyboard:gap-2">
                    <span>
                        {notaCount(state.rows)} nota, {filledRowCount(state.rows)} baris
```

#### `resources/js/components/transaction-form.tsx`

Ganti (1 dari 5):

```tsx

            <div className="contents md:sticky md:top-16 md:col-start-2 md:row-start-2 md:block md:max-h-[calc(100svh-5rem)] md:overflow-y-auto">
                <Card className="order-2 mb-3 md:order-none">
                    <CardContent className="grid gap-3">
                        <h2 className="font-semibold">Data transaksi</h2>
                        <Field
                            id="transactedAt"
```

menjadi:

```tsx

            <div className="contents md:sticky md:top-16 md:col-start-2 md:row-start-2 md:block md:max-h-[calc(100svh-5rem)] md:overflow-y-auto">
                <Card className="order-2 mb-3 md:order-none">
                    <CardContent className="grid grid-cols-1 gap-3">
                        <h2 className="font-semibold">Data transaksi</h2>
                        <Field
                            id="transactedAt"
```

Ganti (2 dari 5):

```tsx
                </Card>

                <Card className="order-4 mb-3 md:order-none">
                    <CardContent className="grid gap-2">
                        <h2 className="font-semibold">Catatan</h2>
                        <Textarea
                            rows={2}
```

menjadi:

```tsx
                </Card>

                <Card className="order-4 mb-3 md:order-none">
                    <CardContent className="grid grid-cols-1 gap-2">
                        <h2 className="font-semibold">Catatan</h2>
                        <Textarea
                            rows={2}
```

Ganti (3 dari 5):

```tsx
                    lalu "Simpan & transaksi baru" selebar panel di bawahnya. "Simpan draf" ada di atas panel (order-5).
                    Selama keyboard terbuka (tugas 67) "Simpan & transaksi baru" dan "Simpan draf" disembunyikan, jadi panel
                    tinggal satu baris. Tablet dan laptop: semuanya di kolom kanan. */}
                <div className="sticky bottom-[var(--bottom-nav-h,0px)] z-10 order-6 -mx-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-t bg-background p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:static md:order-none md:mx-0 md:block md:rounded-xl md:border max-md:keyboard:py-2">
                    <div className="min-w-0 md:mb-2 md:flex md:items-center md:justify-between md:gap-2">
                        <span className="block text-xs text-muted-foreground md:text-base md:text-foreground">
                            Total
```

menjadi:

```tsx
                    lalu "Simpan & transaksi baru" selebar panel di bawahnya. "Simpan draf" ada di atas panel (order-5).
                    Selama keyboard terbuka (tugas 67) "Simpan & transaksi baru" dan "Simpan draf" disembunyikan, jadi panel
                    tinggal satu baris. Tablet dan laptop: semuanya di kolom kanan. */}
                <div className="sticky bottom-0 z-10 order-6 -mx-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-t bg-background p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:static md:order-none md:mx-0 md:block md:rounded-xl md:border max-md:keyboard:py-2">
                    <div className="min-w-0 md:mb-2 md:flex md:items-center md:justify-between md:gap-2">
                        <span className="block text-xs text-muted-foreground md:text-base md:text-foreground">
                            Total
```

Ganti (4 dari 5):

```tsx

            <div className="order-3 md:order-none md:col-start-1 md:row-start-2">
                <Card className="mb-3">
                    <CardContent className="grid gap-2">
                        <h2 className="font-semibold">Pelanggan</h2>
                        {state.customerMode === 'none' && (
                            <>
```

menjadi:

```tsx

            <div className="order-3 md:order-none md:col-start-1 md:row-start-2">
                <Card className="mb-3">
                    <CardContent className="grid grid-cols-1 gap-2">
                        <h2 className="font-semibold">Pelanggan</h2>
                        {state.customerMode === 'none' && (
                            <>
```

Ganti (5 dari 5):

```tsx

                    return (
                        <Card key={row.key} className="mb-3" data-item-row>
                            <CardContent className="grid gap-2">
                                {row.mode === 'search' ? (
                                    <>
                                        <Input
```

menjadi:

```tsx

                    return (
                        <Card key={row.key} className="mb-3" data-item-row>
                            <CardContent className="grid grid-cols-1 gap-2">
                                {row.mode === 'search' ? (
                                    <>
                                        <Input
```

#### `resources/js/layouts/app-layout.tsx`

Ganti seluruh isi file dengan:

```tsx
import { Link, router, usePage } from '@inertiajs/react';
import { useEffect, type ReactNode } from 'react';
import {
    ChartColumn,
    ChevronLeft,
    House,
    LogOut,
    Package,
    Plus,
    ReceiptText,
    Users,
    type LucideIcon,
} from 'lucide-react';
import { FlashMessages } from '@/components/flash-messages';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { ConnectionBanner } from '@/components/connection-banner';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarHeader,
    SidebarInset,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
    SidebarProvider,
    SidebarTrigger,
    useSidebar,
} from '@/components/ui/sidebar';
import { backTarget } from '@/lib/navigation';
import type { SharedProps } from '@/types';

type MenuItem = { href: string; label: string; icon: LucideIcon; sub?: { href: string; label: string } };

// Lima tujuan utama (tugas 61). Transaksi dan Barang punya submenu (tugas 64).
const menu: MenuItem[] = [
    { href: '/', label: 'Beranda', icon: House },
    {
        href: '/transactions',
        label: 'Transaksi',
        icon: ReceiptText,
        sub: { href: '/transactions/bulk', label: 'Input transaksi terlewat' },
    },
    {
        href: '/products',
        label: 'Barang',
        icon: Package,
        sub: { href: '/products/bulk-price', label: 'Ubah harga massal' },
    },
    { href: '/customers', label: 'Pelanggan', icon: Users },
    { href: '/reports/daily', label: 'Laporan', icon: ChartColumn },
];

function pathOf(url: string): string {
    return url.split(/[?#]/)[0];
}

// Menu yang aktif: Beranda hanya untuk "/", yang lain untuk alamat yang diawali href-nya, kecuali submenunya sendiri.
function isActive(url: string, entry: MenuItem): boolean {
    const path = pathOf(url);

    if (entry.href === '/') {
        return path === '/';
    }

    const inside = path === entry.href || path.startsWith(`${entry.href}/`);
    const inSub = entry.sub !== undefined && (path === entry.sub.href || path.startsWith(`${entry.sub.href}/`));

    return inside && !inSub;
}

// Sidebar resmi shadcn (tugas 97), satu untuk semua ukuran layar:
// - HP (di bawah 768px): tersembunyi, dibuka tombol "Buka menu" di navbar sebagai Sheet dari kiri.
// - Tablet dan laptop: tampil di kiri. Bisa diciutkan menjadi ikon (collapsible="icon") lewat tombol yang sama.
// Submenu tidak tampil saat diciutkan; tujuannya tetap bisa dibuka dari halaman induknya.
function AppSidebar({ url, appName }: { url: string; appName: string }) {
    const { setOpenMobile } = useSidebar();

    // Lembar menu di HP tertutup setiap kali pindah halaman.
    useEffect(() => router.on('navigate', () => setOpenMobile(false)), [setOpenMobile]);

    return (
        <Sidebar collapsible="icon">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href="/">
                                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                                    <ReceiptText className="size-4" />
                                </div>
                                <span className="truncate font-semibold">{appName}</span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                        {/* Tombol utama di sidebar, pola "Quick Create" dari blok resmi dashboard-01. */}
                        <SidebarMenuButton
                            asChild
                            tooltip="Transaksi baru"
                            className="min-w-8 bg-primary text-primary-foreground duration-200 ease-linear hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground"
                        >
                            <Link href="/transactions/create">
                                <Plus />
                                <span>Transaksi baru</span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>
            <SidebarContent>
                <nav aria-label="Menu samping">
                    <SidebarGroup>
                        <SidebarGroupContent>
                            <SidebarMenu>
                                {menu.map((entry) => {
                                    const Icon = entry.icon;
                                    const active = isActive(url, entry);
                                    const subActive = entry.sub !== undefined && pathOf(url) === entry.sub.href;

                                    return (
                                        <SidebarMenuItem key={entry.href}>
                                            <SidebarMenuButton asChild isActive={active} tooltip={entry.label}>
                                                <Link href={entry.href} aria-current={active ? 'page' : undefined}>
                                                    <Icon />
                                                    <span>{entry.label}</span>
                                                </Link>
                                            </SidebarMenuButton>
                                            {entry.sub && (
                                                <SidebarMenuSub>
                                                    <SidebarMenuSubItem>
                                                        <SidebarMenuSubButton asChild isActive={subActive}>
                                                            <Link
                                                                href={entry.sub.href}
                                                                aria-current={subActive ? 'page' : undefined}
                                                            >
                                                                <span>{entry.sub.label}</span>
                                                            </Link>
                                                        </SidebarMenuSubButton>
                                                    </SidebarMenuSubItem>
                                                </SidebarMenuSub>
                                            )}
                                        </SidebarMenuItem>
                                    );
                                })}
                            </SidebarMenu>
                        </SidebarGroupContent>
                    </SidebarGroup>
                </nav>
            </SidebarContent>
            <SidebarFooter>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton tooltip="Keluar" onClick={() => router.post('/logout')}>
                            <LogOut />
                            <span>Keluar</span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarFooter>
        </Sidebar>
    );
}

// Tata letak halaman setelah masuk (tugas 44). Sejak tugas 97: SidebarProvider + Sidebar + SidebarInset resmi shadcn.
// Navbar (header.navbar, penanda tes e2e) hanya satu: tombol menu, lalu nama aplikasi (halaman utama, HP saja) atau tombol
// "Kembali" ke satu tingkat di atasnya (tugas 66), lalu tombol Catat di kanan (halaman utama menu saja).
// SidebarInset adalah <main data-app-main>; navbar dan isi halaman ada di dalamnya, seperti blok resmi sidebar-07.
export default function AppLayout({ children }: { children: ReactNode }) {
    const { props, url } = usePage<SharedProps>();
    const { appName } = props;
    const back = backTarget(url);
    // Sidebar yang diciutkan tetap ciut di halaman berikutnya: SidebarProvider menyimpan keadaannya di cookie sidebar_state.
    const defaultOpen = !document.cookie.split('; ').includes('sidebar_state=false');

    return (
        <SidebarProvider defaultOpen={defaultOpen}>
            <AppSidebar url={url} appName={appName} />
            <SidebarInset data-app-main>
                {/* Navbar dan pita koneksi menempel bersama di atas layar (tugas 82). */}
                <div className="sticky top-0 z-10 bg-background">
                    <header className="navbar flex h-16 shrink-0 items-center gap-2 border-b px-4 pt-[env(safe-area-inset-top)]">
                        <SidebarTrigger className="-ml-1" aria-label="Buka menu" />
                        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
                        {back ? (
                            <Button asChild variant="ghost" size="sm" className="-ml-2">
                                <Link href={back}>
                                    <ChevronLeft />
                                    Kembali
                                </Link>
                            </Button>
                        ) : (
                            <Link href="/" className="navbar-brand text-sm font-semibold md:hidden">
                                {appName}
                            </Link>
                        )}
                        {!back && (
                            <Button asChild size="sm" className="ml-auto">
                                <Link href="/transactions/create" aria-label="Catat transaksi baru">
                                    <Plus />
                                    Catat
                                </Link>
                            </Button>
                        )}
                    </header>
                    <ConnectionBanner />
                </div>
                <div className="mx-auto w-full max-w-7xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:p-6">
                    <FlashMessages />
                    {children}
                </div>
            </SidebarInset>
            <ConfirmDialog />
        </SidebarProvider>
    );
}
```

#### `resources/js/lib/navigation.ts`

Ganti (1 dari 1):

```ts
    // /reports bukan halaman. Laporan harian dibuka dari beranda.
    return parent === '/reports' ? '/' : parent;
}

// Form transaksi yang tampil layar penuh di HP, tanpa menu bawah (tugas 73):
// transaksi baru, ubah transaksi atau draf, dan input transaksi terlewat.
export function isFullScreenForm(url: string): boolean {
    const path = url.split(/[?#]/)[0].replace(/\/+$/, '');

    return /^\/transactions\/(create|bulk|\d+\/edit)$/.test(path);
}
```

menjadi:

```ts
    // /reports bukan halaman. Laporan harian dibuka dari beranda.
    return parent === '/reports' ? '/' : parent;
}
```

#### `tests/e2e/beranda-laporan-react.spec.js`

Ganti (1 dari 1):

```js
    await expect(page.locator('.navbar-brand')).toHaveText('Catatan Toko');
    await expect(page.getByRole('link', { name: '+ Transaksi baru' })).toHaveAttribute('href', '/transactions/create');

    // Menu Barang (masih Blade di tugas 44) terbuka dengan muat ulang penuh, tanpa galat. Ada di menu bawah sejak tugas 66.
    await page.getByRole('link', { name: 'Barang', exact: true }).click();
    await page.waitForURL(/\/products$/);
    await expect(page.getByRole('heading', { name: 'Barang', level: 1 })).toBeVisible();
```

menjadi:

```js
    await expect(page.locator('.navbar-brand')).toHaveText('Catatan Toko');
    await expect(page.getByRole('link', { name: '+ Transaksi baru' })).toHaveAttribute('href', '/transactions/create');

    // Menu Barang (masih Blade di tugas 44) terbuka dengan muat ulang penuh, tanpa galat.
    // Sejak tugas 97 ada di menu samping, di HP dibuka dengan "Buka menu".
    await page.getByRole('button', { name: 'Buka menu' }).click();
    await page.getByRole('link', { name: 'Barang', exact: true }).click();
    await page.waitForURL(/\/products$/);
    await expect(page.getByRole('heading', { name: 'Barang', level: 1 })).toBeVisible();
```

#### `tests/e2e/empat-tampilan.spec.js`

Ganti (1 dari 3):

```js
    // Terang: setiap kanal di atas 200 (bukan hitam atau biru tua).
    const isLight = (color) => color.every((n) => n > 200);

    test('Android: navbar terang, menu aktif berlatar pil biru muda', async ({ page }) => {
        await page.goto('/');
        expect(isLight(await rgb(page.locator('nav.navbar')))).toBe(true);
        await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#ffffff');
        const active = page.getByRole('navigation', { name: 'Menu bawah' }).getByRole('link', { name: 'Beranda' });
        // Pil biru muda: terang, tetapi kanal biru lebih tinggi dari merah.
        const [r, , b] = await rgb(active.locator('span').first());
        expect(isLight([r, b, b])).toBe(true);
        expect(b).toBeGreaterThan(r);
    });

    test('Android: form transaksi tanpa menu bawah, panel simpan menempel di bawah layar', async ({ page }) => {
        for (const url of ['/transactions/create', '/transactions/bulk']) {
            await page.goto(url);
            await expect(page.getByRole('navigation', { name: 'Menu bawah' })).toBeHidden();
            await expect(page.getByRole('link', { name: 'Kembali' })).toBeVisible();
        }
        await page.goto('/transactions/create');
```

menjadi:

```js
    // Terang: setiap kanal di atas 200 (bukan hitam atau biru tua).
    const isLight = (color) => color.every((n) => n > 200);

    // Sejak tugas 97: navbar ada di dalam Sidebar resmi, menu bawah dihapus.
    test('Android: navbar terang', async ({ page }) => {
        await page.goto('/');
        expect(isLight(await rgb(page.locator('header.navbar').locator('xpath=..')))).toBe(true);
        await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#ffffff');
    });

    test('Android: panel simpan form transaksi menempel di bawah layar', async ({ page }) => {
        for (const url of ['/transactions/create', '/transactions/bulk']) {
            await page.goto(url);
            await expect(page.getByRole('link', { name: 'Kembali' })).toBeVisible();
        }
        await page.goto('/transactions/create');
```

Ganti (2 dari 3):

```js
        const box = await panel.boundingBox();
        expect(Math.round(box.y + box.height)).toBe(page.viewportSize().height);

        // Halaman lain tetap punya menu bawah.
        await page.getByRole('link', { name: 'Kembali' }).click();
        await expect(page).toHaveURL(/\/transactions$/);
        await expect(page.getByRole('navigation', { name: 'Menu bawah' })).toBeVisible();
    });

    test.describe('tablet', () => {
        test.use(tablet);

        test('rail terang', async ({ page }) => {
            await page.goto('/transactions');
            const rail = page.getByRole('navigation', { name: 'Menu samping' });
            expect(isLight(await rgb(rail))).toBe(true);
            await expect(rail.getByRole('link', { name: 'Transaksi', exact: true })).toHaveAttribute(
                'aria-current',
                'page',
            );
```

menjadi:

```js
        const box = await panel.boundingBox();
        expect(Math.round(box.y + box.height)).toBe(page.viewportSize().height);

        await page.getByRole('link', { name: 'Kembali' }).click();
        await expect(page).toHaveURL(/\/transactions$/);
    });

    test.describe('tablet', () => {
        test.use(tablet);

        test('menu samping terang, menu aktif bertanda', async ({ page }) => {
            await page.goto('/transactions');
            const side = page.getByRole('navigation', { name: 'Menu samping' });
            expect(isLight(await rgb(page.locator('[data-slot="sidebar-inner"]')))).toBe(true);
            await expect(side.getByRole('link', { name: 'Transaksi', exact: true })).toHaveAttribute(
                'aria-current',
                'page',
            );
```

Ganti (3 dari 3):

```js
test.describe('Tugas 74: gaya iPhone', () => {
    const fontSize = (locator) => locator.evaluate((el) => getComputedStyle(el).fontSize);

    test.describe('iPhone', () => {
        test.use(iphone);

        test('lembar Lainnya bergaya action sheet, ditutup dengan Batal', async ({ page }) => {
            await page.goto('/');
            await page.getByRole('button', { name: 'Buka menu' }).click();
            const sheet = page.locator('#mainNav');
            await expect(sheet).toHaveClass(/\bshow\b/);
            await expect(sheet.getByRole('link', { name: 'Laporan', exact: true })).toBeVisible();
            await expect(sheet.getByRole('button', { name: 'Keluar' })).toBeVisible();
            await sheet.getByRole('button', { name: 'Batal' }).click();
            await expect(sheet).toHaveCount(0);
        });
    });

    test.describe('tablet', () => {
        test.use({ ...tablet, ...iphone });
```

menjadi:

```js
test.describe('Tugas 74: gaya iPhone', () => {
    const fontSize = (locator) => locator.evaluate((el) => getComputedStyle(el).fontSize);

    test.describe('tablet', () => {
        test.use({ ...tablet, ...iphone });
```

#### `tests/e2e/halaman-hp.spec.js`

Ganti (1 dari 2):

```js
import { test, expect } from '@playwright/test';

// Tugas 10: semua halaman di layar HP (Pixel 5 = 393px; lalu 375px) tanpa gulir mendatar dan tanpa galat konsol.
test('semua halaman rapi di lebar 375px', async ({ page }) => {
```

menjadi:

```js
import { test, expect } from '@playwright/test';
import { closeMobileMenu } from './helpers.js';

// Tugas 10: semua halaman di layar HP (Pixel 5 = 393px; lalu 375px) tanpa gulir mendatar dan tanpa galat konsol.
test('semua halaman rapi di lebar 375px', async ({ page }) => {
```

Ganti (2 dari 2):

```js
    await page.goto('/');
    const toggler = page.getByRole('button', { name: 'Buka menu' });
    await toggler.click();
    await expect(page.locator('#mainNav')).toHaveClass(/\bshow\b/);
    await expect(page.getByRole('link', { name: 'Laporan', exact: true })).toBeVisible();
    // Sejak tugas 88 lembar ditutup dengan tombol Batal di dalamnya.
    await page.locator('#mainNav').getByRole('button', { name: 'Batal' }).click();
    await expect(page.locator('#mainNav')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Laporan', exact: true })).toBeHidden();

    // Halaman login (tamu).
```

menjadi:

```js
    await page.goto('/');
    const toggler = page.getByRole('button', { name: 'Buka menu' });
    await toggler.click();
    // Sejak tugas 97 menu samping resmi shadcn: di HP tampil sebagai Sheet, ditutup dengan ketukan di luar.
    const menu = page.locator('[data-slot="sidebar"][data-mobile="true"]');
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('link', { name: 'Laporan', exact: true })).toBeVisible();
    await closeMobileMenu(page);
    await expect(menu).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Laporan', exact: true })).toBeHidden();

    // Halaman login (tamu).
```

#### `tests/e2e/halaman-react.spec.js`

Ganti (1 dari 2):

```js

    for (const [url, title] of pages) {
        await page.goto(url);
        await expect(page.locator('#app nav.navbar')).toBeVisible();
        if (title) {
            await expect(page).toHaveTitle(`${title} - Catatan Toko`);
        }
```

menjadi:

```js

    for (const [url, title] of pages) {
        await page.goto(url);
        await expect(page.locator('#app header.navbar')).toBeVisible();
        if (title) {
            await expect(page).toHaveTitle(`${title} - Catatan Toko`);
        }
```

Ganti (2 dari 2):

```js
        ['Transaksi', /\/transactions$/],
        ['Laporan', /\/reports\/daily$/],
    ]) {
        // Sejak tugas 88 hanya Laporan yang ada di lembar Lainnya; yang lain di menu bawah.
        if (label === 'Laporan') {
            await page.getByRole('button', { name: 'Buka menu' }).click();
        }
        await page.getByRole('link', { name: label, exact: true }).click();
        await expect(page).toHaveURL(path);
        // Menu tertutup lagi setelah dipilih.
        await expect(page.locator('#mainNav')).toHaveCount(0);
    }
    expect(await page.evaluate(() => window.__tetap)).toBe(true);
```

menjadi:

```js
        ['Transaksi', /\/transactions$/],
        ['Laporan', /\/reports\/daily$/],
    ]) {
        // Sejak tugas 97 semua menu ada di menu samping (Sidebar resmi), di HP dibuka dengan "Buka menu".
        const menu = page.locator('[data-slot="sidebar"][data-mobile="true"]');
        await page.getByRole('button', { name: 'Buka menu' }).click();
        await menu.getByRole('link', { name: label, exact: true }).click();
        await expect(page).toHaveURL(path);
        // Menu tertutup lagi setelah dipilih.
        await expect(menu).toHaveCount(0);
    }
    expect(await page.evaluate(() => window.__tetap)).toBe(true);
```

#### `tests/e2e/helpers.js`

Ganti (1 dari 1):

```js
    }, property);
}

// Tugas 95: dua warna [r, g, b] dianggap sama jika setiap kanal berbeda paling banyak 2 (pembulatan oklch ke RGB).
export function sameColor(actual, expected) {
    return actual.every((value, i) => Math.abs(value - expected[i]) <= 2);
```

menjadi:

```js
    }, property);
}

// Tugas 97: tutup menu samping HP (Sidebar resmi, tampil sebagai Sheet) dengan mengetuk di luar menu, seperti di HP.
// Escape tidak dipakai: fokus bisa berada di tombol bertooltip, dan Escape pertama menutup tooltip itu dulu.
export async function closeMobileMenu(page) {
    const { width, height } = page.viewportSize();
    await page.mouse.click(width - 8, Math.round(height / 2));
    await page.locator('[data-slot="sidebar"][data-mobile="true"]').waitFor({ state: 'detached' });
}

// Tugas 95: dua warna [r, g, b] dianggap sama jika setiap kanal berbeda paling banyak 2 (pembulatan oklch ke RGB).
export function sameColor(actual, expected) {
    return actual.every((value, i) => Math.abs(value - expected[i]) <= 2);
```

#### `tests/e2e/hp-kecil.spec.js`

Ganti (1 dari 2):

```js

        test('gaya sama dengan Android: sudut 6px, judul 24px, kartu bergaris', async ({ page }) => {
            await page.goto('/transactions');
            await expect(page.locator('html')).toHaveAttribute('data-platform', 'ios');
            const button = page.getByRole('main').getByRole('link', { name: 'Transaksi baru', exact: true });
            // Sejak tugas 96 tombol resmi shadcn: rounded-md (4px).
            expect(await radius(button)).toBe(4);
```

menjadi:

```js

        test('gaya sama dengan Android: sudut 6px, judul 24px, kartu bergaris', async ({ page }) => {
            await page.goto('/transactions');
            const button = page.getByRole('main').getByRole('link', { name: 'Transaksi baru', exact: true });
            // Sejak tugas 96 tombol resmi shadcn: rounded-md (4px).
            expect(await radius(button)).toBe(4);
```

Ganti (2 dari 2):

```js
    });
});

test.describe('Tugas 88: menu Lainnya memakai Sheet', () => {
    test('Android: Sheet dari bawah, ditutup dengan Batal atau Escape', async ({ page }) => {
        await page.goto('/');
        const sheet = page.locator('#mainNav');
        await expect(sheet).toHaveCount(0);

        await page.getByRole('button', { name: 'Buka menu' }).click();
        await expect(page.getByRole('dialog', { name: 'Menu lainnya' })).toBeVisible();
        await expect(sheet).toHaveClass(/\bshow\b/);
        await expect(sheet.getByRole('link', { name: 'Laporan', exact: true })).toBeVisible();
        await expect(sheet.getByRole('link', { name: 'Input transaksi terlewat' })).toBeVisible();
        await expect(sheet.getByRole('button', { name: 'Keluar' })).toBeVisible();
        await sheet.getByRole('button', { name: 'Batal' }).click();
        await expect(sheet).toHaveCount(0);

        await page.getByRole('button', { name: 'Buka menu' }).click();
        await expect(sheet).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(sheet).toHaveCount(0);
    });

    test.describe('iPhone', () => {
        test.use(iphone);

        test('menu bawah sama dengan Android: label 12px, menu aktif berlatar biru muda', async ({ page }) => {
            await page.goto('/');
            const home = page
                .getByRole('navigation', { name: 'Menu bawah' })
                .getByRole('link', { name: 'Beranda', exact: true });
            await expect(home).toHaveCSS('font-size', '12px');
            // bg-accent = #e0f2fe.
            expect(sameColor(await rgbOf(home.locator('span').first()), [224, 242, 254])).toBe(true);
            await page.getByRole('button', { name: 'Buka menu' }).click();
            await page.locator('#mainNav').getByRole('button', { name: 'Batal' }).click();
            await expect(page.locator('#mainNav')).toHaveCount(0);
        });
    });
});

test.describe('Tugas 89: dialog konfirmasi', () => {
    test('hapus draf memakai AlertDialog, bukan window.confirm', async ({ page }) => {
```

menjadi:

```js
    });
});

// Tugas 88 (lembar Lainnya dan menu bawah) diganti Sidebar resmi di tugas 97: lihat shadcn-resmi.spec.js.

test.describe('Tugas 89: dialog konfirmasi', () => {
    test('hapus draf memakai AlertDialog, bukan window.confirm', async ({ page }) => {
```

#### `tests/e2e/keyboard-dan-sentuh.spec.js`

Ganti (1 dari 3):

```js
import { test, expect } from '@playwright/test';

// Tugas 67: keyboard HP dan ukuran sentuh.
// Browser uji tidak punya keyboard di layar, jadi keyboard ditiru dengan memperkecil tinggi layar
// selama kolom ketik aktif (seperti HP Android dengan interactive-widget=resizes-content).
const KEYBOARD = 330;

test('keyboard terbuka: menu bawah disembunyikan dan panel simpan diringkas', async ({ page }) => {
    const size = page.viewportSize();
    await page.goto('/transactions/create');
    // Sejak tugas 73 form transaksi di HP tampil layar penuh: menu bawah tidak tampil, juga saat keyboard tertutup.
    const bottom = page.getByRole('navigation', { name: 'Menu bawah' });
    await expect(bottom).toBeHidden();
    await expect(page.getByRole('button', { name: 'Simpan draf' })).toBeVisible();

    // Fokus ke kolom cari barang, lalu "keyboard" muncul.
    await page.getByPlaceholder('Ketik nama barang').focus();
    await page.setViewportSize({ width: size.width, height: size.height - KEYBOARD });
    await expect(page.locator('html')).toHaveAttribute('data-keyboard', 'open');
    await expect(bottom).toBeHidden();
    await expect(page.getByRole('button', { name: 'Simpan draf' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Simpan & transaksi baru' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Simpan transaksi' })).toBeInViewport();
```

menjadi:

```js
import { test, expect } from '@playwright/test';

// Tugas 67: keyboard HP. Sejak tugas 97 tidak ada menu bawah lagi, dan ukuran sentuh 44px dihapus di tugas 96.
// Browser uji tidak punya keyboard di layar, jadi keyboard ditiru dengan memperkecil tinggi layar
// selama kolom ketik aktif (seperti HP Android dengan interactive-widget=resizes-content).
const KEYBOARD = 330;

test('keyboard terbuka: panel simpan diringkas', async ({ page }) => {
    const size = page.viewportSize();
    await page.goto('/transactions/create');
    await expect(page.getByRole('button', { name: 'Simpan draf' })).toBeVisible();

    // Fokus ke kolom cari barang, lalu "keyboard" muncul.
    await page.getByPlaceholder('Ketik nama barang').focus();
    await page.setViewportSize({ width: size.width, height: size.height - KEYBOARD });
    await expect(page.locator('html')).toHaveAttribute('data-keyboard', 'open');
    await expect(page.getByRole('button', { name: 'Simpan draf' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Simpan & transaksi baru' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Simpan transaksi' })).toBeInViewport();
```

Ganti (2 dari 3):

```js
    // Keyboard ditutup (tombol kembali Android) tetapi kolom masih aktif: semua tampil lagi.
    await page.setViewportSize(size);
    await expect(page.locator('html')).not.toHaveAttribute('data-keyboard', 'open');
    await expect(bottom).toBeHidden();
    await expect(page.getByRole('button', { name: 'Simpan draf' })).toBeVisible();

    // Kolom pilihan (select) tidak memunculkan keyboard ketik, jadi tidak dianggap keyboard.
```

menjadi:

```js
    // Keyboard ditutup (tombol kembali Android) tetapi kolom masih aktif: semua tampil lagi.
    await page.setViewportSize(size);
    await expect(page.locator('html')).not.toHaveAttribute('data-keyboard', 'open');
    await expect(page.getByRole('button', { name: 'Simpan draf' })).toBeVisible();

    // Kolom pilihan (select) tidak memunculkan keyboard ketik, jadi tidak dianggap keyboard.
```

Ganti (3 dari 3):

```js
    await expect(page.locator('html')).not.toHaveAttribute('data-keyboard', 'open');
    await page.setViewportSize(size);
});

test('menu bawah: setiap tujuan paling sedikit 48px', async ({ page }) => {
    // Sejak tugas 96 tinggi kolom dan tombol mengikuti shadcn resmi (lihat shadcn-resmi.spec.js), bukan 44px.
    await page.goto('/transactions');
    // Menu bawah: setiap tujuan paling sedikit 48px tinggi dan lebar (Material 3).
    for (const label of ['Beranda', 'Transaksi', 'Barang', 'Pelanggan']) {
        const box = await page
            .getByRole('navigation', { name: 'Menu bawah' })
            .getByRole('link', { name: label, exact: true })
            .boundingBox();
        expect(box.height).toBeGreaterThanOrEqual(48);
        expect(box.width).toBeGreaterThanOrEqual(48);
    }
});
```

menjadi:

```js
    await expect(page.locator('html')).not.toHaveAttribute('data-keyboard', 'open');
    await page.setViewportSize(size);
});
```

#### `tests/e2e/login.spec.js`

Ganti (1 dari 1):

```js
        await login(page);
        await expect(page.getByRole('heading', { name: 'Beranda', level: 1 })).toBeVisible();

        await expect(page.getByRole('link', { name: 'Transaksi', exact: true })).toBeVisible();
        await expect(page.getByRole('link', { name: 'Barang', exact: true })).toBeVisible();
        await page.getByRole('button', { name: 'Buka menu' }).click();

        await page.getByRole('button', { name: 'Keluar' }).click();
        await expect(page).toHaveURL(/\/login$/);
```

menjadi:

```js
        await login(page);
        await expect(page.getByRole('heading', { name: 'Beranda', level: 1 })).toBeVisible();

        // Sejak tugas 97 menu ada di menu samping, di HP dibuka dengan "Buka menu".
        await page.getByRole('button', { name: 'Buka menu' }).click();
        await expect(page.getByRole('link', { name: 'Transaksi', exact: true })).toBeVisible();
        await expect(page.getByRole('link', { name: 'Barang', exact: true })).toBeVisible();

        await page.getByRole('button', { name: 'Keluar' }).click();
        await expect(page).toHaveURL(/\/login$/);
```

#### `tests/e2e/platform-hp.spec.js`

Ganti seluruh isi file dengan:

```js
import { test, expect } from '@playwright/test';

// Tugas 66: tampilan HP mengikuti panduan Android dan iOS. Sejak tugas 97 navigasi memakai Sidebar resmi shadcn:
// Android dan iPhone sama. Tombol Catat ada di navbar (halaman utama menu saja), tombol "Kembali" di halaman lain.
// Tes e2e berjalan dengan emulasi Pixel 5 (Android). iPhone ditiru dengan user agent.
const IPHONE_UA =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

async function checkNavigation(page) {
    await page.goto('/');

    // Tombol Catat di navbar, tanpa tombol melayang.
    const add = page.getByRole('link', { name: 'Catat transaksi baru' });
    await expect(add).toHaveCount(1);
    await expect(add).toBeVisible();
    expect(await add.evaluate((el) => !!el.closest('header.navbar'))).toBe(true);

    // Semua tujuan di menu samping. Menu aktif bertanda aria-current.
    await page.getByRole('button', { name: 'Buka menu' }).click();
    const menu = page.getByRole('navigation', { name: 'Menu samping' });
    for (const label of ['Beranda', 'Transaksi', 'Barang', 'Pelanggan', 'Laporan']) {
        await expect(menu.getByRole('link', { name: label, exact: true })).toBeVisible();
    }
    await expect(menu.getByRole('link', { name: 'Beranda', exact: true })).toHaveAttribute('aria-current', 'page');
    await menu.getByRole('link', { name: 'Laporan', exact: true }).click();
    await expect(page).toHaveURL(/\/reports\/daily$/);

    // Beranda tidak punya tombol kembali. Halaman lain punya, menuju satu tingkat di atasnya.
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Kembali' })).toHaveCount(0);
    await expect(page.locator('.navbar-brand')).toBeVisible();
    await page.goto('/products/create');
    await expect(page.locator('.navbar-brand')).toHaveCount(0);
    await page.getByRole('link', { name: 'Kembali' }).click();
    await expect(page).toHaveURL(/\/products$/);
    await expect(page.getByRole('heading', { name: 'Barang', level: 1 })).toBeVisible();

    // Tombol Catat hanya di halaman utama menu. Di form dan detail tidak tampil.
    for (const url of ['/products', '/customers', '/transactions', '/reports/daily']) {
        await page.goto(url);
        await expect(page.getByRole('link', { name: 'Catat transaksi baru' })).toBeVisible();
    }
    for (const url of [
        '/transactions/create',
        '/transactions/bulk',
        '/products/create',
        '/customers/create',
        '/products/bulk-price',
    ]) {
        await page.goto(url);
        await expect(page.locator('h1').first()).toBeVisible();
        await expect(page.getByRole('link', { name: 'Catat transaksi baru' })).toHaveCount(0);
    }
}

test.describe('Android', () => {
    test('tombol Catat di navbar, menu samping, dan tombol kembali', async ({ page }) => {
        await checkNavigation(page);
    });
});

test.describe('iOS', () => {
    test.use({ userAgent: IPHONE_UA });

    test('sama dengan Android sejak tugas 97', async ({ page }) => {
        await checkNavigation(page);
        await page.goto('/');
        await page.getByRole('link', { name: 'Catat transaksi baru' }).click();
        await expect(page).toHaveURL(/\/transactions\/create$/);
        await expect(page.getByRole('link', { name: 'Kembali' })).toHaveAttribute('href', '/transactions');
    });
});
```

#### `tests/e2e/setup-proyek.spec.js`

Ganti (1 dari 2):

```js
            await expect(page.getByRole('link', { name: '+ Transaksi baru' })).toBeVisible();

            // Sejak tugas 44 beranda adalah halaman React dengan Tailwind (text-2xl = 24px, bukan h1 bawaan 32px).
            await expect(page.locator('#app nav.navbar')).toBeVisible();
            const fontSize = await page.evaluate(() => getComputedStyle(document.querySelector('h1')).fontSize);
            expect(fontSize).toBe('24px');
        });
```

menjadi:

```js
            await expect(page.getByRole('link', { name: '+ Transaksi baru' })).toBeVisible();

            // Sejak tugas 44 beranda adalah halaman React dengan Tailwind (text-2xl = 24px, bukan h1 bawaan 32px).
            await expect(page.locator('#app header.navbar')).toBeVisible();
            const fontSize = await page.evaluate(() => getComputedStyle(document.querySelector('h1')).fontSize);
            expect(fontSize).toBe('24px');
        });
```

Ganti (2 dari 2):

```js
        await expect(page.locator('html')).toHaveAttribute('lang', 'id');
        await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /width=device-width/);
        // Tamu: navbar tidak tampil.
        await expect(page.locator('nav.navbar')).toHaveCount(0);
        // Tidak ada guliran horizontal di layar HP.
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
        expect(overflow).toBe(false);
```

menjadi:

```js
        await expect(page.locator('html')).toHaveAttribute('lang', 'id');
        await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /width=device-width/);
        // Tamu: navbar tidak tampil.
        await expect(page.locator('header.navbar')).toHaveCount(0);
        // Tidak ada guliran horizontal di layar HP.
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
        expect(overflow).toBe(false);
```

#### `tests/e2e/shadcn-resmi.spec.js`

Ganti (1 dari 2):

```js
import { test, expect } from '@playwright/test';
import { rgbOf, sameColor } from './helpers.js';

// Tugas 95 sampai 102: komponen shadcn resmi apa adanya dan tema tweakcn "Modern Minimal".
// Proyek e2e memakai Pixel 5 (Android, lebar 393px).
```

menjadi:

```js
import { test, expect } from '@playwright/test';
import { closeMobileMenu, rgbOf, sameColor } from './helpers.js';

// Tugas 95 sampai 102: komponen shadcn resmi apa adanya dan tema tweakcn "Modern Minimal".
// Proyek e2e memakai Pixel 5 (Android, lebar 393px).
```

Ganti (2 dari 2):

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

test.describe('Tugas 97: navigasi Sidebar resmi', () => {
    const mobileMenu = (page) => page.locator('[data-slot="sidebar"][data-mobile="true"]');

    test('HP: menu samping terbuka dari kiri, tertutup dengan ketukan di luar atau setelah memilih', async ({
        page,
    }) => {
        await page.goto('/');
        await expect(page.getByRole('navigation', { name: 'Menu bawah' })).toHaveCount(0);
        await expect(mobileMenu(page)).toHaveCount(0);

        await page.getByRole('button', { name: 'Buka menu' }).click();
        const menu = mobileMenu(page);
        await expect(menu).toBeVisible();
        await expect.poll(async () => Math.round((await menu.boundingBox()).x)).toBe(0);
        await expect(menu.getByRole('link', { name: 'Transaksi baru', exact: true })).toBeVisible();
        await expect(menu.getByRole('link', { name: 'Input transaksi terlewat' })).toBeVisible();
        await expect(menu.getByRole('link', { name: 'Ubah harga massal' })).toBeVisible();
        await expect(menu.getByRole('button', { name: 'Keluar' })).toBeVisible();
        await closeMobileMenu(page);
        await expect(menu).toHaveCount(0);

        await page.getByRole('button', { name: 'Buka menu' }).click();
        await mobileMenu(page).getByRole('link', { name: 'Input transaksi terlewat' }).click();
        await expect(page).toHaveURL(/\/transactions\/bulk$/);
        await expect(mobileMenu(page)).toHaveCount(0);
    });

    test.describe('tablet', () => {
        test.use({ viewport: { width: 1024, height: 768 } });

        test('menu samping bisa diciutkan menjadi ikon dan tetap ciut di halaman berikutnya', async ({ page }) => {
            await page.goto('/');
            const sidebar = page.locator('[data-slot="sidebar-container"]');
            expect(Math.round((await sidebar.boundingBox()).width)).toBe(256);

            await page.getByRole('button', { name: 'Buka menu' }).click();
            await expect(page.locator('[data-slot="sidebar"]')).toHaveAttribute('data-collapsible', 'icon');
            await expect.poll(async () => Math.round((await sidebar.boundingBox()).width)).toBe(48);
            await expect(page.getByRole('link', { name: 'Ubah harga massal' })).toBeHidden();

            await page.getByRole('navigation', { name: 'Menu samping' }).getByRole('link', { name: 'Barang' }).click();
            await expect(page).toHaveURL(/\/products$/);
            await expect(page.locator('[data-slot="sidebar"]')).toHaveAttribute('data-collapsible', 'icon');

            // Dibuka lagi, agar tes lain tidak ikut melihat menu yang ciut.
            await page.getByRole('button', { name: 'Buka menu' }).click();
            await expect(page.locator('[data-slot="sidebar"]')).toHaveAttribute('data-state', 'expanded');
        });
    });

    test.describe('laptop', () => {
        test.use({ viewport: { width: 1440, height: 900 }, isMobile: false });

        test('submenu aktif tanpa menandai menu induk', async ({ page }) => {
            await page.goto('/products/bulk-price');
            const side = page.getByRole('navigation', { name: 'Menu samping' });
            await expect(side.getByRole('link', { name: 'Ubah harga massal' })).toHaveAttribute('aria-current', 'page');
            await expect(side.getByRole('link', { name: 'Barang', exact: true })).not.toHaveAttribute(
                'aria-current',
                'page',
            );
            await expect(page.getByRole('link', { name: 'Transaksi baru', exact: true }).first()).toBeVisible();
        });
    });
});

test.describe('Tugas 96: komponen resmi dipasang ulang', () => {
    const height = async (locator) => Math.round((await locator.boundingBox()).height);
    const radius = (locator) => locator.evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));
```

#### `tests/e2e/tampilan-tiga-layar.spec.js`

Ganti (1 dari 1):

```js
            expect(await overflow(page), `gulir mendatar di ${url} (${screen.name})`).toBe(false);
        }

        // Navigasi yang tampil berbeda per ukuran layar.
        await page.goto('/');
        const bottom = page.getByRole('navigation', { name: 'Menu bawah' });
        const side = page.getByRole('navigation', { name: 'Menu samping' });
        if (screen.width < 768) {
            await expect(bottom).toBeVisible();
            await expect(side).toHaveCount(0);
            await expect(page.locator('.navbar-brand')).toBeVisible();
        } else {
            await expect(bottom).toBeHidden();
            await expect(side).toBeVisible();
            await expect(page.locator('.navbar-brand')).toBeHidden();
            await side.getByRole('link', { name: 'Barang', exact: true }).click();
            await expect(page).toHaveURL(/\/products$/);
            await expect(side.getByRole('link', { name: 'Barang', exact: true })).toHaveAttribute(
                'aria-current',
                'page',
```

menjadi:

```js
            expect(await overflow(page), `gulir mendatar di ${url} (${screen.name})`).toBe(false);
        }

        // Navigasi (sejak tugas 97 Sidebar resmi): di HP tersembunyi dan dibuka dengan "Buka menu",
        // di tablet dan laptop selalu tampil di kiri.
        await page.goto('/');
        const side = page.getByRole('navigation', { name: 'Menu samping' });
        if (screen.width < 768) {
            await expect(side).toHaveCount(0);
            await expect(page.locator('.navbar-brand')).toBeVisible();
            await page.getByRole('button', { name: 'Buka menu' }).click();
        } else {
            await expect(page.locator('.navbar-brand')).toBeHidden();
        }
        await expect(side).toBeVisible();
        await side.getByRole('link', { name: 'Barang', exact: true }).click();
        await expect(page).toHaveURL(/\/products$/);
        if (screen.width >= 768) {
            await expect(side.getByRole('link', { name: 'Barang', exact: true })).toHaveAttribute(
                'aria-current',
                'page',
```

#### `tests/e2e/tanpa-internet.spec.js`

Ganti (1 dari 2):

```js
import { test, expect } from '@playwright/test';

// Tugas 82: aplikasi butuh internet. Saat internet putus, halaman yang terbuka tetap ada dan pita peringatan tampil.
```

menjadi:

```js
import { test, expect } from '@playwright/test';
import { closeMobileMenu } from './helpers.js';

// Tugas 82: aplikasi butuh internet. Saat internet putus, halaman yang terbuka tetap ada dan pita peringatan tampil.
```

Ganti (2 dari 2):

```js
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
```

menjadi:

```js
    await expect(banner).toHaveText('Tidak ada internet. Data belum bisa disimpan sampai terhubung lagi.');

    // Pindah halaman gagal: tetap di beranda, tanpa halaman offline.
    // Sejak tugas 97 menu ada di menu samping (Sidebar resmi), di HP dibuka dengan "Buka menu".
    const menu = page.getByRole('navigation', { name: 'Menu samping' });
    await page.getByRole('button', { name: 'Buka menu' }).click();
    await menu.getByRole('link', { name: 'Barang' }).click();
    await expect(page).toHaveURL(/\/$/);
    await closeMobileMenu(page);
    await expect(page.getByRole('heading', { name: 'Beranda', level: 1 })).toBeVisible();

    await context.setOffline(false);
    await page.getByRole('button', { name: 'Buka menu' }).click();
    await menu.getByRole('link', { name: 'Barang' }).click();
    await expect(page).toHaveURL(/\/products$/);
    await expect(banner).toHaveCount(0);
});
```

#### `tests/js/navigation.test.ts`

Ganti seluruh isi file dengan:

```ts
import { describe, expect, it } from 'vite-plus/test';
import { backTarget } from '@/lib/navigation';

// detectPlatform (tugas 66) dan isFullScreenForm (tugas 73) dihapus di tugas 97 bersama menu bawah HP.

describe('backTarget (tugas 66)', () => {
    it('halaman utama tidak punya tombol kembali', () => {
        for (const url of [
            '/',
            '/transactions',
            '/products',
            '/customers',
            '/reports/daily',
            '/products?q=gula',
            '/reports/daily?date=2026-12-01',
        ]) {
            expect(backTarget(url)).toBeNull();
        }
    });

    it('kembali satu tingkat', () => {
        expect(backTarget('/products/5')).toBe('/products');
        expect(backTarget('/products/5/edit')).toBe('/products/5');
        expect(backTarget('/products/create')).toBe('/products');
        expect(backTarget('/products/bulk-price')).toBe('/products');
        expect(backTarget('/products/bulk-price/preview')).toBe('/products/bulk-price');
        expect(backTarget('/transactions/bulk')).toBe('/transactions');
        expect(backTarget('/transactions/12/edit?x=1')).toBe('/transactions/12');
        expect(backTarget('/customers/3/')).toBe('/customers');
    });

    it('/reports bukan halaman, jadi kembali ke beranda', () => {
        expect(backTarget('/reports/weekly')).toBe('/');
    });
});
```

#### `vite.config.ts`

Ganti (1 dari 2):

```ts
        environment: 'node',
    },
    lint: {
        ignorePatterns: ['vendor/**', 'node_modules/**', 'public/**', 'storage/**', 'resources/js/components/ui/*'],
        options: {
            typeAware: true,
        },
```

menjadi:

```ts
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
```

Ganti (2 dari 2):

```ts
            'storage/**',
            'resources/views/**',
            'resources/js/components/ui/*',
        ],
        sortTailwindcss: {
            functions: ['clsx', 'cn', 'cva'],
```

menjadi:

```ts
            'storage/**',
            'resources/views/**',
            'resources/js/components/ui/*',
            'resources/js/hooks/use-mobile.ts',
        ],
        sortTailwindcss: {
            functions: ['clsx', 'cn', 'cva'],
```


### 3. Hapus file

```bash
git rm resources/js/lib/platform.ts
```

### 4. Rapikan format

```bash
npx vp fmt resources/js/app.tsx resources/js/components/bulk-transactions-form.tsx resources/js/components/transaction-form.tsx resources/js/layouts/app-layout.tsx resources/js/lib/navigation.ts tests/e2e/beranda-laporan-react.spec.js tests/e2e/empat-tampilan.spec.js tests/e2e/halaman-hp.spec.js tests/e2e/halaman-react.spec.js tests/e2e/helpers.js tests/e2e/hp-kecil.spec.js tests/e2e/keyboard-dan-sentuh.spec.js tests/e2e/login.spec.js tests/e2e/platform-hp.spec.js tests/e2e/setup-proyek.spec.js tests/e2e/shadcn-resmi.spec.js tests/e2e/tampilan-tiga-layar.spec.js tests/e2e/tanpa-internet.spec.js tests/js/navigation.test.ts vite.config.ts
```

## Pemeriksaan manual

Di HP: ketuk tombol menu di kiri atas, menu muncul dari kiri, ketuk "Barang" dan menu tertutup. Tombol "Catat" ada di kanan atas beranda, tidak ada di form. Di tablet (1024px): ketuk tombol menu, Sidebar menyempit menjadi ikon; pindah halaman, tetap ciut; arahkan kursor ke ikon, nama menu muncul. Di laptop: submenu "Ubah harga massal" aktif saat dibuka.

## Kriteria selesai

- [ ] `grep -rn "Menu bawah\|bottom-nav-h\|data-platform\|isFullScreenForm\|ios:" resources/js resources/css` kosong.
- [ ] `grep -rn "mainNav" resources/js tests` kosong.
- [ ] `npm run check` tanpa galat, peringatan tidak lebih dari 12.
- [ ] `npm run typecheck` lulus.
- [ ] `npm run test:unit` lulus (77 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus (393 tes).
- [ ] `npm run test:e2e` lulus (108 tes termasuk `setup`).

## Jangan lakukan

- Jangan membuat menu bawah atau tombol melayang lagi.
- Jangan mengubah `components/ui/sidebar.tsx` (misalnya teks "Sidebar" atau "Toggle Sidebar" yang hanya untuk pembaca layar).
- Jangan memakai `SidebarRail`.
