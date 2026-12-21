# Aturan Umum

Baca file ini sampai habis sebelum mengerjakan file tugas mana pun, lalu baca `00b-aturan-tampilan.md`. Dua file ini menggambarkan aplikasi **seperti adanya sekarang** dan berlaku untuk semua tugas. File tugas hanya boleh menyimpang dari dua file ini jika menyebutnya terang-terangan; jika tidak, laporkan pertentangannya.

## 1. Peran Anda

Anda adalah programmer Laravel dan React. Anda mengerjakan satu file tugas dalam satu waktu. Kerjakan persis yang tertulis. Jangan menambah fitur, paket, tabel, atau kolom yang tidak diminta.

Jika instruksi tidak bisa dijalankan (perintah gagal, file tidak ada, teks "Ganti" tidak ditemukan, atau dua instruksi bertentangan), berhenti dan laporkan masalahnya. Jangan mengarang jalan keluar sendiri.

## 2. Tentang aplikasi

Aplikasi pencatatan penjualan untuk satu toko kecil. Pemilik toko memindahkan catatan dari nota kertas ke aplikasi ini lewat HP, dan merapikan barang, harga, serta laporan lewat laptop. Semua pemesanan lewat satu pintu (Toko).

Prinsip utamanya disebut transaction-first: pengguna langsung mencatat transaksi. Barang dan harga yang belum ada dibuat pada saat transaksi dicatat, di layar yang sama.

Aplikasi butuh internet. Semua form menyimpan langsung ke server. Aplikasi bisa dipasang di layar utama HP (manifest dan ikon), tetapi tidak punya service worker dan tidak bisa dipakai tanpa internet.

## 3. Lingkup

Yang sudah ada:

- Login satu pengguna (pemilik).
- Barang dan riwayat harganya. Nama barang huruf besar. Tag barang berupa chip (satu barang banyak tag).
- Daftar barang dengan filter satuan, tag, rentang harga, urutan, cari tahan salah ketik, dan aksi massal (tambah/hapus tag, ubah status, tandai sudah diperiksa, ubah satuan).
- Pelanggan (nama dan alamat huruf besar) dan harga pelanggan, yaitu harga tetap per pelanggan per barang.
- Transaksi penjualan: form transaksi dengan barang dan pelanggan baru, draf, ubah transaksi yang belum dibayar, "Simpan & transaksi baru", bayar sebagian, jenis penjualan Eceran/Grosir, batal, arsip.
- Input transaksi terlewat: banyak nota dalam satu tabel, disimpan sekali tekan, dengan satu draf.
- Ubah harga massal dalam rupiah: beberapa kelompok sekaligus, pratinjau, bisa dijadwalkan, log, dan pembatalan.
- Beranda dan laporan harian, barang terlaris eceran dan grosir, peringatan transaksi belum lunas.
- Tiga tampilan (HP, tablet, laptop) dengan tema "Modern Minimal". Lihat `00b-aturan-tampilan.md`.

Yang TIDAK dibuat. Jangan membuatnya walaupun terlihat berguna:

- Stok, pembelian, stok opname.
- Unggah foto nota, pembacaan chat WhatsApp, antrean review.
- Gabung barang (nilai status `merged` ada di skema, tetapi tidak ada layarnya).
- Ekspor CSV, cetak struk, grafik.
- Pendaftaran pengguna, lupa kata sandi, peran dan hak akses.
- Mode offline, service worker, database di browser, dan penyimpanan isian form di browser (`localStorage`, `sessionStorage`, IndexedDB, cache).
- API JSON. Semua rute mengembalikan halaman Inertia atau redirect.
- Menghapus transaksi yang sudah dikonfirmasi, dibatalkan, atau diarsipkan. Yang boleh dihapus hanya draf.
- Mesin atau layanan pencarian luar (Algolia, Meilisearch, Typesense, Laravel Scout) dan full text search khusus database.
- Harga pelanggan dalam bentuk potongan atau persen, dan perubahan harga massal dalam persen atau "set harga tetap".
- Saluran pemesanan selain Toko (WhatsApp, telepon, dan lainnya).
- Harga terpisah untuk eceran dan grosir. Jenis penjualan hanya label nota untuk laporan.
- Mode gelap.

## 4. Tech stack

