# Aturan Tambahan: Migrasi ke Inertia + React dan Offline-First (Tugas 43 sampai 60)

> **Tugas 61 dan sesudahnya:** setelah file ini, baca juga `00c-aturan-tampilan-tiga-layar.md`. File itu menambah aturan tampilan untuk HP, tablet, dan laptop, dan mengganti lebar isi `max-w-5xl` serta navbar dari tugas 44. Jika bertentangan, `00c` yang berlaku.
>
> **Tugas 81 dan sesudahnya:** fitur offline (PWA, database lokal, sinkronisasi) dihapus. Setelah file ini, baca juga `00f-aturan-tanpa-offline.md`. Bagian 3 file itu menyebut aturan mana di sini yang tidak berlaku lagi. Jika bertentangan, `00f` yang berlaku.

Baca file ini setelah `00-aturan-umum.md`, setiap kali mengerjakan tugas 43 atau sesudahnya. Jika file ini bertentangan dengan `00-aturan-umum.md`, **file ini yang berlaku** untuk tugas 43 dan sesudahnya. Untuk hal yang tidak disebut di sini, `00-aturan-umum.md` tetap berlaku, termasuk semua aturan bisnis inti (bagian 8) dan kamus istilah (bagian 7).

## 1. Gambaran besar

Aplikasi dipindah dari Blade + Livewire + Bootstrap ke Inertia + React + TypeScript + Tailwind (shadcn/ui), lalu dibuat bisa dipakai tanpa internet (PWA dan database lokal di browser).

| Tahap | Tugas | Isi |
|---|---|---|
| Migrasi halaman | 43 sampai 50 | Halaman dipindah satu per satu. Selama itu halaman Blade dan React hidup berdampingan |
| Offline-first | 51 sampai 58 | Sinkronisasi server (51), PWA (52), database lokal Dexie dan mesin sinkron (53), cari dan harga di perangkat (54), form transaksi offline (55), input transaksi terlewat offline (56), mode offline untuk barang dan pelanggan (57), daftar "Perlu ditinjau" (58) |
| Penutup | 59 dan 60 | Copot Livewire, Bootstrap, dan Blade lama (59). Pemeriksaan akhir (60) |

Urutan tugas wajib diikuti. Setiap tugas meninggalkan aplikasi dalam keadaan bisa dipakai dan semua tes lulus.

## 2. Keputusan yang sudah diambil

| Topik | Keputusan |
|---|---|
| Cara migrasi | Bertahap per halaman. Halaman yang belum dipindah tetap Blade dan tetap berfungsi |
| Bahasa frontend | TypeScript (`.ts`, `.tsx`), mode `strict` |
| Tampilan | Tailwind CSS v4 dan komponen shadcn/ui yang **ditulis lengkap di file tugas**. CLI shadcn (`npx shadcn`) tidak dipakai |
| Select dan checkbox | Elemen bawaan browser dengan gaya shadcn (`NativeSelect`, `Checkbox` dari tugas 43), bukan Radix |
| Konfirmasi | Tetap `window.confirm()` dengan teks yang sama seperti versi Blade |
| SSR | Tidak dipakai |
| Pemakai | Satu akun pemilik, bisa memakai beberapa perangkat (HP, laptop) |
| Cakupan offline | Catat transaksi (baru, draf, ubah), input transaksi terlewat, tambah/ubah barang, pelanggan, harga, dan harga khusus, lewat "mode offline" di `/offline` (tugas 57). Ubah status bayar, batal, arsip, laporan, ubah harga massal, aksi massal barang, dan hapus pelanggan butuh internet |
| Database lokal | Dexie (IndexedDB), nama database `catatan-toko` |
| Data yang disimpan di perangkat | Semua barang, harga, tag, pelanggan, dan harga khusus. Transaksi 90 hari terakhir ditambah semua yang belum lunas dan semua draf |
| Simpan | Form transaksi, input transaksi terlewat, dan semua form mode offline **selalu** menulis ke database lokal dulu, lalu mengirim operasi lewat `/sync/push`. Form barang dan pelanggan di halaman online (tugas 46, 48) tetap mengirim langsung ke server |
| Nomor transaksi offline | "Nomor menyusul" di perangkat. Nomor final tetap dibuat server saat sinkron |
| Konflik | Data punya nomor versi. Yang pertama sinkron menang. Perubahan yang kalah atau ditolak masuk daftar "Perlu ditinjau" di perangkat itu, tidak dibuang diam-diam |
| Barang atau pelanggan kembar dari dua perangkat | Server memakai data lama (nama + satuan sama, atau nomor HP sama) dan mencatat pasangan uuid (`sync_aliases`) |
| Harga yang diubah offline | Berlaku sejak waktu dicatat di perangkat (`effective_from` dari perangkat) |
| Waktu transaksi | Waktu perangkat saat simpan. Jika jam perangkat maju paling banyak 10 menit, server memakai waktunya sendiri |
| Draf input transaksi terlewat | Disimpan per perangkat di database lokal (tugas 56). Tabel server `bulk_transaction_drafts` hanya dibaca untuk draf lama |
| Hosting | Server/VPS dengan HTTPS (wajib untuk service worker). Di komputer sendiri cukup `http://localhost` atau `http://127.0.0.1` |

