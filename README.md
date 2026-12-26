# Catatan Toko

Aplikasi pencatatan penjualan untuk satu toko kecil, dipakai pemilik dan karyawan lewat HP. Prinsipnya transaction-first: pemilik langsung mencatat transaksi, dan barang serta harga yang belum ada dibuat di layar transaksi yang sama.

Status: **tahap 1, migrasi ke React, ubah harga massal lanjutan, tema Modern Minimal untuk HP kecil, dan komponen shadcn/ui resmi selesai**. Mode offline dari tugas 51 sampai 58 sudah dihapus (Tugas 01 sampai 103 di `docs/instruksi/`).

## Tech stack

- PHP 8.3 atau lebih baru, Laravel 13
- Inertia 3 + React 19 + TypeScript, Tailwind CSS v4 dan komponen shadcn/ui (lewat npm dan Vite, tanpa CDN)
- Komponen shadcn/ui resmi gaya `new-york`, dipasang lewat CLI tanpa diubah (`resources/js/components/ui/`)
- Tema tweakcn "Modern Minimal" (`docs/instruksi/DESIGN.md`): biru `#3b82f6` di atas putih, huruf Inter dari `@fontsource/inter`, toast dengan Sonner, daftar hasil cari dengan Command (`cmdk`)
- Bisa dipasang di layar utama HP (manifest dan ikon), tanpa service worker dan tanpa mode offline
- SQLite di server (bisa diganti MySQL lewat `.env`)
- Vite+ (`vp`) untuk dev server, build, tes TypeScript (Vitest), format (Oxfmt), dan lint (Oxlint)
- PHPUnit untuk tes unit dan feature, Playwright untuk tes e2e
- Pint (gaya kode PHP) dan PHPStan/Larastan level 7 (pemeriksaan tipe PHP)

## Kebutuhan

- PHP 8.3 atau lebih baru
- Composer
- Node.js 22.18 atau lebih baru (syarat Vite+)

## Cara memasang

```bash
composer install
npm install
cp .env.example .env
php artisan key:generate
```

Isi `OWNER_EMAIL` dan `OWNER_PASSWORD` di file `.env` (kata sandi tidak boleh kosong, kalau kosong seeder akan berhenti dengan galat). Lalu:

```bash
touch database/database.sqlite
php artisan migrate --seed
npm run build
```

Centang "Ingat saya" saat masuk. Tanpa itu, sesi berakhir setelah 2 jam tidak dipakai, dan form yang dibiarkan terbuka lebih lama dari itu tidak bisa disimpan (halaman login terbuka dan isiannya hilang).

Seeder membuat satu akun pemilik dari `OWNER_NAME`, `OWNER_EMAIL`, dan `OWNER_PASSWORD`. Tidak ada pendaftaran sendiri: akun karyawan dibuat pemilik di menu "Pengguna".

Saat memperbarui aplikasi yang sudah berjalan, jalankan `php artisan migrate`. Akun yang sudah ada otomatis masuk grup Pemilik dan tetap masuk dengan email yang sama.

## Cara menjalankan

```bash
php artisan serve
```

Buka `http://127.0.0.1:8000` dan masuk dengan email dan kata sandi pemilik. Untuk pengembangan aset, jalankan `npm run dev`.

## Cara menjalankan tes

```bash
php artisan test              # PHPUnit: tes unit dan feature
npm run test:unit             # Vitest lewat vp test: tes TypeScript (form, pencarian, harga)
npm run typecheck             # pemeriksaan TypeScript
npm run check                 # vp check: format dan lint TypeScript (npm run check:fix untuk merapikan)
composer lint                 # Pint: rapikan gaya kode PHP (composer lint:check hanya memeriksa)
composer types:check          # PHPStan level 7
composer test                 # Pint, PHPStan, lalu php artisan test
composer ci:check             # semua pemeriksaan di atas, sama seperti GitHub Actions
```

Kesalahan PHPStan yang sudah ada sebelum PHPStan dipasang dicatat di `phpstan-baseline.neon`. Kode baru tetap diperiksa di level 7. Setelah memperbaiki kesalahan lama, buat ulang baseline dengan `vendor/bin/phpstan analyse --memory-limit=1G --generate-baseline`.

Beberapa tes PHPUnit lama membuat transaksi "1 jam lalu" lalu memeriksa laporan "hari ini". Tes itu gagal jika dijalankan antara pukul 00.00 dan 01.00 WIB. Jalankan ulang di luar jam itu.

