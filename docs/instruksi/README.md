# Paket Instruksi: Catatan Toko

File ini untuk Anda (pemilik proyek), bukan untuk model AI. Isinya cara memakai file di folder ini.

## Isi folder

| File | Isi | Untuk siapa |
|---|---|---|
| `README.md` | Cara pakai paket ini, riwayat tugas, keputusan yang sudah diambil | Anda |
| `CLAUDE.md` | Ringkasan aturan, ditaruh di akar proyek | Model AI, dibaca otomatis oleh Claude Code |
| `00-aturan-umum.md` | Peran, lingkup, tech stack, konvensi, kamus istilah, aturan bisnis, rute, batas tanggung jawab kelas, tes, format laporan, larangan | Model AI, dibaca di setiap tugas |
| `00b-aturan-tampilan.md` | Tiga layar (HP, tablet, laptop), tema Modern Minimal, HP kecil 320px, penanda tes, pola tata letak | Model AI, dibaca di setiap tugas setelah `00` |
| `DESIGN.md` | Desain tema "Modern Minimal" dari pemilik | Model AI, rujukan `00b` |
| `01-...md` sampai `94-...md` | File tugas yang sudah dikerjakan | Riwayat |

Dua file aturan (`00` dan `00b`) menggambarkan aplikasi **seperti adanya sekarang**. File tugas 01 sampai 94 adalah riwayat: isinya benar pada saat dikerjakan, tetapi sebagian sudah diganti tugas sesudahnya. Jika keduanya berbeda, file aturan yang berlaku.

## Riwayat tugas

| Tugas | Rangkaian | Hasil yang masih berlaku |
|---|---|---|
| 01 sampai 10 | Tahap 1 | Login, barang dan riwayat harga, pelanggan, transaksi, laporan harian |
| 11 sampai 42 | Perbaikan setelah tahap 1 | Draf dan ubah transaksi, harga pelanggan, ubah harga massal, cari tahan salah ketik, input transaksi terlewat, satu saluran, tag, eceran/grosir, arsip, peringatan belum lunas, aksi massal barang |
| 43 sampai 50, 59 | Pindah ke Inertia + React + TypeScript + Tailwind/shadcn | Semua halaman React. Livewire, Bootstrap, dan Blade lama dicopot di tugas 59 |
| 61 sampai 67 | Tiga tampilan | Navigasi HP, tablet, laptop. Tombol Catat per platform, tombol Kembali, keyboard, ukuran sentuh 44px |
| 68 | Batas angka | Jumlah paling banyak 999.999, harga paling banyak Rp999.999.999 |
| 72 sampai 75 | Empat tampilan sesuai desain | Navigasi terang dan form transaksi layar penuh di HP. Warna biru dan gaya khusus Android/iPhone diganti tema di tugas 87 dan 88 |
| 76 sampai 80 | Ubah harga massal lanjutan | Harga jual boleh kosong, kelompok, log, pembatalan. Kolom cari barang di form harga pelanggan |
| 81 sampai 86 | Simpan langsung ke server | Form transaksi dan input transaksi terlewat menyimpan langsung ke server, `uuid` dan `version` transaksi, pita peringatan saat internet putus |
| 87 sampai 94 | Tema Modern Minimal dan HP kecil | Tema `DESIGN.md`, satu gaya untuk semua perangkat, Sheet, AlertDialog, Table, Command, semua halaman rapi di 320px |

Nomor 51 sampai 58, 60, dan 69 sampai 71 tidak ada. Tugas itu membuat dan memperbaiki mode offline (database lokal di HP dan sinkronisasi), yang kemudian dicopot di tugas 81 sampai 86. File tugasnya sudah dihapus karena fiturnya tidak ada lagi. File tugas lain yang masih menyebut mode offline, sinkronisasi, atau file aturan lama (`00b-aturan-react-offline.md`, `00c` sampai `00g`) diberi catatan "Riwayat" di bawah judulnya.

## Daftar file tugas

