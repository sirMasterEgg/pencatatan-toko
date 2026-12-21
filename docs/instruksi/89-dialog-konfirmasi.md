# Tugas 89: Dialog Konfirmasi dengan AlertDialog

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, `00f-aturan-tanpa-offline.md`, lalu `00g-aturan-tema-dan-hp-kecil.md`.
Prasyarat: tugas 01 sampai 88 selesai.

## Tujuan

Delapan pertanyaan `window.confirm()` diganti dialog **AlertDialog** shadcn yang mengikuti tema: judul berisi teks pertanyaan yang sama persis, tombol "Batal" dan "Ya, lanjutkan". Di HP dialognya selebar layar dikurangi 2rem dan tombolnya bertumpuk (tombol "Ya, lanjutkan" di atas).

Pemakaiannya lewat satu fungsi, agar setiap tempat hanya berubah dua baris:

```tsx
async function destroy() {
    if (await askConfirm('Hapus pelanggan ini?')) {
        router.delete(`/customers/${customer.id}`);
    }
}
```

`askConfirm()` mengembalikan `Promise<boolean>`. Dialognya (`ConfirmDialog`) dipasang sekali di `AppLayout`. Fungsi dipakai lewat variabel modul, bukan React context, karena halaman memanggil `<AppLayout>` di dalam dirinya sendiri: hook context di badan halaman berada di luar provider.

| Tempat | Teks pertanyaan |
|---|---|
| `bulk-transactions-form.tsx`, Buang draf | Buang draf? Semua isian tabel akan dikosongkan. |
| `customers/show.tsx`, Hapus | Hapus pelanggan ini? |
| `customers/show.tsx`, Hentikan | Hentikan harga khusus barang ini? |
| `products/bulk-price-log.tsx`, Batalkan semua | Batalkan semua perubahan harga di log ini? |
| `products/bulk-price-log.tsx`, Batalkan | Batalkan perubahan harga barang ini? |
| `products/index.tsx`, Terapkan aksi massal | `<aksi> untuk <n> barang?` |
| `transactions/show.tsx`, Batalkan transaksi | Batalkan transaksi ini? Tindakan ini tidak bisa dibatalkan. |
| `transactions/show.tsx`, Hapus draf | Hapus draf ini? Tindakan ini tidak bisa dibatalkan. |

### Tes lama yang diubah atau dihapus

Tes yang dulu menjawab dialog browser dengan `page.once('dialog', ...)` sebelum mengetuk tombol, sekarang mengetuk tombol lalu memanggil `answerConfirm(page, ...)`. Isi pemeriksaannya sama (teks pertanyaan yang diperiksa tetap diperiksa, "dismiss" menjadi `accept: false`).

`aksi-massal-barang.spec.js`, `arsip-transaksi.spec.js`, `draf-dan-ubah.spec.js`, `draf-input-terlewat.spec.js`, `form-transaksi.spec.js`, `harga-massal-lanjutan.spec.js`, `harga-pelanggan.spec.js`, `input-terlewat-online.spec.js`, `pelanggan-react.spec.js`, `pelanggan.spec.js`.

## Yang dibuat

- `resources/js/components/ui/alert-dialog.tsx`
- `resources/js/components/confirm-dialog.tsx`

## Yang diubah

- `resources/js/layouts/app-layout.tsx`
- `resources/js/components/bulk-transactions-form.tsx`
- `resources/js/pages/customers/show.tsx`, `products/bulk-price-log.tsx`, `products/index.tsx`, `transactions/show.tsx`
- `tests/e2e/helpers.js`, `hp-kecil.spec.js`, dan sepuluh file tes di atas

## Langkah

### 1. Komponen shadcn baru

AlertDialog shadcn, kelas `sm:` diganti `md:`, sudut `rounded-xl`, jarak dalam 16px di HP.

`resources/js/components/ui/alert-dialog.tsx`:

