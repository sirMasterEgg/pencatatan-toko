# CLAUDE.md

Aplikasi pencatatan penjualan untuk satu toko kecil, dipakai pemilik lewat HP (mencatat) dan laptop (merapikan data). Prinsipnya transaction-first: pengguna langsung mencatat transaksi, dan barang serta harga yang belum ada dibuat di layar transaksi yang sama. Aplikasi butuh internet; semua form menyimpan langsung ke server.

## Cara kerja di proyek ini

- Pekerjaan dibagi menjadi file tugas bernomor di `docs/instruksi/`. Tugas sampai 94 sudah selesai dan disimpan sebagai riwayat. Kerjakan satu file tugas dalam satu waktu, sesuai urutan.
- Sebelum mengerjakan tugas, baca `docs/instruksi/00-aturan-umum.md` (aturan, kamus istilah, aturan bisnis, rute) lalu `docs/instruksi/00b-aturan-tampilan.md` (tiga layar, tema, penanda tes). Desain pemilik ada di `docs/instruksi/DESIGN.md`. Jika file tugas lama berbeda dengan dua file aturan itu, file aturan yang berlaku.
- Kerjakan persis yang tertulis di file tugas. Jangan menambah fitur, paket, tabel, atau kolom.
- Jika instruksi tidak bisa dijalankan atau saling bertentangan, berhenti dan laporkan. Jangan mengarang jalan keluar.
- Setelah selesai, jalankan kriteria selesai, lalu tulis laporan sesuai format di `00-aturan-umum.md` bagian 14.
- Jika tes gagal, perbaiki kodenya. Jangan menghapus atau melemahkan tes.

## Perintah

```bash
php artisan test                      # PHPUnit
php artisan test --filter=NamaTes     # satu tes
npm run build                         # bangun aset (wajib sebelum php artisan test dan test:e2e)
npm run typecheck                     # pemeriksaan TypeScript
npm run test:unit                     # Vitest di tests/js (vp test)
npm run test:e2e                      # Playwright
npm run check                         # format (Oxfmt) dan lint (Oxlint) lewat vp check
npx vp fmt <file>                     # rapikan format satu file (jangan check:fix seluruh proyek)
composer lint:check                   # gaya kode PHP dengan Pint (vendor/bin/pint <file> untuk merapikan)
composer types:check                  # PHPStan level 7, kesalahan lama di phpstan-baseline.neon
npm run dev                           # dev server aset (hapus public/hot setelah dihentikan)
php artisan serve                     # jalankan aplikasi
php artisan migrate:fresh --seed      # ulang database (OWNER_PASSWORD di .env harus terisi)
```

## Tech stack

- PHP 8.4 atau lebih baru, Laravel 13, SQLite (kode tetap jalan di MySQL).
- Inertia 3 + React 19 + TypeScript (strict), tanpa SSR. Satu view Blade: `resources/views/inertia.blade.php`.
- Tailwind CSS v4 dan komponen shadcn/ui yang ditulis tangan (`resources/js/components/ui/`), `lucide-react`, `cmdk`, huruf Inter dari `@fontsource-variable/inter`.
- Vite+ (`vite-plus`): semua konfigurasi Vite, Vitest, lint, dan format di `vite.config.ts`. Tes TypeScript mengimpor dari `vite-plus/test`.
- PHPUnit, Vitest, Playwright. Pint dan PHPStan/Larastan.

## Konvensi kode

