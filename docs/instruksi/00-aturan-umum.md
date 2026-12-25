# Aturan Umum

Baca file ini sampai habis sebelum mengerjakan file tugas mana pun. Aturan di sini berlaku untuk semua tugas.

> **Tugas 43 dan sesudahnya:** setelah file ini, baca juga `00b-aturan-react-offline.md`. File itu mengubah sebagian aturan di sini (tech stack, paket, Tailwind, Livewire, mode offline) untuk migrasi ke Inertia + React dan offline-first. Jika bertentangan, `00b` yang berlaku.
>
> **Tugas 61 dan sesudahnya:** setelah `00b`, baca juga `00c-aturan-tampilan-tiga-layar.md` (tiga tampilan untuk HP, tablet, dan laptop). Jika bertentangan, `00c` yang berlaku.
>
> **Tugas 81 dan sesudahnya:** fitur offline (PWA, database lokal, sinkronisasi) dihapus. Setelah `00b`, baca juga `00f-aturan-tanpa-offline.md`. Bagian 3 file itu menyebut aturan mana di sini yang tidak berlaku lagi. Jika bertentangan, `00f` yang berlaku.

## 1. Peran Anda

Anda adalah programmer Laravel. Anda mengerjakan satu file tugas dalam satu waktu. Kerjakan persis yang tertulis. Jangan menambah fitur, paket, tabel, atau kolom yang tidak diminta.

Jika instruksi tidak bisa dijalankan (perintah gagal, file tidak ada, atau dua instruksi bertentangan), berhenti dan laporkan masalahnya. Jangan mengarang jalan keluar sendiri.

## 2. Tentang aplikasi

Aplikasi pencatatan penjualan untuk satu toko kecil. Pemilik toko memindahkan catatan dari nota kertas ke aplikasi ini lewat HP. Sejak tugas 32 semua pemesanan lewat satu pintu (Toko), tanpa saluran WhatsApp atau telepon.

Prinsip utamanya disebut transaction-first: pengguna langsung mencatat transaksi. Barang dan harga yang belum ada dibuat pada saat transaksi dicatat, di layar yang sama.

## 3. Lingkup

Yang dibuat:

- Login satu pengguna.
- Barang dan riwayat harganya.
- Pelanggan.
- Transaksi penjualan dan itemnya.
- Laporan harian.
- Draf transaksi, dan mengubah transaksi yang belum dibayar (sejak tugas 15 dan 16).
- Harga pelanggan, yaitu harga tetap per pelanggan per barang (sejak tugas 17 dan 18).
- Ubah harga massal dalam rupiah untuk banyak barang sekaligus (sejak tugas 19). Pencarian di halaman itu menyaring daftar di browser, jadi centang tidak hilang (sejak tugas 31).
- Cari barang tahan salah ketik, dikerjakan di PHP tanpa layanan luar (sejak tugas 28).
- Input transaksi terlewat: banyak nota dicatat dalam satu tabel lalu disimpan sekali tekan (sejak tugas 30). Isian tabel bisa disimpan sebagai satu draf (sejak tugas 39).
- Tag barang berupa chip, satu barang boleh punya banyak tag (sejak tugas 33, bernama "kategori" sampai tugas 40, "tag" sejak tugas 41).
- Jenis penjualan Eceran atau Grosir per nota, dengan bawaan per pelanggan (sejak tugas 34).
- Arsip untuk transaksi yang dibatalkan (sejak tugas 35).
- Peringatan transaksi belum lunas di beranda dan laporan harian (sejak tugas 36).
- Barang terlaris dipisah eceran dan grosir di laporan harian (sejak tugas 37).
- Baris barang kosong muncul sendiri di form transaksi dan input transaksi terlewat, tanpa tombol "+ Tambah barang" (sejak tugas 38).
- Nama aplikasi di navbar dan judul tab selalu "Catatan Toko" dari `config('shop.name')` (sejak tugas 40).
- Aksi massal di daftar barang: tambah/hapus tag, ubah status, tandai sudah diperiksa, ubah satuan untuk barang yang dicentang atau semua hasil filter (sejak tugas 42).

Yang TIDAK dibuat. Jangan membuatnya walaupun terlihat berguna:

- Stok, pembelian, stok opname.
- Unggah foto nota, pembacaan chat WhatsApp, antrean review.
- Gabung barang.
- Cetak struk. Ekspor CSV selain barang (ekspor dan impor CSV barang sudah ada).
- Pendaftaran pengguna, lupa kata sandi, peran dan hak akses.
- Mode offline dan PWA (dibuat di tugas 51 sampai 58, dihapus lagi di tugas 82 sampai 85, lihat `00f-aturan-tanpa-offline.md`).
- API JSON (pengecualian `/sync/pull` dan `/sync/push` hanya dari tugas 51 sampai 84).
- Menghapus transaksi yang sudah dikonfirmasi atau dibatalkan. Yang boleh dihapus hanya draf.
- Mesin atau layanan pencarian luar (Algolia, Meilisearch, Typesense, Laravel Scout) dan full text search khusus database.
- Harga pelanggan dalam bentuk potongan atau persen, dan perubahan harga massal dalam persen.
- Saluran pemesanan selain Toko (WhatsApp, telepon, dan lainnya). Dihapus di tugas 32, jangan dikembalikan.
- Harga terpisah untuk eceran dan grosir. Jenis penjualan hanya label nota untuk laporan (tugas 34).
- Menghapus transaksi yang diarsipkan. Arsip hanya menyembunyikan (tugas 35).

## 4. Tech stack

| Bagian | Pilihan |
|---|---|
| PHP | 8.3 atau lebih baru |
| Framework | Laravel 13 |
| Tampilan | Blade |
| UI kit | Bootstrap 5.3, dipasang lewat npm dan Vite |
| Interaksi form | Livewire 4, gaya class-based. Hanya dua komponen: `TransactionForm` dan `BulkTransactionForm` (sejak tugas 30) |
| Database | SQLite (bawaan). Kode harus tetap jalan di MySQL |
| Tes | PHPUnit bawaan Laravel |

Paket yang boleh dipasang hanya: `livewire/livewire`, `bootstrap`, `@popperjs/core`. Jangan memasang paket lain.

Proyek juga punya tes e2e Playwright di `tests/e2e/`, dijalankan dengan `npm run test:e2e`. Paket `@playwright/test` sudah terpasang, jangan menghapus atau memperbaruinya. Tes e2e hanya diubah jika file tugas memintanya (pertama kali di tugas 11).

## 5. Hal yang berbeda dari versi lama

Pengetahuan Anda mungkin berasal dari Laravel dan Livewire versi lama. Ikuti aturan berikut.

Laravel 13:

- Tidak ada `app/Http/Kernel.php`. Middleware diatur di `bootstrap/app.php`.
- Model memakai atribut PHP, contohnya `#[Fillable(['name', 'email'])]`. Lihat `app/Models/User.php` dan tiru gayanya.
- Cast ditulis sebagai method `casts()`, bukan properti `$casts`.
- Proyek baru memakai Tailwind. Tugas 01 menggantinya dengan Bootstrap. Setelah itu jangan memakai kelas Tailwind.
- Tampilan pagination bawaan memakai Tailwind. Tugas 01 mengubahnya ke Bootstrap dengan `Paginator::useBootstrapFive()`.

Livewire 4:

- Perintah `php artisan make:livewire` secara bawaan membuat komponen satu file dengan awalan emoji petir. JANGAN pakai format itu.
- Selalu buat komponen dengan `php artisan make:livewire NamaKomponen --class`. Hasilnya dua file: `app/Livewire/NamaKomponen.php` dan `resources/views/livewire/nama-komponen.blade.php`.
- Komponen ditanam di view Blade biasa dengan `<livewire:nama-komponen />`.
- Jangan memakai `Route::livewire()`. Jangan menjalankan `php artisan livewire:layout`. Semua halaman dilayani controller biasa.
- `wire:model="x"` tidak mengirim data ke server sampai ada aksi. Agar langsung terkirim, pakai `wire:model.live="x"`.
- Agar terkirim saat kursor keluar dari kolom, pakai `wire:model.live.blur="x"`. `wire:model.blur` saja tidak mengirim ke server.
- Livewire sudah membawa Alpine.js. Jangan memasang Alpine lagi.
- Setiap elemen di dalam `@foreach` pada view Livewire wajib punya `wire:key` yang unik.

## 6. Konvensi kode

