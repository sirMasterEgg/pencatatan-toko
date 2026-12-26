# CLAUDE.md

Aplikasi pencatatan penjualan untuk satu toko kecil, dipakai pemilik lewat HP. Prinsipnya transaction-first: pengguna langsung mencatat transaksi, dan barang serta harga yang belum ada dibuat di layar transaksi yang sama.

## Cara kerja di proyek ini

- Pekerjaan dibagi menjadi file tugas di `docs/instruksi/`, bernomor `01` sampai `103`. Kerjakan satu file tugas dalam satu waktu, sesuai urutan.
- Sebelum mengerjakan tugas, baca `docs/instruksi/00-aturan-umum.md`. File itu memuat kamus istilah lengkap dan daftar semua rute.
- Untuk tugas 43 sampai 60 (migrasi ke Inertia + React + TypeScript + Tailwind/shadcn, PWA, dan offline-first), baca juga `docs/instruksi/00b-aturan-react-offline.md`. Jika bertentangan dengan file ini atau `00-aturan-umum.md`, `00b` yang berlaku.
- Untuk tugas 61 sampai 71 (tiga tampilan: HP, tablet, laptop; panduan Android/iOS dan keyboard), baca juga `docs/instruksi/00c-aturan-tampilan-tiga-layar.md` setelah `00b`. Jika bertentangan, `00c` yang berlaku.
- Untuk tugas 72 sampai 75 (empat tampilan sesuai desain: warna biru, navigasi terang, gaya iPhone), baca juga `docs/instruksi/00d-aturan-empat-tampilan.md` setelah `00c`. Jika bertentangan, `00d` yang berlaku.
- Untuk tugas 76 sampai 80 (ubah harga massal lanjutan: harga jual boleh kosong, kelompok, log, batalkan; cari barang di harga pelanggan), baca juga `docs/instruksi/00e-aturan-harga-massal-lanjutan.md` setelah `00d`. Jika bertentangan, `00e` yang berlaku.
- Untuk tugas 81 sampai 86 (hapus fitur offline), baca `docs/instruksi/00f-aturan-tanpa-offline.md` setelah `00b`. Jika bertentangan dengan file mana pun, termasuk file ini, `00f` yang berlaku. Bagian di file ini yang menyebut database lokal, sinkron, atau mode offline hanya berlaku sampai tugas yang menghapusnya.
- Untuk tugas 87 sampai 94 (tema Modern Minimal, komponen shadcn, tampilan HP kecil 320px), baca `docs/instruksi/00g-aturan-tema-dan-hp-kecil.md` setelah `00f`. Desain pemilik ada di `docs/instruksi/DESIGN.md`. Jika bertentangan dengan file mana pun, termasuk file ini, `00g` yang berlaku.
- Untuk tugas 95 sampai 103 (komponen shadcn/ui resmi dan tema tweakcn apa adanya), baca `docs/instruksi/00h-aturan-shadcn-resmi.md` setelah `00g`. Jika bertentangan dengan file mana pun, termasuk file ini dan `DESIGN.md`, `00h` yang berlaku.
- Kerjakan persis yang tertulis di file tugas. Jangan menambah fitur, paket, tabel, atau kolom.
- Jika instruksi tidak bisa dijalankan atau saling bertentangan, berhenti dan laporkan. Jangan mengarang jalan keluar.
- Setelah selesai, jalankan semua perintah di bagian "Kriteria selesai" pada file tugas, lalu tulis laporan sesuai format di bawah.
- Jika tes gagal, perbaiki kodenya. Jangan menghapus atau melemahkan tes.

## Perintah

```bash
php artisan test                      # jalankan semua tes
php artisan test --filter=NamaTes     # jalankan satu tes
npm run build                         # bangun aset (wajib sebelum php artisan test)
npm run test:e2e                      # tes e2e Playwright, perlu npm run build lebih dulu
npm run typecheck                     # pemeriksaan TypeScript (sejak tugas 43)
npm run test:unit                     # tes Vitest di tests/js lewat vp test (sejak tugas 53)
npm run check                         # vp check: format (Oxfmt) dan lint (Oxlint), npm run check:fix untuk merapikan
composer lint                         # rapikan gaya kode PHP dengan Pint (lint:check hanya memeriksa)
composer types:check                  # PHPStan level 7, kesalahan lama di phpstan-baseline.neon
npm run dev                           # mode pengembangan aset (vp dev)
php artisan serve                     # jalankan aplikasi
php artisan migrate:fresh --seed      # ulang database (OWNER_PASSWORD di .env harus terisi)
php artisan route:list                # daftar rute
php artisan make:livewire Nama --class  # SELALU pakai --class (hanya sampai tugas 42)
```