## 3. Tech stack tambahan

Selain stack di `00-aturan-umum.md` bagian 4 (Bootstrap dan Livewire dicopot di tugas 59):

| Bagian | Pilihan | Sejak tugas |
|---|---|---|
| Penghubung Laravel-React | `inertiajs/inertia-laravel` ^3.8 dan `@inertiajs/react` ^3.11 | 43 |
| UI | React 19 (`react`, `react-dom`) | 43 |
| Bahasa | TypeScript 7 (`typescript`, `@types/react`, `@types/react-dom`) | 43 |
| Build | `@vitejs/plugin-react` | 43 |
| CSS | `tailwindcss` v4, `@tailwindcss/vite`, `tw-animate-css` | 43 |
| Komponen | `radix-ui`, `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react` | 43 |
| PWA dan service worker | `vite-plugin-pwa` | 52 |
| Database lokal | `dexie` | 53 |
| Tes unit TypeScript | `vitest`, `fake-indexeddb` | 53 |

Selain paket di tabel ini dan di `00-aturan-umum.md` bagian 4, jangan memasang paket lain.

Perintah tambahan:

```bash
npm run typecheck    # pemeriksaan TypeScript (tsc --noEmit), wajib lulus
npm run test:unit    # tes unit TypeScript di tests/js (Vitest, sejak tugas 53)
```

## 4. Masa campuran (tugas 43 sampai 58, berakhir di tugas 59)

- Halaman React dilayani `resources/views/inertia.blade.php` dan memuat `resources/css/tailwind.css` + `resources/js/app.tsx`. Bootstrap tidak dimuat di sana.
- Halaman Blade tetap memakai `layouts/app.blade.php`, `resources/css/app.css`, dan `resources/js/app.js`. Tailwind tidak dimuat di sana.
- Link di halaman React memakai `<Link>` dari `@inertiajs/react`, juga ke halaman yang masih Blade. Middleware `FullReloadForBladePages` (dengan halaman kecil `full-reload`) membuat browser memuat ulang penuh saat tujuannya Blade.
- Link di halaman Blade tetap `<a href>` biasa.
- Livewire `TransactionForm` dipakai sampai tugas 55, `BulkTransactionForm` sampai tugas 56.

Sejak tugas 59: semua halaman React, tidak ada Blade lain selain `inertia.blade.php`, tidak ada Livewire dan Bootstrap.

## 5. Konvensi halaman React

- Halaman ada di `resources/js/pages/<bagian>/<nama>.tsx`, nama file huruf kecil dengan tanda hubung. Contoh: `pages/products/index.tsx`, dipanggil dengan `Inertia::render('products/index', [...])`.
- Setiap halaman memakai `<Head title="..." />` dengan judul yang sama seperti versi Blade, dan membungkus isinya dengan `AppLayout` (setelah masuk) atau `GuestLayout` (login). Halaman `offline` sengaja tanpa `AppLayout`.
- Data dari controller ke React dibentuk di `App\Support\Props`. Jangan mengirim model Eloquent langsung. Tanggal sudah diformat di PHP (`d/m/Y`, `H:i`, atau `d/m/Y H:i`, zona `Asia/Jakarta`). Uang dikirim sebagai bilangan bulat.
- Uang dan jumlah ditampilkan dengan `rupiah()` dan `quantity()` dari `resources/js/lib/format.ts`. Hasilnya sama persis dengan `Format::rupiah()` dan `Format::quantity()`.
- Kolom uang memakai `RupiahInput` (titik ribuan saat diketik). Kolom jumlah memakai `Input` dengan `type="text"`. Jangan `type="number"`.
- Setiap kolom form punya `id` dan `<Label htmlFor>` (lewat komponen `Field`), atau `aria-label`, agar `getByLabel()` di tes e2e menemukannya.
- Form online dikirim dengan `useForm` dari Inertia. Server tetap memvalidasi dan merapikan isian dengan `Parse`. Galat validasi tampil dari `form.errors`.
- Teks di layar tetap bahasa Indonesia dan sama dengan versi Blade, kecuali file tugas menyebut perubahan.
- Daftar di React memakai `key` yang unik (biasanya `id` atau `uuid`).
- Jangan memakai `dangerouslySetInnerHTML`.