| Bagian | Pilihan |
|---|---|
| PHP | 8.4 atau lebih baru (beberapa paket di `composer.lock` butuh 8.4) |
| Framework | Laravel 13 |
| Penghubung Laravel-React | Inertia 3 (`inertiajs/inertia-laravel`, `@inertiajs/react`), tanpa SSR |
| UI | React 19, TypeScript (mode `strict`) |
| CSS dan komponen | Tailwind CSS v4 (`@tailwindcss/vite`, `tw-animate-css`), komponen shadcn/ui yang ditulis tangan di `resources/js/components/ui/` (`radix-ui`, `class-variance-authority`, `clsx`, `tailwind-merge`), ikon `lucide-react`, daftar hasil cari `cmdk`, huruf `@fontsource-variable/inter` |
| Build dan alat TypeScript | Vite+ (`vite-plus`, perintah `vp`): dev server, build, Vitest, format (Oxfmt), lint (Oxlint). Semua konfigurasi di `vite.config.ts` |
| Database | SQLite (bawaan). Kode harus tetap jalan di MySQL |
| Tes | PHPUnit, Vitest (`tests/js/`), Playwright (`tests/e2e/`) |
| Pemeriksaan PHP | Pint (`composer lint`), PHPStan/Larastan level 7 (`composer types:check`, kesalahan lama di `phpstan-baseline.neon`) |

Jangan memasang paket lain kecuali file tugas memintanya.

Perintah:

```bash
php artisan test                      # PHPUnit
npm run build                         # bangun aset (wajib sebelum php artisan test dan test:e2e)
npm run typecheck                     # pemeriksaan TypeScript
npm run test:unit                     # Vitest di tests/js (vp test)
npm run test:e2e                      # Playwright
npm run check                         # format dan lint TypeScript (vp check)
composer lint:check                   # gaya kode PHP (composer lint untuk merapikan)
composer types:check                  # PHPStan level 7
php artisan migrate:fresh --seed      # ulang database (OWNER_PASSWORD di .env harus terisi)
```

## 5. Hal yang berbeda dari versi lama

Pengetahuan Anda mungkin berasal dari versi lama. Ikuti aturan berikut.

- Laravel 13 tidak punya `app/Http/Kernel.php`. Middleware diatur di `bootstrap/app.php`.
- Model memakai atribut PHP, contohnya `#[Fillable(['name', 'email'])]`, dan cast ditulis sebagai method `casts()`. Tiru `app/Models/User.php`.
- Tailwind v4 dikonfigurasi di CSS (`resources/css/tailwind.css`), tanpa `tailwind.config.js`. Varian khusus dibuat dengan `@custom-variant`.
- Tes TypeScript mengimpor dari `vite-plus/test`, bukan `vitest`. `vite.config.js` dan `vitest.config.ts` tidak ada.
- Komponen shadcn/ui di `resources/js/components/ui/` dikecualikan dari lint dan format. `components.json` ada, tetapi komponen baru ditulis lengkap di file tugas, bukan lewat `npx shadcn add`.
- `public/hot` yang tertinggal setelah `npm run dev` dihentikan membuat halaman memuat aset dari dev server yang sudah mati (tes e2e gagal di halaman login). Hapus file itu.

## 6. Konvensi kode

Umum:

- Nama kelas, tabel, kolom, variabel, dan rute memakai bahasa Inggris. Semua teks yang dilihat pengguna memakai bahasa Indonesia.
- Uang disimpan sebagai bilangan bulat rupiah. Jangan memakai `float` atau `decimal` untuk uang.
- Zona waktu aplikasi `Asia/Jakarta`. Tanggal di layar `d/m/Y H:i`.
- Nilai status memakai enum PHP di `app/Enums`, masing-masing punya `label()`.
- Jangan menulis SQL khusus satu database. Jangan memakai `whereDate` atau `DATE()`.
- Kata "kategori" tidak dipakai, baik di layar maupun di kode. Namanya "tag".

PHP:

- Controller tipis: validasi, panggil service atau model, kembalikan `Inertia::render()` atau redirect dengan pesan `with('success', ...)`.
- Isian angka dirapikan dengan `App\Support\Parse` sebelum divalidasi: `Parse::quantity()` (koma dan titik sama-sama tanda desimal) dan `Parse::rupiah()` (titik ribuan dibuang).
- Nomor HP dinormalkan dengan `App\Support\Phone::normalize()` sebelum disimpan atau dicari.
- Nama barang huruf besar lewat `ProductService::normalizeName()`. Nama dan alamat pelanggan huruf besar lewat `CustomerService::normalizeText()`. Pelanggan ditampilkan sebagai "NAMA - ALAMAT" (`Customer::displayName()`), atau "NAMA" jika alamat kosong.
- Semua penulisan transaksi lewat `TransactionService`. Controller tidak membuat `Transaction` atau `TransactionItem` sendiri.
- Tag ditulis lewat `ProductService::syncTags()`. Jangan menulis ke `tags` atau `product_tag` langsung dari controller.
- Pencarian barang di server lewat `ProductSearchService::matchingIds()` (tahan salah ketik). Jangan menulis `LIKE` baru untuk nama barang.
- Filter daftar barang dibentuk hanya di `ProductController::filteredQuery()`, dipakai daftar barang dan aksi massal.
- Nama aplikasi dari `config('shop.name')` ("Catatan Toko"), bukan `config('app.name')`.
- Daftar transaksi dan halaman pelanggan menyembunyikan arsip lewat `Transaction::notArchived()`.