## Sejak pindah ke Vite+

- Konfigurasi Vite, Vitest, lint, dan format ada di satu file `vite.config.ts` (impor dari `vite-plus`). `vite.config.js` dan `vitest.config.ts` yang disebut file tugas lama sudah tidak ada.
- Tes TypeScript mengimpor dari `vite-plus/test`, bukan `vitest`.
- Komponen shadcn/ui di `resources/js/components/ui/` dan `resources/js/hooks/use-mobile.ts` dikecualikan dari lint dan format. Sejak tugas 95 keduanya dipasang lewat `npx shadcn@4.24.1 add <nama> --overwrite -y`, lalu `node scripts/shadcn-perbaiki-cn.mjs` dan `npm uninstall cn`. Jangan diubah tangan.
- `public/hot` yang tertinggal setelah `npm run dev` dihentikan membuat halaman memuat aset dari dev server yang sudah mati (tes e2e gagal di halaman login). Hapus file itu.

## Tech stack

> Bagian ini menggambarkan keadaan sampai tugas 42. Sejak tugas 43 halaman dipindah bertahap ke Inertia + React 19 + TypeScript + Tailwind v4 (shadcn/ui ditulis tangan), lalu ditambah `vite-plugin-pwa` (52), `dexie` (53), dan Vitest. Livewire dan Bootstrap dicopot di tugas 59. Rinciannya di `00b-aturan-react-offline.md`.

- PHP 8.3 atau lebih baru, Laravel 13.
- Blade dan Bootstrap 5.3 lewat npm dan Vite. Tanpa Sass, tanpa CDN.
- Livewire 4 gaya class-based, hanya untuk form transaksi (`TransactionForm`) dan input transaksi terlewat (`BulkTransactionForm`).
- SQLite. Kode harus tetap jalan di MySQL.
- PHPUnit. Tes e2e memakai Playwright (`@playwright/test`, sudah terpasang).
- Paket yang boleh dipasang hanya `livewire/livewire`, `bootstrap`, `@popperjs/core`.

## Jebakan versi

Laravel 13:

- Tidak ada `app/Http/Kernel.php`. Middleware diatur di `bootstrap/app.php`.
- Model memakai atribut `#[Fillable([...])]` dan method `casts()`. Tiru `app/Models/User.php`.
- Proyek baru membawa Tailwind. Proyek ini sudah menggantinya dengan Bootstrap. Jangan memakai kelas Tailwind.

Livewire 4:

- `make:livewire` tanpa `--class` membuat komponen satu file berawalan emoji petir. Jangan pakai format itu.
- Komponen ditanam di view Blade biasa dengan `<livewire:nama-komponen />`. Jangan memakai `Route::livewire()` dan jangan menjalankan `livewire:layout`.
- `wire:model` tidak mengirim ke server sampai ada aksi. Pakai `wire:model.live` untuk langsung, dan `wire:model.live.blur` untuk saat kursor keluar kolom.
- Setiap elemen di dalam `@foreach` wajib punya `wire:key`.
- Alpine sudah dibawa Livewire. Jangan memasangnya lagi.

## Konvensi kode