| File | Isi |
|---|---|
| `01-setup-proyek.md` | Instal Laravel dan layout awal |
| `02-database-dan-model.md` | Migrasi, enum, model, factory |
| `03-login.md` | Login satu pengguna |
| `04-barang-dan-harga.md` | Halaman barang dan riwayat harga |
| `05-pelanggan.md` | Halaman pelanggan |
| `06-layanan-transaksi.md` | Logika simpan dan batal transaksi |
| `07-form-transaksi.md` | Form transaksi |
| `08-daftar-dan-detail-transaksi.md` | Daftar, detail, batal, ubah status bayar |
| `09-laporan-harian.md` | Beranda dan laporan harian |
| `10-pemeriksaan-akhir.md` | Pemeriksaan menyeluruh tahap 1 |
| `11-alur-tambah-barang-dan-pelanggan.md` | "Simpan" dan "Simpan dan tambah lagi" |
| `12-jumlah-desimal.md` | Jumlah desimal untuk satuan timbang/ukur |
| `13-titik-ribuan-harga.md` | Titik ribuan otomatis di kolom uang |
| `14-nama-barang-huruf-besar.md` | Nama barang huruf besar |
| `15-draf-dan-ubah-transaksi.md` | Draf dan ubah transaksi: aturan, layanan, rute |
| `16-form-draf-dan-ubah.md` | Draf dan ubah transaksi: form |
| `17-harga-pelanggan.md` | Harga pelanggan: tabel, layanan, halaman pelanggan |
| `18-harga-pelanggan-di-transaksi.md` | Harga pelanggan di form dan detail transaksi |
| `19-ubah-harga-massal.md` | Ubah harga banyak barang dengan pratinjau |
| `20-simpan-dan-transaksi-baru.md` | "Simpan & transaksi baru" |
| `21-jumlah-kosong-saat-fokus.md` | Jumlah dan Diskon kosong saat pertama disentuh |
| `22-filter-dan-urutan-barang.md` | Filter dan urutan daftar barang |
| `23-cari-barang-per-satuan.md` | Hasil cari barang dikelompokkan per satuan |
| `24-pelanggan-huruf-besar.md` | Nama dan alamat pelanggan huruf besar |
| `25-tanggal-berjalan.md` | Tanggal transaksi berjalan sendiri |
| `26-nominal-bayar-sebagian.md` | Nominal dibayar untuk status "Sebagian" |
| `27-cari-tanpa-minimal-huruf.md` | Cari jalan sejak huruf pertama |
| `28-cari-barang-salah-ketik.md` | Cari barang tahan salah ketik |
| `29-alamat-pelanggan-baru.md` | Alamat untuk pelanggan baru di form transaksi |
| `30-input-transaksi-terlewat.md` | Input transaksi terlewat |
| `31-centang-harga-massal.md` | Ubah harga massal: saring di browser, centang tidak hilang |
| `32-satu-saluran.md` | Satu saluran pemesanan (Toko) |
| `33-kategori-chip.md` | Kategori chip (diganti nama menjadi tag di tugas 41) |
| `34-eceran-dan-grosir.md` | Jenis penjualan Eceran/Grosir |
| `35-arsip-transaksi-batal.md` | Arsip transaksi dibatalkan |
| `36-peringatan-belum-lunas.md` | Peringatan belum lunas |
| `37-terlaris-eceran-grosir.md` | Barang terlaris eceran dan grosir |
| `38-baris-barang-otomatis.md` | Baris barang kosong otomatis |
| `39-draf-input-terlewat.md` | Draf input transaksi terlewat |
| `40-judul-catatan-toko.md` | Judul aplikasi selalu "Catatan Toko" |
| `41-kategori-jadi-tag.md` | Kategori menjadi tag |
| `42-aksi-massal-barang.md` | Aksi massal di daftar barang |
| `43-pasang-inertia-react.md` | Pasang Inertia, React, TypeScript, Tailwind, shadcn, login React |
| `44-tata-letak-beranda-laporan.md` | Tata letak React, beranda, laporan |
| `45-daftar-barang-react.md` | Daftar barang di React |
| `46-form-dan-detail-barang-react.md` | Form dan detail barang di React |
| `47-harga-massal-react.md` | Ubah harga massal di React |
| `48-pelanggan-react.md` | Pelanggan di React |
| `49-transaksi-daftar-detail-react.md` | Daftar dan detail transaksi di React |
| `50-pemeriksaan-migrasi-halaman.md` | Pemeriksaan setelah migrasi halaman |
| `59-bersih-bersih.md` | Copot Livewire, Bootstrap, dan Blade lama |
| `61-tata-letak-tiga-layar.md` | Navigasi HP, tablet, laptop |
| `62-beranda-laporan-tiga-layar.md` | Beranda dan laporan dua kolom |
| `63-form-transaksi-tiga-layar.md` | Form transaksi tiga layar |
| `64-daftar-dan-detail-tiga-layar.md` | Daftar dan detail tiga layar |
| `65-pemeriksaan-tiga-layar.md` | Tes e2e tiga ukuran layar |
| `66-panduan-android-ios.md` | Tombol Catat per platform, tombol Kembali, jarak aman iPhone |
| `67-keyboard-dan-ukuran-sentuh.md` | Keyboard di HP dan ukuran sentuh 44px |
| `68-batas-angka-dan-galat-server.md` | Batas jumlah dan harga |
| `72-warna-biru-dan-sudut.md` | Warna biru dan sudut per platform (diganti tema di tugas 87) |
| `73-navigasi-terang-dan-form-layar-penuh.md` | Navigasi terang, form transaksi layar penuh di HP |
| `74-gaya-iphone.md` | Gaya iPhone (diganti satu gaya di tugas 87 dan 88) |
| `75-pemeriksaan-empat-tampilan.md` | Tes empat tampilan |
| `76-harga-jual-boleh-kosong.md` | Perubahan harga jual boleh kosong |
| `77-harga-massal-berkelompok.md` | Ubah harga massal berkelompok |
| `78-log-harga-massal.md` | Log ubah harga massal |
| `79-batalkan-harga-massal.md` | Batalkan perubahan harga massal |
| `80-cari-barang-harga-pelanggan.md` | Kolom cari barang di form harga pelanggan |
| `81-simpan-transaksi-ke-server.md` | Rute simpan transaksi, input transaksi terlewat, dan drafnya |
| `82-hapus-layar-offline.md` | Pita peringatan saat internet putus, copot layar offline |
| `83-form-transaksi-langsung.md` | Form transaksi menyimpan langsung ke server |
| `84-input-terlewat-langsung.md` | Input transaksi terlewat dan drafnya langsung ke server |
| `85-copot-sinkronisasi.md` | Copot sisa sinkronisasi, tabel, dan kolomnya |
| `86-pemeriksaan-tanpa-offline.md` | Pemeriksaan akhir simpan langsung ke server |
| `87-tema-modern-minimal.md` | Tema Modern Minimal |
| `88-navigasi-dan-sheet.md` | Navigasi satu gaya, lembar "Lainnya" dengan Sheet |
| `89-dialog-konfirmasi.md` | AlertDialog pengganti `window.confirm()` |
| `90-tabel-bertumpuk.md` | Tabel yang bertumpuk di HP |
| `91-hasil-cari-command.md` | Hasil cari dengan Command |
| `92-form-transaksi-hp-kecil.md` | Form transaksi rapi di HP 320px |
| `93-halaman-lain-hp-kecil.md` | Halaman lain rapi di HP 320px |
| `94-pemeriksaan-hp-kecil.md` | Tes 320px dan pemeriksaan akhir |

