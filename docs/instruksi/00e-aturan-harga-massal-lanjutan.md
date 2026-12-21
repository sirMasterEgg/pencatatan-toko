# Aturan Tambahan: Ubah Harga Massal Lanjutan dan Cari Barang di Harga Pelanggan (Tugas 76 sampai 80)

> **Tugas 81 dan sesudahnya:** fitur offline (PWA, database lokal, sinkronisasi) dihapus. Setelah file ini, baca juga `00f-aturan-tanpa-offline.md`. Bagian 3 file itu menyebut aturan mana di sini yang tidak berlaku lagi. Jika bertentangan, `00f` yang berlaku.

Baca file ini setelah `00-aturan-umum.md`, `00b-aturan-react-offline.md`, `00c-aturan-tampilan-tiga-layar.md`, dan `00d-aturan-empat-tampilan.md`, setiap kali mengerjakan tugas 76 atau sesudahnya. Jika file ini bertentangan dengan file-file itu, **file ini yang berlaku** untuk tugas 76 sampai 80.

## 1. Gambaran besar

Tugas 19, 31, dan 47 membuat halaman "Ubah harga massal": pilih barang, satu arah, satu angka perubahan harga jual (wajib), satu angka perubahan harga modal (boleh kosong), berlaku mulai, centang "Ubah juga harga pelanggan", pratinjau, simpan. Tugas 76 sampai 80 menambah:

| Tugas | Isi |
|---|---|
| 76 | Perubahan harga jual boleh dikosongkan (misalnya hanya harga modal yang naik). Minimal salah satu dari harga jual atau harga modal diisi |
| 77 | Beberapa kelompok dalam satu kali simpan. Tiap kelompok: kartu sendiri berisi kolom cari, daftar barang, arah, perubahan harga jual, perubahan harga modal. "Berlaku mulai" dan "Ubah juga harga pelanggan" satu untuk semua kelompok |
| 78 | Log ubah harga massal: setiap simpan dicatat (tabel baru), halaman daftar log dan detail log |
| 79 | Perubahan harga massal bisa dibatalkan dari detail log: seluruh log atau per barang |
| 80 | Pilih barang di form harga pelanggan (halaman pelanggan dan mode offline) memakai kolom cari, bukan dropdown |

Urutan tugas wajib diikuti. Setiap tugas meninggalkan aplikasi dalam keadaan bisa dipakai dan semua tes lulus.

## 2. Keputusan yang sudah diambil

