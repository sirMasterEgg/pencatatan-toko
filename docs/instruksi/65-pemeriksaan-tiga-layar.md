# Tugas 65: Pemeriksaan Akhir Tiga Tampilan

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, lalu `00c-aturan-tampilan-tiga-layar.md`
Prasyarat: tugas 01 sampai 64 selesai.

## Tujuan

Menambah tes e2e yang memeriksa ketiga tampilan, memperbarui README proyek, dan memeriksa seluruh hasil tugas 61 sampai 64. Kode aplikasi tidak diubah di tugas ini.

## Yang dibuat

- `tests/e2e/tampilan-tiga-layar.spec.js`

## Yang diubah

- `README.md` di akar proyek

## Langkah

### 1. Tes e2e tiga ukuran layar

Buat `tests/e2e/tampilan-tiga-layar.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

// Tugas 65: tiga tampilan. HP (375px) memakai menu bawah, tablet (1024px) rail kiri, laptop (1440px) sidebar kiri.
// Semua halaman tanpa gulir mendatar dan tanpa galat konsol, dan tombol simpan form transaksi selalu terlihat.
const screens = [
    { name: 'HP', width: 375, height: 800 },
    { name: 'tablet', width: 1024, height: 768 },
    { name: 'laptop', width: 1440, height: 900 },
];

// Lebar isi halaman dibandingkan dengan lebar layar yang benar-benar terlihat (visualViewport).
// innerWidth tidak dipakai: di emulasi HP nilainya ikut melebar jika isi halaman melebar.
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth > Math.ceil(window.visualViewport.width));

for (const screen of screens) {
    test(`tampilan ${screen.name} rapi di semua halaman`, async ({ page }) => {
        await page.setViewportSize({ width: screen.width, height: screen.height });
        const errors = [];
        page.on('pageerror', (e) => errors.push(e.message));
        page.on('console', (m) => m.type() === 'error' && errors.push(`${page.url()} ${m.text()}`));

        const suffix = `${screen.name}${Date.now()}`;

        await page.goto('/products/create');
        await page.getByLabel('Nama').fill(`Barang Layar ${suffix}`);
        await page.getByLabel('Satuan').selectOption('pcs');
        await page.getByLabel('Harga jual').fill('7000');
        await page.getByRole('button', { name: 'Simpan', exact: true }).click();
        await page.waitForURL(/\/products$/);
        await page.goto(`/products?q=${encodeURIComponent(`Barang Layar ${suffix}`)}`);
        await page.getByRole('link', { name: new RegExp(`BARANG LAYAR ${suffix}`, 'i') }).first().click();
        await page.waitForURL(/\/products\/\d+$/);
        const productUrl = new URL(page.url()).pathname;

        await page.goto('/customers/create');
        await page.getByLabel('Nama').fill(`Pelanggan Layar ${suffix}`);
        await page.getByRole('button', { name: 'Simpan', exact: true }).click();
        await page.waitForURL(/\/customers$/);
        await page.goto(`/customers?q=${encodeURIComponent(suffix)}`);
        await page.getByRole('link', { name: new RegExp(`PELANGGAN LAYAR ${suffix}`, 'i') }).first().click();
        await page.waitForURL(/\/customers\/\d+$/);
        const customerUrl = new URL(page.url()).pathname;

        // Form transaksi: tombol simpan terlihat tanpa menggulir, di semua ukuran.
        await page.goto('/transactions/create');
        await expect(page.getByRole('button', { name: 'Simpan transaksi' })).toBeInViewport();
        await page.getByPlaceholder('Ketik nama barang').fill(`Barang Layar ${suffix}`);
        await page.getByRole('button', { name: new RegExp(`Barang Layar ${suffix}`, 'i') }).first().click();
        await expect(page.locator('[data-form-total]')).toHaveText('Rp7.000');
        await expect(page.getByRole('button', { name: 'Simpan transaksi' })).toBeInViewport();
        await page.getByRole('button', { name: 'Simpan transaksi' }).click();
        await page.waitForURL(/\/transactions\/\d+$/);
        const transactionUrl = new URL(page.url()).pathname;

        for (const url of [
            '/',
            '/reports/daily',
            '/products',
            '/products/create',
            productUrl,
            `${productUrl}/edit`,
            '/products/bulk-price',
            '/customers',
            '/customers/create',
            customerUrl,
            `${customerUrl}/edit`,
            '/transactions',
            '/transactions/create',
            '/transactions/bulk',
            transactionUrl,
            '/offline',
        ]) {
            await page.goto(url);
            await expect(page.locator('h1').first()).toBeVisible();
            expect(await overflow(page), `gulir mendatar di ${url} (${screen.name})`).toBe(false);
        }

        // Navigasi yang tampil berbeda per ukuran layar.
        await page.goto('/');
        const bottom = page.getByRole('navigation', { name: 'Menu bawah' });
        const side = page.getByRole('navigation', { name: 'Menu samping' });
        if (screen.name === 'HP') {
            await expect(bottom).toBeVisible();
            await expect(side).toHaveCount(0);
            await expect(page.locator('.navbar-brand')).toBeVisible();
        } else {
            await expect(bottom).toBeHidden();
            await expect(side).toBeVisible();
            await expect(page.locator('.navbar-brand')).toBeHidden();
            await side.getByRole('link', { name: 'Barang', exact: true }).click();
            await expect(page).toHaveURL(/\/products$/);
            await expect(side.getByRole('link', { name: 'Barang', exact: true })).toHaveAttribute('aria-current', 'page');
        }
        if (screen.name === 'laptop') {
            // Sidebar laptop punya submenu dan tombol Transaksi baru.
            await expect(page.getByRole('link', { name: 'Ubah harga massal' }).first()).toBeVisible();
            await expect(page.getByRole('link', { name: 'Transaksi baru', exact: true }).first()).toBeVisible();
        }

        // Halaman login (tamu).
        await page.context().clearCookies();
        await page.goto('/login');
        expect(await overflow(page), `gulir mendatar di /login (${screen.name})`).toBe(false);

        expect(errors).toEqual([]);
    });
}
```