```tsx
import * as React from 'react';
import { AlertDialog as AlertDialogPrimitive } from 'radix-ui';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

// AlertDialog shadcn/ui (tugas 89): dialog konfirmasi pengganti window.confirm().
// Kelas sm: bawaan shadcn diganti md: (aturan 00c).
function AlertDialog({ ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Root>) {
    return <AlertDialogPrimitive.Root data-slot="alert-dialog" {...props} />;
}

function AlertDialogTrigger({ ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Trigger>) {
    return <AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...props} />;
}

function AlertDialogPortal({ ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Portal>) {
    return <AlertDialogPrimitive.Portal data-slot="alert-dialog-portal" {...props} />;
}

function AlertDialogOverlay({ className, ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Overlay>) {
    return (
        <AlertDialogPrimitive.Overlay
            data-slot="alert-dialog-overlay"
            className={cn(
                'fixed inset-0 z-50 bg-black/50 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0',
                className,
            )}
            {...props}
        />
    );
}

function AlertDialogContent({ className, ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Content>) {
    return (
        <AlertDialogPortal>
            <AlertDialogOverlay />
            <AlertDialogPrimitive.Content
                data-slot="alert-dialog-content"
                className={cn(
                    'fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-xl border bg-background p-4 shadow-lg duration-200 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 md:max-w-lg md:p-6',
                    className,
                )}
                {...props}
            />
        </AlertDialogPortal>
    );
}

function AlertDialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
    return (
        <div
            data-slot="alert-dialog-header"
            className={cn('flex flex-col gap-2 text-center md:text-left', className)}
            {...props}
        />
    );
}

function AlertDialogFooter({ className, ...props }: React.ComponentProps<'div'>) {
    return (
        <div
            data-slot="alert-dialog-footer"
            className={cn('flex flex-col-reverse gap-2 md:flex-row md:justify-end', className)}
            {...props}
        />
    );
}

function AlertDialogTitle({ className, ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Title>) {
    return (
        <AlertDialogPrimitive.Title
            data-slot="alert-dialog-title"
            className={cn('text-lg font-semibold break-words', className)}
            {...props}
        />
    );
}

function AlertDialogDescription({
    className,
    ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Description>) {
    return (
        <AlertDialogPrimitive.Description
            data-slot="alert-dialog-description"
            className={cn('text-sm text-muted-foreground', className)}
            {...props}
        />
    );
}

function AlertDialogAction({ className, ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Action>) {
    return <AlertDialogPrimitive.Action className={cn(buttonVariants(), className)} {...props} />;
}

function AlertDialogCancel({ className, ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Cancel>) {
    return <AlertDialogPrimitive.Cancel className={cn(buttonVariants({ variant: 'outline' }), className)} {...props} />;
}

export {
    AlertDialog,
    AlertDialogTrigger,
    AlertDialogContent,
    AlertDialogHeader,
    AlertDialogFooter,
    AlertDialogTitle,
    AlertDialogDescription,
    AlertDialogAction,
    AlertDialogCancel,
};
```

### 2. Dialog konfirmasi aplikasi

`AlertDialogDescription` wajib ada (boleh `sr-only`): tanpa itu Radix menulis peringatan di konsol.

`resources/js/components/confirm-dialog.tsx`:

```tsx
import { useEffect, useState } from 'react';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';

type Request = { message: string; resolve: (answer: boolean) => void };

// Penghubung fungsi askConfirm() dengan dialog yang sedang terpasang.
let show: ((request: Request) => void) | null = null;

// Dialog konfirmasi (tugas 89), pengganti window.confirm().
// Pemakaian: if (!(await askConfirm('Hapus pelanggan ini?'))) return;
// Teks pertanyaan sama persis dengan teks window.confirm() yang lama. Tombolnya "Batal" dan "Ya, lanjutkan".
// Tanpa ConfirmDialog yang terpasang (misalnya di tes unit), jawabannya false.
export function askConfirm(message: string): Promise<boolean> {
    return new Promise((resolve) => {
        if (show) {
            show({ message, resolve });
        } else {
            resolve(false);
        }
    });
}

// Satu dialog untuk seluruh aplikasi, dipasang sekali di AppLayout.
export function ConfirmDialog() {
    // request tetap disimpan setelah dialog ditutup, agar teksnya tidak hilang selama animasi tutup.
    const [request, setRequest] = useState<Request | null>(null);
    const [open, setOpen] = useState(false);

    useEffect(() => {
        show = (next) => {
            setRequest(next);
            setOpen(true);
        };
        return () => {
            show = null;
        };
    }, []);

    // Dipanggil sekali per pertanyaan: jawaban kedua untuk Promise yang sama diabaikan.
    function answer(value: boolean) {
        request?.resolve(value);
        setOpen(false);
    }

    return (
        <AlertDialog open={open} onOpenChange={(next) => !next && answer(false)}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{request?.message}</AlertDialogTitle>
                    <AlertDialogDescription className="sr-only">Konfirmasi sebelum melanjutkan</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Batal</AlertDialogCancel>
                    <AlertDialogAction onClick={() => answer(true)}>Ya, lanjutkan</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
```