- Nama kelas, tabel, kolom, variabel, dan rute memakai bahasa Inggris.
- Semua teks yang dilihat pengguna memakai bahasa Indonesia: label, tombol, pesan galat, pesan sukses.
- Uang disimpan sebagai bilangan bulat dalam rupiah. Jangan memakai `float` atau `decimal` untuk uang.
- Uang ditampilkan dengan `App\Support\Format::rupiah()`. Contoh hasil: `Rp248.000`.
- Jumlah barang ditampilkan dengan `App\Support\Format::quantity()`. Contoh hasil: `2` dan `0,5`.
- Nomor HP dinormalkan dengan `App\Support\Phone::normalize()` sebelum disimpan atau dicari.
- Isian angka dari form dirapikan dengan `App\Support\Parse` sebelum divalidasi: `Parse::quantity()` untuk jumlah (koma dan titik sama-sama tanda desimal, sejak tugas 12) dan `Parse::rupiah()` untuk uang (titik ribuan dibuang, sejak tugas 13).
- Kolom uang di form memakai `type="text"`, `inputmode="numeric"`, dan atribut `data-rupiah`, dengan nilai awal dari `Format::thousands()`. Kolom jumlah memakai `type="text"`. Jangan memakai `type="number"` untuk uang atau jumlah (sejak tugas 12 dan 13).
- Nama barang disimpan dalam huruf besar lewat `ProductService::normalizeName()` (sejak tugas 14).
- Nama dan alamat pelanggan disimpan huruf besar lewat `CustomerService::normalizeText()`, dan ditampilkan dengan `Customer::displayName()` sebagai "NAMA - ALAMAT" (sejak tugas 24).
- Zona waktu aplikasi `Asia/Jakarta`. Tanggal ditampilkan dengan format `d/m/Y H:i`.
- Nilai status memakai enum PHP di `app/Enums`. Jangan menulis teks status langsung di banyak tempat.
- Controller tipis: validasi, panggil service atau model, kembalikan view atau redirect.
- Pencarian barang (form transaksi dan daftar barang) wajib lewat `App\Services\ProductSearchService::matchingIds()`. Jangan menulis `LIKE` baru untuk nama barang (sejak tugas 28). Pengecualian: halaman ubah harga massal menyaring di browser dengan `bulk-price-filter.js` (cocok sebagian, tanpa permintaan ke server), agar centang tidak hilang (sejak tugas 31).
- Kolom cari di form transaksi memakai `wire:model.live.debounce.300ms` dan jalan sejak huruf pertama. Jangan menambah syarat minimal huruf (sejak tugas 27).
- Semua penulisan data transaksi wajib lewat `App\Services\TransactionService`. Controller dan komponen Livewire tidak boleh membuat `Transaction` atau `TransactionItem` sendiri. Ini juga berlaku untuk `BulkTransactionForm`, yang menyimpan setiap nota lewat `TransactionService::create($data, TransactionStatus::Confirmed, 'bulk')` (sejak tugas 30).
- Tag barang ditulis lewat `ProductService::syncTags()`, yang merapikan nama (`normalizeTags`) dan memakai ulang tag yang sama tanpa beda huruf besar/kecil. Jangan menulis ke tabel `tags` atau `product_tag` langsung dari controller (sejak tugas 33, nama "tag" sejak tugas 41). Kata "kategori" tidak dipakai lagi, baik di layar maupun di kode.
- Nama aplikasi di view memakai `config('shop.name')`, bukan `config('app.name')` (sejak tugas 40).
- Perubahan massal pada barang (tag, status, satuan) wajib lewat `App\Services\ProductBulkService::apply()`. Filter daftar barang dibentuk hanya di `ProductController::filteredQuery()`, dipakai daftar barang dan aksi massal (sejak tugas 42).
- Kolom chip di form memakai atribut `data-chip-input="nama[]"` dan `resources/js/chip-input.js`. Jangan membuat elemen chip dengan `innerHTML` (sejak tugas 33).
- Daftar transaksi dan halaman pelanggan menyembunyikan transaksi arsip lewat scope `Transaction::notArchived()`. Arsip hanya tampil dengan filter status `archived` (sejak tugas 35).
- Semua view memakai `@extends('layouts.app')` dan `@section('content')`.
- Semua form `POST`, `PUT`, `DELETE` memakai `@csrf`.
- Tampilan dirancang untuk layar HP lebih dulu (sejak tugas 61 juga disusun ulang untuk tablet dan laptop, lihat `00c`). Pakai komponen Bootstrap: `card`, `list-group`, `table-responsive`, `btn`, `form-control`, `form-select`, `badge`, `alert`.
- Jangan menulis SQL khusus satu database. Pakai query builder dan Eloquent.

