# Aturan Tambahan: Hapus Fitur Offline (Tugas 81 sampai 86)

> **Tugas 87 dan sesudahnya:** setelah file ini, baca juga `00g-aturan-tema-dan-hp-kecil.md` (tema Modern Minimal, komponen shadcn, HP kecil). Jika bertentangan, `00g` yang berlaku. Aturan bisnis, rute, dan konvensi form transaksi di file ini tetap berlaku.

Baca file ini setelah `00-aturan-umum.md` dan `00b-aturan-react-offline.md`, setiap kali mengerjakan tugas 81 atau sesudahnya. Jika file ini bertentangan dengan `00`, `00b`, `00c`, `00d`, atau `00e`, **file ini yang berlaku**.

Untuk tugas 81 sampai 86, `00c`, `00d`, dan `00e` tidak wajib dibaca: bagian yang masih penting sudah diulang di sini.

## 1. Gambaran besar

Tugas 51 sampai 58 membuat aplikasi bisa dipakai tanpa internet: semua form menyimpan ke database lokal di HP dulu, lalu dikirim ke server lewat antrean sinkron. Tugas 68 sampai 70 memperbaiki bug di antrean itu. Pemilik memutuskan fitur ini dihapus seluruhnya. Setelah tugas 86, semua form menyimpan langsung ke server, dan aplikasi butuh internet untuk dipakai.

| Tugas | Isi |
|---|---|
| 81 | Rute simpan transaksi, input transaksi terlewat, dan drafnya di server. Data barang dan pelanggan untuk form |
| 82 | Hapus halaman `/offline`, "Perlu ditinjau", dan service worker. Pita peringatan saat internet putus |
| 83 | Form transaksi menyimpan langsung ke server |
| 84 | Input transaksi terlewat dan drafnya menyimpan langsung ke server |
| 85 | Copot database lokal, mesin sinkron, rute `/sync/*`, tabel dan kolom sinkron |
| 86 | README proyek dan pemeriksaan akhir |

Urutan tugas wajib diikuti. Setiap tugas meninggalkan aplikasi dalam keadaan bisa dijalankan dan semua tes lulus. Di antara tugas 82 dan 84 aplikasi jangan dipakai untuk data sungguhan.

## 2. Keputusan yang sudah diambil

| Topik | Keputusan |
|---|---|
| Cakupan | Dihapus total: mode offline, database lokal, sinkronisasi, "Perlu ditinjau". Tidak ada penyimpanan isian di browser |
| Data di HP | Aplikasi masih tahap uji coba. Antrean yang belum terkirim boleh hilang, tidak ada langkah pengiriman terakhir |
| Perangkat lama | `lib/remove-offline-data.ts` mencopot service worker, cache, dan database lokal `catatan-toko` saat halaman dibuka |
| Ikon di layar utama HP | Dipertahankan: `public/manifest.webmanifest`, `public/icons/`, dan `scripts/make-icons.mjs`. Tanpa service worker |
| Internet putus | Halaman tidak berpindah. Pita `ConnectionBanner` tampil di bawah navbar, isian form tetap di layar, tombol simpan bisa ditekan lagi |
| Cegah simpan ganda | Form transaksi dan setiap nota membawa `uuid` dari browser. Server mengenali `uuid` yang sudah tersimpan dan tidak membuat transaksi kedua |
| Dua perangkat mengubah transaksi yang sama | Yang disimpan lebih dulu berlaku. Yang kedua ditolak dengan pesan untuk memuat ulang halaman. Diperiksa lewat `transactions.version` |
| Barang dan pelanggan | Tetap tanpa pemeriksaan versi, seperti form online sejak tugas 46 dan 48: simpanan terakhir yang berlaku |
| Pencarian di form | Barang, harga, dan pelanggan dikirim bersama halaman (`FormCatalogService`), lalu dicari di browser dengan `lib/catalog.ts` dan `lib/search.ts`. Tidak ada permintaan ke server saat mengetik |
| Draf input transaksi terlewat | Satu draf di server (tabel `bulk_transaction_drafts`), bisa dilanjutkan dari perangkat mana pun |
| Waktu transaksi | Tanggal berjalan dikirim kosong dan diisi waktu server. Tanggal manual dikirim sebagai waktu Jakarta tanpa zona |
| File tugas lama | Tugas 51 sampai 60 dan 68 sampai 71 tetap disimpan sebagai riwayat. Jangan dikerjakan ulang dan jangan dihapus |

## 3. Yang tidak berlaku lagi