React dan TypeScript:

- Halaman ada di `resources/js/pages/<bagian>/<nama>.tsx` (huruf kecil, tanda hubung), dipanggil `Inertia::render('products/index', [...])`. Setiap halaman memakai `<Head title="..." />` dan dibungkus `AppLayout` (setelah masuk) atau `GuestLayout` (login).
- Data dari controller ke React dibentuk di `App\Support\Props`. Jangan mengirim model Eloquent langsung. Tanggal sudah diformat di PHP, uang dikirim sebagai bilangan bulat. Prop bersama (`appName`, `auth`, `flash`, `shop`) dari `HandleInertiaRequests`.
- Uang dan jumlah ditampilkan dengan `rupiah()` dan `quantity()` dari `lib/format.ts`, hasilnya sama persis dengan `Format::rupiah()` dan `Format::quantity()`.
- Kolom uang memakai `RupiahInput` (titik ribuan saat diketik). Kolom jumlah memakai `Input` `type="text"`. Jangan `type="number"` untuk uang atau jumlah.
- Setiap kolom form punya `id` dan `<Label htmlFor>` (lewat komponen `Field`), atau `aria-label`, agar `getByLabel()` di tes e2e menemukannya.
- Form biasa dikirim dengan `useForm` dari Inertia. Form transaksi dan input transaksi terlewat dikirim dengan `router.post`/`router.put`. Jangan memakai `fetch`, `axios`, atau rute JSON.
- Select dan checkbox memakai elemen bawaan browser dengan gaya shadcn (`NativeSelect`, `Checkbox`).
- Konfirmasi memakai `askConfirm()` dari `components/confirm-dialog.tsx`. Jangan memakai `window.confirm()`, `window.alert()`, atau `window.prompt()`.
- Daftar di React memakai `key` yang unik. Jangan memakai `dangerouslySetInnerHTML`.
- Jangan memasang pustaka state, router, form, tanggal, pencarian, atau combobox. Inertia dan React sudah cukup.

Aturan yang ada di browser dan di server harus sama persis. Jika salah satu diubah, ubah juga pasangannya di tugas yang sama:

| Browser | Server |
|---|---|
| `lib/search.ts` (`matchProducts()`) | `ProductSearchService` |
| `lib/phone.ts` | `Phone::normalize()` |
| `lib/limits.ts` | `config('shop.max_quantity')`, `config('shop.max_price')`, `lang/id/validation.php` |
| `lib/transaction-form.ts` (`validateForm()`), `lib/bulk-form.ts` (`validateNota()`) | validasi di `TransactionController` dan `BulkTransactionController` |
| `lib/format.ts` | `Format`, `Parse` |

Form transaksi dan input transaksi terlewat:

- Barang, harga, pelanggan, dan harga pelanggan dimuat bersama halaman dari `FormCatalogService` (prop `catalog`), lalu dicari di browser dengan `lib/catalog.ts`. Tidak ada permintaan ke server saat mengetik. Kolom cari jalan sejak huruf pertama.
- Barang dan pelanggan dirujuk dengan `id`. `uuid` hanya untuk transaksi.
- Form transaksi memakai `preserveState: 'errors'`: isian dipertahankan jika ada galat, form dibuat baru setelah berhasil.
- Kunci galat dari server sama dengan kunci galat di browser, misalnya `items.0.quantity`. Nomor baris dihitung tanpa baris kosong.
- Baris input transaksi terlewat punya `key` berupa uuid. `key` baris kepala menjadi `uuid` nota.
- Harga di `catalog` urut dari yang terbaru. `priceAt(prices)` tanpa waktu berarti harga sekarang.
- Tanggal berjalan dikirim kosong dan diisi waktu server. Tanggal yang diubah manual dikirim sebagai waktu Jakarta tanpa zona.
- Internet putus: `components/connection-banner.tsx` menampilkan pita di bawah navbar, halaman tidak berpindah, isian tetap di layar, dan tombol simpan bisa ditekan lagi.
- `lib/remove-offline-data.ts` membersihkan service worker, cache, dan database lokal dari HP yang pernah memakai versi lama. Jangan dihapus.