- Kode berbahasa Inggris: kelas, tabel, kolom, variabel, rute.
- Semua teks di layar berbahasa Indonesia: label, tombol, pesan galat, pesan sukses.
- Uang disimpan sebagai bilangan bulat rupiah. Jangan memakai `float` atau `decimal` untuk uang.
- Tampilkan uang dengan `App\Support\Format::rupiah()` dan jumlah barang dengan `Format::quantity()`.
- Cari barang lewat `ProductSearchService::matchingIds()` (tahan salah ketik, di PHP). Jangan `LIKE` baru untuk nama barang. Kolom cari di form transaksi: `wire:model.live.debounce.300ms`, tanpa minimal huruf. Halaman ubah harga massal menyaring di browser (`bulk-price-filter.js`), bukan di server, agar centang tidak hilang.
- Normalkan nomor HP dengan `App\Support\Phone::normalize()` sebelum disimpan atau dicari.
- Rapikan isian form dengan `App\Support\Parse::quantity()` (jumlah, koma = desimal) dan `Parse::rupiah()` (uang, titik ribuan dibuang).
- Kolom uang: `type="text"`, `inputmode="numeric"`, `data-rupiah`, nilai awal `Format::thousands()`. Jangan `type="number"` untuk uang atau jumlah.
- Tag barang lewat `ProductService::syncTags()` (tabel `tags` dan `product_tag`). Kata "kategori" tidak dipakai lagi di layar maupun kode (sejak tugas 41). Kolom chip memakai `data-chip-input` dan `chip-input.js`, tanpa `innerHTML`.
- Nama aplikasi di view: `config('shop.name')` ("Catatan Toko"), bukan `config('app.name')`.
- Filter daftar barang hanya dibentuk di `ProductController::filteredQuery()`, dipakai daftar barang dan aksi massal.
- Nama barang huruf besar lewat `ProductService::normalizeName()`. Nama dan alamat pelanggan huruf besar lewat `CustomerService::normalizeText()`.
- Tampilkan pelanggan dengan `$customer->displayName()` ("NAMA - ALAMAT").
- Zona waktu `Asia/Jakarta`. Format tanggal di layar `d/m/Y H:i`.
- Nilai status memakai enum di `app/Enums`, masing-masing punya `label()`.
- Controller tipis: validasi, panggil service atau model, kembalikan view atau redirect.
- Semua view memakai `@extends('layouts.app')` dan `@section('content')`.
- Tampilan dirancang untuk layar HP lebih dulu (lebar 375px). Sejak tugas 61 ada tiga tampilan: HP (tanpa awalan), tablet (`md:`, 768px), laptop (`xl:`, 1280px). Lihat `00c`.
- Jangan menulis SQL khusus satu database. Jangan memakai `whereDate` atau `DATE()`.

## Aturan bisnis yang tidak boleh dilanggar