Tes ini berisi 3 tes (satu per ukuran layar). Untuk setiap ukuran ia memeriksa:

- Tombol "Simpan transaksi" terlihat tanpa menggulir, sebelum dan sesudah barang ditambah.
- 16 halaman (termasuk login, input transaksi terlewat, dan mode offline) tanpa gulir mendatar.
- HP: menu bawah dan `.navbar-brand` tampil, menu samping tidak. Tablet dan laptop: menu samping tampil dan menandai menu aktif dengan `aria-current="page"`, menu bawah dan `.navbar-brand` tidak.
- Laptop: submenu "Ubah harga massal" dan tombol "Transaksi baru" di sidebar tampil.
- Tidak ada galat di konsol.

### 2. README proyek

Di `README.md`, cari:

```
Tes e2e berjalan dengan satu worker dan emulasi layar HP, karena semua tes berbagi satu sesi login.
```

Ganti dengan:

```
Tes e2e berjalan dengan satu worker dan emulasi layar HP, karena semua tes berbagi satu sesi login. Tes `tampilan-tiga-layar.spec.js` mengubah ukuran layar ke HP (375px), tablet (1024px), dan laptop (1440px).
```

Di `README.md`, cari:

```
- **Beberapa perangkat**: data disinkronkan antara HP dan laptop. Jika data yang sama diubah di dua perangkat saat offline, yang pertama sinkron yang dipakai, dan perubahan lainnya masuk daftar "Perlu ditinjau"
```

Ganti dengan:

```
- **Beberapa perangkat**: data disinkronkan antara HP dan laptop. Jika data yang sama diubah di dua perangkat saat offline, yang pertama sinkron yang dipakai, dan perubahan lainnya masuk daftar "Perlu ditinjau"
- **Tiga tampilan**: HP memakai menu bawah dengan tombol "Catat" di tengah. Tablet memakai rail ikon di kiri, dengan form transaksi dua kolom yang total dan tombol simpannya selalu terlihat (untuk kasir). Laptop memakai sidebar dengan submenu, daftar berbentuk tabel, dan filter barang di kolom kiri (untuk merapikan barang, harga, dan laporan)
```