### 3. Pasang di AppLayout

`resources/js/layouts/app-layout.tsx`:

Ganti (1 dari 2):

```tsx
} from 'lucide-react';
import { FlashMessages } from '@/components/flash-messages';
import { ConnectionBanner } from '@/components/connection-banner';
import { Button } from '@/components/ui/button';
```

menjadi:

```tsx
} from 'lucide-react';
import { FlashMessages } from '@/components/flash-messages';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { ConnectionBanner } from '@/components/connection-banner';
import { Button } from '@/components/ui/button';
```

Ganti (2 dari 2):

```tsx
                </main>
            </div>
        </>
    );
```

menjadi:

```tsx
                </main>
            </div>
            <ConfirmDialog />
        </>
    );
```

### 4. Ganti `window.confirm()`

Fungsi yang memanggil `askConfirm()` menjadi `async`. Pemanggilnya (`onClick={destroy}`, `onSubmit={submit}`) tidak perlu diubah.

`resources/js/components/bulk-transactions-form.tsx`:

Ganti (1 dari 2):

```tsx
import { useEffect, useState, type FormEvent } from 'react';
import { ClearDefaultInput, ProductResults } from '@/components/transaction-form';
import { RupiahInput } from '@/components/rupiah-input';
import { Alert } from '@/components/ui/alert';
```

menjadi:

```tsx
import { useEffect, useState, type FormEvent } from 'react';
import { ClearDefaultInput, ProductResults } from '@/components/transaction-form';
import { askConfirm } from '@/components/confirm-dialog';
import { RupiahInput } from '@/components/rupiah-input';
import { Alert } from '@/components/ui/alert';
```

Ganti (2 dari 2):

```tsx
    }

    function throwDraft() {
        if (!window.confirm('Buang draf? Semua isian tabel akan dikosongkan.')) {
            return;
        }
```

menjadi:

```tsx
    }

    async function throwDraft() {
        if (!(await askConfirm('Buang draf? Semua isian tabel akan dikosongkan.'))) {
            return;
        }
```

`resources/js/pages/customers/show.tsx`:

Ganti (1 dari 2):

```tsx
import type { FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Field } from '@/components/field';
import { RupiahInput } from '@/components/rupiah-input';
```

menjadi:

```tsx
import type { FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { askConfirm } from '@/components/confirm-dialog';
import { Field } from '@/components/field';
import { RupiahInput } from '@/components/rupiah-input';
```

Ganti (2 dari 2):

```tsx
    priceHistory,
}: Props) {
    function destroy() {
        if (window.confirm('Hapus pelanggan ini?')) {
            router.delete(`/customers/${customer.id}`);
        }
    }

    function stop(productId: number) {
        if (window.confirm('Hentikan harga khusus barang ini?')) {
            router.post(`/customers/${customer.id}/prices/${productId}/stop`, {}, { preserveScroll: true });
        }
```

menjadi:

```tsx
    priceHistory,
}: Props) {
    async function destroy() {
        if (await askConfirm('Hapus pelanggan ini?')) {
            router.delete(`/customers/${customer.id}`);
        }
    }

    async function stop(productId: number) {
        if (await askConfirm('Hentikan harga khusus barang ini?')) {
            router.post(`/customers/${customer.id}/prices/${productId}/stop`, {}, { preserveScroll: true });
        }
```

`resources/js/pages/products/bulk-price-log.tsx`:

Ganti (1 dari 2):

```tsx
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
```

menjadi:

```tsx
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { askConfirm } from '@/components/confirm-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
```

Ganti (2 dari 2):

```tsx
    const cancellable = items.filter((item) => item.cancelled_at === null && item.cancel_blocker === null).length;

    function cancelAll() {
        if (window.confirm('Batalkan semua perubahan harga di log ini?')) {
            router.post(`/products/bulk-price/logs/${log.id}/cancel`, {}, { preserveScroll: true });
        }
    }

    function cancelItem(item: BulkPriceLogItem) {
        if (window.confirm('Batalkan perubahan harga barang ini?')) {
            router.post(`/products/bulk-price/logs/${log.id}/items/${item.id}/cancel`, {}, { preserveScroll: true });
        }
```

menjadi:

```tsx
    const cancellable = items.filter((item) => item.cancelled_at === null && item.cancel_blocker === null).length;

    async function cancelAll() {
        if (await askConfirm('Batalkan semua perubahan harga di log ini?')) {
            router.post(`/products/bulk-price/logs/${log.id}/cancel`, {}, { preserveScroll: true });
        }
    }

    async function cancelItem(item: BulkPriceLogItem) {
        if (await askConfirm('Batalkan perubahan harga barang ini?')) {
            router.post(`/products/bulk-price/logs/${log.id}/items/${item.id}/cancel`, {}, { preserveScroll: true });
        }
```

