# Aturan Tampilan: Tiga Layar, Tema Modern Minimal, dan HP Kecil

Baca file ini setelah `00-aturan-umum.md`, setiap kali mengerjakan tugas. File ini menggambarkan tampilan aplikasi seperti adanya sekarang. Desain dari pemilik ada di `DESIGN.md` (folder yang sama). Jika `DESIGN.md` bertentangan dengan file ini, file ini yang berlaku.

## 1. Gambaran besar

Satu isi halaman, disusun ulang hanya dengan kelas Tailwind untuk tiga ukuran layar:

| Perangkat | Lebar | Kelas | Dipakai untuk |
|---|---|---|---|
| HP | di bawah 768px, acuan terkecil 320 x 568 | tanpa awalan | mencatat di kasir |
| Tablet | 768px sampai 1279px (tegak maupun mendatar) | `md:` | mencatat di kasir |
| Laptop | 1280px ke atas | `xl:` | merapikan barang, harga, dan laporan |

Android, iPhone, tablet, dan laptop memakai **satu gaya**. Yang berbeda per platform hanya letak tombol Catat di HP.

## 2. Keputusan yang sudah diambil

| Topik | Keputusan |
|---|---|
| Tema | "Modern Minimal" (`DESIGN.md`). Warna ditulis sebagai heks di `:root` pada `resources/css/tailwind.css`, persis seperti `DESIGN.md` |
| Warna utama | `#3b82f6`, juga untuk tombol utama dengan tulisan putih. Navigasi, tombol, dan kartu hanya biru, abu, putih, dan merah |
| Warna status | `--warning` (kuning) dan `--success` (hijau) hanya untuk lencana dan peringatan (Belum lunas, Barang baru, Lunas, peringatan piutang) |
| Mode gelap | Tidak dibuat. Warna `dark-*` di `DESIGN.md` diabaikan |
| Huruf | Inter dari `@fontsource-variable/inter` (diimpor di `app.tsx`), tanpa CDN. Source Serif 4 dan JetBrains Mono tidak dipakai |
| Sudut | `--radius: 0.375rem`. Tombol, kolom, pilihan: `rounded-lg` (6px). Kartu dan dialog: `rounded-xl` (10px) |
| Kartu | Putih, bergaris, tanpa bayangan. Isi `px-4 py-4` agar muat di 320px |
| `theme-color` | `#ffffff` di `inertia.blade.php` dan `manifest.webmanifest` |
| Lebar isi | `max-w-7xl`. Jarak tepi `px-3` di HP, `md:px-6`, `xl:px-8` |
| Navigasi HP | Navbar atas terang berisi nama aplikasi. Menu bawah: Beranda, Transaksi, Barang, Pelanggan, Lainnya. "Lainnya" membuka Sheet dari bawah berisi Laporan, Input transaksi terlewat, Keluar, dan tombol Batal |
| Tombol Catat di HP | Melayang di kanan bawah halaman utama menu (Android dan lainnya), atau `+` di navbar (iOS). Satu-satunya pemakaian varian `ios:` |
| Tombol Kembali | Di halaman selain halaman utama menu, nama aplikasi di navbar diganti tombol "Kembali". Tujuannya dari `backTarget()` di `lib/navigation.ts` |
| Navigasi tablet | Rail selebar 80px di kiri (`bg-sidebar`): tombol Catat, lima menu utama, Keluar |
| Navigasi laptop | Sidebar selebar 240px di kiri (`bg-sidebar`): nama aplikasi, tombol "Transaksi baru", menu dengan submenu (Input transaksi terlewat di bawah Transaksi, Ubah harga massal di bawah Barang), Keluar |
| Navbar tablet dan laptop | Hanya tampil jika ada tombol "Kembali" |
| Menu aktif | Menu bawah: pil biru muda (`bg-accent`). Rail dan sidebar: `bg-sidebar-accent` |
| Form transaksi di HP | `/transactions/create`, `/transactions/{id}/edit`, dan `/transactions/bulk` tampil layar penuh (`isFullScreenForm()` di `lib/navigation.ts`): menu bawah tidak tampil, `--bottom-nav-h` bernilai `0px`, tombol "Kembali" tetap ada |
| Panel simpan form transaksi | Di HP: total dan "Simpan transaksi" sebaris, "Simpan & transaksi baru" selebar panel di bawahnya. "Simpan draf" di atas panel (tidak menempel). Selama keyboard terbuka panel tinggal satu baris. Di tablet dan laptop kolom kanan menempel (`md:sticky md:top-16`) |
| Platform | Dikenali sekali di `lib/platform.ts`, dipasang sebagai `<html data-platform="ios|android|other">` |
| Keyboard | `lib/keyboard.ts` memasang `<html data-keyboard="open">` selama keyboard HP terbuka. Menu bawah dan tombol Catat melayang disembunyikan dengan varian `keyboard:`. Jangan menyembunyikan menu bawah hanya karena `:focus`. `interactive-widget=resizes-content` |
| Jarak aman layar | `viewport-fit=cover`. Bagian yang menempel di tepi layar memakai `env(safe-area-inset-*)` |
| Ukuran sentuh | Di HP kolom, pilihan, dan tombol 44px, kotak centang 20px. Mulai tablet ukuran shadcn |
| Komponen shadcn | Button, Input, Label, Textarea, Card, Badge, Alert, NativeSelect, Checkbox, Sheet, Separator, AlertDialog, Table, Command. Ditulis tangan dengan kelas `md:` (bukan `sm:`/`lg:` bawaan shadcn) |
| Popover | Tidak dipakai. Daftar hasil cari tampil di bawah kolom (Command tanpa Popover), agar tidak keluar layar atau tertutup keyboard di HP |
| Konfirmasi | AlertDialog lewat `askConfirm()`. Tombol "Batal" dan "Ya, lanjutkan". Di HP dialog selebar layar dikurangi 2rem, tombol bertumpuk |
| Tabel | `<Table data-stack>`: di HP judul kolom disembunyikan dan setiap sel menjadi baris "label: isi". Daftar utama memakai `ResponsiveList`: kartu di HP, kartu dua kolom di tablet, tabel di laptop |
| Internet putus | Pita `ConnectionBanner` di bawah navbar |

