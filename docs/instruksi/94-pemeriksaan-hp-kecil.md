# Tugas 94: Pemeriksaan Akhir Tema dan HP Kecil

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, `00f-aturan-tanpa-offline.md`, lalu `00g-aturan-tema-dan-hp-kecil.md`.
Prasyarat: tugas 01 sampai 93 selesai.

## Tujuan

Penutup rangkaian tugas 87 sampai 93: tes tiga tampilan ditambah ukuran HP kecil (320 x 568) untuk semua halaman, README proyek diperbarui, semua pemeriksaan dijalankan sekali lagi, dan pemilik mencoba di HP sungguhan.

### Tes lama yang diubah atau dihapus

| Tes | Perubahan | Alasan |
|---|---|---|
| `tampilan-tiga-layar.spec.js` | Ukuran "HP kecil" 320 x 568 ditambahkan ke daftar ukuran (satu tes baru dari perulangan yang sama). Pemeriksaan navigasi HP memakai `screen.width < 768`, bukan nama ukuran | Semua halaman, termasuk form dan halaman tamu, diperiksa di 320px |

## Yang diubah

- `tests/e2e/tampilan-tiga-layar.spec.js`
- `README.md`

## Langkah

### 1. Tes tiga tampilan

`tests/e2e/tampilan-tiga-layar.spec.js`:

Ganti (1 dari 2):

```js
// Semua halaman tanpa gulir mendatar dan tanpa galat konsol, dan tombol simpan form transaksi selalu terlihat.
const screens = [
    { name: 'HP', width: 375, height: 800 },
    { name: 'tablet', width: 1024, height: 768 },
```

menjadi:

```js
// Semua halaman tanpa gulir mendatar dan tanpa galat konsol, dan tombol simpan form transaksi selalu terlihat.
const screens = [
    { name: 'HP kecil', width: 320, height: 568 },
    { name: 'HP', width: 375, height: 800 },
    { name: 'tablet', width: 1024, height: 768 },
```

Ganti (2 dari 2):

```js
        const bottom = page.getByRole('navigation', { name: 'Menu bawah' });
        const side = page.getByRole('navigation', { name: 'Menu samping' });
        if (screen.name === 'HP') {
            await expect(bottom).toBeVisible();
            await expect(side).toHaveCount(0);
```

menjadi:

```js
        const bottom = page.getByRole('navigation', { name: 'Menu bawah' });
        const side = page.getByRole('navigation', { name: 'Menu samping' });
        if (screen.width < 768) {
            await expect(bottom).toBeVisible();
            await expect(side).toHaveCount(0);
```

### 2. README proyek

`README.md`:

Ganti (1 dari 4):

```markdown
Aplikasi pencatatan penjualan untuk satu toko kecil, dipakai pemilik lewat HP. Prinsipnya transaction-first: pemilik langsung mencatat transaksi, dan barang serta harga yang belum ada dibuat di layar transaksi yang sama.

Status: **tahap 1, migrasi ke React, empat tampilan, dan ubah harga massal lanjutan selesai**. Mode offline dari tugas 51 sampai 58 sudah dihapus (Tugas 01 sampai 86 di `docs/instruksi/`).

## Tech stack

- PHP 8.3 atau lebih baru, Laravel 13
- Inertia 3 + React 19 + TypeScript, Tailwind CSS v4 dan komponen shadcn/ui (lewat npm dan Vite, tanpa CDN)
- Bisa dipasang di layar utama HP (manifest dan ikon), tanpa service worker dan tanpa mode offline
- SQLite di server (bisa diganti MySQL lewat `.env`)
```

menjadi:

```markdown
Aplikasi pencatatan penjualan untuk satu toko kecil, dipakai pemilik lewat HP. Prinsipnya transaction-first: pemilik langsung mencatat transaksi, dan barang serta harga yang belum ada dibuat di layar transaksi yang sama.

Status: **tahap 1, migrasi ke React, ubah harga massal lanjutan, dan tema Modern Minimal untuk HP kecil selesai**. Mode offline dari tugas 51 sampai 58 sudah dihapus (Tugas 01 sampai 94 di `docs/instruksi/`).

## Tech stack

- PHP 8.3 atau lebih baru, Laravel 13
- Inertia 3 + React 19 + TypeScript, Tailwind CSS v4 dan komponen shadcn/ui (lewat npm dan Vite, tanpa CDN)
- Tema "Modern Minimal" (`docs/instruksi/DESIGN.md`): biru `#3b82f6` di atas putih, huruf Inter dari `@fontsource-variable/inter`, daftar hasil cari dengan Command (`cmdk`)
- Bisa dipasang di layar utama HP (manifest dan ikon), tanpa service worker dan tanpa mode offline
- SQLite di server (bisa diganti MySQL lewat `.env`)
```

Ganti (2 dari 4):

````markdown
```

