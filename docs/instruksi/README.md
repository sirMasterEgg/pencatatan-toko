# Paket Instruksi: Catatan Toko

File ini untuk Anda (pemilik proyek), bukan untuk model AI. Isinya cara memakai file di folder ini.

## Isi folder

| File | Isi | Untuk siapa |
|---|---|---|
| `README.md` | Cara pakai paket ini, keputusan yang sudah diambil | Anda |
| `CLAUDE.md` | Ringkasan aturan, ditaruh di akar proyek | Model AI, dibaca otomatis oleh Claude Code |
| `00-aturan-umum.md` | Peran, lingkup, tech stack, konvensi, kamus istilah, aturan bisnis, rute, batas tanggung jawab kelas, tes, format laporan, larangan | Model AI, dibaca di setiap tugas |
| `00b-aturan-tampilan.md` | Tiga layar (HP, tablet, laptop), tema Modern Minimal, HP kecil 320px, penanda tes, pola tata letak | Model AI, dibaca di setiap tugas setelah `00` |
| `DESIGN.md` | Desain tema "Modern Minimal" dari pemilik | Model AI, rujukan `00b` |

Dua file aturan (`00` dan `00b`) menggambarkan aplikasi **seperti adanya sekarang**. File tugas baru ditaruh di folder ini dan dihapus setelah selesai dan aturannya dipindah ke file aturan.

## Cara pakai untuk tugas baru

1. Pindahkan atau salin `CLAUDE.md` ke akar proyek jika Anda memakai Claude Code. Untuk alat lain yang membaca file aturan otomatis, salin isinya ke file yang sesuai, misalnya `AGENTS.md`.
2. Tulis tugas baru sebagai file bernomor, lanjut dari 95 (nomor 01 sampai 94 sudah terpakai dan masih disebut di komentar kode serta riwayat git). Isinya: judul, "Baca dulu", prasyarat, tujuan, yang dibuat/diubah/dihapus, tes yang wajib ada, kriteria selesai. "Baca dulu" cukup `00-aturan-umum.md` lalu `00b-aturan-tampilan.md`.
3. Jika tugas mengubah aturan, file tugas itu juga memperbarui `00-aturan-umum.md`, `00b-aturan-tampilan.md`, `CLAUDE.md`, dan tabel keputusan di bawah, agar file aturan tetap menggambarkan keadaan sekarang. Jangan menambah file aturan tambahan yang menimpa file lain.
4. Kerjakan satu tugas dalam satu sesi percakapan baru. Perintah awal sesi:

   ```
   Baca docs/instruksi/00-aturan-umum.md dan docs/instruksi/00b-aturan-tampilan.md,
   lalu kerjakan docs/instruksi/95-....md. Kerjakan hanya tugas itu. Setelah selesai,
   jalankan semua kriteria selesai dan laporkan hasilnya.
   ```

5. Setelah model melapor selesai, periksa sendiri kriteria selesai di file tugas.
6. Jika semua terpenuhi, hapus file tugasnya, simpan dengan `git commit`, lalu lanjut ke tugas berikutnya. File tugas lama tetap bisa dilihat di riwayat git bila perlu.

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
| Tes | PHPUnit, Vitest, Playwright. Saat ini 393 PHPUnit, 82 Vitest, 106 e2e |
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
| Log harga massal | Setiap simpan dicatat. Bisa dibatalkan seluruhnya atau per barang, selama harga barang belum diubah lagi. Perubahan lama yang dibuat sebelum ada log tidak bisa dibatalkan dari layar |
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