`resources/js/pages/products/index.tsx`:

Ganti (1 dari 2):

```tsx
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { ChipInput, withDraft } from '@/components/chip-input';
import { Field } from '@/components/field';
```

menjadi:

```tsx
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { askConfirm } from '@/components/confirm-dialog';
import { ChipInput, withDraft } from '@/components/chip-input';
import { Field } from '@/components/field';
```

Ganti (2 dari 2):

```tsx
    }

    function submitBulk(event: FormEvent) {
        event.preventDefault();
        const label = bulkActions.find((action) => action.value === form.data.action)?.label ?? '';

        if (!window.confirm(`${label} untuk ${selectedCount} barang?`)) {
            return;
        }
```

menjadi:

```tsx
    }

    async function submitBulk(event: FormEvent) {
        event.preventDefault();
        const label = bulkActions.find((action) => action.value === form.data.action)?.label ?? '';

        if (!(await askConfirm(`${label} untuk ${selectedCount} barang?`))) {
            return;
        }
```

`resources/js/pages/transactions/show.tsx`:

Ganti (1 dari 3):

```tsx
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Field } from '@/components/field';
import { PaymentBadge } from '@/components/payment-badge';
```

menjadi:

```tsx
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { askConfirm } from '@/components/confirm-dialog';
import { Field } from '@/components/field';
import { PaymentBadge } from '@/components/payment-badge';
```

Ganti (2 dari 3):

```tsx
    const [reason, setReason] = useState('');

    function submit(event: FormEvent) {
        event.preventDefault();

        if (window.confirm('Batalkan transaksi ini? Tindakan ini tidak bisa dibatalkan.')) {
            router.post(`/transactions/${transaction.id}/cancel`, { reason }, { preserveScroll: true });
        }
```

menjadi:

```tsx
    const [reason, setReason] = useState('');

    async function submit(event: FormEvent) {
        event.preventDefault();

        if (await askConfirm('Batalkan transaksi ini? Tindakan ini tidak bisa dibatalkan.')) {
            router.post(`/transactions/${transaction.id}/cancel`, { reason }, { preserveScroll: true });
        }
```

Ganti (3 dari 3):

```tsx
        .map(([, message]) => message);

    function destroyDraft() {
        if (window.confirm('Hapus draf ini? Tindakan ini tidak bisa dibatalkan.')) {
            router.delete(`/transactions/${transaction.id}`);
        }
```

menjadi:

```tsx
        .map(([, message]) => message);

    async function destroyDraft() {
        if (await askConfirm('Hapus draf ini? Tindakan ini tidak bisa dibatalkan.')) {
            router.delete(`/transactions/${transaction.id}`);
        }
```

### 5. Pembantu tes

`tests/e2e/helpers.js`:

Ganti:

```js
    await page.waitForURL('/');
}
```

menjadi:

```js
    await page.waitForURL('/');
}

// Tugas 89: jawab dialog konfirmasi (AlertDialog) yang menggantikan window.confirm().
// message: teks pertanyaan yang diharapkan (boleh dikosongkan). accept: true = "Ya, lanjutkan", false = "Batal".
export async function answerConfirm(page, { message, accept = true } = {}) {
    const dialog = page.getByRole('alertdialog');
    await dialog.waitFor();
    if (message) {
        await dialog.getByRole('heading', { name: message, exact: true }).waitFor();
    }
    await dialog.getByRole('button', { name: accept ? 'Ya, lanjutkan' : 'Batal', exact: true }).click();
    await dialog.waitFor({ state: 'hidden' });
}
```

### 6. Tes lama

`tests/e2e/aksi-massal-barang.spec.js`:

Ganti (1 dari 3):

```js
import { test, expect } from '@playwright/test';

async function createProduct(page, name, tag) {
```

menjadi:

```js
import { test, expect } from '@playwright/test';
import { answerConfirm } from './helpers.js';

async function createProduct(page, name, tag) {
```

Ganti (2 dari 3):

