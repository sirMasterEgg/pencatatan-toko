# Tugas 67: Keyboard di HP dan Ukuran Sentuh 44px

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, lalu `00c-aturan-tampilan-tiga-layar.md`
Prasyarat: tugas 01 sampai 66 selesai.

## Tujuan

1. **Keyboard terbuka di HP.** Sebelum tugas ini, saat mengetik nama barang di form transaksi, panel total (sekitar 150px) dan menu bawah (64px) menutupi hasil pencarian. Di layar HP setinggi 520px yang tersisa karena keyboard, hanya sekitar 263px untuk isi. Setelah tugas ini, selama keyboard terbuka:
   - menu bawah dan tombol Catat melayang disembunyikan,
   - panel simpan form transaksi diringkas menjadi satu baris: Total dan "Simpan transaksi" ("Simpan draf" dan "Simpan & transaksi baru" disembunyikan sementara),
   - panel simpan input transaksi terlewat diringkas menjadi satu baris tanpa "Simpan draf",
   - kolom yang diketik digeser ke tengah layar.
   Saat keyboard ditutup, semuanya tampil lagi, juga jika kolomnya masih aktif (keyboard ditutup dengan tombol kembali Android).
2. **Ukuran sentuh.** Di HP, kolom isian, pilihan, dan tombol setinggi 44px (ukuran sentuh minimal iOS 44pt, mendekati 48dp Android). Kotak centang 20px. Mulai tablet kembali ke ukuran shadcn (36px).

## Cara kerja

| Bagian | Isi |
|---|---|
| `lib/keyboard.ts` | Memasang `<html data-keyboard="open">` jika kolom ketik aktif **dan** layar yang terlihat (`visualViewport`) menyusut paling sedikit 150px dari tinggi penuhnya. Kolom pilihan, tanggal, dan kotak centang tidak dihitung karena tidak memunculkan keyboard ketik |
| `tailwind.css` | Varian `keyboard:` untuk elemen di dalam `[data-keyboard="open"]` |
| `inertia.blade.php` | `interactive-widget=resizes-content`: di Android (Chrome, Firefox, Samsung Internet) halaman ikut menyusut saat keyboard muncul, jadi panel ringkas terlihat tepat di atas keyboard. Safari iOS mengabaikan setelan ini; di iPhone panel ringkas ada di belakang keyboard dan tampil lagi saat keyboard ditutup |
| Komponen | Hanya memakai kelas `keyboard:hidden`, `max-md:keyboard:...`. Tidak membaca keadaan keyboard di JavaScript |

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 63, panel simpan form transaksi dan input terlewat | Selalu lengkap (3 dan 2 tombol) | Diringkas selama keyboard terbuka di HP |
| 66, menu bawah dan tombol melayang | Selalu tampil di HP | Disembunyikan selama keyboard terbuka. `--bottom-nav-h` menjadi `0px` |
| 43, komponen `Button`, `Input`, `NativeSelect`, `Checkbox` | 36px, 32px (`sm`), 16px | Di HP 44px dan 20px. Mulai tablet tetap seperti dulu |
| `00c` bagian 2, tampilan hanya dengan CSS | Pengecualian `lib/platform.ts` (tugas 66) | Ditambah `lib/keyboard.ts`, yang juga hanya memasang atribut di `<html>` |

Tidak ada tes lama yang diubah.

## Yang dibuat

- `resources/js/lib/keyboard.ts`
- `tests/js/keyboard.test.ts`
- `tests/e2e/keyboard-dan-sentuh.spec.js`

## Yang diubah

- `resources/css/tailwind.css`
- `resources/js/app.tsx`
- `resources/views/inertia.blade.php`
- `resources/js/layouts/app-layout.tsx`
- `resources/js/components/transaction-form.tsx`
- `resources/js/components/bulk-transactions-form.tsx`
- `resources/js/components/ui/button.tsx`, `input.tsx`, `native-select.tsx`, `checkbox.tsx`

## Langkah

### 1. Mengenali keyboard

Buat `resources/js/lib/keyboard.ts` dengan isi persis ini:

```ts
// Keyboard di layar (tugas 67). Saat keyboard HP terbuka, menu bawah disembunyikan dan panel simpan diringkas,
// agar isian dan hasil pencarian tidak tertutup. Modul ini hanya memasang atribut data-keyboard="open" di <html>.
// Komponen memakai varian CSS keyboard: dari tailwind.css, bukan membaca keadaan ini di JavaScript.

// Tinggi minimal yang dianggap keyboard. Bilah alamat browser yang muncul dan hilang lebih pendek dari ini.
export const MIN_KEYBOARD_HEIGHT = 150;

// Jenis <input> yang tidak memunculkan keyboard ketik (pilihan, tanggal, dan tombol memakai pemilih sendiri).
const NON_TEXT_TYPES = new Set(['button', 'checkbox', 'color', 'date', 'datetime-local', 'file', 'hidden', 'image', 'month', 'radio', 'range', 'reset', 'submit', 'time', 'week']);

type FocusTarget = { tagName: string; type?: string; readOnly?: boolean; disabled?: boolean; isContentEditable?: boolean };

export function isTextEntry(el: FocusTarget | null): boolean {
    if (!el || el.disabled || el.readOnly) {
        return false;
    }
    if (el.tagName === 'TEXTAREA') {
        return true;
    }
    if (el.tagName === 'INPUT') {
        return !NON_TEXT_TYPES.has((el.type ?? 'text').toLowerCase());
    }

    return el.isContentEditable === true;
}

// Keyboard dianggap terbuka jika kolom ketik sedang aktif dan layar yang terlihat menyusut paling sedikit MIN_KEYBOARD_HEIGHT.
// Kolom yang masih aktif setelah keyboard ditutup (tombol kembali Android) tidak dihitung, karena layarnya sudah kembali penuh.
export function isKeyboardOpen(visibleHeight: number, fullHeight: number, textEntryFocused: boolean): boolean {
    return textEntryFocused && fullHeight - visibleHeight >= MIN_KEYBOARD_HEIGHT;
}

export function watchKeyboard(win: Window = window): () => void {
    // Tinggi penuh layar dicatat per lebar, karena memutar HP mengubah keduanya.
    const fullHeights = new Map<number, number>();
    let open = false;

    const update = () => {
        const viewport = win.visualViewport;
        // Dikali skala agar memperbesar tampilan dengan dua jari tidak dikira keyboard.
        const visible = viewport ? viewport.height * viewport.scale : win.innerHeight;
        const width = Math.round(win.innerWidth);
        const full = Math.max(fullHeights.get(width) ?? 0, win.innerHeight, visible);
        fullHeights.set(width, full);

        const root = win.document.documentElement;
        const active = win.document.activeElement;
        const nowOpen = isKeyboardOpen(visible, full, isTextEntry(active as FocusTarget | null));
        if (nowOpen) {
            root.dataset.keyboard = 'open';
        } else {
            delete root.dataset.keyboard;
        }
        // Keyboard baru terbuka: geser kolom yang diketik ke tengah layar, agar kolom dan hasil pencariannya
        // tidak tertutup panel simpan di bawah. Ditunggu satu bingkai, setelah menu bawah disembunyikan.
        if (nowOpen && !open && active instanceof HTMLElement) {
            win.requestAnimationFrame(() => active.scrollIntoView({ block: 'center' }));
        }
        open = nowOpen;
    };
    // Saat focusout, elemen aktif yang baru belum terpasang. Baca sesudahnya.
    const later = () => win.setTimeout(update, 0);

    win.visualViewport?.addEventListener('resize', update);
    win.addEventListener('resize', update);
    win.addEventListener('focusin', update);
    win.addEventListener('focusout', later);
    update();

    return () => {
        win.visualViewport?.removeEventListener('resize', update);
        win.removeEventListener('resize', update);
        win.removeEventListener('focusin', update);
        win.removeEventListener('focusout', later);
    };
}
```

Catatan:

- Tinggi penuh dicatat per lebar layar, karena memutar HP mengubah lebar dan tinggi.
- `viewport.height * viewport.scale`: memperbesar tampilan dengan dua jari mengecilkan `visualViewport.height`, tetapi bukan keyboard.
- `scrollIntoView({ block: 'center' })` hanya saat keyboard baru terbuka, tidak setiap kali layar berubah.