## 7. Kamus istilah

Dokumen desain memakai bahasa Indonesia. Kode memakai bahasa Inggris.

| Istilah Indonesia | Model | Tabel |
|---|---|---|
| Barang | `Product` | `products` |
| Riwayat harga | `ProductPrice` | `product_prices` |
| Pelanggan | `Customer` | `customers` |
| Transaksi | `Transaction` | `transactions` |
| Item transaksi | `TransactionItem` | `transaction_items` |
| Harga pelanggan | `CustomerPrice` | `customer_prices` |
| Tag (sejak tugas 33, bernama kategori sampai tugas 40) | `Tag` | `tags`, dengan tabel penghubung `product_tag` (sejak tugas 41) |
| Draf input transaksi terlewat (sejak tugas 39) | `BulkTransactionDraft` | `bulk_transaction_drafts` |

| Istilah Indonesia | Kolom |
|---|---|
| Nama | `name` |
| Satuan | `unit` |
| Tag | `tags` (relasi `Product::tags()`, sejak tugas 41. Sebelumnya `categories` dan kolom lama `products.category`, keduanya sudah dihapus) |
| Kode | `code` |
| Harga jual | `sell_price` |
| Harga modal | `cost_price` |
| Berlaku sejak | `effective_from` |
| Nomor HP | `phone` |
| Alamat | `address` |
| Catatan | `note` |
| Nomor transaksi | `number` |
| Tanggal transaksi | `transacted_at` |
| Saluran | `channel` (selalu `store` sejak tugas 32) |
| Jenis penjualan | `sale_type` (di `transactions` dan `customers`, sejak tugas 34) |
| Diarsipkan pada | `archived_at` (sejak tugas 35) |
| Status bayar | `payment_status` |
| Jumlah | `quantity` |
| Harga satuan (harga saat itu) | `unit_price` |
| Harga daftar | `list_price` |
| Harga pelanggan (salinan di item transaksi) | `customer_price` |
| Diskon | `discount` |
| Sudah dibayar | `paid_amount` |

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

## 8. Aturan bisnis inti