Tes e2e Playwright menjalankan server sendiri di port 8001 dengan database terpisah (`database/e2e.sqlite`, tidak masuk git) dan akun uji sendiri, jadi tidak menyentuh data lokal Anda. Aset harus sudah dibangun:

```bash
npm run build
npx playwright install chromium    # sekali saja
npm run test:e2e
```

Tes e2e berjalan dengan satu worker dan emulasi layar HP, karena semua tes berbagi satu sesi login. Tes `tampilan-tiga-layar.spec.js` mengubah ukuran layar ke HP kecil (320px), HP (375px), tablet (1024px), dan laptop (1440px). Tes `hp-kecil.spec.js` memeriksa tema dan tampilan di layar 320 x 568. Tes `empat-tampilan.spec.js` juga meniru iPhone (lewat user agent) dan laptop desktop. Tes `shadcn-resmi.spec.js` memeriksa tema tweakcn dan komponen shadcn resmi dari tugas 95 sampai 103. Jika Chromium sudah terpasang di tempat lain, atur `PLAYWRIGHT_CHROMIUM_PATH` ke berkas peramban itu.

## Fitur tahap 1

- **Login multi-user**: masuk dengan username atau email, dengan pembatasan percobaan masuk. Setiap orang bisa mengubah nama, username, email, dan kata sandinya di "Akun saya" (tekan nama di bagian bawah menu). Pemilik bisa mengatur ulang kata sandi dan menonaktifkan akun; perangkat orang itu langsung keluar
- **Grup dan hak akses**: setiap pengguna masuk satu grup (bawaannya Pemilik, Admin, dan Kasir). Hak akses grup bisa diubah, grup baru bisa dibuat, dan hak akses bisa ditambah atau dicabut khusus untuk satu orang. Grup Pemilik selalu punya semua akses, dan hanya Pemilik yang bisa mengelola pengguna
- **Pencatat transaksi**: detail transaksi menampilkan nama orang yang mencatatnya (kosong untuk transaksi lama)
- **Barang dan riwayat harga**: tambah, ubah, cari, tandai sudah diperiksa. Harga adalah riwayat: perubahan harga menambah baris baru, baris lama tidak diubah. Saat menambah harga di detail barang, harga jual boleh kosong jika hanya harga modal yang berubah. Barang tidak bisa dihapus, hanya dinonaktifkan
- **Pelanggan**: tambah, ubah, cari, hapus (jika belum punya transaksi). Nomor HP dinormalkan ke format `62...` dan tidak boleh ganda
- **Tambah beruntun**: form tambah barang dan tambah pelanggan punya tombol "Simpan" (kembali ke daftar) dan "Simpan dan tambah lagi" (membuka form kosong lagi)
- **Pengaturan satuan**: menu "Pengaturan" berisi ongkos kirim + bongkar umum dan daftar satuan barang. Satuan bisa ditambah, dihapus (jika tidak dipakai barang mana pun), diatur boleh desimal atau tidak, dan diberi warna lencana (ada rekomendasi warna dan pilihan warna bebas). Bawaannya pcs, dus, pak, kg, dan sak
- **Jumlah desimal**: hanya untuk satuan yang diatur boleh desimal, bawaannya kg (contoh `0,5`). Koma dan titik sama-sama tanda desimal. Satuan lain wajib bilangan bulat
- **Titik ribuan**: kolom harga, harga modal, dan diskon langsung diberi titik saat diketik (`15000` menjadi `15.000`)
- **Nama barang huruf besar**: nama barang selalu disimpan dalam huruf besar
- **Draf dan ubah transaksi**: transaksi bisa disimpan sebagai draf (tidak masuk laporan, bisa dihapus). Transaksi yang belum dibayar bisa diubah. Setelah dibayar sebagian atau lunas, isinya terkunci
- **Harga pelanggan**: harga tetap per pelanggan per barang, diatur di halaman pelanggan atau dari form transaksi ("Jadikan harga pelanggan"). Urutan harga di nota: harga khusus nota, lalu harga pelanggan, lalu harga umum
- **Ubah harga massal**: pilih banyak barang, naikkan atau turunkan harganya sekian rupiah, lihat pratinjau, lalu simpan. Bisa dijadwalkan dan bisa ikut mengubah harga pelanggan. Pencarian menyaring daftar tanpa muat ulang, jadi barang bisa dipilih dari beberapa pencarian sekaligus
- **Simpan & transaksi baru**: menyimpan transaksi lalu langsung membuka form kosong untuk pembeli berikutnya, dengan tautan ke transaksi yang baru disimpan
- **Jumlah dan diskon cepat diisi**: di form transaksi, kolom Jumlah (1) dan Diskon (0) langsung kosong saat pertama kali disentuh, dan kembali ke nilai bawaan jika ditinggal kosong
- **Filter dan urutan barang**: daftar barang bisa disaring per satuan, tag, dan rentang harga, dan diurutkan menurut nama, harga, tanggal ditambahkan, atau paling laku
- **Tag chip**: satu barang bisa punya beberapa tag (dulu bernama kategori). Di form barang, ketik tag lalu tekan Enter atau koma untuk menjadikannya chip. Di filter daftar barang, cari tag lalu tekan untuk memasukkannya ke kolom sebagai chip, bisa lebih dari satu (barang tampil jika punya salah satunya)
- **Gulir tanpa batas**: daftar barang dimuat 20 per 20. Barang berikutnya menyusul sendiri saat digulir ke bawah, tanpa tombol halaman. Setelah digulir lebih dari satu layar, tampil tombol untuk kembali ke atas
- **Aksi massal barang**: di daftar barang, centang beberapa barang (atau pilih semua barang hasil filter), lalu tambah tag, hapus tag, ubah status, tandai sudah diperiksa, atau ubah satuan sekaligus. Barang yang tidak bisa diubah dilewati dan disebut alasannya
- **Ekspor dan impor CSV barang**: "Ekspor CSV" di daftar barang mengunduh barang hasil filter. "Impor CSV" membaca file itu lagi (dari Excel atau Google Sheets, pemisah koma, titik koma, atau tab), menampilkan pratinjau, lalu menyimpan. Barang dicocokkan lewat nama dan satuan: yang sama diperbarui, yang belum ada ditambahkan. Sel kosong tidak mengubah data, baris bermasalah dilewati dengan alasannya, dan harga yang berubah menambah riwayat harga
- **Cari barang per satuan**: di form transaksi, hasil cari barang dikelompokkan per satuan lalu urut nama. Pencarian barang dan pelanggan jalan sejak huruf pertama, setelah berhenti mengetik sebentar
- **Satuan mudah dibedakan**: satuan tampil sebagai lencana berwarna di depan nama barang, dan menempel di harga (`Rp410.000 / sak`) serta di kolom Jumlah pada form transaksi, agar barang bernama sama dengan satuan berbeda tidak tertukar
- **Cari barang tahan salah ketik**: di form transaksi dan daftar barang, salah ketik kecil (`gual` untuk GULA) tetap menemukan barangnya. Barang yang hanya mirip tampil jika tidak ada yang cocok persis
- **Pelanggan huruf besar**: nama dan alamat pelanggan disimpan huruf besar dan ditampilkan sebagai "NAMA - ALAMAT"
- **Tanggal berjalan**: tanggal transaksi baru mengikuti waktu sekarang sampai diubah manual
- **Bayar sebagian**: status "Sebagian" mencatat nominal yang sudah dibayar, dan piutang dihitung dari sisanya
- **Alamat pelanggan baru**: pelanggan baru dari form transaksi bisa langsung diberi alamat (opsional)
- **Input transaksi terlewat**: banyak transaksi yang terlewat dicatat sekaligus dalam satu tabel (satu baris satu barang, dikelompokkan per nomor nota), lalu disimpan sekali tekan. Harga otomatis memakai harga pada tanggal transaksi. Nota yang salah tetap di layar untuk diperbaiki, nota lain langsung tersimpan
- **Draf input transaksi terlewat**: isian tabel input transaksi terlewat bisa disimpan sebagai draf ("Simpan draf") dan otomatis dimuat lagi saat halaman dibuka, juga dari perangkat lain. Hanya ada satu draf. Draf terhapus setelah semua nota tersimpan, atau lewat "Buang draf"
- **Baris barang otomatis**: di form transaksi dan input transaksi terlewat tidak ada tombol "+ Tambah barang". Begitu barang diketik, baris kosong baru muncul sendiri di bawahnya. Baris kosong paling bawah diabaikan saat simpan
- **Transaksi baru**: form untuk mencari barang, membuat barang baru beserta harganya, memilih atau membuat pelanggan, lalu menyimpan semuanya sekaligus. Form menyimpan langsung ke server. Jika internet putus, isian tetap di layar dan bisa dikirim lagi tanpa membuat transaksi ganda. Barang dari form berstatus "Perlu dirapikan"
- **Daftar dan detail transaksi**: filter tanggal, status, status bayar, dan pencarian. Transaksi bisa dibatalkan dan status bayarnya bisa diubah. Isi transaksi yang sudah disimpan tidak bisa diubah
- **Arsip transaksi dibatalkan**: transaksi yang dibatalkan bisa dipindah ke arsip agar tidak tampil di daftar transaksi. Arsip dilihat lewat status "Arsip" dan transaksinya bisa dikeluarkan lagi
- **Eceran dan grosir**: setiap nota punya jenis penjualan Eceran atau Grosir. Pelanggan punya jenis bawaan yang otomatis terpilih saat pelanggan dipilih di form transaksi atau input transaksi terlewat, dan tetap bisa diganti per nota. Pembeli umum bawaannya Eceran
- **Satu pintu pemesanan**: semua transaksi tercatat lewat satu saluran (Toko). Pilihan saluran WhatsApp dan Telepon sudah dihapus, dan transaksi lama ikut dipindah ke Toko
- **Beranda dan laporan harian**: omzet, jumlah transaksi, rata-rata nota, piutang, dan barang terlaris (dipisah eceran dan grosir). Hanya transaksi yang dikonfirmasi yang dihitung
- **Peringatan belum lunas**: laporan harian dan beranda menampilkan peringatan berisi semua transaksi yang belum bayar atau baru dibayar sebagian, dari tanggal berapa pun, beserta total piutangnya. Yang terlama tampil paling atas
- **Tombol kembali**: tombol "Kembali" di navbar dan tombol kembali HP menuju halaman asal yang sama, dengan data terbaru dan posisi gulir semula. Form yang sudah disimpan tidak terbuka lagi, form yang terisi menanyakan dulu sebelum isiannya dibuang, dan menu samping yang terbuka ditutup tanpa pindah halaman (`resources/js/lib/back.ts`)
- **Layar utama HP**: aplikasi bisa dipasang di layar utama HP seperti aplikasi biasa. Aplikasi butuh internet; saat internet putus, pita peringatan tampil di atas layar
- **Beberapa perangkat**: HP dan laptop memakai data yang sama di server. Jika transaksi yang sama diubah di dua perangkat, yang disimpan lebih dulu yang berlaku, dan perangkat kedua diminta memuat ulang halaman
- **Batas angka**: jumlah paling banyak 999.999 dan harga paling banyak Rp999.999.999, agar barcode yang terketik di kolom Jumlah langsung ditolak
- **Tiga tampilan**: satu menu samping (Sidebar shadcn) untuk semua ukuran. Di HP menu tersembunyi dan dibuka dengan tombol menu di kiri atas; tombol "Catat" ada di kanan atas halaman utama. Di tablet dan laptop menu tampil di kiri dan bisa diciutkan menjadi ikon. Daftar barang, pelanggan, dan transaksi tampil dua kolom di tablet
- **Tampilan shadcn/ui resmi** (tugas 95 sampai 103): komponen shadcn/ui dipasang apa adanya lewat CLI, dengan tema tweakcn "Modern Minimal" (biru di atas putih, huruf Inter). Satu-satunya tambahan adalah warna hijau dan kuning untuk lencana dan peringatan status. Pesan berhasil tampil sebagai toast, daftar memakai Item, riwayat harga dan isi nota memakai tabel yang bisa digeser ke samping di HP. Semua halaman rapi di HP kecil (320px)