### 2. Varian CSS `keyboard:`

Di `resources/css/tailwind.css`, cari:

```css
@custom-variant ios (&:where([data-platform="ios"] *));
```

Ganti dengan:

```css
@custom-variant ios (&:where([data-platform="ios"] *));

/* Keyboard HP sedang terbuka (tugas 67). Atribut data-keyboard dipasang lib/keyboard.ts. */
@custom-variant keyboard (&:where([data-keyboard="open"] *));
```


### 3. Pasang pengamat keyboard

Di `resources/js/app.tsx`, cari:

```tsx
import type { ComponentType } from 'react';
import { applyPlatform } from '@/lib/platform';
```

Ganti dengan:

```tsx
import type { ComponentType } from 'react';
import { watchKeyboard } from '@/lib/keyboard';
import { applyPlatform } from '@/lib/platform';
```

Di `resources/js/app.tsx`, cari:

```tsx
applyPlatform();
```

Ganti dengan:

```tsx
applyPlatform();
// Tandai <html data-keyboard="open"> selama keyboard HP terbuka (tugas 67).
watchKeyboard();
```


### 4. Halaman ikut menyusut di Android

Di `resources/views/inertia.blade.php`, cari:

```blade
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
```

Ganti dengan:

```blade
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
```


### 5. Sembunyikan menu bawah selama mengetik

Di `resources/js/layouts/app-layout.tsx`, cari:

```tsx
// Tinggi menu bawah ditambah jarak aman garis bawah iPhone (env(safe-area-inset-bottom)).
function PhoneNav({ url, open, setOpen, showFab }: { url: string; open: boolean; setOpen: (open: boolean) => void; showFab: boolean }) {
```

Ganti dengan:

```tsx
// Tinggi menu bawah ditambah jarak aman garis bawah iPhone (env(safe-area-inset-bottom)).
// Selama keyboard terbuka (varian keyboard:, tugas 67) menu bawah dan tombol melayang disembunyikan.
function PhoneNav({ url, open, setOpen, showFab }: { url: string; open: boolean; setOpen: (open: boolean) => void; showFab: boolean }) {
```

Di `resources/js/layouts/app-layout.tsx`, cari:

```tsx
                    className="fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg md:hidden ios:hidden"
```

Ganti dengan:

```tsx
                    className="fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg md:hidden ios:hidden keyboard:hidden"
```

Di `resources/js/layouts/app-layout.tsx`, cari:

```tsx
                className="fixed inset-x-0 bottom-0 z-40 grid h-[calc(4rem+env(safe-area-inset-bottom))] grid-cols-5 border-t bg-background px-[env(safe-area-inset-left)] pb-[env(safe-area-inset-bottom)] md:hidden"
```

Ganti dengan:

```tsx
                className="fixed inset-x-0 bottom-0 z-40 grid h-[calc(4rem+env(safe-area-inset-bottom))] grid-cols-5 border-t bg-background px-[env(safe-area-inset-left)] pb-[env(safe-area-inset-bottom)] md:hidden keyboard:hidden"
```

Di `resources/js/layouts/app-layout.tsx`, cari:

```tsx
            {/* --bottom-nav-h: tinggi menu bawah HP termasuk jarak aman iPhone, dipakai bagian yang menempel di bawah layar (tugas 63, 66). */}
            <div className="[--bottom-nav-h:calc(4rem+env(safe-area-inset-bottom))] md:pl-[calc(5rem+env(safe-area-inset-left))] md:[--bottom-nav-h:0px] xl:pl-60">
```

Ganti dengan:

```tsx
            {/* --bottom-nav-h: tinggi menu bawah HP termasuk jarak aman iPhone, dipakai bagian yang menempel di bawah layar (tugas 63, 66).
                Nol selama keyboard terbuka, karena menu bawah disembunyikan (tugas 67). */}
            <div className="[--bottom-nav-h:calc(4rem+env(safe-area-inset-bottom))] keyboard:[--bottom-nav-h:0px] md:pl-[calc(5rem+env(safe-area-inset-left))] md:[--bottom-nav-h:0px] xl:pl-60">
```