1. Setiap item transaksi terhubung ke satu barang. Tidak ada item teks bebas.
2. Harga adalah riwayat. Perubahan harga menambah baris di `product_prices` atau `customer_prices`. Baris lama tidak pernah diubah atau dihapus. Pengecualian satu-satunya: pembatalan perubahan harga massal yang belum berlaku menghapus baris yang dibuat perubahan itu, lewat `BulkPriceService`, dan mencatatnya di `sync_deletions` (sejak tugas 79; tanpa dicatat sejak tugas 85).
3. Harga yang berlaku adalah baris dengan `effective_from` terbaru yang tidak melewati waktu sekarang (`Product::currentPrice`).
4. Item transaksi menyimpan salinan `unit_price`, `list_price`, dan `unit`.
5. Barang dari form transaksi berstatus `needs_review`. Barang dari halaman barang berstatus `active`.
6. Harga yang diubah di form transaksi bawaannya hanya untuk nota itu. Riwayat harga bertambah hanya jika pengguna memilih "Jadikan harga baru" atau "Jadikan harga pelanggan".
7. Simpan transaksi bersifat utuh, di dalam satu `DB::transaction`.
8. Isi transaksi hanya bisa diubah jika `Transaction::isEditable()`: `draft`, atau `confirmed` dengan status bayar `unpaid`. Setelah `partial` atau `paid`, terkunci. `cancelled` tidak pernah bisa diubah.
9. Laporan hanya menghitung transaksi `confirmed`.
10. Barang yang sudah dipakai di transaksi tidak bisa dihapus dan satuannya tidak bisa diubah.
11. Nomor HP pelanggan unik setelah dinormalkan.
12. Jumlah desimal (maks 3 angka) hanya untuk satuan di `Unit::decimalNames()` (diatur di halaman Pengaturan, tabel `units`). Satuan lain bilangan bulat.
13. Hanya draf yang boleh dihapus. Draf tidak masuk laporan.
14. Urutan harga di nota: harga khusus per nota, lalu harga pelanggan, lalu harga umum. `list_price` = salinan harga umum, `customer_price` = salinan harga pelanggan.
15. Ubah harga massal tidak berlaku mundur dan ditolak seluruhnya jika ada harga di bawah Rp0. Per kelompok minimal salah satu dari perubahan harga jual atau harga modal diisi (tugas 76). Satu barang hanya di satu kelompok, paling banyak 10 kelompok. Satu kali simpan menjadi satu log `bulk_price_changes` (tugas 77 dan 78).
16. `transactions.paid_amount`: Lunas = total, Belum bayar = 0, Sebagian = isian (lebih dari 0, kurang dari total). Piutang = total dikurangi `paid_amount`. Tidak ada tabel cicilan.
17. Form transaksi baru memakai waktu otomatis (`autoTime`): disimpan dengan `now()` server saat simpan, kecuali tanggal diubah manual.
18. Input transaksi terlewat (`/transactions/bulk`): `input_source` `bulk`, status `confirmed`, harga acuan pada tanggal transaksi, tanpa barang/pelanggan baru, tanpa menambah riwayat harga. Tiap nota disimpan sendiri: nota salah ditolak utuh, nota lain tetap tersimpan.
19. Saluran selalu `store` (enum `Channel` hanya `Store`). Tidak ada pilihan saluran di form, filter, atau laporan.
20. Barang punya 0 sampai 10 tag (maks 50 huruf). Filter tag daftar barang memakai logika ATAU.
21. `sale_type` per nota: `retail` (Eceran) atau `wholesale` (Grosir). Pelanggan punya `sale_type` bawaan yang mengisi pilihan nota saat dipilih, tetap bisa diganti. Bawaan pembeli umum dan transaksi lama: Eceran. Tidak mengubah harga.
22. Hanya transaksi `cancelled` yang bisa diarsipkan (`archived_at`). Arsip disembunyikan (`Transaction::notArchived()`) dan bisa dikeluarkan lagi, tidak dihapus.
23. Peringatan belum lunas (`confirmed`, `unpaid` atau `partial`) dari semua tanggal, terlama di atas, di beranda dan laporan harian.
24. Barang terlaris di laporan harian dipisah eceran dan grosir.
25. Form transaksi dan input transaksi terlewat selalu punya tepat satu baris barang kosong di paling bawah (tanpa tombol "+ Tambah barang"). Baris kosong tidak disimpan.
26. Input transaksi terlewat punya paling banyak satu draf (`bulk_transaction_drafts`). Draf ini bukan transaksi dan tidak masuk laporan.
27. Aksi massal barang (tambah/hapus tag, ubah status, tandai sudah diperiksa, ubah satuan) berlaku untuk barang dicentang atau semua hasil filter, tidak untuk barang `merged`, dalam satu `DB::transaction`. Barang yang tidak bisa diubah dilewati dengan alasan. Tidak mengubah nama atau harga.
28. (Dihapus di tugas 85, kecuali `transactions`, lihat aturan 37 dan 38.) `products`, `customers`, dan `transactions` punya `uuid` dan `version`. Baris yang dihapus dicatat di `sync_deletions` (sejak tugas 51).
29. (Dihapus di tugas 85.) Operasi dari perangkat diproses sekali saja (`sync_operations`), berurutan, masing-masing dalam `DB::transaction` sendiri (sejak tugas 51).
30. (Dihapus di tugas 85.) Perubahan dari perangkat membawa `base_version`. Versi berbeda, atau transaksi yang sudah tidak bisa diubah, menjadi konflik: yang pertama sinkron menang, data server tidak berubah (sejak tugas 51).
31. (Dihapus di tugas 82.) Perubahan yang ditolak atau kalah konflik disimpan di tabel lokal `problems` dan tampil di "Perlu ditinjau" sampai ditutup (sejak tugas 58).
32. Jumlah per baris paling banyak 999.999 dan harga paling banyak Rp999.999.999 (`config/shop.php`, `lib/limits.ts`). Angkanya sama di server dan perangkat (sejak tugas 68).
33. (Dihapus di tugas 85.) Galat tak terduga saat memproses satu operasi sinkron menjadi `rejected` dan masuk "Perlu ditinjau". Operasi lain tetap diproses. Hanya `DeadlockException` yang dibiarkan 500 agar perangkat mengirim ulang (sejak tugas 68).
34. (Dihapus di tugas 85.) Barang dan pelanggan yang belum dikenal server (`id` null di perangkat) selalu dikirim lengkap bersama transaksi yang memakainya, atau pembuatannya dikirim lebih dulu (sejak tugas 69).
35. (Dihapus di tugas 85.) Operasi yang sudah pernah dikirim (`sent`) tidak diubah lagi. Ubahan berikutnya menjadi operasi susulan. Perangkat tidak boleh bentrok dengan perubahannya sendiri, dan perubahan perangkat lain tetap konflik (sejak tugas 70).
36. Perubahan harga massal dibatalkan per barang hanya jika baris harganya masih baris terakhir barang itu. Yang belum berlaku dihapus, yang sudah berlaku dikembalikan dengan baris baru berisi harga lama (sejak tugas 79).
37. Setiap transaksi punya `uuid` dari browser. Kiriman dengan `uuid` yang sudah ada tidak membuat transaksi baru (sejak tugas 81).
38. Form ubah transaksi membawa `version`. Versi berbeda: ubahan ditolak, data server tidak berubah (sejak tugas 81).
39. Form tidak menyimpan isian di browser. Jika internet putus atau server menolak, isian tetap di layar (sejak tugas 83).