## 6. Konvensi offline-first

- Semua data yang disinkronkan dirujuk dengan `uuid`, bukan `id`. Data baru dari perangkat mendapat uuid dari `crypto.randomUUID()`.
- Tulis ke database lokal lalu catat operasinya dengan `enqueue()` dari `lib/sync.ts`, di dalam satu `db.transaction`. Jangan pernah menulis ke tabel lokal tanpa mencatat operasinya, dan jangan memanggil `/sync/push` sendiri.
- Kirim sekarang dengan `syncEngine.syncNow()` (`lib/sync-engine.ts`). Mesin sinkron juga berjalan sendiri: saat halaman dibuka, saat koneksi kembali, dan setiap 60 detik.
- Harga lokal yang belum tersinkron memakai kunci `l:...` (lihat tugas 53, 55, 57). Baris dari server memakai `s:<id>`.
- Aturan yang dipakai di perangkat dan di server harus sama persis: pencarian barang (`lib/search.ts` = `ProductSearchService`), harga berlaku (`lib/local-queries.ts`), nomor HP (`lib/phone.ts`), validasi form (`lib/transaction-form.ts`, `lib/bulk-form.ts`, `lib/catalog-save.ts` = validasi server). Jika salah satu diubah, yang lain wajib ikut diubah di tugas yang sama.
- Server tetap sumber kebenaran: semua operasi divalidasi ulang dan ditulis lewat service yang sudah ada (`SyncService` hanya menerjemahkan uuid).
- Sejak tugas 69: transaksi yang dicatat di perangkat melewati `embedUnsent()` dari `lib/unsent.ts` sebelum `enqueue()`, agar barang dan pelanggan yang belum dikenal server ikut dikirim lengkap.
- Sejak tugas 70: operasi di antrean yang bertanda `sent` tidak boleh diubah. Ubahan berikutnya dicatat `enqueue()` sebagai operasi susulan.
- Skema database lokal: jangan mengubah `db.version(1)`. Perubahan skema memakai `db.version(2)` dan seterusnya.

## 7. Aturan bisnis tambahan

Melanjutkan `00-aturan-umum.md` bagian 8.

28. `products`, `customers`, dan `transactions` punya `uuid` (unik) dan `version` (naik setiap perubahan, termasuk perubahan tag barang lewat `markSyncChanged`). Baris yang dihapus dicatat di `sync_deletions` (tugas 51).
29. Operasi dari perangkat diproses sekali saja (`sync_operations`), berurutan, dan masing-masing dalam `DB::transaction` sendiri (tugas 51).
30. Ubah transaksi, hapus draf, ubah barang, dan ubah pelanggan dari perangkat membawa `base_version`. Jika berbeda dengan versi server, atau transaksi sudah tidak bisa diubah, hasilnya konflik dan data server tidak berubah (tugas 51).
31. Perubahan yang ditolak atau kalah konflik disimpan di tabel lokal `problems` dan ditampilkan di "Perlu ditinjau" sampai pemilik menutupnya (tugas 58). Kartu pembuatan yang ditolak juga hilang setelah datanya diperbaiki dan diterima server (tugas 69).
32. Jumlah per baris paling banyak 999.999 dan harga paling banyak Rp999.999.999 (`config/shop.php`, `lib/limits.ts`). Angkanya sama di server dan perangkat (sejak tugas 68).
33. Galat tak terduga saat memproses satu operasi sinkron menjadi `rejected` dan masuk "Perlu ditinjau". Operasi lain tetap diproses. Hanya `DeadlockException` yang dibiarkan 500 agar perangkat mengirim ulang (sejak tugas 68).
34. Barang dan pelanggan yang belum dikenal server (`id` null di perangkat) selalu dikirim lengkap bersama transaksi yang memakainya, atau pembuatannya dikirim lebih dulu (sejak tugas 69).
35. Operasi yang sudah pernah dikirim (`sent`) tidak diubah lagi. Ubahan berikutnya menjadi operasi susulan. Perangkat tidak boleh bentrok dengan perubahannya sendiri, dan perubahan perangkat lain tetap konflik (sejak tugas 70).

## 8. Tes