## Belum ada

- Stok, pembelian, stok opname
- Unggah foto nota, pembacaan chat WhatsApp, antrean review
- Gabung barang
- Cetak struk
- Pendaftaran pengguna sendiri dan lupa kata sandi lewat email
- API JSON
- Mode offline (pernah ada, dihapus di tugas 82 sampai 85)
- Hapus transaksi yang sudah dikonfirmasi, grafik

## Struktur proyek

```
app/Enums/             ProductStatus, TransactionStatus, PaymentStatus, Channel, SaleType, Permission
app/Http/Controllers/  satu controller per bagian
app/Models/            Product, ProductPrice, Tag, Customer, CustomerPrice, Transaction, TransactionItem, BulkPriceChange, Unit, User, UserGroup
app/Services/          ProductService, CustomerService, TransactionService, DailyReportService, FormCatalogService, dan lainnya
app/Support/           Format, Parse, Phone, Props (data untuk halaman React)
config/shop.php        nama aplikasi, batas angka, dan data akun pemilik
resources/views/       inertia.blade.php (satu-satunya view Blade)
resources/js/pages/    halaman React (Inertia)
resources/js/components/ui/   komponen shadcn/ui resmi (jangan diubah tangan, pasang ulang lewat CLI)
resources/js/lib/      form transaksi, input transaksi terlewat, pencarian, harga
public/manifest.webmanifest, public/icons/   ikon aplikasi di layar utama HP
tests/Feature/         tes PHPUnit per bagian, termasuk FullFlowTest
tests/Unit/            tes Format dan Phone
tests/js/              tes Vitest untuk TypeScript
tests/e2e/             tes Playwright
docs/instruksi/        file tugas dan aturan proyek
```