## Sejak tugas 43 (ringkas, lengkapnya di `00b`)

- Halaman React di `resources/js/pages/`, dipanggil `Inertia::render('bagian/nama', ...)`. Props dibentuk di `App\Support\Props`, bukan model Eloquent. Uang dan jumlah ditampilkan dengan `rupiah()` dan `quantity()` dari `resources/js/lib/format.ts`.
- Halaman React diuji dengan `assertInertia()`. Tes e2e menunggu halaman tujuan (`toHaveURL`, judul, `toHaveText`) karena Inertia tidak memuat ulang browser.
- (Sampai tugas 82.) Form transaksi, input transaksi terlewat, dan mode offline (`/offline`) menulis ke database lokal Dexie dulu, mencatat operasi dengan `enqueue()` di `db.transaction` yang sama, lalu `syncEngine.syncNow()`. Jangan memanggil `/sync/push` sendiri.
- Aturan yang ada di perangkat dan server harus sama persis (pencarian, harga berlaku, nomor HP, validasi form). Ubah keduanya bersamaan.
- (Sampai tugas 84.) `App\Services\SyncService` adalah satu-satunya tempat menerjemahkan operasi sinkron ke service yang sudah ada. Rute JSON hanya `/sync/pull` dan `/sync/push`.

## Sejak tugas 61 (ringkas, lengkapnya di `00c`)

- Tiga tampilan hanya dengan kelas Tailwind: tanpa awalan untuk HP, `md:` untuk tablet, `xl:` untuk laptop. Jangan `sm:`, `lg:`, `2xl:`, `matchMedia`, atau `innerWidth`.
- Navigasi di `AppLayout`: menu bawah di HP (tombol "Lainnya" tetap bernama "Buka menu" dan membuka `#mainNav`), rail di tablet, sidebar di laptop. `nav.navbar`, `.navbar-brand`, dan `SyncStatus` masing-masing hanya satu.
- Urutan blok di HP tidak berubah. Dua kolom di tablet/laptop memakai `md:col-start-*`/`md:row-start-*`, `contents`, dan `order-*`.
- Daftar memakai `ResponsiveList` dan `listRowClass()` dengan konstanta `COLUMNS`. Bagian yang menempel di bawah layar memakai `bottom-[var(--bottom-nav-h,0px)]`.
- Isi, teks, props, rute, dan logika tidak berubah di tugas 61 sampai 67.
- Sejak tugas 66: `<html data-platform>` dari `lib/platform.ts`, varian CSS `ios:`. Tombol Catat melayang (Android) atau di navbar (iOS), tombol "Kembali" dari `backTarget()`. Jarak aman layar dengan `env(safe-area-inset-*)`.
- Sejak tugas 67: `<html data-keyboard="open">` dari `lib/keyboard.ts`, varian CSS `keyboard:`. Jangan menyembunyikan menu bawah hanya karena `:focus`. Kolom dan tombol 44px di HP.

## Sejak tugas 68 (perbaikan sinkron, dihapus di tugas 85)

- Isian transaksi dilengkapi `embedUnsent()` (`lib/unsent.ts`) tepat sebelum `enqueue()`. Jangan mengirim `product_uuid` atau uuid pelanggan yang `id`-nya masih null tanpa itu.
- Urutan kirim dihitung `sendOrder()`. Jangan mengubah `seq` di antrean.
- Jangan mengubah operasi bertanda `sent`. Semua penggabungan hanya lewat `enqueue()`.
- Urutkan transaksi lokal dengan `recentTransactions()`, bukan `orderBy('transacted_at')`, karena format waktunya campuran.

## Sejak tugas 72 (ringkas, lengkapnya di `00d`)

- Warna utama biru (`--primary`). Varian CSS `android:` ditambah di samping `ios:`. Tombol: pil di Android, `rounded-xl` di iOS, `rounded-lg` di laptop.
- Navbar HP, rail tablet, dan navbar halaman offline terang. Menu aktif berlatar `bg-secondary` (biru muda), di iOS berwarna `text-primary`.
- Form transaksi (`isFullScreenForm()` di `lib/navigation.ts`) tampil layar penuh di HP: menu bawah disembunyikan dan `--bottom-nav-h` bernilai `0px`.
- Judul besar iOS dari satu aturan CSS di akhir `tailwind.css` untuk `[data-app-main] h1`. Jangan mengubah judul di setiap halaman.
- Rapikan format hanya file yang diubah: `npx vp fmt <file>`.