Di `README.md`, cari:

```
- Tampilan dirancang untuk layar HP lebih dulu (lebar 375px)
```

Ganti dengan:

```
- Tampilan dirancang untuk layar HP lebih dulu (lebar 375px), lalu disusun ulang untuk tablet (768px ke atas) dan laptop (1280px ke atas)
```

Di `README.md`, cari:

```
Aturan lengkap dan kamus istilah ada di `docs/instruksi/00-aturan-umum.md`, `docs/instruksi/00b-aturan-react-offline.md`, dan `docs/instruksi/CLAUDE.md`.
```

Ganti dengan:

```
Aturan lengkap dan kamus istilah ada di `docs/instruksi/00-aturan-umum.md`, `docs/instruksi/00b-aturan-react-offline.md`, `docs/instruksi/00c-aturan-tampilan-tiga-layar.md`, dan `docs/instruksi/CLAUDE.md`.
```

### 3. Pemeriksaan otomatis

Jalankan berurutan:

```bash
npm run typecheck
npm run test:unit
npm run build
php artisan test
npm run test:e2e
```

### 4. Pemeriksaan kode

Setiap perintah berikut **tidak boleh menghasilkan apa-apa**:

```bash
# Tidak ada breakpoint selain md: dan xl: (kecuali tabel input transaksi terlewat).
grep -rnoE "[\"' ](sm|lg|2xl):[a-z-]+" resources/js --include=*.tsx | grep -v bulk-transactions-form

# Tampilan diatur dengan CSS, bukan JavaScript.
grep -rn "matchMedia\|innerWidth" resources/js
```

Perintah berikut harus menghasilkan **tepat satu** baris masing-masing:

```bash
grep -rn 'className="navbar-brand' resources/js --include=*.tsx
grep -rn 'id="mainNav"' resources/js --include=*.tsx
grep -rn "<SyncStatus />" resources/js/layouts
```

### 5. Pemeriksaan manual

Jika bisa, periksa di perangkat sungguhan atau dengan mode perangkat di alat pengembang browser. Tulis setiap butir di laporan: terpenuhi, gagal (beserta keterangannya), atau "tidak diperiksa".

1. HP (375px): menu bawah tampil di semua halaman setelah masuk, tombol "Catat" membuka transaksi baru, "Lainnya" membuka lembar menu dan tertutup saat memilih menu atau mengetuk di luar lembar.
2. HP: di form transaksi, panel total dan tombol simpan tidak tertutup menu bawah.
3. Tablet tegak (768px) dan mendatar (1024px): rail di kiri, form transaksi dua kolom, kolom kanan tetap terlihat saat daftar barang panjang.
4. Laptop (1440px): sidebar dengan submenu, daftar barang berbentuk tabel dengan filter di kiri, aksi massal masih berfungsi.
5. Mode offline (`/offline`) di ketiga ukuran: navbar terbaca jelas (teks gelap di atas latar terang mulai tablet).
6. Halaman login di tablet dan laptop berada di tengah layar.

## Kriteria selesai

- [ ] `npm run typecheck` berhasil.
- [ ] `npm run test:unit` lulus: 73 tes.
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua: 350 tes.
- [ ] `npm run test:e2e` lulus semua: 74 tes (bertambah 3).
- [ ] Perintah di langkah 4 memberi hasil seperti yang diminta.
- [ ] Hasil pemeriksaan manual ditulis di laporan, apa adanya.
- [ ] `README.md` proyek sudah diperbarui.

Pada laporan selesai, tambahkan bagian `Pemeriksaan manual` berisi setiap butir langkah 5.

## Jangan lakukan

- Jangan mengubah kode aplikasi di tugas ini. Jika tes baru gagal, laporkan galatnya lengkap dan berhenti.
- Jangan menghapus atau melemahkan tes.