- Halaman React diuji di PHPUnit dengan `assertInertia()` (memeriksa nama komponen dan props), bukan `assertSee()`. Import: `use Inertia\Testing\AssertableInertia as Assert;`.
- Saat sebuah halaman dipindah ke React, tes lama yang memakai `assertSee()` pada halaman itu boleh diubah menjadi `assertInertia()`. File tugas menyebut setiap tes yang diubah, dipindah, atau dihapus. Tes lain tetap tidak boleh diubah.
- Logika TypeScript (database lokal, sinkron, form) diuji dengan Vitest di `tests/js/`.
- Tes e2e Playwright tetap menjadi pengaman utama: perilaku di layar harus sama. Penanda yang dipakai tes e2e lama (`.navbar-brand`, `#mainNav`, `data-outstanding`, `data-chip`, dan lain-lain) dipertahankan kecuali file tugas menyebut perubahan.
- Pindah halaman lewat Inertia tidak memuat ulang browser. Tes e2e baru harus menunggu sesuatu yang hanya ada di halaman tujuan (`toHaveURL`, judul `h1`, atau `toHaveText`) sebelum membaca isi halaman.
- Tes PHP baru yang membuat transaksi "hari ini" memakai waktu tetap (`$this->travelTo(today()->setTime(14, 0))`), agar tidak gagal saat dijalankan dini hari.
- Kriteria selesai setiap tugas: `npm run typecheck`, `npm run test:unit` (sejak tugas 53), `npm run build`, `php artisan test`, dan `npm run test:e2e` lulus semua.

## 9. Larangan tambahan

- Jangan memakai starter kit Laravel React, `npx shadcn`, atau generator kode lain. Semua file ditulis sesuai file tugas.
- Jangan memasang pustaka state (Redux, Zustand, React Query), router lain, pustaka form, pustaka tanggal, atau pustaka pencarian. Inertia, React, dan Dexie sudah cukup.
- Jangan memakai kelas Bootstrap di file `.tsx`, dan jangan memakai kelas Tailwind di file Blade.
- Jangan menulis ulang logika bisnis PHP di TypeScript, kecuali file tugas memintanya (bagian 6). Server tetap sumber kebenaran.
- Jangan menyimpan halaman HTML dari server di cache service worker.
- Jangan membuat rute JSON selain dua rute sinkronisasi.
- Jangan menghapus halaman Blade atau komponen Livewire sebelum tugas yang memintanya.

## 10. Rute tambahan

Tabel ini melengkapi daftar rute di `00-aturan-umum.md` bagian 9.

| Method | URL | Nama rute | Dibuat di tugas |
|---|---|---|---|
| GET | `/sync/pull` | `sync.pull` | 51 |
| POST | `/sync/push` | `sync.push` | 51 |
| GET | `/offline` | `offline` | 52 |

`/sync/pull` dan `/sync/push` adalah satu-satunya rute JSON di aplikasi. Semua rute ini wajib `auth`.

## 11. Struktur folder (setelah tugas 59)

```
app/Http/Middleware/   HandleInertiaRequests (prop bersama: appName, auth, flash, shop)
app/Models/Concerns/   Syncable (uuid, version, sync_deletions)
app/Models/            ... ditambah SyncDeletion, SyncOperation, SyncAlias
app/Services/          ... ditambah SyncService
app/Support/           Format, Parse, Phone, Props
resources/views/       inertia.blade.php
resources/css/         tailwind.css
resources/offline.html cangkang halaman offline
resources/js/app.tsx   titik masuk React, daftar service worker
resources/js/pages/    halaman (auth, dashboard, reports, products, customers, transactions, offline)
resources/js/layouts/  app-layout, guest-layout
resources/js/components/  ui/ (shadcn), offline/ (mode offline), form dan komponen bersama
resources/js/lib/      format, db, sync, sync-engine, search, phone, local-queries,
                       transaction-form, transaction-save, transaction-load, bulk-form, bulk-save,
                       catalog-save, problems, local-flash, utils
resources/js/hooks/    use-online, use-live-query, use-sync-status
resources/js/types/    index (data dari server), local (database lokal)
public/manifest.webmanifest, public/icons/
scripts/make-icons.mjs
tests/js/              tes Vitest
```

## 12. Format laporan selesai

Sama seperti `00-aturan-umum.md` bagian 12, ditambah baris berikut di bawah `Hasil npm run build`:

```
Hasil npm run typecheck: <berhasil atau gagal>
Hasil npm run test:unit: <jumlah lulus dan gagal, sejak tugas 53>
Hasil npm run test:e2e: <jumlah lulus dan gagal, atau "tidak dijalankan" beserta alasannya>
```