## Sejak tugas 76 (ringkas, lengkapnya di `00e`)

- Form ubah harga massal dikirim sebagai `groups[i][product_ids|direction|sell_amount|cost_amount]` ditambah `effective_from` dan `include_customer_prices`. `BulkPriceService::preview()`/`apply()` menerima `$groups`.
- Log di `bulk_price_changes` dan `bulk_price_change_items` (id baris harga dan harga pelanggan yang dibuat disimpan di item). Jangan menambah kolom ke `product_prices` atau `customer_prices`.
- (Sampai tugas 84.) `sync_deletions` juga berisi `product_prices` dan `customer_prices` (kolom `uuid` = id baris). `applyPull()` menghapus kunci `s:<id>`.
- Pilih satu barang dengan kolom cari lewat `components/product-picker.tsx` (`matchProducts()`), bukan dropdown.

## Sejak tugas 81 (ringkas, lengkapnya di `00f`)

- Aplikasi butuh internet. Tidak ada database lokal, antrean, service worker, atau rute JSON. Manifest dan ikon layar utama HP tetap ada.
- Form transaksi dikirim dengan `router.post`/`router.put` ke `/transactions`, input transaksi terlewat ke `/transactions/bulk`, drafnya ke `/transactions/bulk/draft`.
- Barang, harga, dan pelanggan untuk form berasal dari `FormCatalogService` (prop `catalog`) dan dicari di browser dengan `lib/catalog.ts`. Barang dan pelanggan dirujuk dengan `id`.
- Aturan yang ada di browser dan server harus tetap sama persis: pencarian, nomor HP, batas angka, validasi form.
- Internet putus: `components/connection-banner.tsx` menampilkan pita, halaman tidak berpindah.
- Jangan menghapus `lib/remove-offline-data.ts`, `transactions.uuid`, atau `transactions.version`.

## Sejak tugas 87 (ringkas, lengkapnya di `00g`)

- Tema "Modern Minimal" (`DESIGN.md`): warna heks di `:root` pada `tailwind.css`, biru `#3b82f6`, huruf Inter (`@fontsource-variable/inter`), sudut 6px (`rounded-lg`) dan kartu 10px (`rounded-xl`). Tanpa mode gelap.
- Satu gaya untuk Android dan iPhone. Varian `android:` dihapus; `ios:` hanya untuk letak tombol Catat.
- Komponen shadcn baru: Sheet dan Separator (lembar "Lainnya", `#mainNav` hanya ada di DOM selama terbuka), AlertDialog (`askConfirm()` dari `components/confirm-dialog.tsx`, pengganti `window.confirm()`), Table (`<Table data-stack>` + `data-label`, kartu berlabel di HP), Command (`cmdk`, daftar hasil cari `role="option"`, selalu `shouldFilter={false}`). Ditulis di file tugas, bukan `npx shadcn add`. Popover tidak dipakai.
- Semua halaman harus rapi di HP 320 x 568: teks panjang di `flex` diberi `min-w-0 wrap-anywhere`, tombol dan angka `shrink-0`, kolom `grid` memakai `minmax(0,...)`, paling banyak dua kolom isian di HP.
- Tes e2e baru di `tests/e2e/hp-kecil.spec.js`. Pembantu `answerConfirm()` dan `overflowingElements()` di `tests/e2e/helpers.js`.

## Sejak tugas 95 (ringkas, lengkapnya di `00h`)

- Komponen shadcn/ui resmi apa adanya (gaya new-york, CLI `shadcn@4.24.1`) dan tema tweakcn "Modern Minimal" persis di `tailwind.css` (warna oklch). Tambahan hanya `--success` dan `--warning`.
- Jangan mengubah file `components/ui/`. Extend dengan membungkus: `StatusBadge` dan `StatusAlert` (varian `success`, `warning`). Komponen yang tidak ada di shadcn: tanya pemilik dulu (kolom tag sudah disetujui).
- `className` hanya untuk tata letak, bukan warna atau bentuk komponen resmi. Tombol merah: `variant="destructive"`.
- Ukuran mengikuti komponen resmi (36px di semua layar). Aturan 44px dan gaya per platform tidak berlaku lagi.
- Navigasi: `SidebarProvider` + `Sidebar collapsible="icon"` + `SidebarInset` (`main[data-app-main]`). Navbar `header.navbar`: tombol "Buka menu", nama aplikasi atau "Kembali", tombol "Catat transaksi baru". Tidak ada menu bawah, `#mainNav`, `data-platform`, atau `--bottom-nav-h`.
- Pesan flash: toast Sonner (`<Toaster theme="light" />` sebelum `<FlashMessages />`).
- Form: `form > FieldGroup > Field`, kolom cari `InputGroup`, kotak centang dan radio di `Field orientation="horizontal"`. Isi Alert selalu `AlertTitle`/`AlertDescription`.
- Daftar: `ItemGroup` + `Item`. Tabel: `Table` resmi, digulir ke samping di HP. Hasil kosong: `Empty`. Halaman: `Pagination` dengan `Button asChild` + `Link`, kecuali daftar barang yang memakai gulir tanpa batas (`InfiniteScroll` Inertia dengan `Inertia::scroll()`).
- Tes e2e baru di `tests/e2e/shadcn-resmi.spec.js`. Pembantu `rgbOf()`, `sameColor()`, `closeMobileMenu()` di `tests/e2e/helpers.js`.