Penulisan data transaksi hanya lewat `TransactionService`, dan pembuatan barang serta harga hanya lewat `ProductService`.

## Rute

Semua rute selain `/login` wajib login. Hak akses tiap rute diperiksa dengan middleware `can:` di `routes/web.php`.

| Bagian | Rute |
|---|---|
| Login | `GET/POST /login`, `POST /logout` |
| Beranda | `GET /` |
| Barang | `/products` (daftar, tambah, detail, ubah), `POST /products/{id}/prices`, `POST /products/{id}/mark-reviewed`, `GET /products/bulk-price`, `POST /products/bulk-price/preview`, `POST /products/bulk-price`, `POST /products/bulk-action`, `GET /products/export`, `GET /products/import`, `POST /products/import/preview`, `POST /products/import` |
| Pelanggan | `/customers` (resource lengkap), `POST /customers/{id}/prices`, `POST /customers/{id}/prices/{product}/stop` |
| Transaksi | `GET /transactions`, `GET /transactions/create`, `POST /transactions`, `GET /transactions/bulk`, `POST /transactions/bulk`, `PUT /transactions/bulk/draft`, `DELETE /transactions/bulk/draft`, `GET /transactions/{id}`, `GET /transactions/{id}/edit`, `PUT /transactions/{id}`, `DELETE /transactions/{id}` (hanya draf), `POST /transactions/{id}/cancel`, `POST /transactions/{id}/archive`, `POST /transactions/{id}/unarchive`, `POST /transactions/{id}/payment-status` |
| Laporan | `GET /reports/daily` |
| Pengguna dan grup | `/users` (daftar, tambah, ubah), `PUT /users/{id}/password`, `POST /users/{id}/disable`, `POST /users/{id}/enable`, `/groups` (daftar, tambah, ubah, hapus) |
| Akun saya | `GET /account`, `PUT /account`, `PUT /account/password` |

