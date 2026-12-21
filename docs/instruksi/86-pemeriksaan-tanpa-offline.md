# Tugas 86: Pemeriksaan Akhir Tanpa Mode Offline

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, lalu `00f-aturan-tanpa-offline.md`
Prasyarat: tugas 01 sampai 85 selesai.

## Tujuan

Penutup rangkaian tugas 81 sampai 85: README proyek diperbarui, semua pemeriksaan dijalankan sekali lagi, dan pemilik mencoba di perangkat sungguhan.

### Tes lama yang diubah atau dihapus

Tidak ada.

## Yang diubah

- `README.md`

## Langkah

### 1. README proyek

`README.md`:

Ganti (1 dari 11):

```markdown
Status: **tahap 1, migrasi ke React, offline-first, dan empat tampilan selesai** (Tugas 01 sampai 75 di `docs/instruksi/`).
```

menjadi:

```markdown
Status: **tahap 1, migrasi ke React, empat tampilan, dan ubah harga massal lanjutan selesai**. Mode offline dari tugas 51 sampai 58 sudah dihapus (Tugas 01 sampai 86 di `docs/instruksi/`).
```

Ganti (2 dari 11):

```markdown
- PWA (bisa dipasang di HP) dengan service worker dari `vite-plugin-pwa`
- Database lokal di browser (IndexedDB lewat Dexie) untuk bekerja offline, disinkronkan lewat `/sync/pull` dan `/sync/push`
```

menjadi:

```markdown
- Bisa dipasang di layar utama HP (manifest dan ikon), tanpa service worker dan tanpa mode offline
```

Ganti (3 dari 11):

````markdown
```

Seeder membuat satu akun pemilik dari `OWNER_NAME`, `OWNER_EMAIL`, dan `OWNER_PASSWORD`. Tidak ada pendaftaran pengguna.
````

menjadi:

````markdown
```

Centang "Ingat saya" saat masuk. Tanpa itu, sesi berakhir setelah 2 jam tidak dipakai, dan form yang dibiarkan terbuka lebih lama dari itu tidak bisa disimpan (halaman login terbuka dan isiannya hilang).

Seeder membuat satu akun pemilik dari `OWNER_NAME`, `OWNER_EMAIL`, dan `OWNER_PASSWORD`. Tidak ada pendaftaran pengguna.
````

Ganti (4 dari 11):

```markdown
npm run test:unit             # Vitest lewat vp test: tes TypeScript (database lokal, sinkron, form)
```

menjadi:

```markdown
npm run test:unit             # Vitest lewat vp test: tes TypeScript (form, pencarian, harga)
```

Ganti (5 dari 11):

```markdown
- **Draf input transaksi terlewat**: isian tabel input transaksi terlewat bisa disimpan sebagai draf ("Simpan draf") dan otomatis dimuat lagi saat halaman dibuka. Hanya ada satu draf. Draf terhapus setelah semua nota tersimpan, atau lewat "Buang draf"
- **Baris barang otomatis**: di form transaksi dan input transaksi terlewat tidak ada tombol "+ Tambah barang". Begitu barang diketik, baris kosong baru muncul sendiri di bawahnya. Baris kosong paling bawah diabaikan saat simpan
- **Transaksi baru**: form untuk mencari barang, membuat barang baru beserta harganya, memilih atau membuat pelanggan, lalu menyimpan semuanya sekaligus. Form menyimpan ke HP dulu lalu mengirimnya ke server, jadi tetap bisa dipakai tanpa internet. Barang dari form berstatus "Perlu dirapikan"
```

menjadi:

```markdown
- **Draf input transaksi terlewat**: isian tabel input transaksi terlewat bisa disimpan sebagai draf ("Simpan draf") dan otomatis dimuat lagi saat halaman dibuka, juga dari perangkat lain. Hanya ada satu draf. Draf terhapus setelah semua nota tersimpan, atau lewat "Buang draf"
- **Baris barang otomatis**: di form transaksi dan input transaksi terlewat tidak ada tombol "+ Tambah barang". Begitu barang diketik, baris kosong baru muncul sendiri di bawahnya. Baris kosong paling bawah diabaikan saat simpan
- **Transaksi baru**: form untuk mencari barang, membuat barang baru beserta harganya, memilih atau membuat pelanggan, lalu menyimpan semuanya sekaligus. Form menyimpan langsung ke server. Jika internet putus, isian tetap di layar dan bisa dikirim lagi tanpa membuat transaksi ganda. Barang dari form berstatus "Perlu dirapikan"
```

Ganti (6 dari 11):

```markdown
- **PWA dan mode offline**: aplikasi bisa dipasang di layar utama HP. Tanpa internet, "mode offline" tetap bisa mencatat transaksi, input transaksi terlewat, barang, pelanggan, dan harga. Semua tersimpan di HP dan dikirim otomatis saat online. Status sinkron tampil di navbar
- **Beberapa perangkat**: data disinkronkan antara HP dan laptop. Jika data yang sama diubah di dua perangkat saat offline, yang pertama sinkron yang dipakai, dan perubahan lainnya masuk daftar "Perlu ditinjau"
```

menjadi:

```markdown
- **Layar utama HP**: aplikasi bisa dipasang di layar utama HP seperti aplikasi biasa. Aplikasi butuh internet; saat internet putus, pita peringatan tampil di atas layar
- **Beberapa perangkat**: HP dan laptop memakai data yang sama di server. Jika transaksi yang sama diubah di dua perangkat, yang disimpan lebih dulu yang berlaku, dan perangkat kedua diminta memuat ulang halaman
```

Ganti (7 dari 11):

```markdown
- API JSON selain dua rute sinkronisasi
- Ubah status bayar, batal, arsip, laporan, ubah harga massal, dan aksi massal barang saat offline
```

menjadi:

```markdown
- API JSON
- Mode offline (pernah ada, dihapus di tugas 82 sampai 85)
```

Ganti (8 dari 11):

```markdown
app/Http/Controllers/  satu controller per bagian, ditambah SyncController (sinkronisasi)
app/Models/            Product, ProductPrice, Tag, Customer, CustomerPrice, Transaction, TransactionItem, User, Sync*
app/Services/          ProductService, CustomerService, TransactionService, DailyReportService, SyncService, dan lainnya
```

menjadi:

```markdown
app/Http/Controllers/  satu controller per bagian
app/Models/            Product, ProductPrice, Tag, Customer, CustomerPrice, Transaction, TransactionItem, BulkPriceChange, User
app/Services/          ProductService, CustomerService, TransactionService, DailyReportService, FormCatalogService, dan lainnya
```

Ganti (9 dari 11):

```markdown
resources/js/lib/      database lokal, sinkron, form transaksi, pencarian
resources/offline.html cangkang halaman offline untuk service worker
public/manifest.webmanifest, public/icons/   PWA
```

menjadi:

```markdown
resources/js/lib/      form transaksi, input transaksi terlewat, pencarian, harga
public/manifest.webmanifest, public/icons/   ikon aplikasi di layar utama HP
```

Ganti (10 dari 11):

```markdown
| Transaksi | `GET /transactions`, `GET /transactions/create`, `GET /transactions/bulk`, `GET /transactions/{id}`, `GET /transactions/{id}/edit`, `DELETE /transactions/{id}` (hanya draf), `POST /transactions/{id}/cancel`, `POST /transactions/{id}/archive`, `POST /transactions/{id}/unarchive`, `POST /transactions/{id}/payment-status` |
| Laporan | `GET /reports/daily` |
| Offline dan sinkron | `GET /offline`, `GET /sync/pull`, `POST /sync/push` |
```

menjadi:

```markdown
| Transaksi | `GET /transactions`, `GET /transactions/create`, `POST /transactions`, `GET /transactions/bulk`, `POST /transactions/bulk`, `PUT /transactions/bulk/draft`, `DELETE /transactions/bulk/draft`, `GET /transactions/{id}`, `GET /transactions/{id}/edit`, `PUT /transactions/{id}`, `DELETE /transactions/{id}` (hanya draf), `POST /transactions/{id}/cancel`, `POST /transactions/{id}/archive`, `POST /transactions/{id}/unarchive`, `POST /transactions/{id}/payment-status` |
| Laporan | `GET /reports/daily` |
```

