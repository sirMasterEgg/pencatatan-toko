# Paket Instruksi: Aplikasi Pencatatan Barang dan Transaksi (Tahap 1, Migrasi React, Offline-First, Tiga Tampilan, Empat Tampilan sesuai Desain, Ubah Harga Massal Lanjutan, Hapus Fitur Offline, Tema dan HP Kecil, dan Komponen shadcn Resmi)

File ini untuk Anda (pemilik proyek), bukan untuk model AI. Isinya cara memakai file instruksi lain di folder ini.

## Isi folder

| File | Isi | Untuk siapa |
|---|---|---|
| `README.md` | Cara pakai paket ini | Anda |
| `CLAUDE.md` | Ringkasan aturan, ditaruh di akar proyek | Model AI, dibaca otomatis oleh Claude Code |
| `00-aturan-umum.md` | Konteks, tech stack, konvensi, kamus istilah, larangan | Model AI, dibaca di setiap tugas |
| `01-setup-proyek.md` | Instal Laravel, Bootstrap, Livewire, layout | Model AI |
| `02-database-dan-model.md` | Migrasi, enum, model, factory | Model AI |
| `03-login.md` | Login satu pengguna | Model AI |
| `04-barang-dan-harga.md` | Halaman barang dan riwayat harga | Model AI |
| `05-pelanggan.md` | Halaman pelanggan | Model AI |
| `06-layanan-transaksi.md` | Logika simpan dan batal transaksi | Model AI |
| `07-form-transaksi.md` | Form transaksi dengan Livewire | Model AI |
| `08-daftar-dan-detail-transaksi.md` | Daftar, detail, batal, ubah status bayar | Model AI |
| `09-laporan-harian.md` | Beranda dan laporan harian | Model AI |
| `10-pemeriksaan-akhir.md` | Pemeriksaan menyeluruh | Model AI |
| `11-alur-tambah-barang-dan-pelanggan.md` | Tombol "Simpan" dan "Simpan dan tambah lagi" di form tambah barang dan pelanggan | Model AI |
| `12-jumlah-desimal.md` | Jumlah desimal untuk satuan timbang/ukur, koma diterima | Model AI |
| `13-titik-ribuan-harga.md` | Titik ribuan otomatis di semua kolom uang | Model AI |
| `14-nama-barang-huruf-besar.md` | Nama barang selalu huruf besar, termasuk data lama | Model AI |
| `15-draf-dan-ubah-transaksi.md` | Draf dan ubah transaksi: aturan, layanan, rute, halaman | Model AI |
| `16-form-draf-dan-ubah.md` | Draf dan ubah transaksi: form Livewire | Model AI |
| `17-harga-pelanggan.md` | Harga pelanggan: tabel, layanan, halaman pelanggan | Model AI |
| `18-harga-pelanggan-di-transaksi.md` | Harga pelanggan di form dan detail transaksi | Model AI |
| `19-ubah-harga-massal.md` | Ubah harga banyak barang sekaligus dengan pratinjau | Model AI |
| `20-simpan-dan-transaksi-baru.md` | Tombol "Simpan & transaksi baru" di form transaksi | Model AI |
| `21-jumlah-kosong-saat-fokus.md` | Kolom Jumlah (1) dan Diskon (0) kosong saat pertama kali disentuh | Model AI |
| `22-filter-dan-urutan-barang.md` | Filter satuan, kategori, rentang harga, dan pilihan urutan di daftar barang | Model AI |
| `23-cari-barang-per-satuan.md` | Hasil cari barang di form transaksi dikelompokkan per satuan | Model AI |
| `24-pelanggan-huruf-besar.md` | Nama dan alamat pelanggan huruf besar, tampil "NAMA - ALAMAT" | Model AI |
| `25-tanggal-berjalan.md` | Tanggal transaksi berjalan sendiri, bisa diubah manual | Model AI |
| `26-nominal-bayar-sebagian.md` | Nominal dibayar untuk status "Sebagian" dan piutang dari sisa | Model AI |
| `27-cari-tanpa-minimal-huruf.md` | Cari barang dan pelanggan di form transaksi jalan sejak huruf pertama (debounce saja, tanpa minimal 2 huruf) | Model AI |
| `28-cari-barang-salah-ketik.md` | Cari barang tahan salah ketik di form transaksi dan daftar barang, tanpa paket tambahan | Model AI |
| `29-alamat-pelanggan-baru.md` | Kolom alamat opsional saat membuat pelanggan baru di form transaksi | Model AI |
| `30-input-transaksi-terlewat.md` | Halaman input transaksi terlewat: banyak nota dalam satu tabel, disimpan sekali tekan | Model AI |
| `31-centang-harga-massal.md` | Ubah harga massal: pencarian menyaring di browser, centang tidak hilang dan bisa bertambah | Model AI |
| `32-satu-saluran.md` | Hapus saluran WhatsApp dan Telepon, semua pemesanan lewat satu pintu (Toko) | Model AI |
| `33-kategori-chip.md` | Kategori barang berbentuk chip, satu barang banyak kategori, filter kategori multi chip | Model AI |
| `34-eceran-dan-grosir.md` | Jenis penjualan Eceran/Grosir per nota, dengan bawaan per pelanggan | Model AI |
| `35-arsip-transaksi-batal.md` | Transaksi dibatalkan bisa diarsipkan, disembunyikan, dan dikeluarkan lagi | Model AI |
| `36-peringatan-belum-lunas.md` | Peringatan transaksi belum lunas dan lunas sebagian di beranda dan laporan harian | Model AI |
| `37-terlaris-eceran-grosir.md` | Barang terlaris dipisah eceran dan grosir di laporan harian | Model AI |
| `38-baris-barang-otomatis.md` | Tombol "+ Tambah barang" dihapus, baris kosong baru muncul sendiri saat mengetik | Model AI |
| `39-draf-input-terlewat.md` | Simpan isian input transaksi terlewat sebagai draf | Model AI |
| `40-judul-catatan-toko.md` | Navbar dan judul tab selalu "Catatan Toko", tidak tergantung `APP_NAME` | Model AI |
| `41-kategori-jadi-tag.md` | Kategori diganti nama menjadi tag, di layar, kode, dan database | Model AI |
| `42-aksi-massal-barang.md` | Aksi massal di daftar barang: tambah/hapus tag, ubah status, tandai sudah diperiksa, ubah satuan | Model AI |
| `00b-aturan-react-offline.md` | Aturan tambahan untuk tugas 43 sampai 60: Inertia + React + TypeScript + Tailwind/shadcn, PWA, offline-first | Model AI, dibaca di setiap tugas 43 ke atas |
| `43-pasang-inertia-react.md` | Pasang Inertia, React, TypeScript, Tailwind, komponen shadcn, halaman login React | Model AI |
| `44-tata-letak-beranda-laporan.md` | Tata letak React, beranda, laporan harian | Model AI |
| `45-daftar-barang-react.md` | Daftar barang dan aksi massal di React | Model AI |
| `46-form-dan-detail-barang-react.md` | Form tambah/ubah dan detail barang di React | Model AI |
| `47-harga-massal-react.md` | Ubah harga massal di React | Model AI |
| `48-pelanggan-react.md` | Halaman pelanggan dan harga pelanggan di React | Model AI |
| `49-transaksi-daftar-detail-react.md` | Daftar dan detail transaksi di React | Model AI |
| `50-pemeriksaan-migrasi-halaman.md` | Pemeriksaan setelah migrasi halaman | Model AI |
| `51-sinkronisasi-server.md` | uuid, versi, dan rute `/sync/pull` dan `/sync/push` | Model AI |
| `52-pwa-dan-halaman-offline.md` | Service worker, manifest, ikon, halaman `/offline` | Model AI |
| `53-database-lokal-dan-sinkron.md` | Database lokal Dexie, antrean operasi, mesin sinkron | Model AI |
| `54-cari-dan-harga-lokal.md` | Cari barang, cari pelanggan, dan harga berlaku di perangkat | Model AI |
| `55-form-transaksi-offline.md` | Form transaksi React yang menyimpan ke perangkat dulu | Model AI |
| `56-input-terlewat-offline.md` | Input transaksi terlewat React yang menyimpan ke perangkat dulu | Model AI |
| `57-mode-offline.md` | Mode offline: transaksi, barang, pelanggan, harga tanpa internet | Model AI |
| `58-perlu-ditinjau.md` | Daftar "Perlu ditinjau" untuk konflik dan penolakan | Model AI |
| `59-bersih-bersih.md` | Copot Livewire, Bootstrap, dan Blade lama | Model AI |
| `60-pemeriksaan-akhir-offline.md` | Pemeriksaan akhir migrasi dan offline-first | Model AI |
| `00c-aturan-tampilan-tiga-layar.md` | Aturan tambahan tiga tampilan (HP, tablet, laptop), dibaca di tugas 61 sampai 67 | Model AI |
| `00d-aturan-empat-tampilan.md` | Aturan tambahan empat tampilan sesuai desain (HP Android, HP iPhone, tablet, laptop), dibaca di tugas 72 sampai 75 setelah `00c` | Model AI |
| `61-tata-letak-tiga-layar.md` | Navigasi per perangkat: menu bawah HP, rail tablet, sidebar laptop | Model AI |
| `62-beranda-laporan-tiga-layar.md` | Beranda dan laporan harian dua kolom di tablet dan laptop | Model AI |
| `63-form-transaksi-tiga-layar.md` | Form transaksi dengan kolom kanan menempel, total menempel di HP | Model AI |
| `64-daftar-dan-detail-tiga-layar.md` | Daftar (kartu, dua kolom, tabel) dan halaman detail | Model AI |
| `65-pemeriksaan-tiga-layar.md` | Tes e2e tiga ukuran layar dan pemeriksaan akhir | Model AI |
| `66-panduan-android-ios.md` | Tampilan HP sesuai panduan Android dan iOS: tombol Catat per platform, tombol kembali, jarak aman iPhone | Model AI |
| `67-keyboard-dan-ukuran-sentuh.md` | Menu bawah disembunyikan saat keyboard terbuka, ukuran sentuh 44px di HP | Model AI |
| `68-batas-angka-dan-galat-server.md` | Perbaikan: batas jumlah dan harga, satu nota yang galat tidak menahan nota lain | Model AI |
| `69-barang-dan-pelanggan-belum-terkirim.md` | Perbaikan: nota offline dengan barang atau pelanggan baru yang diubah sebelum terkirim, urutan kirim, dan "Perbaiki" | Model AI |
| `70-ubahan-saat-sinkron.md` | Perbaikan: ubahan yang dibuat saat sinkron berjalan tidak hilang, draf yang diubah lalu dihapus | Model AI |
| `71-urutan-transaksi-di-hp.md` | Perbaikan: urutan "Transaksi di HP" dan pemeriksaan akhir | Model AI |
| `72-warna-biru-dan-sudut.md` | Warna utama biru, tombol pil di Android, sudut kartu dan lencana | Model AI |
| `73-navigasi-terang-dan-form-layar-penuh.md` | Navbar HP, rail tablet, dan halaman offline terang; menu aktif biru muda; form transaksi layar penuh di HP | Model AI |
| `74-gaya-iphone.md` | Judul besar 34px, latar abu iOS, kartu tanpa garis, lembar "Lainnya" bergaya action sheet | Model AI |
| `75-pemeriksaan-empat-tampilan.md` | Tes akhir empat tampilan, README proyek, pemeriksaan manual | Model AI |
| `00e-aturan-harga-massal-lanjutan.md` | Aturan tambahan tugas 76 sampai 80: keputusan ubah harga massal lanjutan dan cari barang di harga pelanggan, dibaca setelah `00d` | Model AI |
| `76-harga-jual-boleh-kosong.md` | Perubahan harga jual di ubah harga massal boleh kosong (misalnya hanya harga modal) | Model AI |
| `77-harga-massal-berkelompok.md` | Ubah harga massal beberapa kelompok sekaligus, angka berbeda per kelompok | Model AI |
| `78-log-harga-massal.md` | Log ubah harga massal: tabel, halaman daftar, dan detail | Model AI |
| `79-batalkan-harga-massal.md` | Batalkan perubahan harga massal dari detail log, seluruhnya atau per barang | Model AI |
| `80-cari-barang-harga-pelanggan.md` | Kolom cari barang (bukan dropdown) di form harga pelanggan, termasuk mode offline | Model AI |
| `00f-aturan-tanpa-offline.md` | Aturan tambahan tugas 81 sampai 86: keputusan menghapus fitur offline, dan aturan lama mana yang tidak berlaku lagi. Dibaca setelah `00b` | Model AI |
| `81-simpan-transaksi-ke-server.md` | Rute simpan transaksi, input transaksi terlewat, dan drafnya di server. Cegah simpan ganda dan saling timpa | Model AI |
| `82-hapus-layar-offline.md` | Hapus halaman mode offline, "Perlu ditinjau", dan service worker. Pita peringatan saat internet putus | Model AI |
| `83-form-transaksi-langsung.md` | Form transaksi menyimpan langsung ke server | Model AI |
| `84-input-terlewat-langsung.md` | Input transaksi terlewat dan drafnya menyimpan langsung ke server | Model AI |
| `85-copot-sinkronisasi.md` | Copot database lokal, mesin sinkron, rute `/sync/*`, tabel dan kolom sinkron | Model AI |
| `86-pemeriksaan-tanpa-offline.md` | README proyek, pemeriksaan akhir, dan pemeriksaan manual | Model AI |
| `00g-aturan-tema-dan-hp-kecil.md` | Aturan tambahan tugas 87 sampai 94: tema Modern Minimal, komponen shadcn, tampilan HP kecil 320px. Dibaca setelah `00f` | Model AI |
| `DESIGN.md` | Desain tema "Modern Minimal" dari pemilik (tweakcn) | Model AI, acuan rupa |
| `87-tema-modern-minimal.md` | Tema Modern Minimal: warna, huruf Inter, sudut, latar putih | Model AI |
| `88-navigasi-dan-sheet.md` | Navigasi satu gaya, lembar "Lainnya" memakai Sheet | Model AI |
| `89-dialog-konfirmasi.md` | Dialog konfirmasi AlertDialog menggantikan `window.confirm()` | Model AI |
| `90-tabel-bertumpuk.md` | Tabel shadcn, di HP tampil sebagai kartu berlabel | Model AI |
| `91-hasil-cari-command.md` | Hasil cari barang dan pelanggan memakai Command | Model AI |
| `92-form-transaksi-hp-kecil.md` | Form transaksi dan input transaksi terlewat rapi di HP 320px | Model AI |
| `93-halaman-lain-hp-kecil.md` | Halaman lain rapi di HP 320px | Model AI |
| `94-pemeriksaan-hp-kecil.md` | Tes 320px semua halaman, README, pemeriksaan akhir | Model AI |
| `00h-aturan-shadcn-resmi.md` | Aturan tambahan tugas 95 sampai 103: komponen shadcn/ui resmi lewat CLI dan tema tweakcn apa adanya, dan aturan lama mana yang tidak berlaku lagi. Dibaca setelah `00g` | Model AI |
| `95-tema-tweakcn.md` | Tema tweakcn Modern Minimal persis, huruf `@fontsource/inter`, skrip perbaikan import `cn` | Model AI |
| `96-komponen-resmi.md` | Komponen lama ditimpa versi resmi lewat CLI, `StatusBadge` dan `StatusAlert`, Field resmi | Model AI |
| `97-sidebar-resmi.md` | Navigasi Sidebar resmi di semua ukuran; menu bawah dan tombol melayang dihapus | Model AI |
| `98-toast-sonner.md` | Pesan flash menjadi toast Sonner, peringatan koneksi memakai Alert | Model AI |
| `99-form-field-resmi.md` | Form memakai FieldGroup, InputGroup, ToggleGroup; kolom tag dari Badge | Model AI |
| `100-daftar-item-resmi.md` | Daftar memakai Item, Empty, dan Pagination resmi | Model AI |
| `101-detail-dan-tabel-resmi.md` | Halaman detail memakai Card, Item, dan Table resmi | Model AI |
| `102-form-transaksi-resmi.md` | Form transaksi dan input transaksi terlewat memakai komponen resmi | Model AI |
| `103-pemeriksaan-shadcn-resmi.md` | Tes form transaksi, README proyek, pemeriksaan akhir | Model AI |