| File | Bagian | Keadaan sekarang |
|---|---|---|
| `00` | Bagian 3, "Mode offline, PWA" | Kembali ke daftar yang tidak dibuat (sejak tugas 82) |
| `00b` | Bagian 2, baris tentang cakupan offline, database lokal, simpan, nomor offline, konflik, barang kembar, harga offline, draf per perangkat | Diganti bagian 2 file ini |
| `00b` | Bagian 3, `vite-plugin-pwa` (dicopot tugas 82), `dexie` dan `fake-indexeddb` (dicopot tugas 85) | Jangan dipasang lagi |
| `00b` | Bagian 6, konvensi offline-first | Tidak berlaku, **kecuali**: aturan yang ada di browser dan server harus sama persis (pencarian, nomor HP, batas angka, validasi form). Jika salah satu diubah, ubah juga yang lain |
| `00b` | Bagian 7, aturan bisnis 28 sampai 31 dan 33 sampai 35 | Lihat bagian 4 file ini. Aturan 32 (batas angka) tetap berlaku |
| `00b` | Bagian 10, rute `/offline`, `/sync/pull`, `/sync/push` | Dihapus. Aplikasi tidak punya rute JSON |
| `00c`, `00d` | Menu "Mode offline" dan halaman offline | Dihapus di tugas 82 |
| `00c`, `00d` | Penanda `[data-sync-status]` | Dihapus di tugas 85 |
| `00c`, `00d` | Navbar tablet dan laptop berisi status sinkron | Sejak tugas 85 navbar di tablet dan laptop hanya tampil jika ada tombol "Kembali" |
| `00e` | `sync_deletions` dan `applyPull()` | Dihapus di tugas 85. Pembatalan terjadwal tetap menghapus baris harganya, tanpa dicatat |

## 4. Aturan bisnis

Aturan 1 sampai 27, 32, dan 36 tetap berlaku. Perubahannya:

- Aturan 2, pengecualian tugas 79: baris harga terjadwal yang dibatalkan dihapus lewat `BulkPriceService`, tanpa dicatat di `sync_deletions`.
- Aturan 17: tanggal berjalan selalu memakai waktu server saat simpan.
- Aturan 26: draf input transaksi terlewat disimpan di server lagi, seperti tugas 39.
- Aturan 28 sampai 31 dan 33 sampai 35 dihapus.

Aturan baru:

37. Setiap transaksi punya `uuid` yang unik. Kiriman dengan `uuid` yang sudah ada tidak membuat transaksi baru, dan transaksi yang sudah ada dibuka (sejak tugas 81).
38. `transactions.version` naik setiap perubahan, termasuk jika yang berubah hanya barangnya. Form ubah membawa versi saat form dibuka. Jika versinya sudah berbeda, ubahan ditolak dan data di server tidak berubah (sejak tugas 81).
39. Form tidak pernah menyimpan isian di browser. Jika internet putus atau server menolak, isian tetap di layar (sejak tugas 83).

## 5. Konvensi form transaksi

- Kirim lewat `router.post` atau `router.put` dari Inertia. Jangan memakai `fetch`, `axios`, atau rute JSON.
- Form transaksi memakai `preserveState: 'errors'`: isian dipertahankan jika ada galat, dan form dibuat baru setelah berhasil.
- Kunci galat dari server sama dengan kunci galat `validateForm()`, misalnya `items.0.quantity`. Nomor baris dihitung tanpa baris kosong.
- Barang dan pelanggan dirujuk dengan `id`. `uuid` hanya dipakai untuk transaksi.
- Baris di input transaksi terlewat punya `key` berupa uuid. `key` baris kepala menjadi `uuid` nota.
- Harga di `catalog` urut dari yang terbaru. `priceAt(prices)` tanpa waktu berarti harga sekarang.
- Pesan sukses selalu dari session server (`with('success', ...)`).

## 6. Batas tanggung jawab kelas (tambahan)

| Kelas | Satu-satunya tempat untuk |
|---|---|
| `App\Services\FormCatalogService` | Barang, harga, pelanggan, dan harga pelanggan yang dimuat bersama form (sejak tugas 81) |
| `App\Http\Controllers\BulkTransactionController` | Halaman input transaksi terlewat, simpan semua nota, dan drafnya (sejak tugas 81 dan 84) |
| `App\Services\TransactionService::update()` | Pemeriksaan versi (parameter `$version`) |
| `App\Support\Props::transactionForm()` | Bentuk transaksi untuk form ubah (sejak tugas 83) |
| `resources/js/lib/catalog.ts` | Pencarian dan harga acuan di browser (sejak tugas 83) |
| `resources/js/components/connection-banner.tsx` | Peringatan koneksi dan kejadian `networkError` dari Inertia (sejak tugas 82) |