Tes e2e berjalan dengan satu worker dan emulasi layar HP, karena semua tes berbagi satu sesi login. Tes `tampilan-tiga-layar.spec.js` mengubah ukuran layar ke HP (375px), tablet (1024px), dan laptop (1440px). Tes `empat-tampilan.spec.js` juga meniru iPhone (lewat user agent) dan laptop desktop. Jika Chromium sudah terpasang di tempat lain, atur `PLAYWRIGHT_CHROMIUM_PATH` ke berkas peramban itu.

## Fitur tahap 1
````

menjadi:

````markdown
```

Tes e2e berjalan dengan satu worker dan emulasi layar HP, karena semua tes berbagi satu sesi login. Tes `tampilan-tiga-layar.spec.js` mengubah ukuran layar ke HP kecil (320px), HP (375px), tablet (1024px), dan laptop (1440px). Tes `hp-kecil.spec.js` memeriksa tema dan tampilan di layar 320 x 568. Tes `empat-tampilan.spec.js` juga meniru iPhone (lewat user agent) dan laptop desktop. Jika Chromium sudah terpasang di tempat lain, atur `PLAYWRIGHT_CHROMIUM_PATH` ke berkas peramban itu.

## Fitur tahap 1
````

Ganti (3 dari 4):

```markdown
- **Batas angka**: jumlah paling banyak 999.999 dan harga paling banyak Rp999.999.999, agar barcode yang terketik di kolom Jumlah langsung ditolak
- **Tiga tampilan**: HP memakai menu bawah dengan tombol "Catat" di tengah. Tablet memakai rail ikon di kiri, dengan form transaksi dua kolom yang total dan tombol simpannya selalu terlihat (untuk kasir). Laptop memakai sidebar dengan submenu, daftar berbentuk tabel, dan filter barang di kolom kiri (untuk merapikan barang, harga, dan laporan)
- **Empat tampilan** (tugas 72 sampai 75): warna utama biru, navbar dan rail terang. HP Android mengikuti Material 3 (tombol berbentuk pil, menu aktif berlatar pil biru muda, tombol Catat melayang). HP iPhone mengikuti panduan iOS (judul halaman besar 34px, latar abu iOS, kartu tanpa garis, menu aktif biru, lembar "Lainnya" bergaya action sheet dengan tombol Batal). Di HP, form transaksi dan input transaksi terlewat tampil layar penuh tanpa menu bawah

## Belum ada
```

menjadi:

```markdown
- **Batas angka**: jumlah paling banyak 999.999 dan harga paling banyak Rp999.999.999, agar barcode yang terketik di kolom Jumlah langsung ditolak
- **Tiga tampilan**: HP memakai menu bawah dengan tombol "Catat" di tengah. Tablet memakai rail ikon di kiri, dengan form transaksi dua kolom yang total dan tombol simpannya selalu terlihat (untuk kasir). Laptop memakai sidebar dengan submenu, daftar berbentuk tabel, dan filter barang di kolom kiri (untuk merapikan barang, harga, dan laporan)
- **Tema Modern Minimal** (tugas 87 sampai 94): satu gaya untuk Android, iPhone, tablet, dan laptop: biru `#3b82f6` di atas putih, huruf Inter, sudut tipis 6px, kartu bergaris. Lembar "Lainnya" memakai Sheet, konfirmasi memakai dialog (bukan jendela bawaan browser), riwayat harga memakai tabel yang menjadi kartu berlabel di HP, dan hasil cari barang/pelanggan memakai Command. Semua halaman rapi di HP kecil (320px): nama panjang turun baris, angka tidak terpotong, dan panel simpan form transaksi ringkas. Tombol Catat tetap melayang di Android dan ada di navbar iPhone. Di HP, form transaksi dan input transaksi terlewat tampil layar penuh tanpa menu bawah

## Belum ada
```

Ganti (4 dari 4):

```markdown
- Tampilan dirancang untuk layar HP lebih dulu (lebar 375px), lalu disusun ulang untuk tablet (768px ke atas) dan laptop (1280px ke atas)