## Cara pakai

1. Salin folder ini ke dalam proyek, misalnya ke `docs/instruksi/`.
2. Pindahkan `CLAUDE.md` ke akar proyek jika Anda memakai Claude Code. File itu ringkasan `00-aturan-umum.md` dan mengandaikan file tugas berada di `docs/instruksi/`. Untuk alat lain yang membaca file aturan otomatis, salin isinya ke file yang sesuai, misalnya `AGENTS.md`.
3. Kerjakan tugas berurutan dari 01 sampai 103. Satu tugas satu sesi percakapan baru. Tugas 01 sampai 10 membangun tahap 1. Tugas 11 sampai 42 adalah perbaikan setelah tahap 1 selesai. Tugas 43 sampai 60 adalah migrasi ke React dan offline-first (lihat `00b-aturan-react-offline.md`). Tugas 61 sampai 65 membuat tiga tampilan untuk HP, tablet, dan laptop, dan tugas 66 sampai 67 menyesuaikan tampilan HP dengan panduan Android dan iOS serta keyboard (lihat `00c-aturan-tampilan-tiga-layar.md`). Tugas 68 sampai 71 memperbaiki tujuh bug yang ditemukan saat pemeriksaan, hampir semuanya di mode offline dan sinkronisasi. Tugas 72 sampai 75 menyelaraskan rupa aplikasi dengan desain empat tampilan (lihat `00d-aturan-empat-tampilan.md`). Tugas 76 sampai 80 menambah fitur ubah harga massal (harga jual boleh kosong, kelompok, log, batalkan) dan kolom cari barang di harga pelanggan (lihat `00e-aturan-harga-massal-lanjutan.md`). Tugas 81 sampai 86 menghapus fitur offline yang dibuat di tugas 51 sampai 58 (lihat `00f-aturan-tanpa-offline.md`). Tugas 87 sampai 94 mengganti tema ke Modern Minimal dan merapikan tampilan HP kecil (lihat `00g-aturan-tema-dan-hp-kecil.md`). Tugas 95 sampai 103 mengganti semua komponen ke shadcn/ui resmi dengan tema tweakcn apa adanya (lihat `00h-aturan-shadcn-resmi.md`).
4. Di awal setiap sesi, berikan perintah seperti ini:

   ```
   Baca docs/instruksi/00-aturan-umum.md, lalu kerjakan docs/instruksi/04-barang-dan-harga.md.
   Kerjakan hanya tugas itu. Setelah selesai, jalankan semua perintah di bagian
   "Kriteria selesai" dan laporkan hasilnya.
   ```