| Topik | Keputusan |
|---|---|
| Harga jual kosong | Boleh. Harga jual tetap (disalin dari harga dasar) dan harga pelanggan **tidak** ikut berubah, walaupun "Ubah juga harga pelanggan" dicentang. Jika harga jual dan harga modal sama-sama kosong: galat "Isi perubahan harga jual atau perubahan harga modal." |
| Barang yang tidak berubah | Barang yang harga jual dan harga modalnya sama sebelum dan sesudah (misalnya hanya harga modal diisi, tetapi barang belum punya harga modal) dilewati, tidak dibuatkan baris harga baru |
| Kelompok | 1 sampai 10 kelompok. Satu barang hanya boleh ada di satu kelompok. Di layar, barang yang sudah dipilih di kelompok lain tampil redup dengan tulisan "Kelompok N" dan tidak bisa dicentang |
| Isian bersama | "Berlaku mulai" dan "Ubah juga harga pelanggan" satu untuk semua kelompok. Satu kali simpan = satu log |
| Bentuk kiriman form | `groups[i][product_ids][]`, `groups[i][direction]`, `groups[i][sell_amount]`, `groups[i][cost_amount]`, `effective_from`, `include_customer_prices`. Format lama (`product_ids` di tingkat atas) tidak diterima lagi |
| Catatan riwayat harga | Tidak berubah untuk harga jual: `Perubahan harga massal +Rp500`. Jika harga jual kosong: `Perubahan harga massal modal +Rp500`. Pembatalan: `Pembatalan perubahan harga massal #ID` |
| Log | Tabel `bulk_price_changes` (satu baris per simpan) dan `bulk_price_change_items` (satu baris per barang). Item menyimpan harga lama dan baru, id baris `product_prices` yang dibuat, dan daftar harga pelanggan yang diubah (kolom JSON). Tabel `product_prices` dan `customer_prices` **tidak** ditambah kolom |
| Halaman log | `/products/bulk-price/logs` (daftar, 20 per halaman, terbaru di atas) dan `/products/bulk-price/logs/{log}` (detail, barang dikelompokkan per kelompok). Tombol "Log ubah harga massal" di halaman ubah harga massal |
| Pembatalan terjadwal | Jika "berlaku mulai" log masih di masa depan: baris `product_prices` dan `customer_prices` yang dibuat log itu **dihapus**, dan dicatat di `sync_deletions` (entity `product_prices` atau `customer_prices`, kolom `uuid` diisi id baris) agar perangkat ikut menghapusnya |
| Pembatalan sudah berlaku | Jika "berlaku mulai" sudah lewat: dibuat baris harga baru berisi harga sebelum perubahan, berlaku sekarang. Baris lama tidak diubah |
| Barang yang sudah berubah lagi | Barang bisa dibatalkan hanya jika baris harga yang dibuat log masih baris harga **terakhir** barang itu (urut `effective_from`, lalu `id`). Jika tidak, barang dilewati dengan alasan "Harga barang ini sudah diubah lagi setelah perubahan massal." Untuk pembatalan yang sudah berlaku, harga pelanggan diperiksa sendiri-sendiri dengan aturan yang sama dan dilewati diam-diam jika sudah berubah lagi. Untuk pembatalan terjadwal, baris harga pelanggan milik log selalu dihapus bersama barangnya |
| Cakupan pembatalan | Tombol "Batalkan semua" (seluruh log, barang yang tidak bisa dilewati) dan tombol "Batalkan" per barang. Keduanya meminta konfirmasi `window.confirm` |
| Status log | Dihitung, tidak disimpan: "Dibatalkan" (semua barang dibatalkan), "Sebagian dibatalkan" (sebagian), "Terjadwal" (belum berlaku), "Berlaku" |
| Cari barang di harga pelanggan | Komponen baru `components/product-picker.tsx`: kolom cari + daftar hasil (maks 20) lewat `matchProducts()` dari `lib/search.ts` (tahan salah ketik, sama dengan server). Barang terpilih tampil sebagai kotak dengan tombol "Ganti". Dipakai di `/customers/{id}` dan di detail pelanggan mode offline |
| Halaman ubah harga massal | Kolom cari tetap penyaring sederhana di browser (tugas 31), tidak diganti `matchProducts()` |
| Offline | Ubah harga massal, log, dan pembatalan tetap butuh internet (seperti `00b` bagian 2). Perangkat hanya perlu ikut menghapus baris harga yang dihapus server (tugas 79) |

## 3. Perubahan aturan bisnis

Aturan di `CLAUDE.md` yang berubah sejak tugas 76:

- Aturan 2 ditambah: "Pengecualian satu-satunya: pembatalan perubahan harga massal yang belum berlaku menghapus baris yang dibuat perubahan itu (tugas 79), lewat `BulkPriceService`, dan mencatatnya di `sync_deletions`."
- Aturan 15 ditambah: "Minimal salah satu dari perubahan harga jual atau harga modal diisi per kelompok. Satu barang hanya di satu kelompok. Satu kali simpan menjadi satu log (`bulk_price_changes`)."
- Aturan baru 36: "Perubahan harga massal dibatalkan hanya untuk barang yang baris harganya masih terakhir. Yang belum berlaku dihapus, yang sudah berlaku dikembalikan dengan baris baru (sejak tugas 79)."

Model `ProductPrice` dan `CustomerPrice` tetap melempar galat saat `delete()` dan `update()`. Penghapusan di tugas 79 memakai `DB::table(...)->delete()` di dalam `BulkPriceService`, dan hanya di sana.