```js
    expect(overflow).toBe(false);

    page.once('dialog', (dialog) => {
        expect(dialog.message()).toBe('Tambah tag untuk 2 barang?');
        dialog.accept();
    });
    await submit.click();
    await expect(page.getByText('2 barang diubah.')).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`tags%5B0%5D=Massal`));
    await expect(page.locator('[data-product-row]').getByText(`Promo ${suffix}`, { exact: true })).toHaveCount(2);

    // Batal di dialog konfirmasi: tidak ada yang berubah.
    await page.getByRole('checkbox', { name: `Pilih ${names[2]}` }).check();
    await page.getByLabel('Aksi', { exact: true }).selectOption('set_status');
    await page.getByLabel('Status baru').selectOption('inactive');
    page.once('dialog', (dialog) => dialog.dismiss());
    await submit.click();
    await expect(page.locator('[data-product-row]').getByText('Nonaktif')).toHaveCount(0);

    // Semua hasil filter: ketiga barang menjadi Nonaktif.
    await page.getByLabel(/Pilih semua 3 barang hasil filter/).check();
    await expect(page.getByText('3 barang dipilih')).toBeVisible();
    await expect(page.getByRole('checkbox', { name: `Pilih ${names[0]}` })).toBeDisabled();
    page.once('dialog', (dialog) => {
        expect(dialog.message()).toBe('Ubah status untuk 3 barang?');
        dialog.accept();
    });
    await submit.click();
    await expect(page.getByText('3 barang diubah.')).toBeVisible();
    await expect(page.locator('[data-product-row]').getByText('Nonaktif')).toHaveCount(3);
```

menjadi:

```js
    expect(overflow).toBe(false);

    await submit.click();
    await answerConfirm(page, { message: 'Tambah tag untuk 2 barang?' });
    await expect(page.getByText('2 barang diubah.')).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`tags%5B0%5D=Massal`));
    await expect(page.locator('[data-product-row]').getByText(`Promo ${suffix}`, { exact: true })).toHaveCount(2);

    // Batal di dialog konfirmasi: tidak ada yang berubah.
    await page.getByRole('checkbox', { name: `Pilih ${names[2]}` }).check();
    await page.getByLabel('Aksi', { exact: true }).selectOption('set_status');
    await page.getByLabel('Status baru').selectOption('inactive');
    await submit.click();
    await answerConfirm(page, { accept: false });
    await expect(page.locator('[data-product-row]').getByText('Nonaktif')).toHaveCount(0);

    // Semua hasil filter: ketiga barang menjadi Nonaktif.
    await page.getByLabel(/Pilih semua 3 barang hasil filter/).check();
    await expect(page.getByText('3 barang dipilih')).toBeVisible();
    await expect(page.getByRole('checkbox', { name: `Pilih ${names[0]}` })).toBeDisabled();
    await submit.click();
    await answerConfirm(page, { message: 'Ubah status untuk 3 barang?' });
    await expect(page.getByText('3 barang diubah.')).toBeVisible();
    await expect(page.locator('[data-product-row]').getByText('Nonaktif')).toHaveCount(3);
```

Ganti (3 dari 3):

```js
    await expect(page.getByText('Barang yang sudah dipakai di transaksi dilewati.')).toBeVisible();
    await page.getByLabel('Satuan baru').selectOption('dus');
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Terapkan' }).click();
    await expect(page.getByText('1 barang diubah.')).toBeVisible();
```

menjadi:

```js
    await expect(page.getByText('Barang yang sudah dipakai di transaksi dilewati.')).toBeVisible();
    await page.getByLabel('Satuan baru').selectOption('dus');
    await page.getByRole('button', { name: 'Terapkan' }).click();
    await answerConfirm(page);
    await expect(page.getByText('1 barang diubah.')).toBeVisible();
```

`tests/e2e/arsip-transaksi.spec.js`:

Ganti (1 dari 2):

```js
import { test, expect } from '@playwright/test';

test('arsip: transaksi dibatalkan diarsipkan, tersembunyi, lalu dikeluarkan lagi', async ({ page }) => {
```

menjadi:

```js
import { test, expect } from '@playwright/test';
import { answerConfirm } from './helpers.js';

test('arsip: transaksi dibatalkan diarsipkan, tersembunyi, lalu dikeluarkan lagi', async ({ page }) => {
```

Ganti (2 dari 2):

```js
    await expect(page.getByRole('button', { name: 'Arsipkan' })).toHaveCount(0);

    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Batalkan transaksi' }).click();
    await expect(page.getByText('Transaksi dibatalkan.')).toBeVisible();
```

menjadi:

```js
    await expect(page.getByRole('button', { name: 'Arsipkan' })).toHaveCount(0);

    await page.getByRole('button', { name: 'Batalkan transaksi' }).click();
    await answerConfirm(page);
    await expect(page.getByText('Transaksi dibatalkan.')).toBeVisible();
```

