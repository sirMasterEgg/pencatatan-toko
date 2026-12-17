# Tugas 60: Pemeriksaan Akhir Migrasi React dan Offline-First

Baca dulu: `00-aturan-umum.md`, lalu `00b-aturan-react-offline.md`
Prasyarat: tugas 01 sampai 59 selesai.

## Tujuan

Menutup rangkaian tugas 43 sampai 59, seperti tugas 10 menutup tahap 1 dan tugas 50 menutup tahap migrasi halaman. Tugas ini menambah satu file tes e2e, lalu memeriksa semuanya, termasuk pemeriksaan manual di HP sungguhan.

Tidak ada perubahan kode aplikasi. Jika pemeriksaan menemukan masalah, **jangan memperbaikinya sendiri**: catat di laporan, lalu pemilik membuat tugas perbaikan.

## Yang dibuat

- `tests/e2e/pemeriksaan-akhir.spec.js`

## Yang diubah

- `README.md` di akar proyek (baris `Status`)

## Langkah

### 1. Tes e2e penutup

Buat `tests/e2e/pemeriksaan-akhir.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

// Tugas 60: pemeriksaan akhir migrasi React dan offline-first.

test('halaman form dan mode offline rapi di 375px tanpa galat konsol', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(`${page.url()} ${m.text()}`));
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);

    for (const [url, title] of [
        ['/transactions/create', 'Transaksi baru - Catatan Toko'],
        ['/transactions/bulk', 'Input transaksi terlewat - Catatan Toko'],
        ['/offline', 'Offline - Catatan Toko'],
    ]) {
        await page.goto(url);
        await expect(page).toHaveTitle(title);
        expect(await overflow(), url).toBe(false);
    }

    // Setiap menu mode offline.
    for (const menu of [/^Transaksi baru/, /^Input transaksi terlewat/, /^Transaksi di HP/, /^Barang/, /^Pelanggan/, /^Perlu ditinjau/]) {
        await page.getByRole('button', { name: menu }).click();
        expect(await overflow(), String(menu)).toBe(false);
        await page.getByRole('button', { name: 'Menu offline' }).click();
    }

    expect(errors).toEqual([]);
});

test('dua perangkat: data dari HP yang offline muncul di perangkat lain setelah sinkron', async ({ page, context, browser }) => {
    const suffix = Date.now();
    const customer = `Dua Perangkat ${suffix}`;

    // Perangkat A (HP) offline mencatat pelanggan baru.
    await page.goto('/');
    await page.evaluate(async () => {
        await navigator.serviceWorker.ready;
        if (!navigator.serviceWorker.controller) {
            await new Promise((resolve) => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }));
        }
    });
    await expect(page.locator('[data-sync-status="idle"]')).toBeVisible();
    await context.setOffline(true);
    await page.getByRole('link', { name: 'Buka mode offline' }).click();
    await page.getByRole('button', { name: /^Pelanggan/ }).click();
    await page.getByRole('button', { name: 'Tambah pelanggan' }).click();
    await page.getByLabel('Nama').fill(customer);
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await expect(page.getByRole('heading', { name: customer.toUpperCase() })).toBeVisible();

    // Perangkat B (laptop) belum melihatnya.
    const laptop = await browser.newContext({ storageState: 'tests/e2e/.auth/owner.json' });
    const other = await laptop.newPage();
    await other.goto(`/customers?q=${suffix}`);
    await expect(other.getByText('Belum ada pelanggan.')).toBeVisible();

    // A online dan sinkron; B sekarang melihatnya, di halaman server dan di database lokalnya.
    await context.setOffline(false);
    await page.locator('[data-sync-status]').click();
    await expect(page.locator('[data-sync-status="idle"]')).toContainText('Tersinkron');

    await other.goto(`/customers?q=${suffix}`);
    await expect(other.getByRole('link', { name: customer.toUpperCase() })).toBeVisible();
    await other.goto('/offline');
    await other.getByRole('button', { name: /^Pelanggan/ }).click();
    await other.getByPlaceholder('Cari nama atau nomor HP').fill(String(suffix));
    await expect(other.locator('[data-local-customer]').filter({ hasText: customer.toUpperCase() })).toBeVisible();
    await laptop.close();
});
```

### 2. README proyek

Perbarui `README.md` di akar proyek: pada baris `Status`, ganti `Tugas 01 sampai 59` menjadi `Tugas 01 sampai 60`.

### 3. Pemeriksaan otomatis

Jalankan semuanya, dari database kosong:

```bash
php artisan migrate:fresh --seed
```

