# Instruksi Pengujian untuk Agen: Tugas 76 sampai 86

> **Riwayat.** Pengujian ini sudah dijalankan dan tugas 87 sampai 94 sudah dikerjakan sesudahnya. Aturan yang berlaku sekarang ada di `docs/instruksi/00-aturan-umum.md` dan `docs/instruksi/00b-aturan-tampilan.md` (file `00e` dan `00f` yang disebut di bawah sudah digabung ke sana). Jumlah tes terbaru: 393 PHPUnit, 82 Vitest, 106 e2e.

Tugas 76 sampai 86 sudah dikerjakan dan digabung ke `dev` (commit `c40e70c`), tetapi **semua pemeriksaan PHP dan e2e belum pernah dijalankan** karena lingkungan pengerjanya hanya punya PHP 8.3 (proyek butuh PHP 8.4) dan `composer install` gagal. Tugasmu: menjalankan semua pemeriksaan, memperbaiki yang gagal, dan melaporkan hasilnya.

## 0. Prasyarat lingkungan

- PHP **8.4+** dengan ekstensi `pdo_sqlite`, `sqlite3`, `mbstring`, `intl`, `xml`, `zip`. Jika `php -v` menunjukkan 8.3, **berhenti** dan laporkan; jangan pakai `--ignore-platform-req=php`.
- Node 22+, Composer 2.
- Chromium untuk Playwright. Jika ada di `/opt/pw-browsers/chromium`, set `PLAYWRIGHT_CHROMIUM_PATH` ke sana. Jangan `playwright install`.
- Checkout branch `dev` (atau `claude/fervent-mccarthy-bsqqkf`, isinya sama).

```bash
composer install
cp -n .env.example .env && php artisan key:generate
npm ci
```

## 1. Aturan kerja

- Baca `docs/instruksi/CLAUDE.md`, `00-aturan-umum.md`, dan `00b-aturan-tampilan.md`.
- **Jangan melemahkan tes**: jangan menghapus, melewati (`skip`), atau mengubah ekspektasi tes agar lulus. Jika tes salah dan kodenya benar, jelaskan alasannya di laporan dan perbaiki tes sesedikit mungkin. Utamakan memperbaiki kode.
- Jangan mengubah migrasi lama dan jangan mengubah perilaku yang tertulis di bagian "Keputusan yang sudah diambil" pada `docs/instruksi/README.md` dan aturan bisnis di `00-aturan-umum.md` bagian 8.
- Jangan menjalankan `npm run check:fix` untuk seluruh proyek. Rapikan hanya file yang kamu ubah (`npx vp fmt <file>`, `vendor/bin/pint <file>`).
- Satu commit per perbaikan yang jelas, pesan Bahasa Indonesia. Push hanya ke branch kerjamu, bukan ke `dev`/`main`.

## 2. Urutan pemeriksaan

Jalankan berurutan; perbaiki sampai hijau sebelum lanjut.

1. `composer lint:check` (Pint). Perbaiki dengan `vendor/bin/pint <file>`.
2. `composer types:check` (PHPStan). **Prioritas tinggi**: `phpstan-baseline.neon` dirapikan **manual** (4 entri `TransactionController` dihapus di tugas 84, 70 entri `SyncService` dihapus di tugas 85). Jika ada galat baru, perbaiki kodenya. Jika terpaksa, jalankan ulang `vendor/bin/phpstan analyse --generate-baseline` dan cek diff-nya hanya berisi penghapusan yang masuk akal.
3. `php artisan test`. Target **393 tes** lulus (jumlah setelah tugas 86).
4. `npm run typecheck`, `npm run test:unit` (target 82), `npm run build`, `npx vp check resources tests vite.config.ts` (0 galat, 12 peringatan).
5. `npm run test:e2e`. Target **100 tes** (termasuk project `setup`). Jika gagal dengan galat 401 atau flake, jalankan ulang file itu sekali sebelum menganggapnya gagal.

## 3. Bagian yang paling berisiko (periksa teliti)

Kode ini ditulis tanpa pernah dijalankan:

| Tugas | Berkas | Yang perlu dibuktikan |
|---|---|---|
| 76 | `BulkPriceService`, `bulk-price.tsx` | Harga jual kosong + modal diisi: harga jual dan harga pelanggan tetap; keduanya kosong: galat "Isi perubahan harga jual atau perubahan harga modal."; barang tanpa perubahan dilewati |
| 77 | `BulkPriceController` | Validasi `required_without:groups.*.cost_amount` benar per kelompok; satu barang di dua kelompok ditolak; maksimal 10 kelompok |
| 78 | migrasi `bulk_price_changes`, `BulkPriceLogController` | `product_id` memakai `restrictOnDelete`: barang yang ada di log tidak bisa dihapus. Pastikan tes penghapusan barang yang ada tidak pecah |
| 79 | `BulkPriceService::cancelItem()` | Pembatalan terjadwal menghapus baris harga (satu-satunya tempat `DB::table(...)->delete()`); yang sudah berlaku membuat baris baru; barang yang harganya sudah berubah lagi dilewati |
| 81 | `TransactionStoreTest`, `BulkTransactionStoreTest`, `FormCatalogTest` | `uuid` ganda tidak membuat transaksi kedua; `version` ditolak jika berbeda. Catatan: event `updating` di `Syncable` menaikkan `version` dua kali per simpan; tes memakai `assertGreaterThan`, jadi aman, tetapi laporkan jika ada tes yang mengharapkan +1 persis |
| 85 | `2026_12_22_000001_drop_sync_columns_and_tables.php` | `php artisan migrate:fresh` dan `migrate` di atas database yang sudah berisi data lama sama-sama berhasil; `transactions.uuid` dan `transactions.version` tetap ada; rute `/sync/*` dan `/offline` memberi 404 (`SyncRemovedTest`) |

## 4. Pemeriksaan manual tambahan

Setelah semua otomatis hijau:

- `php artisan route:list`: tidak ada rute `sync.*` dan `offline`; ada `transactions.store`, `transactions.update`, `transactions.bulk.store`, `transactions.bulk.draft.store`, `transactions.bulk.draft.destroy`.
- `grep -rn "dexie\|vite-plugin-pwa\|fake-indexeddb\|sync/pull\|sync/push\|SyncService" app resources routes package.json` hanya boleh menemukan komentar di `resources/js/lib/remove-offline-data.ts`.
- Jalankan `npm run build`; `public/sw.js` dan `public/workbox-*.js` tidak boleh dibuat.
- Buka aplikasi (`php artisan serve` + `npm run dev` atau hasil build) lebar 375px, 768px, 1280px: ubah harga massal (2 kelompok), lihat log, batalkan; buat transaksi; matikan jaringan lalu simpan: pita `ConnectionBanner` muncul dan isian tetap di layar.

## 5. Format laporan

```
Lingkungan: <versi PHP, Node>
composer lint:check: <berhasil/gagal, ringkas>
composer types:check: <berhasil/gagal; jumlah galat baru dan cara memperbaikinya>
php artisan test: <jumlah lulus/gagal dari target 393>
npm run typecheck / test:unit / build / vp check: <hasil, jumlah tes dan peringatan>
npm run test:e2e: <jumlah lulus/gagal dari target 100>
Pemeriksaan manual bagian 4: <hasil>
Perbaikan yang dilakukan: <daftar commit: file, alasan>
Tes yang diubah (jika ada): <daftar dan alasan>
Masalah yang belum selesai: <daftar>
```