### 6. Panel simpan form transaksi

Di `resources/js/components/transaction-form.tsx`, cari:

```tsx
                <div className="sticky bottom-[var(--bottom-nav-h,0px)] z-10 order-5 -mx-3 border-t bg-background p-3 md:static md:order-none md:mx-0 md:rounded-xl md:border md:shadow-sm">
                    <div className="mb-2 flex items-center justify-between">
```

Ganti dengan:

```tsx
                {/* Selama keyboard HP terbuka (tugas 67) panel diringkas menjadi satu baris: total dan "Simpan transaksi". */}
                <div className="sticky bottom-[var(--bottom-nav-h,0px)] z-10 order-5 -mx-3 border-t bg-background p-3 max-md:keyboard:flex max-md:keyboard:items-center max-md:keyboard:gap-3 max-md:keyboard:py-2 md:static md:order-none md:mx-0 md:rounded-xl md:border md:shadow-sm">
                    <div className="mb-2 flex items-center justify-between max-md:keyboard:mb-0 max-md:keyboard:flex-1 max-md:keyboard:gap-2">
```

Di `resources/js/components/transaction-form.tsx`, cari:

```tsx
                                <Button type="button" variant="outline" className="flex-1" disabled={saving} onClick={() => void save('draft')}>
```

Ganti dengan:

```tsx
                                <Button type="button" variant="outline" className="flex-1 max-md:keyboard:hidden" disabled={saving} onClick={() => void save('draft')}>
```

Di `resources/js/components/transaction-form.tsx`, cari:

```tsx
                        <Button type="button" variant="outline" className="mt-2 w-full" disabled={saving} onClick={() => void save('confirmed', true)}>
```

Ganti dengan:

```tsx
                        <Button type="button" variant="outline" className="mt-2 w-full max-md:keyboard:hidden" disabled={saving} onClick={() => void save('confirmed', true)}>
```


### 7. Panel simpan input transaksi terlewat

Di `resources/js/components/bulk-transactions-form.tsx`, cari:

```tsx
            {/* Menempel di atas menu bawah HP (tugas 63). Di tablet dan laptop berbentuk kartu. */}
            <div className="sticky bottom-[var(--bottom-nav-h,0px)] z-10 -mx-3 border-t bg-background p-3 md:mx-0 md:rounded-xl md:border md:shadow-sm">
                <div className="mb-2 flex items-center justify-between">
```

Ganti dengan:

```tsx
            {/* Menempel di atas menu bawah HP (tugas 63). Di tablet dan laptop berbentuk kartu.
                Selama keyboard HP terbuka (tugas 67) diringkas menjadi satu baris tanpa "Simpan draf". */}
            <div className="sticky bottom-[var(--bottom-nav-h,0px)] z-10 -mx-3 border-t bg-background p-3 max-md:keyboard:flex max-md:keyboard:items-center max-md:keyboard:gap-3 max-md:keyboard:py-2 md:mx-0 md:rounded-xl md:border md:shadow-sm">
                <div className="mb-2 flex items-center justify-between max-md:keyboard:mb-0 max-md:keyboard:flex-1 max-md:keyboard:gap-2">
```

Di `resources/js/components/bulk-transactions-form.tsx`, cari:

```tsx
                    <Button type="button" variant="outline" className="flex-1" disabled={saving} onClick={() => void storeDraft()}>
```

Ganti dengan:

```tsx
                    <Button type="button" variant="outline" className="flex-1 max-md:keyboard:hidden" disabled={saving} onClick={() => void storeDraft()}>
```


### 8. Ukuran sentuh

Di `resources/js/components/ui/button.tsx`, cari:

```tsx
// Tombol shadcn/ui. Pakai asChild untuk membungkus <Link> atau <a>.
const buttonVariants = cva(
```

Ganti dengan:

```tsx
// Tombol shadcn/ui. Pakai asChild untuk membungkus <Link> atau <a>.
// Di HP tinggi tombol 44px (h-11), ukuran sentuh minimal iOS dan mendekati 48dp Android (tugas 67). Mulai tablet kembali ke ukuran shadcn.
const buttonVariants = cva(
```

Di `resources/js/components/ui/button.tsx`, cari:

```tsx
                default: 'h-9 px-4 py-2 has-[>svg]:px-3',
                sm: 'h-8 rounded-md gap-1.5 px-3 has-[>svg]:px-2.5',
```

Ganti dengan:

```tsx
                default: 'h-11 px-4 py-2 has-[>svg]:px-3 md:h-9',
                sm: 'h-11 rounded-md gap-1.5 px-3 has-[>svg]:px-2.5 md:h-8',
```

Di `resources/js/components/ui/button.tsx`, cari:

```tsx
                icon: 'size-9',
```

Ganti dengan:

```tsx
                icon: 'size-11 md:size-9',
```


Di `resources/js/components/ui/input.tsx`, cari:

```tsx

function Input({ className, type = 'text', ...props }: React.ComponentProps<'input'>) {
```

Ganti dengan:

```tsx

// Di HP tinggi kolom 44px (h-11), ukuran sentuh minimal iOS (tugas 67). Teks 16px di HP agar iPhone tidak memperbesar layar saat mengetik.
function Input({ className, type = 'text', ...props }: React.ComponentProps<'input'>) {
```

Di `resources/js/components/ui/input.tsx`, cari:

```tsx
                'h-9 w-full min-w-0 rounded-md border border-input bg-background px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
```

Ganti dengan:

```tsx
                'h-11 w-full min-w-0 rounded-md border border-input bg-background px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 md:h-9 md:text-sm',
```


Di `resources/js/components/ui/native-select.tsx`, cari:

```tsx
// di HP pilihan bawaan lebih nyaman, dan tes e2e memakai selectOption().
function NativeSelect({ className, ...props }: React.ComponentProps<'select'>) {
```

Ganti dengan:

```tsx
// di HP pilihan bawaan lebih nyaman, dan tes e2e memakai selectOption().
// Di HP tinggi 44px (h-11), ukuran sentuh minimal iOS (tugas 67).
function NativeSelect({ className, ...props }: React.ComponentProps<'select'>) {
```

Di `resources/js/components/ui/native-select.tsx`, cari:

```tsx
                'h-9 w-full min-w-0 rounded-md border border-input bg-background px-3 py-1 text-base shadow-xs outline-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
```

Ganti dengan:

```tsx
                'h-11 w-full min-w-0 rounded-md border border-input bg-background px-3 py-1 text-base shadow-xs outline-none disabled:cursor-not-allowed disabled:opacity-50 md:h-9 md:text-sm',
```


Di `resources/js/components/ui/checkbox.tsx`, cari:

```tsx
// agar tetap <input type="checkbox"> (tes e2e memakai check() dan getByLabel()).
function Checkbox({ className, ...props }: Omit<React.ComponentProps<'input'>, 'type'>) {
```

Ganti dengan:

```tsx
// agar tetap <input type="checkbox"> (tes e2e memakai check() dan getByLabel()).
// Di HP sedikit lebih besar (20px, tugas 67). Labelnya ikut bisa diketuk.
function Checkbox({ className, ...props }: Omit<React.ComponentProps<'input'>, 'type'>) {
```

Di `resources/js/components/ui/checkbox.tsx`, cari:

```tsx
            className={cn('size-4 shrink-0 rounded border-input accent-primary disabled:cursor-not-allowed disabled:opacity-50', className)}
```

Ganti dengan:

```tsx
            className={cn('size-5 shrink-0 md:size-4 rounded border-input accent-primary disabled:cursor-not-allowed disabled:opacity-50', className)}
```


Kelas `h-auto`, `h-8`, dan sejenisnya yang diberikan langsung di pemanggil tetap menang (lewat `cn()`), jadi tombol tautan seperti "Hapus" di input transaksi terlewat tidak ikut membesar.

## Tes yang wajib ada

### Tes unit

Buat `tests/js/keyboard.test.ts` dengan isi persis ini:

```ts
import { describe, expect, it } from 'vitest';
import { isKeyboardOpen, isTextEntry, MIN_KEYBOARD_HEIGHT } from '@/lib/keyboard';

describe('isTextEntry (tugas 67)', () => {
    it('kolom ketik memunculkan keyboard', () => {
        expect(isTextEntry({ tagName: 'INPUT', type: 'text' })).toBe(true);
        expect(isTextEntry({ tagName: 'INPUT', type: 'search' })).toBe(true);
        expect(isTextEntry({ tagName: 'INPUT', type: 'tel' })).toBe(true);
        expect(isTextEntry({ tagName: 'INPUT' })).toBe(true);
        expect(isTextEntry({ tagName: 'TEXTAREA' })).toBe(true);
        expect(isTextEntry({ tagName: 'DIV', isContentEditable: true })).toBe(true);
    });

    it('pilihan, tanggal, tombol, dan kolom terkunci tidak', () => {
        for (const type of ['checkbox', 'radio', 'date', 'datetime-local', 'submit', 'button', 'file']) {
            expect(isTextEntry({ tagName: 'INPUT', type })).toBe(false);
        }
        expect(isTextEntry({ tagName: 'SELECT' })).toBe(false);
        expect(isTextEntry({ tagName: 'BUTTON' })).toBe(false);
        expect(isTextEntry({ tagName: 'INPUT', type: 'text', readOnly: true })).toBe(false);
        expect(isTextEntry({ tagName: 'INPUT', type: 'text', disabled: true })).toBe(false);
        expect(isTextEntry(null)).toBe(false);
    });
});

describe('isKeyboardOpen (tugas 67)', () => {
    it('terbuka jika kolom ketik aktif dan layar menyusut cukup banyak', () => {
        expect(isKeyboardOpen(500, 851, true)).toBe(true);
        expect(isKeyboardOpen(851 - MIN_KEYBOARD_HEIGHT, 851, true)).toBe(true);
    });

    it('bilah alamat yang muncul bukan keyboard', () => {
        expect(isKeyboardOpen(851 - 60, 851, true)).toBe(false);
    });

    it('keyboard ditutup tetapi kolom masih aktif: dianggap tertutup', () => {
        expect(isKeyboardOpen(851, 851, true)).toBe(false);
    });

    it('layar kecil tanpa kolom ketik aktif: tertutup', () => {
        expect(isKeyboardOpen(500, 851, false)).toBe(false);
    });
});
```

### Tes e2e