`tests/e2e/draf-dan-ubah.spec.js`:

Ganti (1 dari 2):

```js
import { test, expect } from '@playwright/test';

const noOverflow = async (page) => {
```

menjadi:

```js
import { test, expect } from '@playwright/test';
import { answerConfirm } from './helpers.js';

const noOverflow = async (page) => {
```

Ganti (2 dari 2):

```js
    await newDraft(page, `Hapus ${Date.now()}`);

    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Hapus draf' }).click();
    await page.waitForURL(/\/transactions$/);
    await expect(page.getByText(/Draf TRX-\d{8}-\d{3} berhasil dihapus\./)).toBeVisible();
```

menjadi:

```js
    await newDraft(page, `Hapus ${Date.now()}`);

    await page.getByRole('button', { name: 'Hapus draf' }).click();
    await answerConfirm(page);
    await page.waitForURL(/\/transactions$/);
    await expect(page.getByText(/Draf TRX-\d{8}-\d{3} berhasil dihapus\./)).toBeVisible();
```

`tests/e2e/draf-input-terlewat.spec.js`:

Ganti (1 dari 2):

```js
import { test, expect } from '@playwright/test';

async function createProduct(page, name, price) {
```

menjadi:

```js
import { test, expect } from '@playwright/test';
import { answerConfirm } from './helpers.js';

async function createProduct(page, name, price) {
```

Ganti (2 dari 2):

```js
    await expect(page.getByText(/Draf tersimpan/)).toBeVisible();

    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Buang draf' }).click();
    await expect(page.getByText(/Draf tersimpan/)).toHaveCount(0);
    await expect(page.getByLabel('Barang baris 1')).toHaveValue('');
```

menjadi:

```js
    await expect(page.getByText(/Draf tersimpan/)).toBeVisible();

    await page.getByRole('button', { name: 'Buang draf' }).click();
    await answerConfirm(page);
    await expect(page.getByText(/Draf tersimpan/)).toHaveCount(0);
    await expect(page.getByLabel('Barang baris 1')).toHaveValue('');
```

`tests/e2e/form-transaksi.spec.js`:

Ganti (1 dari 2):

```js
import { test, expect } from '@playwright/test';

test('form transaksi: barang baru, pelanggan baru, total, simpan', async ({ page }) => {
```

menjadi:

```js
import { test, expect } from '@playwright/test';
import { answerConfirm } from './helpers.js';

test('form transaksi: barang baru, pelanggan baru, total, simpan', async ({ page }) => {
```

Ganti (2 dari 2):

```js
        .first()
        .click();
    page.once('dialog', (d) => d.accept());
    await page.getByPlaceholder('Alasan pembatalan (opsional)').fill('Uji e2e');
    await page.getByRole('button', { name: 'Batalkan transaksi' }).click();
    await expect(page.getByText('Transaksi dibatalkan.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Batalkan transaksi' })).toHaveCount(0);
```

menjadi:

```js
        .first()
        .click();
    await page.getByPlaceholder('Alasan pembatalan (opsional)').fill('Uji e2e');
    await page.getByRole('button', { name: 'Batalkan transaksi' }).click();
    await answerConfirm(page);
    await expect(page.getByText('Transaksi dibatalkan.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Batalkan transaksi' })).toHaveCount(0);
```

`tests/e2e/harga-massal-lanjutan.spec.js`:

Ganti (1 dari 2):

```js
import { test, expect } from '@playwright/test';

// Tugas 76 sampai 79: ubah harga massal lanjutan.
```

menjadi:

```js
import { test, expect } from '@playwright/test';
import { answerConfirm } from './helpers.js';

// Tugas 76 sampai 79: ubah harga massal lanjutan.
```

Ganti (2 dari 2):

```js
    // Batalkan satu barang.
    const satu = page.locator('[data-log-item]').filter({ hasText: `BATAL SATU ${suffix}` });
    page.once('dialog', (dialog) => {
        expect(dialog.message()).toBe('Batalkan perubahan harga barang ini?');
        void dialog.accept();
    });
    await satu.getByRole('button', { name: 'Batalkan' }).click();
    await expect(page.getByText(`Perubahan harga BATAL SATU ${suffix} dibatalkan.`)).toBeVisible();
    await expect(satu.getByText('Dibatalkan', { exact: true })).toBeVisible();
    await expect(page.getByText('Sebagian dibatalkan')).toBeVisible();

    // Batalkan sisanya.
    page.once('dialog', (dialog) => void dialog.accept());
    await page.getByRole('button', { name: 'Batalkan semua (1 barang)' }).click();
    await expect(page.getByText('1 barang dibatalkan.')).toBeVisible();
    await expect(page.getByRole('button', { name: /Batalkan semua/ })).toHaveCount(0);
```