## Cara pakai untuk tugas baru

1. Pindahkan atau salin `CLAUDE.md` ke akar proyek jika Anda memakai Claude Code. Untuk alat lain yang membaca file aturan otomatis, salin isinya ke file yang sesuai, misalnya `AGENTS.md`.
2. Tulis tugas baru mulai nomor 95, dengan bagian yang sama seperti tugas lama: judul, "Baca dulu", prasyarat, tujuan, yang dibuat/diubah/dihapus, tes yang wajib ada, kriteria selesai. "Baca dulu" cukup `00-aturan-umum.md` lalu `00b-aturan-tampilan.md`.
3. Jika tugas baru mengubah aturan, perbarui juga `00-aturan-umum.md`, `00b-aturan-tampilan.md`, `CLAUDE.md`, dan tabel keputusan di bawah, agar file aturan tetap menggambarkan keadaan sekarang. Jangan menambah file aturan tambahan yang menimpa file lain.
4. Kerjakan satu tugas dalam satu sesi percakapan baru. Perintah awal sesi:

   ```
   Baca docs/instruksi/00-aturan-umum.md dan docs/instruksi/00b-aturan-tampilan.md,
   lalu kerjakan docs/instruksi/95-....md. Kerjakan hanya tugas itu. Setelah selesai,
   jalankan semua kriteria selesai dan laporkan hasilnya.
   ```