## 3. Penanda yang wajib tetap ada

Tes e2e memakai penanda di bawah. Jangan mengubahnya.

| Penanda | Aturan |
|---|---|
| `nav.navbar` | Hanya **satu** di halaman |
| `.navbar-brand` | Hanya **satu**, di dalam `nav.navbar`, berisi `appName`. Tersembunyi di tablet dan laptop dan saat ada tombol "Kembali" |
| `nav[aria-label="Menu bawah"]` | Menu bawah HP |
| `nav[aria-label="Menu samping"]` | Rail tablet dan sidebar laptop. Di satu ukuran layar hanya satu yang tampil |
| Tombol bernama "Buka menu" | SheetTrigger "Lainnya" di menu bawah HP, `aria-controls="mainNav"`, `aria-expanded` |
| `#mainNav` | SheetContent dari bawah, berkelas `show`, ada di DOM **hanya selama terbuka** (tes memakai `toHaveCount(0)` untuk keadaan tertutup). Judul "Menu lainnya" (`role="dialog"`). Tertutup lewat "Batal", Escape, ketukan di luar, atau pindah halaman |
| Tautan menu | Di HP "Beranda", "Transaksi", "Barang", "Pelanggan" hanya di menu bawah, "Laporan" hanya di `#mainNav`. Jangan menaruh nama yang sama di dua tempat yang sama-sama tampil, karena `getByRole(..., { exact: true })` menjadi ganda |
| Tautan "Catat transaksi baru" | Dua (tombol melayang dan `+` di navbar), tetapi di satu perangkat hanya satu yang tampil |
| Tautan "Kembali" | Di navbar halaman selain halaman utama menu |
| `main[data-app-main]` | Hanya di `<main>` milik `AppLayout` |
| `html[data-platform]`, `html[data-keyboard]` | Dari `lib/platform.ts` dan `lib/keyboard.ts` |
| Dialog konfirmasi | `role="alertdialog"`, judul (`heading`) = teks pertanyaan, tombol "Batal" dan "Ya, lanjutkan" |
| Hasil cari barang | `[data-product-results]` berisi `role="listbox"` bernama "Hasil cari barang". Setiap barang `role="option"`. Judul satuan dan setiap barang bertanda `data-result-line` |
| Hasil cari pelanggan | `role="listbox"` bernama "Hasil cari pelanggan", setiap pelanggan `role="option"` |
| Pilih barang di harga pelanggan | `role="listbox"` bernama "Hasil cari barang", setiap barang `role="option"` dengan `data-product-option` |
| Tabel bertumpuk | `<Table data-stack>` dan setiap sel isi `<TableCell data-label="Judul kolom">` |
| `data-product-row`, `data-product-name`, `data-transaction-row`, `data-customer-row`, `data-item-row`, `data-bulk-row`, `data-form-total`, `data-outstanding`, `data-chip` | Tetap di elemen yang sama |

## 4. Pola tata letak

Pola ini sudah dipakai di kode. Bagian ini menjelaskan alasannya agar Anda tidak mengubahnya.