menjadi:

```js
    // Batalkan satu barang.
    const satu = page.locator('[data-log-item]').filter({ hasText: `BATAL SATU ${suffix}` });
    await satu.getByRole('button', { name: 'Batalkan' }).click();
    await answerConfirm(page, { message: 'Batalkan perubahan harga barang ini?' });
    await expect(page.getByText(`Perubahan harga BATAL SATU ${suffix} dibatalkan.`)).toBeVisible();
    await expect(satu.getByText('Dibatalkan', { exact: true })).toBeVisible();
    await expect(page.getByText('Sebagian dibatalkan')).toBeVisible();

    // Batalkan sisanya.
    await page.getByRole('button', { name: 'Batalkan semua (1 barang)' }).click();
    await answerConfirm(page);
    await expect(page.getByText('1 barang dibatalkan.')).toBeVisible();
    await expect(page.getByRole('button', { name: /Batalkan semua/ })).toHaveCount(0);
```

`tests/e2e/harga-pelanggan.spec.js`:

Ganti (1 dari 2):

```js
import { test, expect } from '@playwright/test';

const noOverflow = async (page) => {
```

menjadi:

```js
import { test, expect } from '@playwright/test';
import { answerConfirm } from './helpers.js';

const noOverflow = async (page) => {
```

Ganti (2 dari 2):

```js
    await noOverflow(page);

    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Hentikan' }).click();
    await expect(page.getByText('Harga khusus dihentikan.')).toBeVisible();
    await expect(page.getByText('Belum ada harga khusus.')).toBeVisible();
```

menjadi:

```js
    await noOverflow(page);

    await page.getByRole('button', { name: 'Hentikan' }).click();
    await answerConfirm(page);
    await expect(page.getByText('Harga khusus dihentikan.')).toBeVisible();
    await expect(page.getByText('Belum ada harga khusus.')).toBeVisible();
```

`tests/e2e/input-terlewat-online.spec.js`:

Ganti (1 dari 2):

```js
import { test, expect } from '@playwright/test';

// Tugas 84: input transaksi terlewat dan drafnya disimpan langsung ke server.
```

menjadi:

```js
import { test, expect } from '@playwright/test';
import { answerConfirm } from './helpers.js';

// Tugas 84: input transaksi terlewat dan drafnya disimpan langsung ke server.
```

Ganti (2 dari 2):

```js
    await expect(page.getByText('1 nota, 1 baris')).toBeVisible();

    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Buang draf' }).click();
    await expect(page.getByLabel('Barang baris 1')).toHaveValue('');
});
```

menjadi:

```js
    await expect(page.getByText('1 nota, 1 baris')).toBeVisible();

    await page.getByRole('button', { name: 'Buang draf' }).click();
    await answerConfirm(page);
    await expect(page.getByLabel('Barang baris 1')).toHaveValue('');
});
```

`tests/e2e/pelanggan-react.spec.js`:

Ganti (1 dari 2):

```js
import { test, expect } from '@playwright/test';

// Tugas 48: halaman pelanggan sebagai halaman React.
```

menjadi:

```js
import { test, expect } from '@playwright/test';
import { answerConfirm } from './helpers.js';

// Tugas 48: halaman pelanggan sebagai halaman React.
```

Ganti (2 dari 2):

```js
    await expect(page.getByLabel('Harga pelanggan')).toHaveValue('');

    page.once('dialog', (dialog) => {
        expect(dialog.message()).toBe('Hentikan harga khusus barang ini?');
        dialog.accept();
    });
    await page.getByRole('button', { name: 'Hentikan' }).click();
    await expect(page.getByText('Harga khusus dihentikan.')).toBeVisible();
    await expect(page.locator('[data-special-price]')).toHaveCount(0);
```

menjadi:

```js
    await expect(page.getByLabel('Harga pelanggan')).toHaveValue('');

    await page.getByRole('button', { name: 'Hentikan' }).click();
    await answerConfirm(page, { message: 'Hentikan harga khusus barang ini?' });
    await expect(page.getByText('Harga khusus dihentikan.')).toBeVisible();
    await expect(page.locator('[data-special-price]')).toHaveCount(0);
```