## Batas tanggung jawab kelas

| Kelas | Satu-satunya tempat untuk |
|---|---|
| `App\Services\TransactionService` | membuat (`confirmed` atau `draft`, `input_source` `form` atau `bulk`), mengubah, dan menghapus draf `Transaction` dan `TransactionItem`, membatalkan, mengarsipkan dan mengeluarkan dari arsip, mengubah status bayar, rumus subtotal |
| `App\Services\ProductService` | membuat `Product` dan `ProductPrice`, merapikan nama barang (`normalizeName`), membaca harga umum pada waktu tertentu (`priceAt`), merapikan dan menyimpan tag (`normalizeTags`, `syncTags`) |
| `App\Services\ProductSearchService` | mencari barang tahan salah ketik (`matchingIds`) untuk form transaksi dan daftar barang |
| `App\Services\CustomerService` | mencari atau membuat `Customer` dari form transaksi, merapikan nama dan alamat (`normalizeText`) |
| `App\Services\CustomerPriceService` | membaca dan membuat `CustomerPrice` (harga pelanggan) |
| `App\Services\DailyReportService` | angka laporan harian, barang terlaris (semua, eceran, grosir), dan daftar peringatan belum lunas (`outstanding`) |
| `App\Services\ProductBulkService` | aksi massal di daftar barang (`apply`, `summary`) |
| `App\Services\ProductCsvService` | ekspor dan impor barang lewat CSV (`export`, `plan`, `import`). Barang dan harga tetap dibuat lewat `ProductService` |
| `App\Services\BulkPriceService` | menghitung, menyimpan, mencatat log, dan membatalkan ubah harga massal, lewat `ProductService` dan `CustomerPriceService`. Satu-satunya tempat yang boleh menghapus baris harga (tugas 79) |
| `App\Support\Format` | `number_format` |
| `App\Support\Parse` | mengubah isian form (jumlah, uang) menjadi angka |
| `App\Models\Transaction::isEditable()` | aturan kapan transaksi boleh diubah |
| `App\Services\SyncService` | `/sync/pull` dan `/sync/push`: menerjemahkan uuid, memeriksa `base_version`, mencatat `sync_operations` dan `sync_aliases`, lalu memanggil service lain (sejak tugas 51, dihapus di tugas 85) |
| `App\Services\FormCatalogService` | barang, harga, pelanggan, dan harga pelanggan yang dimuat bersama form (sejak tugas 81) |
| `App\Support\Props` | bentuk data untuk halaman React (sejak tugas 43) |
| `App\Livewire\TransactionForm` | keadaan dan tampilan form transaksi. Tidak menyimpan data sendiri. Diganti form React di tugas 55 |
| `App\Livewire\BulkTransactionForm` | keadaan dan tampilan input transaksi terlewat. Setiap nota disimpan lewat `TransactionService::create(..., 'bulk')`. Draf isian lewat `BulkTransactionDraft`. Diganti form React di tugas 56 |

## Struktur folder

Keadaan sampai tugas 42. Struktur setelah tugas 59 ada di `00b-aturan-react-offline.md` bagian 11.

```
app/Enums/            ProductStatus, TransactionStatus, PaymentStatus, Channel (hanya Store), SaleType
app/Http/Controllers/ satu controller per bagian
app/Livewire/         TransactionForm, BulkTransactionForm
app/Models/           Product, ProductPrice, Tag, Customer, CustomerPrice, Transaction, TransactionItem, BulkTransactionDraft, User
app/Services/         ProductService, ProductSearchService, ProductBulkService, CustomerService, CustomerPriceService, TransactionService, BulkPriceService, DailyReportService
app/Support/          Format, Parse, Phone
config/shop.php       nama aplikasi, batas angka, dan data akun pemilik
resources/views/      layouts, auth, products, customers, transactions, reports, livewire
resources/js/         app.js, rupiah.js, check-all.js, clear-default.js, live-clock.js, bulk-price-filter.js, chip-input.js, product-bulk.js
tests/Feature/        satu file tes per bagian
tests/e2e/            tes Playwright
docs/instruksi/       file tugas
```