5. Setelah model melapor selesai, periksa sendiri kriteria selesai di file tugas.
6. Jika semua terpenuhi, simpan dengan `git commit`, lalu lanjut ke tugas berikutnya.

## Saran agar model tidak melenceng

- Jangan gabungkan dua tugas dalam satu sesi.
- Jika model mulai mengerjakan hal di luar tugas, hentikan dan ulangi dengan sesi baru.
- Jika tes gagal dua kali berturut-turut pada hal yang sama, tempelkan pesan galat lengkapnya dan minta model memperbaiki hanya itu.
- Jika model mengusulkan paket tambahan atau mengubah skema yang tidak diminta, tolak.
- Tulis kode lengkap di file tugas, dalam bentuk "Isi lengkap file" atau "Ganti ... menjadi ...". Jika model mulai menulis ulang seluruh file atau menyingkat kode, hentikan dan pakai model yang lebih kuat.
- Tugas yang mengubah form transaksi, input transaksi terlewat, `TransactionService`, atau `BulkPriceService` paling berisiko. Periksa laporannya dengan teliti.
- Tes lama hanya boleh diubah jika file tugas menyebutnya satu per satu. Itu bukan pelemahan tes. Tes di luar daftar tidak boleh diubah.
- Buat cadangan `database/database.sqlite` sebelum menjalankan migrasi baru pada data sungguhan.
- Saat merapikan format, model hanya boleh menjalankan `npx vp fmt <file>` dan `vendor/bin/pint <file>` untuk file yang diubah.
- Jika model mengusulkan mode offline, service worker, `localStorage`, rute JSON, `matchMedia`, pustaka UI, pustaka pencarian (Algolia, Scout), atau dua salinan halaman untuk HP dan laptop, tolak. Keputusannya ada di tabel di bawah.
- Tes otomatis memakai Chromium. Tampilan iPhone (jarak aman garis bawah, keyboard Safari) hanya bisa dipastikan di iPhone sungguhan.
- Beberapa tes PHPUnit lama bergantung pada jam dan bisa gagal antara pukul 00.00 dan 01.00 WIB. Jalankan ulang di jam lain.

## Keputusan yang sudah diambil