Ubah harga massal:

- Form dikirim sebagai `groups[i][product_ids][]`, `groups[i][direction]`, `groups[i][sell_amount]`, `groups[i][cost_amount]`, ditambah `effective_from` dan `include_customer_prices`. `BulkPriceService::preview()` dan `apply()` menerima `$groups`.
- Kolom cari di halaman ubah harga massal menyaring daftar di browser (cocok sebagian), agar centang tidak hilang. Pilih satu barang di form harga pelanggan memakai `components/product-picker.tsx` (tahan salah ketik), bukan dropdown.
- Log di `bulk_price_changes` dan `bulk_price_change_items`. Jangan menambah kolom ke `product_prices` atau `customer_prices`.
- `ProductPrice` dan `CustomerPrice` melempar galat saat `delete()` dan `update()`. Satu-satunya penghapusan baris harga ada di `BulkPriceService::cancelItem()` lewat `DB::table(...)->delete()`.

## 7. Kamus istilah

| Istilah Indonesia | Model | Tabel |
|---|---|---|
| Barang | `Product` | `products` |
| Riwayat harga | `ProductPrice` | `product_prices` |
| Tag | `Tag` | `tags`, penghubung `product_tag` |
| Pelanggan | `Customer` | `customers` |
| Harga pelanggan | `CustomerPrice` | `customer_prices` |
| Transaksi | `Transaction` | `transactions` |
| Item transaksi | `TransactionItem` | `transaction_items` |
| Draf input transaksi terlewat | `BulkTransactionDraft` | `bulk_transaction_drafts` |
| Log ubah harga massal | `BulkPriceChange`, per barang `BulkPriceChangeItem` | `bulk_price_changes`, `bulk_price_change_items` |

| Istilah Indonesia | Kolom |
|---|---|
| Nama | `name` |
| Satuan | `unit` |
| Tag | relasi `Product::tags()` |
| Kode | `code` |
| Harga jual | `sell_price` |
| Harga modal | `cost_price` |
| Berlaku sejak | `effective_from` |
| Nomor HP | `phone` |
| Alamat | `address` |
| Catatan | `note` |
| Nomor transaksi | `number` |
| Tanggal transaksi | `transacted_at` |
| Saluran | `channel` (selalu `store`) |
| Jenis penjualan | `sale_type` (di `transactions` dan `customers`) |
| Sumber input | `input_source` (`form` atau `bulk`) |
| Diarsipkan pada | `archived_at` |
| Status bayar | `payment_status` |
| Sudah dibayar | `paid_amount` |
| Jumlah | `quantity` |
| Harga satuan (harga saat itu) | `unit_price` |
| Harga daftar | `list_price` |
| Harga pelanggan (salinan di item) | `customer_price` |
| Diskon | `discount` |
| Penanda transaksi dari browser | `transactions.uuid` |
| Versi transaksi | `transactions.version` |

| Nilai di kode | Label di layar |
|---|---|
| `active` | Aktif |
| `needs_review` | Perlu dirapikan |
| `merged` | Digabung |
| `inactive` | Nonaktif |
| `draft` | Draf |
| `confirmed` | Dikonfirmasi |
| `cancelled` | Dibatalkan |
| `paid` | Lunas |
| `partial` | Sebagian |
| `unpaid` | Belum bayar |
| `store` | Toko |
| `retail` | Eceran |
| `wholesale` | Grosir |
| `archived` (hanya nilai filter, bukan status) | Arsip |

## 8. Aturan bisnis

Barang dan harga:

1. Setiap item transaksi wajib terhubung ke satu barang. Tidak ada item berupa teks bebas.
2. Harga adalah riwayat. Perubahan harga menambah baris di `product_prices` atau `customer_prices`. Baris lama tidak pernah diubah atau dihapus. Pengecualian satu-satunya: pembatalan perubahan harga massal yang belum berlaku menghapus baris yang dibuat perubahan itu (aturan 30).
3. Harga yang berlaku adalah baris dengan `effective_from` terbaru yang tidak melewati waktu sekarang (`Product::currentPrice`).
4. Barang yang dibuat dari form transaksi berstatus `needs_review`. Barang yang dibuat dari halaman barang berstatus `active`.
5. Barang yang sudah dipakai di transaksi tidak bisa dihapus dan satuannya tidak bisa diubah.
6. Jumlah boleh desimal (paling banyak 3 angka di belakang koma) hanya untuk satuan di `config('shop.decimal_units')`. Satuan lain wajib bilangan bulat.
7. Jumlah per baris paling banyak 999.999 dan harga paling banyak Rp999.999.999, di server dan di browser.
8. Satu barang punya 0 sampai 10 tag, masing-masing paling panjang 50 huruf. Filter tag di daftar barang memakai logika ATAU.
9. Aksi massal barang berlaku untuk barang yang dicentang atau semua hasil filter, tidak pernah untuk barang `merged`, dalam satu `DB::transaction`. Barang yang tidak bisa diubah dilewati dengan alasan (satuan barang yang sudah dipakai, nama dan satuan menjadi kembar, atau tag lebih dari 10). Aksi massal tidak mengubah nama atau harga.