1. Setiap item transaksi wajib terhubung ke satu barang. Tidak ada item berupa teks bebas.
2. Harga adalah riwayat. Perubahan harga menambah baris baru di `product_prices`. Baris lama tidak pernah diubah atau dihapus. Sejak tugas 17, aturan yang sama berlaku untuk harga pelanggan di `customer_prices`.
3. Harga yang berlaku untuk suatu barang adalah baris `product_prices` dengan `effective_from` terbaru yang tidak melewati waktu sekarang.
4. Item transaksi menyimpan salinan harga (`unit_price`), harga daftar saat itu (`list_price`), dan satuan (`unit`). Nota lama tidak berubah ketika harga barang berubah.
5. Barang yang dibuat dari form transaksi berstatus `needs_review`. Barang yang dibuat dari halaman barang berstatus `active`.
6. Jika harga barang lama diubah di form transaksi, bawaannya hanya berlaku untuk nota itu. Riwayat harga bertambah hanya jika pengguna memilih "Jadikan harga baru" (harga umum) atau, sejak tugas 18, "Jadikan harga pelanggan".
7. Simpan transaksi bersifat utuh: barang baru, harga baru, pelanggan baru, transaksi, dan itemnya tersimpan semua atau tidak sama sekali.
8. Isi transaksi hanya bisa diubah jika `Transaction::isEditable()` bernilai `true`: berstatus `draft`, atau berstatus `confirmed` dengan status bayar `unpaid`. Transaksi yang sudah `partial`, `paid`, atau `cancelled` tidak bisa diubah isinya. (Sebelum tugas 15: transaksi `confirmed` sama sekali tidak bisa diubah isinya.)
9. Laporan hanya menghitung transaksi berstatus `confirmed`.
10. Barang yang sudah dipakai di transaksi tidak bisa dihapus dan satuannya tidak bisa diubah.
11. Nomor HP pelanggan unik. Pencocokan pelanggan memakai nomor HP yang sudah dinormalkan.
12. Jumlah barang boleh desimal (paling banyak 3 angka di belakang koma) hanya untuk satuan di `Unit::decimalNames()` (diatur di halaman Pengaturan, tabel `units`). Satuan lain wajib bilangan bulat (sejak tugas 12).
13. Hanya draf yang boleh dihapus. Draf tidak masuk laporan (sejak tugas 15).
14. Urutan harga di nota: harga khusus per nota (yang diketik di form), lalu harga pelanggan, lalu harga umum. Harga pelanggan berupa angka tetap. `list_price` di item transaksi tetap salinan harga umum, dan `customer_price` salinan harga pelanggan (sejak tugas 17 dan 18).
15. Perubahan harga massal tidak boleh berlaku mundur, dan ditolak seluruhnya jika ada harga yang menjadi di bawah Rp0 (sejak tugas 19).
16. Setiap transaksi menyimpan `paid_amount`: Lunas sama dengan total, Belum bayar 0, Sebagian diisi pemilik (lebih dari Rp0 dan kurang dari total). Piutang adalah total dikurangi `paid_amount`. Tidak ada tabel cicilan (sejak tugas 26).
17. Transaksi baru yang tanggalnya tidak diubah manual disimpan dengan waktu saat simpan di server. Mengubah draf atau transaksi tidak mengubah tanggalnya kecuali pemilik memintanya (sejak tugas 25).
18. Transaksi dari halaman input transaksi terlewat disimpan dengan `input_source` `bulk` dan status `confirmed`. Harga bawaan, `list_price`, dan `customer_price`-nya diambil pada tanggal transaksi (`ProductService::priceAt`, `CustomerPriceService::priceAt`). Halaman itu tidak membuat barang atau pelanggan baru dan tidak pernah menambah riwayat harga. Setiap nota disimpan sendiri-sendiri: nota yang salah ditolak utuh, nota lain tetap tersimpan (sejak tugas 30).
19. Semua transaksi memakai saluran `store`. Enum `Channel` hanya punya `Store`. Tidak ada pilihan saluran di form, filter, maupun laporan (sejak tugas 32).
20. Satu barang boleh punya 0 sampai 10 tag, masing-masing paling panjang 50 huruf. Filter tag di daftar barang memakai logika ATAU: barang tampil jika punya salah satu tag yang dipilih (sejak tugas 33, nama "tag" sejak tugas 41).
21. Setiap transaksi punya jenis penjualan `retail` (Eceran) atau `wholesale` (Grosir), dipilih per nota. Pelanggan punya jenis penjualan bawaan yang otomatis mengisi pilihan nota saat pelanggan dipilih, dan tetap bisa diganti. Bawaan untuk pembeli umum adalah Eceran, dan transaksi lama diisi Eceran. Jenis penjualan tidak mengubah harga (sejak tugas 34).
22. Hanya transaksi `cancelled` yang bisa diarsipkan (`archived_at` diisi). Arsip disembunyikan dari daftar transaksi dan halaman pelanggan, dan bisa dikeluarkan lagi. Arsip tidak dihapus dan tidak masuk hitungan apa pun di laporan (sejak tugas 35).
23. Peringatan belum lunas menampilkan transaksi `confirmed` dengan status bayar `unpaid` atau `partial` dari semua tanggal, terlama di atas, di beranda dan laporan harian (sejak tugas 36).
24. Barang terlaris di laporan harian dipisah menurut jenis penjualan nota: eceran dan grosir (sejak tugas 37).
25. Di form transaksi dan input transaksi terlewat selalu ada tepat satu baris barang kosong di paling bawah. Baris kosong tidak pernah disimpan (sejak tugas 38).
26. Input transaksi terlewat punya paling banyak satu draf, disimpan di `bulk_transaction_drafts` lewat tombol "Simpan draf". Draf ini bukan transaksi dan tidak masuk laporan. Draf dihapus setelah semua nota tersimpan atau lewat "Buang draf" (sejak tugas 39).
27. Aksi massal barang berlaku untuk barang yang dicentang atau semua barang hasil filter, tidak pernah untuk barang `merged`, dan disimpan dalam satu `DB::transaction`. Barang yang tidak bisa diubah dilewati dengan alasan: satuan barang yang sudah dipakai di transaksi (aturan 10), satuan yang membuat nama dan satuan kembar, atau tag yang akan lebih dari 10. Aksi massal tidak mengubah nama atau harga (sejak tugas 42).