`tests/e2e/pelanggan.spec.js`:

Ganti (1 dari 2):

```js
import { test, expect } from '@playwright/test';

test('pelanggan: tambah, cari, ubah, hapus', async ({ page }) => {
```

menjadi:

```js
import { test, expect } from '@playwright/test';
import { answerConfirm } from './helpers.js';

test('pelanggan: tambah, cari, ubah, hapus', async ({ page }) => {
```

Ganti (2 dari 2):

```js
    await expect(page.getByText('Pelanggan berhasil diperbarui.')).toBeVisible();

    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Hapus' }).click();
    await expect(page.getByText('Pelanggan berhasil dihapus.')).toBeVisible();
```

menjadi:

```js
    await expect(page.getByText('Pelanggan berhasil diperbarui.')).toBeVisible();

    await page.getByRole('button', { name: 'Hapus' }).click();
    await answerConfirm(page);
    await expect(page.getByText('Pelanggan berhasil dihapus.')).toBeVisible();
```

### 7. Tes baru

`tests/e2e/hp-kecil.spec.js`:

Ganti (1 dari 2):

```js
import { test, expect } from '@playwright/test';

// Tugas 87 sampai 94: tema Modern Minimal, komponen shadcn, dan tampilan rapi di HP kecil (320px).
```

menjadi:

```js
import { test, expect } from '@playwright/test';
import { answerConfirm } from './helpers.js';

// Tugas 87 sampai 94: tema Modern Minimal, komponen shadcn, dan tampilan rapi di HP kecil (320px).
```

Ganti (2 dari 2):

```js
            await expect(page.locator('#mainNav')).toHaveCount(0);
        });
    });
});
```

menjadi:

```js
            await expect(page.locator('#mainNav')).toHaveCount(0);
        });
    });
});

test.describe('Tugas 89: dialog konfirmasi', () => {
    test('hapus draf memakai AlertDialog, bukan window.confirm', async ({ page }) => {
        page.on('dialog', (dialog) => {
            throw new Error(`window.confirm masih dipakai: ${dialog.message()}`);
        });
        const name = `Draf Dialog ${Date.now()}`;
        await page.goto('/transactions/create');
        await page.getByPlaceholder('Ketik nama barang').fill(name);
        await page.getByRole('button', { name: `+ Tambah "${name}" sebagai barang baru` }).click();
        await page.getByLabel('Harga jual').fill('5000');
        await page.getByRole('button', { name: 'Simpan draf' }).click();
        await page.waitForURL(/\/transactions\/\d+$/);

        // Batal: dialog tertutup, draf tetap ada.
        await page.getByRole('button', { name: 'Hapus draf' }).click();
        await expect(page.getByRole('alertdialog')).toBeVisible();
        await answerConfirm(page, { message: 'Hapus draf ini? Tindakan ini tidak bisa dibatalkan.', accept: false });
        await expect(page.getByRole('button', { name: 'Hapus draf' })).toBeVisible();

        // Ya, lanjutkan: draf terhapus.
        await page.getByRole('button', { name: 'Hapus draf' }).click();
        await answerConfirm(page);
        await page.waitForURL(/\/transactions$/);
        await expect(page.getByText(/Draf TRX-\d{8}-\d{3} berhasil dihapus\./)).toBeVisible();
    });
});
```

## Pemeriksaan manual

Di Chrome mode perangkat 320 x 568: buka draf transaksi, ketuk "Hapus draf". Dialog tampil di tengah, teksnya tidak terpotong, tombol "Ya, lanjutkan" dan "Batal" bertumpuk dan bisa diketuk.

## Kriteria selesai

- [ ] `grep -rn "window.confirm" resources/js | grep -v "//"` kosong (yang tersisa hanya komentar).
- [ ] `grep -rn "once('dialog'\|on('dialog'" tests/e2e` hanya menemukan `hp-kecil.spec.js`.
- [ ] `npm run check` tanpa galat, peringatan tidak lebih dari 12.
- [ ] `npm run typecheck` lulus.
- [ ] `npm run test:unit` lulus (82 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus (393 tes).
- [ ] `npm run test:e2e` lulus (100 tes termasuk `setup`).

## Jangan lakukan

- Jangan mengubah teks pertanyaan.
- Jangan membuat AlertDialog terpisah di setiap halaman. Satu `ConfirmDialog` di `AppLayout`.
- Jangan mengubah urutan langkah sesudah konfirmasi (misalnya `form.transform` di aksi massal tetap sesudah pertanyaan dijawab).