Daftar lengkap ada di `php artisan route:list`.

## Konvensi

- Kode berbahasa Inggris, semua teks di layar berbahasa Indonesia
- Uang disimpan sebagai bilangan bulat rupiah dan ditampilkan lewat `App\Support\Format::rupiah()`
- Zona waktu `Asia/Jakarta`, format tanggal di layar `d/m/Y H:i`
- Tampilan dirancang untuk layar HP lebih dulu (lebar 375px), lalu disusun ulang untuk tablet (768px ke atas) dan laptop (1280px ke atas)

Aturan lengkap dan kamus istilah ada di `docs/instruksi/00-aturan-umum.md`, `docs/instruksi/00b-aturan-react-offline.md`, `docs/instruksi/00c-aturan-tampilan-tiga-layar.md`, `docs/instruksi/00d-aturan-empat-tampilan.md`, `docs/instruksi/00e-aturan-harga-massal-lanjutan.md`, `docs/instruksi/00f-aturan-tanpa-offline.md`, `docs/instruksi/00g-aturan-tema-dan-hp-kecil.md`, `docs/instruksi/00h-aturan-shadcn-resmi.md`, dan `docs/instruksi/CLAUDE.md`. Untuk tugas 95 ke atas, `00h` yang berlaku jika bertentangan dengan file aturan lain.

## Catatan

- GitHub Actions (`.github/workflows/tests.yml`) menjalankan build, Pint, PHPStan, Vite+ check, TypeScript, Vitest, dan PHPUnit pada setiap push ke `main` dan `dev` dan pada setiap pull request. Tes e2e Playwright tidak ikut di CI dan dijalankan secara lokal.
