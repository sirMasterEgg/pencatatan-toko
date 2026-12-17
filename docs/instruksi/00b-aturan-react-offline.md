# Aturan Tambahan: Migrasi ke Inertia + React dan Offline-First (Tugas 43 sampai 60)

Baca file ini setelah `00-aturan-umum.md`, setiap kali mengerjakan tugas 43 atau sesudahnya. Jika file ini bertentangan dengan `00-aturan-umum.md`, **file ini yang berlaku** untuk tugas 43 dan sesudahnya. Untuk hal yang tidak disebut di sini, `00-aturan-umum.md` tetap berlaku, termasuk semua aturan bisnis inti (bagian 8) dan kamus istilah (bagian 7).

## 1. Gambaran besar

Aplikasi dipindah dari Blade + Livewire + Bootstrap ke Inertia + React + TypeScript + Tailwind (shadcn/ui), lalu dibuat bisa dipakai tanpa internet (PWA dan database lokal di browser).

| Tahap | Tugas | Isi |
|---|---|---|
| Migrasi halaman | 43 sampai 50 | Halaman dipindah satu per satu. Selama itu halaman Blade dan React hidup berdampingan |
| Offline-first | 51 sampai 58 | Sinkronisasi server, PWA, database lokal (Dexie), form transaksi dan input transaksi terlewat versi React yang bekerja offline, barang dan pelanggan offline, daftar konflik |
| Penutup | 59 dan 60 | Hapus Livewire, Bootstrap, dan Blade lama. Pemeriksaan akhir |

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
| Cakupan offline | Catat transaksi (baru, draf, ubah), input transaksi terlewat, tambah/ubah barang, pelanggan, dan harga. Halaman lain (laporan, ubah harga massal, aksi massal barang, arsip) menampilkan pesan "butuh internet" saat offline |
| Database lokal | Dexie (IndexedDB) |
| Data yang disimpan di perangkat | Semua barang, harga, tag, dan pelanggan. Transaksi 90 hari terakhir ditambah semua yang belum lunas |
| Nomor transaksi offline | Nomor sementara di perangkat. Nomor final tetap dibuat server saat sinkron |
| Konflik | Data punya nomor versi. Yang pertama sinkron menang. Perubahan yang ditolak masuk daftar "Perlu ditinjau" di perangkat itu, tidak dibuang diam-diam |
| Harga yang diubah offline | Berlaku sejak waktu dicatat di perangkat (`effective_from` dari perangkat) |
| Hosting | Server/VPS dengan HTTPS (wajib untuk service worker). Di komputer sendiri cukup `http://localhost` atau `http://127.0.0.1` |

## 3. Tech stack tambahan

Selain stack di `00-aturan-umum.md` bagian 4:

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

Paket berikutnya untuk tahap offline-first tercantum di tabel ini sesuai tugasnya. Selain paket di tabel ini dan di `00-aturan-umum.md` bagian 4, jangan memasang paket lain.

Perintah tambahan:

```bash
npm run typecheck    # pemeriksaan TypeScript (tsc --noEmit), wajib lulus
npm run test:unit    # tes unit TypeScript di tests/js (Vitest, sejak tugas 53)
```

## 4. Masa campuran (tugas 43 sampai 58)

- Halaman React dilayani `resources/views/inertia.blade.php` dan memuat `resources/css/tailwind.css` + `resources/js/app.tsx`. Bootstrap tidak dimuat di sana.
- Halaman Blade tetap memakai `layouts/app.blade.php`, `resources/css/app.css`, dan `resources/js/app.js`. Tailwind tidak dimuat di sana.
- Link di halaman React memakai `<Link>` dari `@inertiajs/react`, juga ke halaman yang masih Blade. Middleware `FullReloadForBladePages` membuat browser memuat ulang penuh saat tujuannya Blade.
- Link di halaman Blade tetap `<a href>` biasa.
- Livewire (`TransactionForm`, `BulkTransactionForm`) tetap dipakai sampai diganti di tugas 55 dan 56.

## 5. Konvensi halaman React