Buat `tests/e2e/keyboard-dan-sentuh.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

// Tugas 67: keyboard HP dan ukuran sentuh.
// Browser uji tidak punya keyboard di layar, jadi keyboard ditiru dengan memperkecil tinggi layar
// selama kolom ketik aktif (seperti HP Android dengan interactive-widget=resizes-content).
const KEYBOARD = 330;

test('keyboard terbuka: menu bawah disembunyikan dan panel simpan diringkas', async ({ page }) => {
    const size = page.viewportSize();
    await page.goto('/transactions/create');
    const bottom = page.getByRole('navigation', { name: 'Menu bawah' });
    await expect(bottom).toBeVisible();
    await expect(page.getByRole('button', { name: 'Simpan draf' })).toBeVisible();

    // Fokus ke kolom cari barang, lalu "keyboard" muncul.
    await page.getByPlaceholder('Ketik nama barang').focus();
    await page.setViewportSize({ width: size.width, height: size.height - KEYBOARD });
    await expect(page.locator('html')).toHaveAttribute('data-keyboard', 'open');
    await expect(bottom).toBeHidden();
    await expect(page.getByRole('button', { name: 'Simpan draf' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Simpan & transaksi baru' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Simpan transaksi' })).toBeInViewport();
    await expect(page.locator('[data-form-total]')).toBeInViewport();
    // Kolom yang diketik digeser ke dalam layar dan tidak tertutup panel simpan.
    await expect(page.getByPlaceholder('Ketik nama barang')).toBeInViewport();
    const input = await page.getByPlaceholder('Ketik nama barang').boundingBox();
    const panelTop = (await page.locator('[data-form-total]').locator('xpath=ancestor::div[contains(@class,"sticky")][1]').boundingBox()).y;
    expect(input.y + input.height).toBeLessThanOrEqual(panelTop);
    // Panel ringkas: satu baris, tidak lebih tinggi dari 72px.
    const panel = page.locator('[data-form-total]').locator('xpath=ancestor::div[contains(@class,"sticky")][1]');
    expect((await panel.boundingBox()).height).toBeLessThanOrEqual(72);

    // Keyboard ditutup (tombol kembali Android) tetapi kolom masih aktif: semua tampil lagi.
    await page.setViewportSize(size);
    await expect(page.locator('html')).not.toHaveAttribute('data-keyboard', 'open');
    await expect(bottom).toBeVisible();
    await expect(page.getByRole('button', { name: 'Simpan draf' })).toBeVisible();

    // Kolom pilihan (select) tidak memunculkan keyboard ketik, jadi tidak dianggap keyboard.
    await page.getByLabel('Status bayar').focus();
    await page.setViewportSize({ width: size.width, height: size.height - KEYBOARD });
    await expect(page.locator('html')).not.toHaveAttribute('data-keyboard', 'open');
    await page.setViewportSize(size);
});

test('ukuran sentuh minimal 44px di HP, ukuran biasa di tablet', async ({ page }) => {
    const height = async (locator) => Math.round((await locator.boundingBox()).height);

    await page.goto('/products/create');
    expect(await height(page.getByLabel('Nama'))).toBeGreaterThanOrEqual(44);
    expect(await height(page.getByLabel('Satuan'))).toBeGreaterThanOrEqual(44);
    expect(await height(page.getByRole('button', { name: 'Simpan', exact: true }))).toBeGreaterThanOrEqual(44);

    await page.goto('/transactions');
    // Tombol kecil (size sm) di judul halaman.
    expect(await height(page.getByRole('link', { name: 'Input terlewat' }))).toBeGreaterThanOrEqual(44);
    // Menu bawah: setiap tujuan paling sedikit 48px tinggi dan lebar (Material 3).
    for (const label of ['Beranda', 'Transaksi', 'Barang', 'Pelanggan']) {
        const box = await page.getByRole('navigation', { name: 'Menu bawah' }).getByRole('link', { name: label, exact: true }).boundingBox();
        expect(box.height).toBeGreaterThanOrEqual(48);
        expect(box.width).toBeGreaterThanOrEqual(48);
    }

    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto('/products/create');
    expect(await height(page.getByLabel('Nama'))).toBe(36);
});
```

Browser uji tidak punya keyboard di layar. Keyboard ditiru dengan memperkecil tinggi layar selama kolom aktif, sama seperti yang terjadi di Android dengan `interactive-widget=resizes-content`.

## Pemeriksaan manual

Periksa di HP sungguhan bila ada (Android dan iPhone), di form transaksi baru:

1. Ketuk kolom "Ketik nama barang": menu bawah hilang, kolom berada di tengah layar, hasil pencarian terlihat.
2. Android: panel satu baris "Total" dan "Simpan transaksi" tampil tepat di atas keyboard.
3. Tutup keyboard dengan tombol kembali (Android) atau ketuk di luar kolom (iPhone): menu bawah dan tombol lengkap tampil lagi.
4. Ketuk kolom "Status bayar" (pilihan): menu bawah tidak hilang.

Tulis hasilnya di laporan apa adanya, atau "tidak diperiksa".

## Kriteria selesai

- [ ] `npm run typecheck` berhasil.
- [ ] `npm run test:unit` lulus: 85 tes (bertambah 6).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua: 350 tes.
- [ ] `npm run test:e2e` lulus semua: 78 tes (bertambah 2).

## Jangan lakukan

- Jangan menyembunyikan menu bawah hanya karena kolom aktif (`:focus` atau `:focus-within`). Setelah keyboard ditutup dengan tombol kembali Android, kolom masih aktif dan menu bawah tidak akan kembali.
- Jangan membaca `data-keyboard` di komponen React. Pakai varian `keyboard:`.
- Jangan mengubah ukuran komponen di tablet dan laptop.