Pelanggan:

10. Nomor HP pelanggan unik setelah dinormalkan.
11. Pelanggan punya jenis penjualan bawaan (`sale_type`) yang mengisi pilihan nota saat dipilih, dan tetap bisa diganti per nota.

Transaksi:

12. Simpan transaksi bersifat utuh: barang baru, harga baru, pelanggan baru, transaksi, dan itemnya tersimpan semua atau tidak sama sekali, dalam satu `DB::transaction`.
13. Item transaksi menyimpan salinan `unit_price`, `list_price` (harga umum), `customer_price` (harga pelanggan), dan `unit`. Nota lama tidak berubah ketika harga berubah.
14. Urutan harga di nota: harga khusus per nota (yang diketik di form), lalu harga pelanggan, lalu harga umum.
15. Harga yang diubah di form transaksi bawaannya hanya untuk nota itu. Riwayat harga bertambah hanya jika pengguna memilih "Jadikan harga baru" atau "Jadikan harga pelanggan".
16. Isi transaksi hanya bisa diubah jika `Transaction::isEditable()`: `draft`, atau `confirmed` dengan status bayar `unpaid`. Setelah `partial` atau `paid` terkunci. Mengembalikan status bayar ke `unpaid` membuka kunci lagi. `cancelled` tidak pernah bisa diubah.
17. Hanya draf yang boleh dihapus. Draf tidak masuk laporan.
18. `paid_amount`: Lunas = total, Belum bayar = 0, Sebagian = isian (lebih dari 0, kurang dari total). Piutang = total dikurangi `paid_amount`. Tidak ada tabel cicilan.
19. Transaksi baru yang tanggalnya tidak diubah manual disimpan dengan waktu server saat simpan. Mengubah draf atau transaksi tidak mengubah tanggalnya kecuali diubah manual.
20. Semua transaksi memakai saluran `store`. Enum `Channel` hanya punya `Store`. Tidak ada pilihan saluran di form, filter, atau laporan.
21. Setiap transaksi punya jenis penjualan `retail` (Eceran) atau `wholesale` (Grosir). Bawaan pembeli umum Eceran. Jenis penjualan tidak mengubah harga.
22. Hanya transaksi `cancelled` yang bisa diarsipkan (`archived_at`). Arsip disembunyikan dan bisa dikeluarkan lagi, tidak dihapus, dan tidak dihitung di laporan.
23. Form transaksi dan input transaksi terlewat selalu punya tepat satu baris barang kosong di paling bawah, tanpa tombol "+ Tambah barang". Baris kosong tidak disimpan.
24. Setiap transaksi punya `uuid` unik dari browser. Kiriman dengan `uuid` yang sudah ada tidak membuat transaksi baru, dan transaksi yang sudah ada dibuka.
25. `transactions.version` naik setiap perubahan, termasuk jika yang berubah hanya itemnya. Form ubah membawa versi saat form dibuka. Jika versinya sudah berbeda, ubahan ditolak, data server tidak berubah, dan pengguna diminta memuat ulang halaman.
26. Form tidak pernah menyimpan isian di browser. Jika internet putus atau server menolak, isian tetap di layar.

Input transaksi terlewat:

27. Disimpan dengan `input_source` `bulk` dan status `confirmed`. Harga bawaan, `list_price`, dan `customer_price` diambil pada tanggal nota (`ProductService::priceAt`, `CustomerPriceService::priceAt`). Tanpa barang atau pelanggan baru, tanpa menambah riwayat harga. Setiap nota disimpan sendiri: nota yang salah ditolak utuh, nota lain tetap tersimpan.
28. Paling banyak satu draf di server (`bulk_transaction_drafts`), disimpan lewat "Simpan draf", dimuat otomatis dari perangkat mana pun. Draf ini bukan transaksi dan tidak masuk laporan. Draf dihapus setelah semua nota tersimpan atau lewat "Buang draf".

Ubah harga massal:

29. Tidak berlaku mundur, dan ditolak seluruhnya jika ada harga di bawah Rp0. Per kelompok minimal salah satu dari perubahan harga jual atau harga modal diisi. Jika harga jual kosong, harga jual dan harga pelanggan tidak berubah. Barang yang harganya tidak berubah dilewati. Satu barang hanya di satu kelompok, 1 sampai 10 kelompok. Satu kali simpan menjadi satu log.
30. Pembatalan per barang hanya jika baris harga dari log masih baris terakhir barang itu (urut `effective_from`, lalu `id`), jika tidak barang dilewati dengan alasan. Yang belum berlaku dihapus bersama baris harga pelanggan milik log. Yang sudah berlaku dikembalikan dengan baris baru berisi harga lama, berlaku sekarang. Status log ("Dibatalkan", "Sebagian dibatalkan", "Terjadwal", "Berlaku") dihitung, tidak disimpan.

Laporan:

31. Laporan hanya menghitung transaksi `confirmed`. Barang terlaris dipisah eceran dan grosir menurut jenis penjualan nota.
32. Peringatan belum lunas menampilkan transaksi `confirmed` berstatus `unpaid` atau `partial` dari semua tanggal, terlama di atas, paling banyak 10 dengan tautan ke daftar lengkap, di beranda dan laporan harian.

## 9. Daftar rute

Semua rute selain login memakai middleware `auth`. Tidak ada rute JSON.

| Method | URL | Nama rute |
|---|---|---|
| GET | `/login` | `login` |
| POST | `/login` | `login.store` |
| POST | `/logout` | `logout` |
| GET | `/` | `dashboard` |
| GET | `/reports/daily` | `reports.daily` |
| GET | `/transactions` | `transactions.index` |
| GET | `/transactions/create` | `transactions.create` |
| POST | `/transactions` | `transactions.store` |
| GET | `/transactions/bulk` | `transactions.bulk` |
| POST | `/transactions/bulk` | `transactions.bulk.store` |
| PUT | `/transactions/bulk/draft` | `transactions.bulk.draft.store` |
| DELETE | `/transactions/bulk/draft` | `transactions.bulk.draft.destroy` |
| GET | `/transactions/{transaction}` | `transactions.show` |
| PUT | `/transactions/{transaction}` | `transactions.update` |
| GET | `/transactions/{transaction}/edit` | `transactions.edit` |
| DELETE | `/transactions/{transaction}` | `transactions.destroy` (hanya draf) |
| POST | `/transactions/{transaction}/cancel` | `transactions.cancel` |
| POST | `/transactions/{transaction}/archive` | `transactions.archive` |
| POST | `/transactions/{transaction}/unarchive` | `transactions.unarchive` |
| POST | `/transactions/{transaction}/payment-status` | `transactions.payment-status` |
| resource | `/customers` | `customers.*` (lengkap) |
| POST | `/customers/{customer}/prices` | `customers.prices.store` |
| POST | `/customers/{customer}/prices/{product}/stop` | `customers.prices.stop` |
| GET | `/products/bulk-price` | `products.bulk-price.create` |
| POST | `/products/bulk-price/preview` | `products.bulk-price.preview` |
| POST | `/products/bulk-price` | `products.bulk-price.store` |
| GET | `/products/bulk-price/logs` | `products.bulk-price.logs.index` |
| GET | `/products/bulk-price/logs/{bulkPriceChange}` | `products.bulk-price.logs.show` |
| POST | `/products/bulk-price/logs/{bulkPriceChange}/cancel` | `products.bulk-price.logs.cancel` |
| POST | `/products/bulk-price/logs/{bulkPriceChange}/items/{bulkPriceChangeItem}/cancel` | `products.bulk-price.logs.items.cancel` |
| POST | `/products/bulk-action` | `products.bulk-action` |
| resource | `/products` | `products.*` (tanpa `destroy`) |
| POST | `/products/{product}/prices` | `products.prices.store` |
| POST | `/products/{product}/mark-reviewed` | `products.mark-reviewed` |

Rute `/transactions/create` dan `/transactions/bulk...` didaftarkan sebelum `/transactions/{transaction}`. Rute `/products/bulk-price...` dan `/products/bulk-action` didaftarkan sebelum `Route::resource('products', ...)`.

## 10. Batas tanggung jawab kelas