- Halaman ada di `resources/js/pages/<bagian>/<nama>.tsx`, nama file huruf kecil dengan tanda hubung. Contoh: `pages/products/index.tsx`, dipanggil dengan `Inertia::render('products/index', [...])`.
- Setiap halaman memakai `<Head title="..." />` dengan judul yang sama seperti versi Blade, dan membungkus isinya dengan `AppLayout` (setelah masuk) atau `GuestLayout` (login).
- Data dari controller ke React dibentuk di `App\Support\Props`. Jangan mengirim model Eloquent langsung. Tanggal sudah diformat di PHP (`d/m/Y`, `H:i`, atau `d/m/Y H:i`, zona `Asia/Jakarta`). Uang dikirim sebagai bilangan bulat.
- Uang dan jumlah ditampilkan dengan `rupiah()` dan `quantity()` dari `resources/js/lib/format.ts`. Hasilnya sama persis dengan `Format::rupiah()` dan `Format::quantity()`.
- Kolom uang memakai `RupiahInput` (titik ribuan saat diketik). Kolom jumlah memakai `Input` dengan `type="text"` dan `inputMode="decimal"`. Jangan `type="number"`.
- Setiap kolom form punya `id` dan `<Label htmlFor>` (lewat komponen `Field`), agar `getByLabel()` di tes e2e menemukannya.
- Form dikirim dengan `useForm` dari Inertia. Server tetap memvalidasi dan merapikan isian dengan `Parse` seperti sebelumnya. Galat validasi tampil dari `form.errors`.
- Teks di layar tetap bahasa Indonesia dan sama dengan versi Blade, kecuali file tugas menyebut perubahan.
- Daftar di React memakai `key` yang unik (biasanya `id`).
- Jangan memakai `dangerouslySetInnerHTML`.

## 6. Tes

- Halaman React diuji di PHPUnit dengan `assertInertia()` (memeriksa nama komponen dan props), bukan `assertSee()`. Import: `use Inertia\Testing\AssertableInertia as Assert;`.
- Saat sebuah halaman dipindah ke React, tes lama yang memakai `assertSee()` pada halaman itu boleh diubah menjadi `assertInertia()`. File tugas menyebut setiap tes yang diubah dan isi barunya. Tes lain tetap tidak boleh diubah.
- Tes e2e Playwright tetap menjadi pengaman utama: perilaku di layar harus sama. Penanda yang dipakai tes e2e lama (`.navbar-brand`, `#mainNav`, `data-outstanding`, `data-chip`, dan lain-lain) dipertahankan kecuali file tugas menyebut perubahan.
- Kriteria selesai setiap tugas: `npm run typecheck`, `npm run build`, `php artisan test`, dan `npm run test:e2e` lulus semua.

## 7. Larangan tambahan

- Jangan memakai starter kit Laravel React, `npx shadcn`, atau generator kode lain. Semua file ditulis sesuai file tugas.
- Jangan memasang pustaka state (Redux, Zustand, React Query), router lain, pustaka form, atau pustaka tanggal. Inertia dan React sudah cukup.
- Jangan memakai kelas Bootstrap di file `.tsx`, dan jangan memakai kelas Tailwind di file Blade.
- Jangan menulis ulang logika bisnis PHP di TypeScript, kecuali file tugas memintanya (tahap offline-first). Server tetap sumber kebenaran.
- Jangan menghapus halaman Blade atau komponen Livewire sebelum tugas yang memintanya.

## 8. Rute tambahan

Tabel ini melengkapi daftar rute di `00-aturan-umum.md` bagian 9.

| Method | URL | Nama rute | Dibuat di tugas |
|---|---|---|---|
| GET | `/sync/pull` | `sync.pull` | 51 |
| POST | `/sync/push` | `sync.push` | 51 |

`/sync/pull` dan `/sync/push` adalah satu-satunya rute JSON di aplikasi. Keduanya wajib `auth`.

## 9. Format laporan selesai

Sama seperti `00-aturan-umum.md` bagian 12, ditambah dua baris di bawah `Hasil npm run build`:

```
Hasil npm run typecheck: <berhasil atau gagal>
Hasil npm run test:e2e: <jumlah lulus dan gagal, atau "tidak dijalankan" beserta alasannya>
```