Aturan lengkap dan kamus istilah ada di `docs/instruksi/00-aturan-umum.md`, `docs/instruksi/00b-aturan-react-offline.md`, `docs/instruksi/00c-aturan-tampilan-tiga-layar.md`, `docs/instruksi/00d-aturan-empat-tampilan.md`, `docs/instruksi/00e-aturan-harga-massal-lanjutan.md`, `docs/instruksi/00f-aturan-tanpa-offline.md`, dan `docs/instruksi/CLAUDE.md`.

## Catatan
```

menjadi:

```markdown
- Tampilan dirancang untuk layar HP lebih dulu (lebar 375px), lalu disusun ulang untuk tablet (768px ke atas) dan laptop (1280px ke atas)

Aturan lengkap dan kamus istilah ada di `docs/instruksi/00-aturan-umum.md`, `docs/instruksi/00b-aturan-react-offline.md`, `docs/instruksi/00c-aturan-tampilan-tiga-layar.md`, `docs/instruksi/00d-aturan-empat-tampilan.md`, `docs/instruksi/00e-aturan-harga-massal-lanjutan.md`, `docs/instruksi/00f-aturan-tanpa-offline.md`, `docs/instruksi/00g-aturan-tema-dan-hp-kecil.md`, dan `docs/instruksi/CLAUDE.md`.

## Catatan
```

### 3. Pemeriksaan otomatis

```bash
composer lint:check
composer types:check
npm run check
npm run typecheck
npm run test:unit
npm run build
php artisan test
npm run test:e2e
```

Lalu jalankan perintah ini dan bandingkan hasilnya:

```bash
grep -rn "window.confirm\|window.alert" resources/js | grep -v "//"   # kosong (komentar boleh)
grep -rn --exclude-dir=build "android:\|f2f2f7\|eef2f9\|f9f9f9\|f8fafc" resources public   # kosong
grep -rn "<table" resources/js/pages                                  # kosong
grep -rnE "(sm|lg|2xl):[a-z[]" resources/js --include=*.tsx | grep -v bulk-transactions-form   # kosong
grep -rn "shouldFilter={false}" resources/js | grep -v components/ui | wc -l   # 4
```

### 4. Pemeriksaan kode

- [ ] Komponen shadcn baru hanya `sheet.tsx`, `separator.tsx`, `alert-dialog.tsx`, `table.tsx`, `command.tsx` di `resources/js/components/ui/`.
- [ ] Tidak ada warna heks di `resources/js` (`grep -rn "#[0-9a-fA-F]\{6\}" resources/js` hanya menemukan `progress: { color: '#3b82f6' }` di `app.tsx`).
- [ ] `package.json` hanya bertambah `@fontsource-variable/inter` dan `cmdk` dibanding tugas 86.

### 5. Pemeriksaan manual (untuk pemilik, laporkan apa adanya)

Model tidak bisa memeriksa ini. Tulis "tidak diperiksa" di laporan.

| Perangkat | Yang dicek |
|---|---|
| HP kecil pemilik | Catat transaksi dengan beberapa barang bernama panjang: tidak ada yang bertumpuk atau terpotong, panel bawah satu baris, tombol simpan selalu terlihat |
| HP kecil, huruf sistem diperbesar | Setelan ukuran huruf HP dinaikkan satu tingkat: form transaksi dan detail transaksi masih bisa dipakai tanpa gulir ke samping |
| HP | Menu "Lainnya" terbuka dari bawah, tombol Batal dan ketukan di luar lembar menutupnya |
| HP | "Hapus draf" dan "Buang draf" menampilkan dialog bertema, bukan jendela bawaan browser |
| iPhone | Tombol `+` di navbar, tampilan lain sama dengan Android |
| Laptop | Tabel riwayat harga dan laporan tetap berbentuk tabel |

## Kriteria selesai

- [ ] Hasil semua perintah di langkah 3 sesuai keterangannya.
- [ ] Semua butir pemeriksaan kode terpenuhi.
- [ ] `composer lint:check` dan `composer types:check` lulus.
- [ ] `npm run check` tanpa galat, peringatan tidak lebih dari 12.
- [ ] `npm run typecheck` lulus.
- [ ] `npm run test:unit` lulus (82 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus (393 tes).
- [ ] `npm run test:e2e` lulus (106 tes termasuk `setup`).

## Jangan lakukan

- Jangan memperbaiki hal lain di tugas ini. Jika pemeriksaan menemukan masalah, laporkan.
- Jangan menghapus file tugas lama.