Ganti (11 dari 11):

```markdown
Aturan lengkap dan kamus istilah ada di `docs/instruksi/00-aturan-umum.md`, `docs/instruksi/00b-aturan-react-offline.md`, `docs/instruksi/00c-aturan-tampilan-tiga-layar.md`, `docs/instruksi/00d-aturan-empat-tampilan.md`, dan `docs/instruksi/CLAUDE.md`.
```

menjadi:

```markdown
Aturan lengkap dan kamus istilah ada di `docs/instruksi/00-aturan-umum.md`, `docs/instruksi/00b-aturan-react-offline.md`, `docs/instruksi/00c-aturan-tampilan-tiga-layar.md`, `docs/instruksi/00d-aturan-empat-tampilan.md`, `docs/instruksi/00e-aturan-harga-massal-lanjutan.md`, `docs/instruksi/00f-aturan-tanpa-offline.md`, dan `docs/instruksi/CLAUDE.md`.
```

### 2. Pemeriksaan otomatis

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
grep -rniE "dexie|vite-plugin-pwa|fake-indexeddb" package.json vite.config.ts resources   # hanya komentar di remove-offline-data.ts
grep -rn "serviceWorker" resources                                                        # hanya remove-offline-data.ts
grep -rnE "sync_(aliases|operations|deletions)" app                                       # kosong
php artisan route:list --path=sync                                                        # tidak ada rute
php artisan route:list --path=offline                                                     # tidak ada rute
```

### 3. Pemeriksaan kode

- [ ] `Transaction` hanya dibuat dan diubah lewat `TransactionService`.
- [ ] Tidak ada `fetch(` atau `axios` di `resources/js`.
- [ ] Tidak ada `localStorage`, `sessionStorage`, atau `indexedDB` di `resources/js` selain di `lib/remove-offline-data.ts`.
- [ ] `public/sw.js` dan `public/workbox-*.js` tidak ada setelah `npm run build`.

### 4. Pemeriksaan manual (untuk pemilik, laporkan apa adanya)

Model tidak bisa memeriksa ini. Tulis "tidak diperiksa" di laporan.

| Perangkat | Yang dicek |
|---|---|
| HP yang pernah memakai mode offline | Buka aplikasi sekali saat online, tutup, lalu buka lagi. Menu "Mode offline" dan status sinkron sudah tidak ada |
| HP, mode pesawat | Isi form transaksi, nyalakan mode pesawat, tekan "Simpan transaksi". Pita "Tidak ada internet" tampil dan isian tetap ada. Matikan mode pesawat, tekan lagi: transaksi tersimpan satu kali |
| HP | "Tambahkan ke Layar Utama" masih berfungsi, dan ikonnya benar |
| HP dan laptop | Simpan draf input transaksi terlewat di HP, buka di laptop: isinya sama |
| Laptop | Tidak ada bilah kosong di atas halaman Beranda, Transaksi, Barang, Pelanggan, dan Laporan |

## Kriteria selesai

- [ ] Hasil semua perintah di langkah 2 sesuai keterangannya.
- [ ] Semua butir pemeriksaan kode terpenuhi.
- [ ] `README.md` proyek tidak lagi menyebut mode offline sebagai fitur.
- [ ] `composer lint:check` dan `composer types:check` lulus.
- [ ] `npm run check` tanpa galat (12 peringatan, semuanya peringatan lama).
- [ ] `npm run typecheck` lulus.
- [ ] `npm run test:unit` lulus (82 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus (393 tes).
- [ ] `npm run test:e2e` lulus (100 tes termasuk `setup`).

## Jangan lakukan

- Jangan memperbaiki hal lain di tugas ini. Jika pemeriksaan menemukan masalah, laporkan.
- Jangan menghapus file tugas lama.