| Kelas atau file | Satu-satunya tempat untuk |
|---|---|
| `App\Services\TransactionService` | membuat (`confirmed` atau `draft`, `input_source` `form` atau `bulk`), mengubah (dengan pemeriksaan `$version`), menghapus draf, membatalkan, mengarsipkan dan mengeluarkan dari arsip, mengubah status bayar, rumus subtotal |
| `App\Models\Transaction::isEditable()` | aturan kapan transaksi boleh diubah |
| `App\Services\ProductService` | membuat `Product` dan `ProductPrice`, `normalizeName`, `priceAt`, `normalizeTags`, `syncTags` |
| `App\Services\ProductSearchService` | mencari barang tahan salah ketik (`matchingIds`) |
| `App\Services\ProductBulkService` | aksi massal di daftar barang (`apply`, `summary`) |
| `App\Services\CustomerService` | mencari atau membuat `Customer` dari form transaksi, `normalizeText` |
| `App\Services\CustomerPriceService` | membaca dan membuat `CustomerPrice` |
| `App\Services\BulkPriceService` | menghitung, menyimpan, mencatat log, dan membatalkan ubah harga massal. Satu-satunya tempat yang boleh menghapus baris harga |
| `App\Services\DailyReportService` | angka laporan harian, barang terlaris (semua, eceran, grosir), peringatan belum lunas (`outstanding`) |
| `App\Services\FormCatalogService` | barang, harga, pelanggan, dan harga pelanggan yang dimuat bersama form |
| `App\Http\Controllers\BulkTransactionController` | halaman input transaksi terlewat, simpan semua nota, dan drafnya |
| `App\Http\Controllers\BulkPriceLogController` | halaman log ubah harga massal dan tombol batalkan |
| `App\Support\Props` | bentuk data untuk halaman React, termasuk `transactionForm()` untuk form ubah |
| `App\Support\Format`, `App\Support\Parse` | `number_format`, dan mengubah isian form menjadi angka |
| `resources/js/lib/catalog.ts` | pencarian dan harga acuan di browser untuk form |
| `resources/js/components/connection-banner.tsx` | peringatan koneksi dan kejadian `networkError` dari Inertia |
| `resources/js/components/product-picker.tsx` | memilih satu barang dengan kolom cari |

## 11. Struktur folder

```
app/Enums/                 ProductStatus, TransactionStatus, PaymentStatus, Channel (hanya Store), SaleType
app/Http/Controllers/      satu controller per bagian
app/Http/Middleware/       HandleInertiaRequests (prop bersama: appName, auth, flash, shop)
app/Models/                Product, ProductPrice, Tag, Customer, CustomerPrice, Transaction, TransactionItem,
                           BulkTransactionDraft, BulkPriceChange, BulkPriceChangeItem, User
app/Services/              ProductService, ProductSearchService, ProductBulkService, CustomerService, CustomerPriceService,
                           TransactionService, BulkPriceService, DailyReportService, FormCatalogService
app/Support/               Format, Parse, Phone, Props
config/shop.php            nama aplikasi, daftar satuan, satuan desimal, batas angka, data akun pemilik
lang/id/validation.php     pesan galat bahasa Indonesia
resources/views/           inertia.blade.php (satu-satunya view Blade)
resources/css/tailwind.css tema, varian ios: dan keyboard:, aturan tabel bertumpuk
resources/js/app.tsx       titik masuk React
resources/js/pages/        halaman (auth, dashboard, reports, products, customers, transactions)
resources/js/layouts/      app-layout, guest-layout
resources/js/components/   ui/ (shadcn), form dan komponen bersama
resources/js/lib/          format, search, catalog, phone, limits, transaction-form, bulk-form, bulk-save,
                           bulk-price-log, product-picker, navigation, platform, keyboard, remove-offline-data, utils
resources/js/hooks/        use-online
resources/js/types/        index (data dari server)
public/manifest.webmanifest, public/icons/, scripts/make-icons.mjs   ikon di layar utama HP
tests/Feature/             tes PHPUnit per bagian
tests/Unit/                tes Format, Parse, Phone
tests/js/                  tes Vitest
tests/e2e/                 tes Playwright, pembantu di helpers.js
docs/instruksi/            aturan dan file tugas
```

## 12. Tes