- Kode berbahasa Inggris, semua teks di layar bahasa Indonesia. Kata "kategori" tidak dipakai; namanya "tag".
- Uang bilangan bulat rupiah. Tampilkan dengan `Format::rupiah()` / `rupiah()` dari `lib/format.ts`, jumlah dengan `quantity()`. Isian dirapikan dengan `Parse::quantity()` dan `Parse::rupiah()`.
- Kolom uang `RupiahInput`, kolom jumlah `type="text"`. Jangan `type="number"`.
- Nomor HP lewat `Phone::normalize()`. Nama barang huruf besar lewat `ProductService::normalizeName()`, nama dan alamat pelanggan lewat `CustomerService::normalizeText()`, tampil "NAMA - ALAMAT".
- Zona waktu `Asia/Jakarta`, tanggal di layar `d/m/Y H:i`. Jangan `whereDate` atau `DATE()`.
- Controller tipis. Props untuk React dibentuk di `App\Support\Props`, bukan model Eloquent. Halaman di `resources/js/pages/<bagian>/<nama>.tsx`.
- Form biasa dengan `useForm`. Form transaksi dan input transaksi terlewat dengan `router.post`/`router.put`. Tidak ada `fetch`, `axios`, atau rute JSON.
- Barang, harga, dan pelanggan untuk form dimuat dari `FormCatalogService` (prop `catalog`) dan dicari di browser dengan `lib/catalog.ts`. Di server, cari barang lewat `ProductSearchService::matchingIds()`.
- Aturan yang ada di browser dan server harus sama persis (pencarian, nomor HP, batas angka, validasi form). Ubah keduanya bersamaan.
- Konfirmasi lewat `askConfirm()`, bukan `window.confirm()`.
- Tiga tampilan hanya dengan kelas Tailwind: tanpa awalan (HP), `md:` (tablet), `xl:` (laptop). Jangan `sm:`, `lg:`, `2xl:`, `matchMedia`, atau `innerWidth`. Teks panjang di `flex` diberi `min-w-0 wrap-anywhere`. Semua halaman rapi di HP 320 x 568.
- Satu gaya untuk Android dan iPhone. Varian `ios:` hanya untuk letak tombol Catat, `keyboard:` untuk keadaan keyboard terbuka.

## Aturan bisnis yang tidak boleh dilanggar

Daftar lengkap ada di `00-aturan-umum.md` bagian 8. Yang paling sering tersentuh:

1. Setiap item transaksi terhubung ke satu barang. Tidak ada item teks bebas.
2. Harga adalah riwayat (`product_prices`, `customer_prices`). Baris lama tidak diubah atau dihapus, kecuali pembatalan perubahan harga massal yang belum berlaku, lewat `BulkPriceService`.
3. Item transaksi menyimpan salinan `unit_price`, `list_price`, `customer_price`, dan `unit`. Urutan harga di nota: harga khusus nota, harga pelanggan, harga umum.
4. Simpan transaksi utuh dalam satu `DB::transaction`, hanya lewat `TransactionService`.
5. Isi transaksi bisa diubah hanya jika `Transaction::isEditable()`. Hanya draf yang boleh dihapus. Laporan hanya menghitung `confirmed`.
6. Barang yang sudah dipakai di transaksi tidak bisa dihapus dan satuannya tidak bisa diubah.
7. Setiap transaksi punya `uuid` dari browser (cegah simpan ganda) dan `version` (cegah saling timpa antar perangkat).
8. Form tidak menyimpan isian di browser. Jika internet putus, isian tetap di layar dan pita peringatan tampil.
9. Input transaksi terlewat menyimpan tiap nota sendiri, dengan harga pada tanggal nota, tanpa barang atau pelanggan baru.
10. Saluran selalu `store`. Jenis penjualan Eceran/Grosir tidak mengubah harga.

## Di luar lingkup

Mode offline, service worker, penyimpanan isian di browser, API JSON, mode gelap, stok dan pembelian, unggah foto nota, pembacaan chat WhatsApp, antrean review, gabung barang, ekspor, cetak struk, grafik, pendaftaran pengguna, lupa kata sandi, hak akses, menghapus transaksi yang bukan draf, saluran selain Toko, harga terpisah eceran/grosir, Algolia/Scout/Meilisearch/Typesense atau paket pencarian lain.

## Larangan

- Jangan mengerjakan tugas berikutnya sebelum diminta.
- Jangan mengubah migrasi lama. Perubahan skema memakai migrasi baru.
- Jangan memasang paket yang tidak diminta file tugas, termasuk Livewire, Bootstrap, jQuery, Alpine, starter kit, atau `npx shadcn`.
- Jangan menaruh logika simpan transaksi di controller atau komponen React.
- Jangan menulis kata sandi atau rahasia di dalam kode.
- Jangan menjalankan `npm run check:fix` atau `composer lint` untuk seluruh proyek. Rapikan hanya file yang diubah.