## 7. Rute

| Method | URL | Nama rute | Tugas |
|---|---|---|---|
| POST | `/transactions` | `transactions.store` | 81 |
| PUT | `/transactions/{transaction}` | `transactions.update` | 81 |
| POST | `/transactions/bulk` | `transactions.bulk.store` | 81 |
| PUT | `/transactions/bulk/draft` | `transactions.bulk.draft.store` | 81 |
| DELETE | `/transactions/bulk/draft` | `transactions.bulk.draft.destroy` | 81 |
| GET | `/offline` | `offline` | Dihapus di 82 |
| GET | `/sync/pull` | `sync.pull` | Dihapus di 85 |
| POST | `/sync/push` | `sync.push` | Dihapus di 85 |

## 8. Tes

- Tes untuk fitur yang dihapus ikut dihapus. File tugas menyebutnya satu per satu. Tes lain tidak boleh diubah atau dihapus.
- Simpan transaksi diuji di `TransactionStoreTest.php`, input transaksi terlewat di `BulkTransactionStoreTest.php`, data form di `FormCatalogTest.php`.
- Internet putus ditiru di tes e2e dengan `context.setOffline(true)`.
- Sampai tugas 84, `tampilan-tiga-layar.spec.js` kadang gagal dengan "Failed to load resource: the server responded with a status of 401". Penyebabnya sinkron latar (`/sync/pull`) yang masih berjalan saat tes menghapus sesi login, bukan kesalahan tugas Anda. Jalankan ulang tes itu. Setelah tugas 85 galat ini tidak boleh muncul lagi.

Jumlah tes dan peringatan `npm run check`:

| Setelah tugas | PHPUnit | Vitest | e2e (termasuk `setup`) | Peringatan |
|---|---|---|---|---|
| 80 (awal) | 404 | 138 | 106 | 23 |
| 81 | 427 | 138 | 106 | 23 |
| 82 | 427 | 95 | 98 | 16 |
| 83 | 424 | 99 | 100 | 16 |
| 84 | 425 | 99 | 102 | 16 |
| 85 | 393 | 82 | 100 | 12 |
| 86 | 393 | 82 | 100 | 12 |

Jika jumlahnya berbeda sebelum Anda mulai tugas 81, catat jumlah awalnya dan bandingkan selisihnya.

## 9. Merapikan format

Kode di file tugas sudah rapi. Jika Anda harus mengubahnya, rapikan **hanya** file itu:

```bash
npx vp fmt resources/js/components/transaction-form.tsx
vendor/bin/pint app/Http/Controllers/TransactionController.php
```

Jangan menjalankan `npm run check:fix` untuk seluruh proyek.

## 10. Larangan tambahan

- Jangan memasang kembali `dexie`, `fake-indexeddb`, atau `vite-plugin-pwa`, dan jangan membuat service worker.
- Jangan memasang paket baru apa pun. Rangkaian ini hanya mencopot paket.
- Jangan mengganti fitur yang dihapus dengan penyimpanan lain di browser (`localStorage`, `sessionStorage`, cache).
- Jangan mengubah migrasi lama. Pencopotan tabel dan kolom memakai migrasi baru di tugas 85.
- Jangan mengubah tampilan, teks, atau urutan halaman selain yang disebut file tugas. Kelas Tailwind tetap hanya tanpa awalan, `md:`, dan `xl:`.
- Jangan mengubah file yang tidak disebut di "Yang dibuat", "Yang diubah", atau "Yang dihapus".

## 11. Format laporan selesai

```
Tugas: <nomor dan judul>
File dibuat: <daftar>
File diubah: <daftar>
File dihapus: <daftar>
Hasil composer lint:check / types:check: <berhasil atau gagal>
Hasil npm run check: <jumlah galat dan peringatan>
Hasil npm run typecheck: <berhasil atau gagal>
Hasil npm run test:unit: <jumlah lulus dan gagal>
Hasil npm run build: <berhasil atau gagal>
Hasil php artisan test: <jumlah lulus dan gagal>
Hasil npm run test:e2e: <jumlah lulus dan gagal, atau "tidak dijalankan" beserta alasannya>
Kriteria selesai: <tiap butir, terpenuhi atau tidak>
Hal yang tidak bisa dikerjakan atau menyimpang dari instruksi: <daftar, atau "tidak ada">
```