- Halaman React diuji di PHPUnit dengan `assertInertia()` (nama komponen dan props), bukan `assertSee()`. Import: `use Inertia\Testing\AssertableInertia as Assert;`.
- Tes PHP yang membuat transaksi "hari ini" memakai waktu tetap (`$this->travelTo(today()->setTime(14, 0))`). Beberapa tes lama tanpa waktu tetap bisa gagal antara pukul 00.00 dan 01.00 WIB; jalankan ulang di jam lain.
- Logika TypeScript (form, pencarian, harga, batas angka, navigasi, keyboard) diuji dengan Vitest di `tests/js/`. `tests/js/parity.test.ts` dan `tests/Feature/ParityTest.php` memakai `tests/fixtures/parity.json` untuk memastikan aturan browser dan server sama.
- Tes e2e berjalan di emulasi HP (Pixel 5), satu worker, server sendiri di port 8001 dengan `database/e2e.sqlite`. Pindah halaman lewat Inertia tidak memuat ulang browser, jadi tes menunggu sesuatu yang hanya ada di halaman tujuan (`toHaveURL`, judul `h1`, `toHaveText`) sebelum membaca isi.
- Internet putus ditiru dengan `context.setOffline(true)`. Aturan tes tampilan ada di `00b-aturan-tampilan.md` bagian 6.
- Jumlah tes saat ini: 393 PHPUnit, 82 Vitest, 106 e2e (termasuk project `setup`). `npm run check`: 0 galat, paling banyak 12 peringatan.
- Tes lama hanya diubah atau dihapus jika file tugas menyebutnya satu per satu. Jangan melemahkan, melewati (`skip`), atau menghapus tes agar lulus.

## 13. Cara mengerjakan satu tugas

1. Baca file tugas sampai habis sebelum menulis kode. Pastikan prasyaratnya terpenuhi. Jika belum, berhenti dan laporkan.
2. Kerjakan langkah demi langkah sesuai urutan. File tugas memakai dua bentuk:
   - **Isi lengkap file**: untuk file baru atau file yang diganti seluruhnya. Salin persis.
   - **Ganti ... menjadi ...**: cari teks di blok "Ganti" (persis, termasuk spasi di awal baris; teks itu hanya muncul sekali di file), lalu ganti dengan blok "menjadi". Kerjakan berurutan dari atas. Jika satu blok tidak ditemukan, berhenti dan laporkan.
3. Rapikan format **hanya** file yang Anda ubah atau buat: `npx vp fmt <file>` dan `vendor/bin/pint <file.php>`. Jangan menjalankan `npm run check:fix` atau `composer lint` untuk seluruh proyek.
4. Tulis semua tes yang diminta.
5. Jalankan kriteria selesai: `composer lint:check`, `composer types:check`, `npm run check` (tanpa galat, peringatan tidak bertambah), `npm run typecheck`, `npm run test:unit`, `npm run build`, `php artisan test`, dan `npm run test:e2e`, ditambah perintah lain di file tugas.
6. Jika ada tes gagal, perbaiki kodenya.
7. Tulis laporan selesai.

## 14. Format laporan selesai

```
Tugas: <nomor dan judul>
File dibuat: <daftar>
File diubah: <daftar>
File dihapus: <daftar, atau "tidak ada">
Hasil composer lint:check / types:check: <berhasil atau gagal>
Hasil npm run check: <jumlah galat dan peringatan>
Hasil npm run typecheck: <berhasil atau gagal>
Hasil npm run test:unit: <jumlah lulus dan gagal>
Hasil npm run build: <berhasil atau gagal>
Hasil php artisan test: <jumlah lulus dan gagal>
Hasil npm run test:e2e: <jumlah lulus dan gagal, atau "tidak dijalankan" beserta alasannya>
Kriteria selesai: <tiap butir, terpenuhi atau tidak>
Pemeriksaan manual: <apa yang dilihat di browser, atau "tidak diperiksa">
Hal yang tidak bisa dikerjakan atau menyimpang dari instruksi: <daftar, atau "tidak ada">
```

Jika ada langkah yang tidak benar-benar diperiksa, misalnya tampilan di browser, tulis apa adanya.

## 15. Larangan

- Jangan mengerjakan tugas berikutnya sebelum diminta.
- Jangan mengubah migrasi lama. Perubahan skema memakai migrasi baru.
- Jangan memasang paket yang tidak diminta file tugas, starter kit Laravel, Livewire, Bootstrap, jQuery, Alpine, Sass, pustaka grafik, atau CDN.
- Jangan memakai `npx shadcn` atau generator kode lain. Semua file ditulis sesuai file tugas.
- Jangan membuat service worker, rute JSON, atau penyimpanan isian di browser.
- Jangan menaruh logika simpan transaksi di controller atau komponen React. Server tetap sumber kebenaran.
- Jangan mengembalikan pilihan saluran, tombol "+ Tambah barang", atau nama "kategori".
- Jangan menulis teks antarmuka dalam bahasa Inggris.
- Jangan menulis kata sandi atau rahasia di dalam kode.
- Jangan mengubah file yang tidak disebut di "Yang dibuat", "Yang diubah", atau "Yang dihapus" pada file tugas.