## 9. Daftar rute

Semua rute selain login wajib memakai middleware `auth`.

| Method | URL | Nama rute | Dibuat di tugas |
|---|---|---|---|
| GET | `/login` | `login` | 03 |
| POST | `/login` | `login.store` | 03 |
| POST | `/logout` | `logout` | 03 |
| GET | `/` | `dashboard` | 01, dilengkapi di 09 |
| GET | `/products` | `products.index` | 04 |
| GET | `/products/bulk-price` | `products.bulk-price.create` | 19 |
| POST | `/products/bulk-price/preview` | `products.bulk-price.preview` | 19 |
| POST | `/products/bulk-price` | `products.bulk-price.store` | 19 |
| GET | `/products/bulk-price/logs` | `products.bulk-price.logs.index` | 78 |
| GET | `/products/bulk-price/logs/{bulkPriceChange}` | `products.bulk-price.logs.show` | 78 |
| POST | `/products/bulk-price/logs/{bulkPriceChange}/cancel` | `products.bulk-price.logs.cancel` | 79 |
| POST | `/products/bulk-price/logs/{bulkPriceChange}/items/{bulkPriceChangeItem}/cancel` | `products.bulk-price.logs.items.cancel` | 79 |
| GET | `/products/create` | `products.create` | 04 |
| POST | `/products` | `products.store` | 04 |
| GET | `/products/{product}` | `products.show` | 04 |
| GET | `/products/{product}/edit` | `products.edit` | 04 |
| PUT | `/products/{product}` | `products.update` | 04 |
| POST | `/products/{product}/prices` | `products.prices.store` | 04 |
| POST | `/products/{product}/mark-reviewed` | `products.mark-reviewed` | 04 |
| POST | `/products/bulk-action` | `products.bulk-action` | 42 |
| GET | `/products/export` | `products.export` | setelah 103 |
| GET | `/products/import` | `products.import.create` | setelah 103 |
| POST | `/products/import/preview` | `products.import.preview` | setelah 103 |
| POST | `/products/import` | `products.import.store` | setelah 103 |
| GET | `/customers` | `customers.index` | 05 |
| GET | `/customers/create` | `customers.create` | 05 |
| POST | `/customers` | `customers.store` | 05 |
| GET | `/customers/{customer}` | `customers.show` | 05 |
| GET | `/customers/{customer}/edit` | `customers.edit` | 05 |
| PUT | `/customers/{customer}` | `customers.update` | 05 |
| DELETE | `/customers/{customer}` | `customers.destroy` | 05 |
| POST | `/customers/{customer}/prices` | `customers.prices.store` | 17 |
| POST | `/customers/{customer}/prices/{product}/stop` | `customers.prices.stop` | 17 |
| GET | `/transactions` | `transactions.index` | 08 |
| GET | `/transactions/create` | `transactions.create` | 07 |
| POST | `/transactions` | `transactions.store` | 81 |
| GET | `/transactions/bulk` | `transactions.bulk` | 30 |
| POST | `/transactions/bulk` | `transactions.bulk.store` | 81 |
| PUT | `/transactions/bulk/draft` | `transactions.bulk.draft.store` | 81 |
| DELETE | `/transactions/bulk/draft` | `transactions.bulk.draft.destroy` | 81 |
| GET | `/transactions/{transaction}` | `transactions.show` | 08 |
| PUT | `/transactions/{transaction}` | `transactions.update` | 81 |
| GET | `/transactions/{transaction}/edit` | `transactions.edit` | 15 |
| DELETE | `/transactions/{transaction}` | `transactions.destroy` | 15 |
| POST | `/transactions/{transaction}/cancel` | `transactions.cancel` | 08 |
| POST | `/transactions/{transaction}/archive` | `transactions.archive` | 35 |
| POST | `/transactions/{transaction}/unarchive` | `transactions.unarchive` | 35 |
| POST | `/transactions/{transaction}/payment-status` | `transactions.payment-status` | 08 |
| GET | `/reports/daily` | `reports.daily` | 09 |