1. **Urutan HP tetap.** Blok tetap berurutan seperti di HP, lalu ditempatkan di tablet/laptop dengan `md:col-start-*` dan `md:row-start-*` pada `md:grid`. Contoh: peringatan belum lunas di beranda.
2. **Kelas `contents`.** Pembungkus kolom kanan form transaksi memakai `contents` di HP, jadi isinya ikut diurutkan dengan `order-*`, lalu `md:block` di tablet ke atas.
3. **Tinggi menu bawah.** `AppLayout` memasang `--bottom-nav-h` (tinggi menu bawah termasuk jarak aman di HP, `0px` di tablet ke atas, saat keyboard terbuka, dan di form layar penuh). Bagian yang menempel di bawah layar memakai `bottom-[var(--bottom-nav-h,0px)]`.
4. **Menempel di atas.** Kolom kanan yang menempel saat digulir memakai `md:sticky md:top-16`.
5. **Daftar tiga tampilan.** `ResponsiveList` dan `listRowClass()`. Kolom tabel di laptop ditulis sekali di konstanta `COLUMNS` per halaman. Sel di laptop ditempatkan dengan `xl:col-start-*` dan `xl:row-start-1`, pembungkus yang tidak dibutuhkan di laptop memakai `xl:contents`.
6. **Varian.** `ios:` dan `keyboard:` dibuat dengan `@custom-variant` di `tailwind.css`. Contoh: `ios:hidden`, `keyboard:hidden`, `max-md:keyboard:flex`. Jangan menulis `if (platform === 'ios')` di komponen.
7. **Jarak aman layar.** Tinggi menu bawah `h-[calc(4rem+env(safe-area-inset-bottom))]` dengan `pb-[env(safe-area-inset-bottom)]`, bukan `h-16` ditambah padding.
8. **Teks panjang di dalam `flex`.** Teks yang bisa panjang (nama barang, nama pelanggan, alamat, nomor nota) diberi `min-w-0 wrap-anywhere`. Tetangganya yang harus utuh (tombol, harga, lencana) diberi `shrink-0`. `<body>` memakai `wrap-break-word`.
9. **Kolom `grid` selalu `minmax(0, ...)`.** Contoh `grid-cols-[minmax(0,2fr)_minmax(0,3fr)]`. `grid` tanpa `grid-cols-*` yang berisi tabel diberi `grid-cols-1`.
10. **Kolom isian berlabel di `grid`** diberi `items-start`, agar teks bantuan tidak menggeser kolom tetangga.
11. **Paling banyak dua kolom isian di HP.** Kolom ketiga turun ke baris berikutnya; mulai tablet (`md:grid-cols-3`) kembali tiga.
12. **Baris tombol** memakai `flex-wrap` atau ditumpuk (`grid gap-2`). Tidak ada gulir mendatar di halaman mana pun.
13. **Label tabel bertumpuk** dari CSS memakai teks pengganti kosong (`content: attr(data-label) / ''`), jadi nama sel untuk pembaca layar dan tes tetap isinya saja.
14. **Command tanpa `h-full`.** Di dalam `grid`, `h-full` membuat daftar setinggi wadahnya dan menutupi kolom di bawahnya.

## 5. Larangan tampilan

- Jangan memakai `sm:`, `lg:`, atau `2xl:` (kecuali `lg:` lama di `bulk-transactions-form.tsx`). Jangan memakai `window.matchMedia`, `innerWidth`, atau hook ukuran layar. Pengecualian: `lib/platform.ts` dan `lib/keyboard.ts`, yang hanya memasang atribut di `<html>`.
- Jangan membuat dua salinan isi halaman (satu untuk HP, satu untuk laptop). Satu isi, disusun ulang dengan kelas. Pengecualian hanya navigasi di `AppLayout`.
- Jangan menulis warna heks di komponen. Pakai kelas dari variabel (`bg-primary`, `bg-accent`, `text-muted-foreground`, `bg-sidebar`, dan seterusnya).
- Jangan menambah gaya khusus Android atau iPhone selain letak tombol Catat.
- Jangan mengubah teks di layar, nama tombol, label, atau `aria-label` yang sudah ada, kecuali file tugas memintanya.
- Jangan memasang pustaka ikon, media query, deteksi perangkat, UI, atau Prettier. `lucide-react` sudah cukup untuk ikon.

## 6. Tes tampilan

- Tes e2e berjalan di emulasi HP (Pixel 5). Ukuran lain ditiru dengan `page.setViewportSize()` atau `test.use({ viewport })`: HP kecil 320 x 568, tablet 1024px, laptop 1440px dengan user agent desktop dan `isMobile: false`.
- iPhone ditiru dengan user agent saja (`test.use({ userAgent })`). Jangan memakai `devices['iPhone ...']`, karena meminta WebKit yang tidak terpasang.
- Keyboard ditiru dengan memperkecil tinggi layar selama kolom ketik aktif.
- Gulir mendatar diperiksa dengan membandingkan `document.documentElement.scrollWidth` dengan `window.visualViewport.width`, bukan `window.innerWidth`. Elemen yang keluar dari tepi layar dicari dengan `overflowingElements()` dari `tests/e2e/helpers.js`.
- Dialog konfirmasi dijawab dengan `answerConfirm()` dari `tests/e2e/helpers.js`.
- Warna dari Tailwind v4 dibaca browser sebagai `oklch(...)` atau `oklab(...)`. Tes yang memeriksa warna menggambarnya ke kanvas 1x1 lalu membaca nilai RGB-nya.
- Tes tampilan ada di `tampilan-tiga-layar.spec.js`, `platform-hp.spec.js`, `keyboard-dan-sentuh.spec.js`, `empat-tampilan.spec.js`, dan `hp-kecil.spec.js`.
- Tampilan iPhone (jarak aman garis bawah, keyboard Safari) hanya bisa dipastikan di iPhone sungguhan. Tulis di laporan jika belum diperiksa manual.