## 4. Batas tanggung jawab kelas (tambahan)

| Kelas | Satu-satunya tempat untuk |
|---|---|
| `App\Services\BulkPriceService` | menghitung, menyimpan, mencatat log, dan membatalkan ubah harga massal |
| `App\Models\BulkPriceChange`, `BulkPriceChangeItem` | log ubah harga massal (sejak tugas 78) |
| `App\Http\Controllers\BulkPriceLogController` | halaman log dan tombol batalkan (sejak tugas 78) |
| `resources/js/lib/bulk-price-log.ts` | tipe dan teks bantuan halaman log (sejak tugas 78) |
| `resources/js/components/product-picker.tsx` | memilih satu barang dengan kolom cari (sejak tugas 80) |

## 5. Tes

- Tes PHPUnit baru: `tests/Feature/BulkPriceLogTest.php` (tugas 78) dan `tests/Feature/BulkPriceCancelTest.php` (tugas 79). Tes lama di `BulkPriceTest.php` dan `BulkPricePageTest.php` diubah hanya sejauh yang disebut file tugas.
- Tes e2e baru: `tests/e2e/harga-massal-lanjutan.spec.js` (dibuat di tugas 76, ditambah satu `test` per tugas sampai 79) dan `tests/e2e/cari-barang-harga-pelanggan.spec.js` (tugas 80).
- Tes Vitest baru: `tests/js/product-picker.test.ts` (tugas 80) dan satu `it` baru di `tests/js/sync.test.ts` (tugas 79).
- Kriteria selesai setiap tugas: `composer lint:check`, `composer types:check`, `npm run check` (tanpa galat, jumlah peringatan tidak bertambah), `npm run typecheck`, `npm run test:unit`, `npm run build`, `php artisan test`, dan `npm run test:e2e` lulus semua.
- File tugas ini **belum** diuji penuh sebelum ditulis (berbeda dengan tugas 27 sampai 75): tes PHPUnit dan e2e belum dijalankan, jadi jumlah tes tidak ditulis. Yang sudah diperiksa: semua potongan "Ganti ... menjadi ..." cocok dengan kode, file PHP hasilnya lolos `php -l`, dan kode TypeScript lolos `npm run typecheck`, `npm run check`, `npm run test:unit`, dan `npm run build`. Jika kode dari file tugas gagal di tes, perbaiki kodenya sesedikit mungkin dan tulis perbaikannya di laporan, bagian "menyimpang dari instruksi". Jangan mengubah perilaku yang tertulis di bagian 2.

## 6. Merapikan format

Sama seperti `00d` bagian 5: rapikan hanya file yang diubah.

```bash
npx vp fmt resources/js/pages/products/bulk-price.tsx tests/e2e/harga-massal-lanjutan.spec.js
vendor/bin/pint app/Services/BulkPriceService.php app/Http/Controllers/BulkPriceController.php
```

## 7. Larangan tambahan

- Larangan di `00d` bagian 6 (jangan mengubah `app/`, `routes/`, `database/`, dan halaman) **tidak berlaku** untuk tugas 76 sampai 80. Yang berlaku: ubah hanya file yang disebut di bagian "Yang diubah" pada file tugas.
- Jangan menambah kolom ke `product_prices` atau `customer_prices`.
- Jangan menghapus baris `product_prices` atau `customer_prices` di luar `BulkPriceService::cancelItem()` (tugas 79).
- Jangan menambah perubahan harga dalam persen atau "set harga tetap". Kelompok hanya berisi naik/turun dalam rupiah.
- Jangan memakai pustaka combobox atau `cmdk`. `ProductPicker` ditulis dengan komponen yang sudah ada.
- Jangan membuat rute JSON baru.

## 8. Format laporan selesai

Sama seperti `00d` bagian 7, ditambah baris `Hasil composer lint:check / types:check: <berhasil atau gagal>`.