Rute `/transactions/create` dan `/transactions/bulk` harus didaftarkan sebelum `/transactions/{transaction}`. Rute `/products/bulk-price` (termasuk `/products/bulk-price/logs...` sejak tugas 78) dan `/products/bulk-action` harus didaftarkan sebelum `Route::resource('products', ...)`.

## 10. Struktur folder

```
app/
  Enums/            ProductStatus, TransactionStatus, PaymentStatus, Channel (hanya Store sejak tugas 32), SaleType (sejak tugas 34)
  Http/Controllers/ satu controller per bagian
  Livewire/         TransactionForm, BulkTransactionForm (sejak tugas 30)
  Models/           Product, ProductPrice, Customer, CustomerPrice, Transaction, TransactionItem, User,
                    Tag (sejak tugas 41, menggantikan Category dari tugas 33), BulkTransactionDraft (sejak tugas 39)
  Services/         ProductService, ProductSearchService, ProductBulkService (sejak tugas 42), CustomerService, CustomerPriceService, TransactionService, BulkPriceService, DailyReportService
  Support/          Format, Parse, Phone
config/shop.php     nama aplikasi (sejak tugas 40), batas angka, dan data akun pemilik
resources/views/
  layouts/app.blade.php
  auth/ products/ customers/ transactions/ reports/ livewire/
resources/js/       app.js, rupiah.js (titik ribuan, sejak tugas 13), check-all.js ("Pilih semua" untuk kotak yang tampil, sejak tugas 19 dan 31),
                    clear-default.js (Jumlah dan Diskon kosong saat difokus pertama kali, sejak tugas 21),
                    live-clock.js (tanggal transaksi berjalan, sejak tugas 25),
                    bulk-price-filter.js (saring daftar ubah harga massal tanpa muat ulang, sejak tugas 31),
                    chip-input.js (kolom tag berbentuk chip, sejak tugas 33),
                    product-bulk.js (aksi massal di daftar barang, sejak tugas 42)
tests/Feature/      satu file tes per bagian
tests/Unit/         tes untuk Format dan Phone
tests/e2e/          tes Playwright
```

## 11. Cara mengerjakan satu tugas

1. Baca file tugas sampai habis sebelum menulis kode.
2. Pastikan prasyaratnya terpenuhi. Jika belum, berhenti dan laporkan.
3. Kerjakan langkah demi langkah sesuai urutan.
4. Tulis semua tes yang diminta di bagian "Tes yang wajib ada".
5. Jalankan semua perintah di bagian "Kriteria selesai".
6. Jika ada tes gagal, perbaiki kodenya. Jangan menghapus atau melemahkan tes agar lulus.
7. Tulis laporan selesai.

## 12. Format laporan selesai

```
Tugas: <nomor dan judul>
File dibuat: <daftar>
File diubah: <daftar>
Hasil php artisan test: <jumlah lulus dan gagal>
Hasil npm run build: <berhasil atau gagal>
Kriteria selesai: <tiap butir, terpenuhi atau tidak>
Hal yang tidak bisa dikerjakan atau menyimpang dari instruksi: <daftar, atau "tidak ada">
```

## 13. Larangan

- Jangan mengerjakan tugas berikutnya sebelum diminta.
- Jangan mengubah migrasi yang sudah dibuat di tugas sebelumnya, kecuali file tugas memintanya.
- Jangan memasang paket selain yang disebut di bagian 4.
- Jangan memakai starter kit Laravel (React, Vue, Livewire starter kit, Breeze, Jetstream).
- Jangan memakai kelas Tailwind, jQuery, atau CDN.
- Jangan membuat komponen Livewire selain yang diminta. Sampai tugas 42 hanya ada `TransactionForm` dan `BulkTransactionForm`.
- Jangan mengembalikan pilihan saluran, tombol "+ Tambah barang", kolom `products.category`, atau nama "kategori" (tabel `categories`, model `Category`, isian `categories[]`).
- Jangan menaruh logika simpan transaksi di controller atau komponen Livewire.
- Jangan menulis teks antarmuka dalam bahasa Inggris.
- Jangan menghapus tes yang sudah ada.