## Kamus singkat

| Indonesia | Kode |
|---|---|
| Barang | `Product` / `products` |
| Riwayat harga | `ProductPrice` / `product_prices` |
| Pelanggan | `Customer` / `customers` |
| Transaksi | `Transaction` / `transactions` |
| Item transaksi | `TransactionItem` / `transaction_items` |
| Harga saat itu | `unit_price` |
| Harga daftar | `list_price` |
| Harga pelanggan | `CustomerPrice` / `customer_prices`, salinan di item: `customer_price` |
| Perlu dirapikan | `needs_review` |
| Draf | `draft` |
| Sudah dibayar | `paid_amount` |
| Input transaksi terlewat | `input_source` `bulk` |
| Tag | `Tag` / `tags`, penghubung `product_tag` |
| Jenis penjualan: Eceran / Grosir | `sale_type`: `retail` / `wholesale` |
| Arsip | `archived_at` |
| Draf input transaksi terlewat | `BulkTransactionDraft` / `bulk_transaction_drafts` |
| Log ubah harga massal | `BulkPriceChange` / `bulk_price_changes`, per barang `BulkPriceChangeItem` / `bulk_price_change_items` |

Kamus lengkap ada di `docs/instruksi/00-aturan-umum.md`.

## Di luar lingkup

Jangan membuat hal berikut walaupun terlihat berguna: mode gelap, stok dan pembelian, unggah foto nota, pembacaan chat WhatsApp, antrean review, gabung barang, ekspor selain CSV barang, cetak struk, grafik, pendaftaran pengguna, lupa kata sandi, hak akses, mode offline dan penyimpanan isian di browser (dihapus di tugas 82 sampai 85), API JSON, menghapus transaksi yang bukan draf, saluran selain Toko, harga terpisah eceran/grosir, Algolia/Scout/Meilisearch/Typesense atau paket pencarian lain.

## Larangan

- Jangan mengerjakan tugas berikutnya sebelum diminta.
- Jangan mengubah migrasi dari tugas sebelumnya, kecuali file tugas memintanya.
- Jangan memasang starter kit, Breeze, Jetstream, Sass, jQuery, Alpine, atau pustaka grafik.
- Jangan membuat komponen Livewire selain `TransactionForm` dan `BulkTransactionForm`.
- Jangan menaruh logika simpan transaksi di controller atau komponen Livewire.
- Jangan menulis kata sandi atau rahasia di dalam kode.

## Format laporan selesai

```
Tugas: <nomor dan judul>
File dibuat: <daftar>
File diubah: <daftar>
Hasil php artisan test: <jumlah lulus dan gagal>
Hasil npm run build: <berhasil atau gagal>
Hasil npm run typecheck / test:unit / test:e2e: <sejak tugas 43, lihat 00b bagian 12>
Kriteria selesai: <tiap butir, terpenuhi atau tidak>
Hal yang tidak bisa dikerjakan atau menyimpang dari instruksi: <daftar, atau "tidak ada">
```

Jika ada langkah yang tidak benar-benar diperiksa, misalnya tampilan di browser, tulis apa adanya.

## Sejak multi-user (Desember 2026)

- Hak akses ada di enum `App\Enums\Permission` (nilainya sama dengan tipe `Permission` di `resources/js/types/index.ts`). Setiap rute baru wajib punya middleware `can:<hak akses>` di `routes/web.php`; `PermissionTest` gagal jika lupa.
- `User::hasPermission()`: hak akses khusus orang (`users.permission_overrides`) menang atas hak akses grup (`user_groups.permissions`). Grup Pemilik (`is_owner`) selalu punya semuanya. `users.manage` hanya untuk Pemilik dan tidak bisa diberikan.
- Di React pakai `useCan()` untuk menyembunyikan menu dan tombol. Data rahasia (harga modal, omzet) tidak dikirim dari controller, bukan hanya disembunyikan.
- `TransactionService::create()` dan `update()` menerima `$actor`: mengisi `created_by` dan membatasi harga khusus, diskon, dan barang baru di nota.
- Pengguna tidak dihapus, hanya dinonaktifkan (`disabled_at`).