5. Setelah model melapor selesai, periksa sendiri bagian "Kriteria selesai" di file tugas.
6. Jika semua terpenuhi, simpan dengan `git commit`, lalu lanjut ke tugas berikutnya.

## Saran agar model murah tidak melenceng

- Jangan gabungkan dua tugas dalam satu sesi.
- Jika model mulai mengerjakan hal di luar tugas, hentikan dan ulangi dengan sesi baru.
- Jika tes gagal dua kali berturut-turut pada hal yang sama, tempelkan pesan galat lengkapnya dan minta model memperbaiki hanya itu.
- Jika model mengusulkan paket tambahan atau mengubah skema, tolak. Semua yang dibutuhkan sudah tertulis.
- Tugas 06 dan 07 paling sulit. Pertimbangkan memakai model yang lebih kuat khusus untuk dua tugas ini.
- Dari tugas 12 sampai 16, yang paling berisiko adalah 15 dan 16, karena mengubah aturan bisnis inti. Kode dan tesnya sudah ditulis lengkap di file tugas, tetapi tetap periksa laporannya dengan teliti.
- Tugas 15 dan 16 saling bergantung. Setelah tugas 15 dan sebelum tugas 16 selesai, halaman "Ubah transaksi" masih menampilkan form kosong. Jangan dipakai untuk data sungguhan di antara keduanya.
- Tugas 25 dan 26 mengubah form transaksi dan `TransactionService`. Periksa laporannya dengan teliti.
- Tugas 28 menambah kelas baru `ProductSearchService` yang kodenya sudah ditulis lengkap. Jika model mengusulkan Algolia, Laravel Scout, atau paket pencarian lain, tolak. Keputusannya sudah diambil: pencarian dikerjakan di PHP.
- Tugas 27, 28, dan 29 sudah diuji sebelum ditulis: semua tes PHPUnit dan e2e lulus dengan kode di file tugas. Jika model melaporkan tes gagal, kemungkinan besar ada langkah yang disalin tidak persis.
- Tugas 30 menambah komponen Livewire kedua (`BulkTransactionForm`) dan parameter ketiga `$inputSource` di `TransactionService::create`. Kode dan tesnya sudah ditulis lengkap dan sudah diuji sebelum ditulis: semua tes PHPUnit dan e2e lulus. Periksa laporannya dengan teliti, terutama bahwa `TransactionService::update` tidak ikut diubah dan semua nota TIDAK dibungkus dalam satu `DB::transaction`. File tugasnya panjang karena memuat kode lengkap; jika model kehabisan konteks atau mulai menyingkat kode, pakai model yang lebih kuat untuk tugas ini.
- Tugas 31 kecil dan sudah diuji sebelum ditulis (PHPUnit dan e2e lulus). Satu tes PHPUnit dan satu baris tes e2e lama memang diminta diubah karena tombol "Cari" dihapus. Jika model mengusulkan Livewire, `ProductSearchService`, atau rute pencarian untuk halaman ini, tolak: keputusannya penyaringan di browser.
- Tugas 32 sampai 39 sudah diuji sebelum ditulis: dengan kode di file tugas, semua tes lulus (367 PHPUnit dan 48 e2e setelah tugas 39). Jika model melaporkan tes gagal, kemungkinan besar ada langkah yang disalin tidak persis.
- Tugas 32, 33, dan 38 meminta beberapa tes lama diubah (disebut satu per satu di file tugasnya), karena perilakunya memang berubah. Itu bukan pelanggaran aturan "jangan melemahkan tes". Tes lama di luar daftar itu tetap tidak boleh diubah.
- Tugas 33 menghapus kolom `products.category` setelah datanya dipindah ke tabel `categories`. Buat cadangan database sebelum menjalankan migrasinya pada data sungguhan.
- Tugas 34 dan 38 paling berisiko di rangkaian ini, karena mengubah form transaksi, input transaksi terlewat, dan (tugas 34) `TransactionService`. Periksa laporannya dengan teliti.
- Tugas 37 butuh tugas 34, dan tugas 39 butuh tugas 38. Jangan menukar urutannya.
- Tugas 40 sampai 42 juga sudah diuji sebelum ditulis: semua tes lulus (386 PHPUnit dan 52 e2e setelah tugas 42).
- Tugas 41 hanya mengganti nama "kategori" menjadi "tag", tetapi menyentuh banyak file dan membuat tabel baru lalu menghapus tabel lama. Buat cadangan database sebelum menjalankan migrasinya pada data sungguhan. Tes `ProductCategoryTest` dan `kategori-chip.spec.js` memang diminta dihapus dan diganti.
- Tugas 42 memakai nama dari tugas 41 (`tags`, `syncTags`). Jangan menukar urutannya. Satu tes e2e lama (`filter-barang.spec.js`) memang diminta diubah. Jika model mengusulkan Livewire untuk aksi massal, tolak: keputusannya form biasa dan JavaScript kecil.
- Tugas 17 dan 18 juga berpasangan. Setelah tugas 17, harga pelanggan sudah bisa diatur, tetapi form transaksi baru memakainya setelah tugas 18. Tugas 18 paling berisiko di rangkaian ini, karena mengubah form transaksi dan `TransactionService`.
- Tugas 43 sampai 60 memindah aplikasi ke Inertia + React dan membuatnya bisa dipakai tanpa internet. Mulai tugas 43, perintah awal sesi menjadi: "Baca docs/instruksi/00-aturan-umum.md dan docs/instruksi/00b-aturan-react-offline.md, lalu kerjakan docs/instruksi/NN-....md."
- Tugas 43 sampai 60 sudah diuji sebelum ditulis: setelah tugas 60, 350 tes PHPUnit, 73 tes Vitest, dan 71 tes e2e lulus, `npm run typecheck` bersih. Semua kode di file tugas diambil dari hasil uji itu.
- Tugas 51, 53, 55, 56, dan 57 paling berisiko (sinkronisasi, database lokal, dan form yang menyimpan ke perangkat). File tugasnya panjang; pertimbangkan model yang lebih kuat untuk tugas ini, dan tolak jika model mulai menyingkat kode.
- Selama tugas 43 sampai 58 sebagian halaman masih Blade. Itu disengaja; jangan minta model memindah halaman di luar urutan.
- Tugas 51 menambah kolom `uuid` dan `version` ke data lama. Buat cadangan database sebelum menjalankannya pada data sungguhan.
- Service worker hanya jalan di HTTPS (atau `localhost`). Pasang di server dengan HTTPS sebelum mencoba mode offline di HP.
- Mulai tugas 61, perintah awal sesi menjadi: "Baca docs/instruksi/00-aturan-umum.md, docs/instruksi/00b-aturan-react-offline.md, dan docs/instruksi/00c-aturan-tampilan-tiga-layar.md, lalu kerjakan docs/instruksi/NN-....md."
- Tugas 61 sampai 65 sudah diuji sebelum ditulis, dengan urutan yang sama: setiap file tugas diterapkan lalu semua tes dijalankan. Setelah tugas 65: 350 tes PHPUnit, 73 tes Vitest, dan 74 tes e2e lulus, `npm run typecheck` bersih. Semua kode di file tugas diambil dari hasil uji itu.
- Tugas 66 dan 67 juga sudah diuji dengan cara yang sama. Setelah tugas 67: 350 tes PHPUnit, 85 tes Vitest, dan 78 tes e2e lulus.
- Tugas 66 dan 67 menambah dua modul kecil yang membaca perangkat (`lib/platform.ts`, `lib/keyboard.ts`). Keduanya hanya memasang atribut di `<html>`; tampilan tetap diatur CSS. Jika model mengusulkan pustaka deteksi perangkat atau membaca platform di komponen, tolak.
- Saat pengujian tugas 67, `tampilan-tiga-layar.spec.js` (tampilan tablet) sekali gagal dalam empat kali menjalankan seluruh tes e2e, dan tidak terulang dalam 28 pengulangan tes tampilan berikutnya. Jika tes itu gagal sekali, jalankan ulang. Jika gagal lagi, minta model melaporkan pesan galatnya lengkap; jangan izinkan model mengubah atau melemahkan tesnya.
- Tes otomatis memakai Chromium. Tampilan iPhone (jarak aman garis bawah, keyboard Safari) hanya bisa dipastikan di iPhone sungguhan. Lakukan pemeriksaan manual di tugas 66 dan 67 bila ada perangkatnya.
- Tugas 61 sampai 65 hanya mengubah tampilan (file `.tsx`) dan menambah satu tes e2e. Tidak ada migrasi database, jadi tidak perlu cadangan database.
- Tugas 63 dan 64 paling panjang karena memuat kode halaman lengkap. Tugas 63 meminta mengganti bagian akhir `transaction-form.tsx` mulai baris `return (`; periksa bahwa bagian di atasnya tidak ikut berubah (`git diff` hanya menunjukkan bagian akhir file). Jika model mulai menyingkat kode, pakai model yang lebih kuat untuk dua tugas ini.
- Jika model mengusulkan `matchMedia`, hook ukuran layar, pustaka UI, atau dua salinan halaman untuk HP dan laptop, tolak. Keputusannya: satu halaman, disusun ulang hanya dengan kelas Tailwind `md:` dan `xl:`.
- Tes e2e berjalan di emulasi HP. Tampilan tablet dan laptop diperiksa oleh `tampilan-tiga-layar.spec.js` (tugas 65) dan oleh pemeriksaan manual Anda.
- Sebelum mulai tugas 68, simpan dulu tes pemeriksaan ke git (daftarnya di awal file tugas 68). Tugas 68 sampai 71 memakai dan mengubah tes itu.
- Tugas 68 sampai 71 sudah diuji sebelum ditulis: setiap file tugas diterapkan berurutan ke salinan proyek yang bersih, lalu semua tes dijalankan. Setelah tugas 71: 377 tes PHPUnit, 129 tes Vitest, dan 85 tes e2e lulus, `npm run typecheck` bersih. Kode di file tugas sama persis dengan hasil uji itu.
- Jangan menukar urutan tugas 68 sampai 71. Tugas 69, 70, dan 71 mengubah kode dari tugas sebelumnya.
- Tugas 70 paling berisiko di rangkaian ini, karena mengubah `enqueue()` dan mesin sinkron. Pertimbangkan model yang lebih kuat, dan periksa bahwa tes "perubahan dari perangkat lain tetap konflik" ada dan lulus.
- Selama tugas 68 sampai 70, beberapa tes e2e masih bertanda ✘ tetapi dihitung lulus (`test.fail()`). Yang dilihat adalah baris jumlah di akhir. Setelah tugas 71 tidak boleh ada lagi.
- Tugas 68 sampai 71 tidak memuat migrasi database, di server maupun di HP.
- Mulai tugas 72, perintah awal sesi menjadi: "Baca docs/instruksi/00-aturan-umum.md, docs/instruksi/00b-aturan-react-offline.md, docs/instruksi/00c-aturan-tampilan-tiga-layar.md, dan docs/instruksi/00d-aturan-empat-tampilan.md, lalu kerjakan docs/instruksi/NN-....md."
- Tugas 72 sampai 75 sudah diuji sebelum ditulis: setiap file tugas diterapkan berurutan mulai dari keadaan setelah tugas 71, lalu semua tes dijalankan. Setelah tugas 75: 377 tes PHPUnit, 131 tes Vitest, dan 100 tes e2e (termasuk `setup`) lulus, `npm run typecheck` bersih, `npm run check` tanpa galat. Kode di file tugas diambil dari hasil uji itu.
- Acuan rupa tugas 72 sampai 75 adalah artifact desain "Catatan Toko: 4 tampilan perangkat" (artboard HP Android, HP iPhone, tablet, laptop). Bedanya dengan file tugas: judul halaman Android tetap 24px (desain 28px), dan tablet tetap memakai detail transaksi dua kolom dari tugas 64 (desain menggambar daftar dan detail berdampingan). File tugas yang berlaku.
- Tugas 73 paling berisiko di rangkaian ini, karena mengubah `app-layout.tsx` dan menyembunyikan menu bawah di form transaksi HP. Dua baris di `keyboard-dan-sentuh.spec.js` memang diminta diubah dari `toBeVisible()` menjadi `toBeHidden()`; itu bukan pelemahan tes.
- Tugas 72 sampai 75 hanya mengubah tampilan. Jika model mengusulkan perubahan di `app/`, `routes/`, `database/`, atau halaman di `resources/js/pages/` (selain `offline.tsx`), tolak.
- Saat merapikan format, model hanya boleh menjalankan `npx vp fmt <file>` untuk file yang diubah. `npm run check:fix` untuk seluruh proyek ikut mengubah file lain.
- Mulai tugas 81, perintah awal sesi menjadi: "Baca docs/instruksi/00-aturan-umum.md, docs/instruksi/00b-aturan-react-offline.md, dan docs/instruksi/00f-aturan-tanpa-offline.md, lalu kerjakan docs/instruksi/NN-....md." Aturan `00c`, `00d`, dan `00e` tidak wajib dibaca untuk tugas 81 sampai 86.
- Tugas 81 sampai 86 sudah diuji sebelum ditulis, di salinan proyek yang terpisah: kode tiap tugas diterapkan berurutan mulai dari keadaan setelah tugas 80, lalu semua pemeriksaan dijalankan. Setelah tugas 86: 393 tes PHPUnit, 82 tes Vitest, dan 100 tes e2e (termasuk `setup`) lulus, `composer types:check`, `npm run typecheck`, dan `npm run check` tanpa galat. Potongan kode di file tugas dihasilkan dari hasil uji itu, dan sudah diperiksa bahwa menerapkannya menghasilkan kode yang sama persis.
- Jumlah tes berkurang dari 404 PHPUnit, 138 Vitest, dan 106 e2e, karena tes sinkronisasi dan mode offline ikut dihapus bersama fiturnya. Setiap tes yang dihapus disebut di file tugasnya. Jika model menghapus tes lain, tolak.
- Jangan menukar urutan tugas 81 sampai 86. Jangan memakai aplikasi untuk data sungguhan di antara tugas 82 dan 84.
- Tugas 83 dan 84 paling berisiko di rangkaian ini, karena mengubah form transaksi dan input transaksi terlewat. Kodenya berupa potongan "Ganti ... menjadi ..." (25 dan 23 potongan untuk komponen terbesar). Jika model mulai menulis ulang seluruh file atau menyingkat kode, hentikan dan pakai model yang lebih kuat.
- Tugas 85 menghapus tabel dan kolom. Salin `database/database.sqlite` sebelum menjalankan migrasinya jika datanya ingin disimpan. Perubahan yang masih menunggu di HP dan belum terkirim ikut hilang.
- Tes `tampilan-tiga-layar.spec.js` yang kadang gagal (dicatat di tugas 67) sudah diketahui sebabnya: sinkron latar yang masih berjalan saat tes menghapus sesi login menghasilkan galat 401. Di keadaan setelah tugas 83 tes ini gagal sekali karena itu. Setelah tugas 85 sinkron latar sudah tidak ada.
- Jika model mengusulkan menyimpan isian form di `localStorage`, membuat service worker baru, atau rute JSON untuk pencarian, tolak. Keputusannya ada di `00f` bagian 2.
- Mulai tugas 87, perintah awal sesi menjadi: "Baca docs/instruksi/00-aturan-umum.md, docs/instruksi/00b-aturan-react-offline.md, docs/instruksi/00f-aturan-tanpa-offline.md, dan docs/instruksi/00g-aturan-tema-dan-hp-kecil.md, lalu kerjakan docs/instruksi/NN-....md."
- Mulai tugas 95, perintah awal sesi menjadi: "Baca docs/instruksi/00-aturan-umum.md, docs/instruksi/00b-aturan-react-offline.md, docs/instruksi/00f-aturan-tanpa-offline.md, docs/instruksi/00g-aturan-tema-dan-hp-kecil.md, dan docs/instruksi/00h-aturan-shadcn-resmi.md, lalu kerjakan docs/instruksi/NN-....md."
- Tugas 95 sampai 103 sudah diuji sebelum ditulis, di salinan proyek yang terpisah: kode tiap tugas diterapkan berurutan mulai dari keadaan setelah tugas 94, lalu semua pemeriksaan dijalankan. Setelah tugas 103: 393 tes PHPUnit, 77 tes Vitest, dan 113 tes e2e (termasuk `setup`) lulus, `npm run typecheck`, `npm run check` (0 galat, 9 peringatan), dan `composer types:check` tanpa galat. Potongan kode di file tugas dihasilkan dari hasil uji itu, dan sudah diperiksa bahwa menerapkannya ke keadaan tugas 94 menghasilkan kode yang sama persis.
- Tugas 95 sampai 103 butuh internet, karena komponen dipasang dengan `npx shadcn@4.24.1 add` dari registry resmi. Versi CLI dikunci, tetapi isi registry bisa berubah. Saat file tugas ditulis, hasil CLI sama persis dengan versi yang diuji (kecuali baris `"use client"` di beberapa file, yang tidak berpengaruh). Jika model melaporkan tes gagal di komponen resmi, minta ia melaporkan `git diff` file `components/ui/` yang bersangkutan; jangan izinkan file itu diubah tangan.
- Registry shadcn saat ini menulis `import { cn } from "cn"` dan memasang paket asing `cn`. Setiap pemasangan komponen di file tugas diikuti `node scripts/shadcn-perbaiki-cn.mjs` dan `npm uninstall cn` (`00h` bagian 3). Jika model melewatkannya, `npm run typecheck` gagal.
- Tugas 96, 97, dan 99 paling berisiko (banyak file, potongan "Ganti ... menjadi ..." panjang). Jika model mulai menulis ulang seluruh file atau menyingkat kode, hentikan dan pakai model yang lebih kuat.
- Tugas 96 sampai 101 meminta beberapa tes lama diubah, karena perilakunya memang berubah (menu bawah dihapus, ukuran 44px dihapus, tabel bertumpuk dihapus). Semuanya disebut satu per satu di file tugasnya. Vitest berkurang dari 82 menjadi 77 karena tes deteksi platform dan form layar penuh dihapus bersama fiturnya (tugas 97).
- Jika model mengusulkan mengubah file di `components/ui/`, menambah varian ke komponen resmi, atau memasang komponen dari registry lain, tolak. Keputusannya di `00h` bagian 2.
- Beberapa tes PHPUnit lama (sebelum tugas 43) bergantung pada jam dan bisa gagal jika dijalankan antara pukul 00:00 dan 01:00 WIB. Itu bukan kesalahan tugas baru; jalankan ulang di jam lain. Tes baru sudah memakai waktu tetap.