| Topik | Keputusan |
|---|---|
| Lingkup | Transaksi, barang dan harga saat transaksi, pelanggan, laporan harian, ditambah fitur di bawah |
| Framework | Laravel 13, PHP 8.4 atau lebih baru |
| Tampilan | Inertia + React 19 + TypeScript, Tailwind v4, komponen shadcn/ui yang ditulis tangan. Satu view Blade (`inertia.blade.php`) |
| Koneksi | Butuh internet. Semua form menyimpan langsung ke server. Bisa dipasang di layar utama HP (manifest dan ikon), tanpa service worker |
| Penamaan kode | Bahasa Inggris. Teks di layar bahasa Indonesia |
| Database | SQLite. Bisa diganti MySQL lewat `.env` tanpa mengubah kode |
| Pengguna | Satu akun pemilik, tanpa pendaftaran. Bisa memakai beberapa perangkat |
| Tes | PHPUnit, Vitest, Playwright. Setelah tugas 94: 393 PHPUnit, 82 Vitest, 106 e2e |
| Setelah tambah barang atau pelanggan | "Simpan" kembali ke daftar, "Simpan dan tambah lagi" membuka form kosong lagi |
| Jumlah desimal | Hanya `kg`, `gram`, `liter`, `meter` (`config/shop.php`), maksimal 3 angka di belakang koma. Koma dan titik sama-sama tanda desimal |
| Batas angka | Jumlah paling banyak 999.999 per baris, harga paling banyak Rp999.999.999. Ditolak di form dan di server |
| Kolom uang | Titik ribuan otomatis saat diketik, termasuk diskon |
| Nama barang | Disimpan huruf besar |
| Tag barang | Chip, satu barang 0 sampai 10 tag (maks 50 huruf). Diisi dengan Enter atau koma, ada saran dari tag yang sudah ada. Filter daftar barang memakai chip dan logika ATAU |
| Daftar barang | Filter satuan, tag, rentang harga. Urutan nama, harga, tanggal ditambahkan, dan paling laku |
| Aksi massal barang | Centang per baris, "Pilih semua di halaman ini", "Pilih semua N barang hasil filter". Tambah tag, hapus tag, ubah status, tandai sudah diperiksa, ubah satuan. Barang yang tidak bisa diubah dilewati dengan alasan |
| Cari barang | Tahan salah ketik, dikerjakan sendiri tanpa paket (katalog di bawah 2.000 barang). Di form transaksi dicari di browser dari data yang dimuat bersama halaman, jalan sejak huruf pertama. Hasil dikelompokkan per satuan, nama A-Z, maksimal 20. Barang mirip hanya tampil jika tidak ada yang cocok persis |
| Data form transaksi | Untuk 2.000 barang sekitar 350 KB (19 KB setelah dikompresi) di form transaksi, dan sekitar 1,5 MB (87 KB setelah dikompresi) di input transaksi terlewat dengan 10 harga per barang |
| Pelanggan | Nama dan alamat huruf besar, tampil "NAMA - ALAMAT". Alamat bisa diisi saat membuat pelanggan baru dari form transaksi |
| Harga pelanggan | Angka tetap per pelanggan per barang, disimpan sebagai riwayat. Diatur di halaman pelanggan (pilih barang lewat kolom cari) atau lewat "Jadikan harga pelanggan" di form transaksi. Urutan: harga khusus nota, harga pelanggan, harga umum |
| Draf | Bisa diubah kapan saja, tidak masuk laporan, bisa dihapus permanen. Barang baru dari draf yang dihapus tetap ada |
| Ubah transaksi | Boleh selama status bayar "Belum bayar". "Sebagian" dan "Lunas" mengunci. Mengembalikan status ke "Belum bayar" membuka kunci lagi |
| Simpan & transaksi baru | Menyimpan sebagai transaksi, lalu membuka form kosong dengan tautan ke transaksi tadi. Tidak tampil saat mengubah transaksi yang sudah dikonfirmasi |
| Jumlah dan Diskon di form | Berisi 1 dan 0, langsung kosong saat pertama disentuh, kembali ke 1 atau 0 jika ditinggal kosong |
| Tambah baris barang | Tanpa tombol. Baris kosong baru muncul sendiri saat barang diketik. "+ Nota baru" di input transaksi terlewat tetap ada |
| Tanggal transaksi | Form baru mengikuti waktu sekarang dan disimpan dengan waktu server. Diubah manual menghentikannya. Mengubah draf atau transaksi tetap memakai tanggal asli |
| Bayar sebagian | Satu angka "sudah dibayar", bukan riwayat cicilan. Piutang = sisa |
| Simpan ganda | Setiap form transaksi dan nota membawa `uuid`. Menekan simpan lagi setelah internet putus tidak membuat transaksi kedua |
| Dua perangkat | Transaksi yang disimpan lebih dulu berlaku. Perangkat kedua ditolak dan diminta memuat ulang halaman |
| Internet putus | Pita peringatan di bawah navbar. Isian tetap di layar dan bisa dikirim lagi |
| Saluran pemesanan | Satu pintu: Toko |
| Eceran dan grosir | Dipilih per nota, dengan bawaan per pelanggan. Pembeli umum Eceran. Tidak mengubah harga |
| Arsip transaksi | Hanya untuk transaksi dibatalkan. Disembunyikan, dilihat lewat status "Arsip", bisa dikeluarkan lagi |
| Peringatan belum lunas | Transaksi "Belum bayar" atau "Sebagian" dari semua tanggal, terlama di atas, maksimal 10 dengan tautan ke daftar lengkap. Di beranda dan laporan harian |
| Barang terlaris | Dua daftar di laporan harian: eceran dan grosir |
| Input transaksi terlewat | `/transactions/bulk`. Satu baris satu barang, dikelompokkan per nomor nota. Tanggal saja (jam 12:00, atau jam sekarang untuk hari ini). Hanya barang dan pelanggan yang sudah ada. Harga pada tanggal nota, boleh diubah hanya untuk nota itu. Status bayar bawaan di atas tabel, bisa diganti per nota. Nota yang benar tersimpan, nota yang salah tetap di layar |
| Draf input transaksi terlewat | Satu draf di server, lewat "Simpan draf", dimuat otomatis dari perangkat mana pun. Terhapus setelah semua nota tersimpan atau lewat "Buang draf" |
| Ubah harga massal | Naik atau turun dalam rupiah, 1 sampai 10 kelompok dengan angka berbeda, harga jual atau harga modal boleh salah satu kosong, bisa dijadwalkan, ada pratinjau, harga pelanggan ikut berubah jika dicentang. Pencarian menyaring di browser, centang tidak hilang |
| Log harga massal | Setiap simpan dicatat. Bisa dibatalkan seluruhnya atau per barang, selama harga barang belum diubah lagi. Perubahan sebelum tugas 78 tidak punya log |
| Judul aplikasi | Selalu "Catatan Toko" dari `config('shop.name')`. Judul tab "Nama halaman - Catatan Toko" |
| Tiga tampilan | HP di bawah 768px: menu bawah. Tablet 768px sampai 1279px: rail di kiri, form transaksi dua kolom. Laptop 1280px ke atas: sidebar dengan submenu, daftar berbentuk tabel |
| Tema | "Modern Minimal": biru `#3b82f6` di atas putih, huruf Inter, sudut 6px, kartu bergaris. Tanpa mode gelap |
| Android dan iPhone | Satu gaya. Hanya letak tombol Catat yang berbeda: melayang di kanan bawah (Android) atau `+` di navbar (iPhone) |
| Form transaksi di HP | Layar penuh tanpa menu bawah, tombol Kembali di navbar, panel simpan ringkas menempel di bawah |
| HP kecil | Semua halaman rapi di 320 x 568 tanpa gulir ke samping |
| Hosting | Server/VPS dengan HTTPS |

## Yang sengaja belum dibuat

Input dari foto nota dan chat WhatsApp, saluran pemesanan selain Toko, harga terpisah eceran/grosir, antrean review, gabung barang, analisis margin, stok, mode kasir, ekspor CSV, mode gelap, dan mode offline. Skema database sudah menyiapkan kolom untuk sebagian fitur itu (misalnya status barang `merged`), tetapi layarnya belum ada.

## Perbedaan dari dokumentasi desain

- Nama tabel dan kolom memakai bahasa Inggris. Padanannya ada di kamus istilah dalam `00-aturan-umum.md`.
- Tabel lampiran belum dibuat karena baru dipakai di tahap 2.
- Status bayar transaksi bisa diubah setelah transaksi dikonfirmasi, agar piutang bisa ditandai lunas.
- Isi transaksi bisa diubah selama belum dibayar, dan transaksi bisa disimpan sebagai draf.
- Tema `DESIGN.md` dipakai dengan penyesuaian di `00b-aturan-tampilan.md` bagian 2 (isi kartu 16px, tanpa mode gelap, tanpa Source Serif 4 dan JetBrains Mono).