```bash
npm run typecheck
```

```bash
npm run test:unit
```

```bash
npm run build
```

```bash
php artisan test
```

```bash
npm run test:e2e
```

Jika `php artisan test` gagal pada tes laporan dan sekarang pukul 00.00–01.00 WIB, jalankan ulang setelah pukul 01.00 (lihat README proyek).

### 4. Pemeriksaan kode

Jalankan perintah berikut. Semuanya harus **tidak menghasilkan apa-apa**:

```bash
grep -rn "livewire\|wire:" app resources routes config --include=*.php --include=*.tsx --include=*.ts
```

```bash
grep -rln "dangerouslySetInnerHTML\|innerHTML" resources/js
```

```bash
grep -rn "className=\"[^\"]*\bbtn-\|className=\"[^\"]*\bform-control" resources/js
```

```bash
grep -rn "Inertia::render([^)]*->get()" app
```

### 5. Pemeriksaan manual di HP

Lakukan di HP sungguhan lewat alamat HTTPS server (bukan `http://`). Tulis hasil setiap butir di laporan.

- [ ] Masuk, lalu dari menu browser pilih "Instal aplikasi" atau "Tambahkan ke layar utama". Ikon nota gelap muncul di layar utama dan aplikasi terbuka tanpa bilah alamat.
- [ ] Navbar menampilkan "Tersinkron HH.MM" beberapa detik setelah halaman dibuka.
- [ ] Nyalakan mode pesawat. Pita kuning "Sedang offline" muncul. Ketuk menu Barang: halaman "Sedang offline" tampil dengan menu mode offline.
- [ ] Di mode offline: catat satu transaksi untuk pelanggan baru dengan barang baru. Pesan "Tersimpan di HP" tampil. "Transaksi di HP" menampilkan "Nomor menyusul" dan "Menunggu dikirim".
- [ ] Masih offline: tambah barang, ubah harganya, tambah pelanggan, beri harga khusus.
- [ ] Matikan mode pesawat, ketuk status sinkron. Status menjadi "Tersinkron", dan semua data tadi tampil di halaman server (Barang, Pelanggan, Transaksi) dengan nomor transaksi dari server.
- [ ] Buka aplikasi di laptop, ubah sebuah transaksi belum bayar. Lalu di HP (offline) ubah transaksi yang sama, nyalakan internet, sinkron. Peringatan "1 perubahan dari HP ini perlu ditinjau" muncul, dan daftar "Perlu ditinjau" menjelaskan bentroknya. Data di server mengikuti perubahan dari laptop.
- [ ] Input transaksi terlewat: simpan draf di HP, tutup aplikasi, buka lagi: draf masih ada.
- [ ] Halaman laporan, ubah harga massal, dan aksi massal barang tetap berjalan saat online.

### 6. Catatan untuk server (untuk pemilik, bukan untuk model)

Bagian ini tidak dikerjakan model. Tulis di laporan jika ada yang tidak bisa diperiksa.

- Service worker hanya jalan di HTTPS. Pastikan sertifikat aktif.
- `public/sw.js` dibuat ulang setiap `npm run build`. Setelah deploy, jalankan `npm run build` di server (atau unggah hasil build) agar perangkat menerima versi baru.
- Sebaiknya server tidak menyimpan `sw.js` di cache browser. Contoh untuk nginx:

  ```
  location = /sw.js {
      add_header Cache-Control "no-cache";
  }
  ```

- Data yang tersimpan di HP tidak hilang saat aplikasi diperbarui. Data itu hilang jika pemilik menghapus data situs di pengaturan browser; perubahan yang belum terkirim ikut hilang. Selalu sinkron dulu sebelum menghapus data situs.

## Kriteria selesai

- [ ] `npm run typecheck` berhasil.
- [ ] `npm run test:unit` lulus: 73 tes.
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua: 350 tes.
- [ ] `npm run test:e2e` lulus semua: 71 tes (bertambah 2).
- [ ] Empat perintah di langkah 4 tidak menghasilkan apa-apa.
- [ ] Hasil pemeriksaan manual ditulis di laporan, apa adanya.
- [ ] `README.md` proyek sudah diperbarui.

Pada laporan selesai, tambahkan baris `Hasil npm run test:unit` dan bagian `Pemeriksaan manual` berisi setiap butir langkah 5 (terpenuhi, gagal beserta keterangannya, atau "tidak diperiksa").

## Jangan lakukan

- Jangan mengubah kode aplikasi di tugas ini.
- Jangan menghapus atau melemahkan tes.