## Keputusan yang sudah diambil

| Topik | Keputusan |
|---|---|
| Lingkup | Tahap 1: transaksi, barang dan harga saat transaksi, pelanggan, laporan harian |
| Framework | Laravel 13, PHP 8.3 atau lebih baru |
| Tampilan | Blade dan Bootstrap 5.3 lewat Vite, tanpa Sass |
| Interaksi form | Livewire 4, gaya class-based, hanya untuk form transaksi dan input transaksi terlewat (sejak tugas 30) |
| Koneksi | Online saja sampai tugas 50. Offline-first sejak tugas 51 sampai 58. Online saja lagi sejak tugas 81 sampai 85 |
| Penamaan kode | Bahasa Inggris. Teks di layar bahasa Indonesia |
| Database | SQLite (bawaan Laravel). Bisa diganti MySQL lewat `.env` tanpa mengubah kode |
| Pengguna | Satu akun pemilik, tanpa pendaftaran |
| Tes | PHPUnit bawaan Laravel. Tes e2e Playwright di `tests/e2e/` ditambahkan di luar file tugas dan mulai dirawat lewat file tugas sejak tugas 11 |
| Setelah tambah barang atau pelanggan | "Simpan" kembali ke daftar, "Simpan dan tambah lagi" membuka form kosong lagi (tugas 11, menggantikan redirect ke halaman detail di tugas 04 dan 05) |
| Jumlah desimal | Hanya satuan yang diatur boleh desimal di halaman Pengaturan (bawaannya `kg`), maksimal 3 angka di belakang koma. Koma dan titik sama-sama tanda desimal (tugas 12) |
| Kolom uang | Titik ribuan otomatis saat diketik, di halaman barang dan form transaksi, termasuk diskon (tugas 13) |
| Nama barang | Disimpan huruf besar. Data lama diubah sekali lewat migrasi (tugas 14) |
| Draf | Bisa diubah kapan saja, tidak masuk laporan, bisa dihapus permanen. Barang baru dari draf yang dihapus tetap ada (tugas 15) |
| Ubah transaksi | Boleh selama status bayar "Belum bayar". "Sebagian" dan "Lunas" mengunci. Mengembalikan status ke "Belum bayar" membuka kunci lagi (tugas 15) |
| Harga pelanggan | Angka tetap per pelanggan per barang, disimpan sebagai riwayat. Diatur di halaman pelanggan atau lewat "Jadikan harga pelanggan" di form transaksi. Urutan: harga khusus nota, harga pelanggan, harga umum (tugas 17 dan 18) |
| Simpan & transaksi baru | Tombol ketiga di form transaksi baru dan saat mengubah draf. Menyimpan sebagai transaksi, lalu membuka form kosong (tanggal sekarang) dengan tautan ke transaksi tadi. Tidak tampil saat mengubah transaksi yang sudah dikonfirmasi (tugas 20) |
| Jumlah dan Diskon di form transaksi | Berisi 1 dan 0. Saat pertama kali disentuh langsung kosong, dan kembali ke 1 atau 0 jika ditinggal kosong (tugas 21) |
| Daftar barang | Filter satuan, tag, rentang harga. Urutan nama, harga, tanggal ditambahkan, dan paling laku (tugas 22). Filter tag berupa chip multi pilihan sejak tugas 33 |
| Hasil cari barang | Dikelompokkan per satuan mengikuti urutan config, nama A-Z di dalam kelompok, maksimal 20 (tugas 23). 20 barang diambil menurut urutan `ProductSearchService` (tugas 28) |
| Kapan pencarian jalan | Di form transaksi, cari barang dan pelanggan jalan sejak huruf pertama setelah berhenti mengetik 300 ms (debounce). Tidak ada minimal 2 huruf lagi. Daftar barang tetap memakai tombol "Cari" (tugas 27) |
| Cari barang tahan salah ketik | Dikerjakan di PHP oleh `ProductSearchService`, tanpa Algolia, Scout, atau paket lain (katalog di bawah 2.000 barang). Dipakai di form transaksi dan daftar barang. Barang mirip hanya tampil jika tidak ada yang cocok persis. Cari pelanggan tetap `LIKE` (tugas 28) |
| Alamat pelanggan baru | Kolom opsional di form transaksi saat "+ Pelanggan baru" (tugas 29) |
| Input transaksi terlewat | Halaman `/transactions/bulk`. Tabel per item (satu baris satu barang), dikelompokkan per nomor nota; tanggal dan pelanggan di baris pertama nota. Tanggal saja (jam 12:00). Hanya barang dan pelanggan yang sudah ada. Harga bawaan = harga pada tanggal nota, boleh diubah hanya untuk nota itu, riwayat harga tidak bertambah. Status bayar (Lunas/Belum bayar) punya bawaan di atas tabel dan bisa diganti per nota. Disimpan sekali tekan: nota yang benar tersimpan, nota yang salah tetap di layar. Rapi di HP dan desktop. Komponen Livewire kedua `BulkTransactionForm` (tugas 30) |
| Pelanggan | Nama dan alamat huruf besar. Tampil "NAMA - ALAMAT" di semua tempat, atau "NAMA" jika alamat kosong (tugas 24) |
| Tanggal transaksi | Form baru mengikuti waktu sekarang dan disimpan dengan waktu saat simpan. Diubah manual menghentikannya. Mengubah draf atau transaksi tetap memakai tanggal asli (tugas 25) |
| Bayar sebagian | Satu angka "sudah dibayar" (bukan riwayat cicilan). Piutang = sisa yang belum dibayar (tugas 26) |
| Ubah harga massal | Naik atau turun dalam rupiah, harga modal opsional, bisa dijadwalkan, ada pratinjau. Harga pelanggan ikut berubah jika dicentang (bawaan tercentang) (tugas 19). Pencarian menyaring di browser tanpa muat ulang (cocok sebagian, tidak tahan salah ketik), centang tidak hilang dan bisa bertambah, "Pilih semua" hanya untuk yang tampil, ada penanda "N barang dipilih" dan saklar "Tampilkan hanya yang dipilih" (tugas 31) |
| Saluran pemesanan | Satu pintu: semua transaksi `store` (Toko). Pilihan saluran dan rekap per saluran dihapus. Data lama WhatsApp/Telepon diubah menjadi Toko lewat migrasi (tugas 32, menggantikan saluran di tugas 06, 07, 09, dan 30) |
| Kategori barang (sejak tugas 41 bernama tag) | Chip, satu barang boleh banyak kategori (maks 10, tiap kategori maks 50 huruf), disimpan di tabel `categories` dan `category_product`. Diisi di form tambah/ubah barang (Enter atau koma, ada saran dari kategori yang sudah ada). Filter daftar barang memakai chip dan logika ATAU (tugas 33, menggantikan kolom teks kategori di tugas 04 dan 22) |
| Tag barang | Nama "kategori" diganti "tag" di layar, kode, dan database (tabel `tags` dan `product_tag`, model `Tag`, isian `tags[]`). Data lama tetap ada dengan id yang sama. Aturannya sama seperti kategori di tugas 33 (tugas 41) |
| Judul aplikasi | Navbar dan judul tab selalu "Catatan Toko" dari `config('shop.name')`, apa pun isi `APP_NAME` di `.env`. Judul tab tetap "Nama halaman - Catatan Toko" (tugas 40) |
| Aksi massal barang | Kotak centang selalu tampil di setiap baris daftar barang, "Pilih semua yang tampil" (barang yang sudah dimuat, sejak daftar barang memakai gulir tanpa batas), dan "Pilih semua N barang hasil filter" (termasuk yang belum dimuat). Aksi: tambah tag, hapus tag, ubah status (Aktif/Nonaktif), tandai sudah diperiksa, ubah satuan. Dialog konfirmasi singkat, lalu pesan jumlah yang diubah dan yang dilewati beserta alasannya. Satuan barang yang sudah dipakai di transaksi tidak diubah (tugas 42) |
| Eceran dan grosir | Dipilih per nota (form transaksi dan input transaksi terlewat). Tiap pelanggan punya jenis penjualan bawaan yang diatur manual di halaman pelanggan dan otomatis mengisi pilihan nota, tetap bisa diganti. Pembeli umum dan transaksi lama: Eceran. Pelanggan baru dari form transaksi mengikuti jenis penjualan nota. Tidak mengubah harga (tugas 34) |
| Arsip transaksi | Tombol "Arsipkan" hanya untuk transaksi dibatalkan. Arsip disembunyikan dari daftar transaksi dan halaman pelanggan, dilihat lewat status "Arsip", dan bisa dikeluarkan lagi. Arsip tidak dihitung di "dibatalkan" laporan harian (tugas 35) |
| Peringatan belum lunas | Transaksi dikonfirmasi berstatus "Belum bayar" atau "Sebagian" dari semua tanggal, terlama di atas, maksimal 10 ditampilkan dengan tautan ke daftar lengkap. Tampil di beranda dan laporan harian (tugas 36) |
| Barang terlaris | Dua daftar di laporan harian: eceran dan grosir, menurut jenis penjualan nota (tugas 37) |
| Tambah baris barang | Tanpa tombol. Baris kosong baru muncul sendiri saat barang diketik, di form transaksi dan input transaksi terlewat. "+ Nota baru" tetap ada (tugas 38) |
| Draf input transaksi terlewat | Satu draf, disimpan lewat tombol "Simpan draf", dimuat otomatis saat halaman dibuka. Terhapus setelah semua nota tersimpan atau lewat "Buang draf". Bukan transaksi draf dari tugas 15 (tugas 39). Disimpan per perangkat di tugas 56 sampai 83, di server lagi sejak tugas 84 |
| Migrasi tampilan | Inertia + React + TypeScript + Tailwind v4 dan shadcn/ui yang ditulis lengkap, bertahap per halaman (tugas 43 sampai 50). Livewire, Bootstrap, dan Blade dicopot di tugas 59 |
| Offline-first (dihapus di tugas 82 sampai 85) | PWA dan database lokal Dexie. Transaksi, input transaksi terlewat, barang, pelanggan, dan harga bisa dicatat tanpa internet, di beberapa perangkat. Halaman lain menampilkan "butuh internet" (tugas 51 sampai 58) |
| Nomor transaksi offline (dihapus di tugas 83) | "Nomor menyusul" di perangkat, nomor final dari server saat sinkron |
| Konflik antar perangkat | Sejak tugas 83: transaksi yang disimpan lebih dulu berlaku, perangkat kedua ditolak dan diminta memuat ulang halaman. (Tugas 58 sampai 82: yang kalah masuk "Perlu ditinjau") |
| Simpan ganda (sejak tugas 81) | Setiap form transaksi dan nota membawa `uuid`. Menekan simpan lagi setelah internet putus tidak membuat transaksi kedua |
| Internet putus (sejak tugas 82) | Pita peringatan di bawah navbar. Isian form tetap di layar dan bisa dikirim lagi. Aplikasi tetap bisa dipasang di layar utama HP |
| Pencarian di form transaksi (sejak tugas 83) | Barang, harga, dan pelanggan dimuat bersama halaman, lalu dicari di browser. Untuk 2.000 barang datanya sekitar 350 KB (19 KB setelah dikompresi) di form transaksi, dan sekitar 1,5 MB (87 KB setelah dikompresi) di input transaksi terlewat dengan 10 harga per barang |
| Harga yang diubah offline (dihapus di tugas 82) | Berlaku sejak waktu di perangkat |
| Data di perangkat (dihapus di tugas 85) | Semua barang, harga, tag, pelanggan, harga khusus. Transaksi 90 hari terakhir ditambah semua yang belum lunas dan semua draf |
| Hosting | Server/VPS dengan HTTPS |
| Warna (sejak tugas 72) | Biru `#1D4ED8`, abu kebiruan untuk teks dan garis. Tanpa mode gelap |
| Rupa per platform (sejak tugas 72) | Android: tombol pil, menu aktif berlatar pil biru muda. iPhone: judul besar 34px, latar abu iOS, kartu tanpa garis, menu aktif biru, lembar "Lainnya" bergaya action sheet dengan "Batal" (tugas 72 sampai 74) |
| Navbar dan rail (sejak tugas 73) | Terang di semua ukuran |
| Form transaksi di HP (sejak tugas 73) | Layar penuh tanpa menu bawah, tombol Kembali di navbar, panel simpan menempel di tepi bawah layar |
| Batas angka | Jumlah paling banyak 999.999 per baris, harga paling banyak Rp999.999.999. Lebih dari itu ditolak di form dan di server (tugas 68) |
| Galat server saat sinkron (dihapus di tugas 85) | Operasi yang galat masuk "Perlu ditinjau", operasi lain tetap jalan. Tidak dicoba ulang otomatis, kecuali database sedang terkunci (tugas 68) |
| Panduan Android dan iOS | Tombol Catat melayang di kanan bawah (Android) atau `+` di navbar (iOS). Menu bawah Beranda, Transaksi, Barang, Pelanggan, Lainnya. Tombol "Kembali" di navbar. Saat keyboard terbuka, menu bawah disembunyikan dan panel simpan diringkas. Kolom dan tombol 44px di HP. Mode gelap belum (tugas 66 dan 67) |
| Tiga tampilan | HP di bawah 768px: menu bawah dengan tombol "Catat". Tablet 768px sampai 1279px: rail ikon di kiri, form transaksi dua kolom untuk kasir. Laptop 1280px ke atas: sidebar dengan submenu, daftar berbentuk tabel, untuk merapikan data. Tema, teks, dan data tidak berubah (tugas 61 sampai 65) |
| Tampilan (sejak tugas 95) | Komponen shadcn/ui resmi apa adanya (CLI `shadcn@4.24.1`, gaya new-york), tema tweakcn "Modern Minimal" persis. Extend hanya `StatusBadge` dan `StatusAlert` untuk warna hijau dan kuning. Komponen yang tidak ada di shadcn ditanyakan ke pemilik dulu; yang sudah disetujui hanya kolom tag (Badge + InputGroup). Menggantikan baris Warna, Rupa per platform, Navbar dan rail, Panduan Android dan iOS (bagian ukuran 44px), dan Tiga tampilan di atas |
| Navigasi (sejak tugas 97) | Sidebar resmi di semua ukuran. HP: tombol menu di kiri atas, menu muncul dari kiri. Tablet dan laptop: menu di kiri, bisa diciutkan menjadi ikon. Tombol Catat di kanan atas halaman utama. Tidak ada menu bawah dan tombol melayang |
| Pesan berhasil dan gagal (sejak tugas 98) | Toast Sonner di bawah layar |
| Daftar dan tabel (sejak tugas 100 dan 101) | Daftar memakai Item di semua ukuran (dua kolom di tablet). Riwayat harga dan isi nota memakai tabel resmi yang digulir ke samping di HP |

## Yang sengaja belum dibuat

Input dari foto nota dan chat WhatsApp, saluran pemesanan selain Toko, harga terpisah eceran/grosir, antrean review, gabung barang, analisis margin, stok, mode kasir, dan ekspor CSV selain barang. Mode offline pernah dibuat di tugas 51 sampai 58 dan dihapus di tugas 82 sampai 85. Skema database sudah menyiapkan kolom untuk sebagian fitur itu, tetapi layarnya belum ada.

## Perbedaan dari dokumentasi desain

- Nama tabel dan kolom memakai bahasa Inggris. Padanannya ada di kamus istilah dalam `00-aturan-umum.md`.
- Tabel lampiran belum dibuat karena baru dipakai di tahap 2.
- Ada satu tambahan: status bayar transaksi bisa diubah setelah transaksi dikonfirmasi, agar piutang bisa ditandai lunas.
- Sejak tugas 15, isi transaksi juga bisa diubah selama belum dibayar, dan transaksi bisa disimpan sebagai draf.
- Mulai tugas 76, perintah awal sesi menjadi: "Baca docs/instruksi/00-aturan-umum.md, docs/instruksi/00b-aturan-react-offline.md, docs/instruksi/00c-aturan-tampilan-tiga-layar.md, docs/instruksi/00d-aturan-empat-tampilan.md, dan docs/instruksi/00e-aturan-harga-massal-lanjutan.md, lalu kerjakan docs/instruksi/NN-....md."
- Tugas 76 sampai 80 **belum** diuji dengan menjalankan seluruh tes sebelum ditulis (berbeda dengan tugas 27 sampai 75), karena versi PHP di lingkungan penulisan lebih lama dari yang dibutuhkan Laravel 13 di proyek ini. Yang sudah diperiksa: semua potongan "Ganti ... menjadi ..." cocok dengan kode saat ini, semua file PHP hasilnya lolos `php -l`, dan setelah kode TypeScript tugas 77 sampai 80 diterapkan, `npm run typecheck`, `npm run check` (0 galat, peringatan tetap 23), `npm run test:unit` (138 lulus), dan `npm run build` berhasil. Tes PHPUnit dan e2e belum dijalankan. Periksa laporan model dengan teliti, terutama bagian "menyimpang dari instruksi".
- Jangan menukar urutan tugas 76 sampai 80. Tugas 77 mengubah kode tugas 76, tugas 78 memakai bentuk kelompok dari 77, dan tugas 79 memakai tabel log dari 78. Tugas 80 berdiri sendiri, tetapi tetap dikerjakan terakhir.
- Tugas 77 dan 79 paling berisiko (bentuk kiriman form berubah; pembatalan menghapus baris harga terjadwal dan menyentuh `applyPull()` di HP). Pertimbangkan model yang lebih kuat untuk dua tugas ini.
- Tugas 77 meminta beberapa tes lama diubah karena bentuk kiriman form berubah, dan tugas 80 mengganti baris pemilihan barang di tiga tes e2e. Semuanya disebut satu per satu di file tugasnya. Tes lama di luar daftar itu tetap tidak boleh diubah.
- Tugas 78 dan 79 menambah tabel dan kolom baru (tanpa mengubah tabel lama). Tetap buat cadangan database sebelum menjalankan migrasinya pada data sungguhan.
- Perubahan harga massal yang disimpan sebelum tugas 78 tidak punya log, jadi tidak bisa dibatalkan dari layar.
