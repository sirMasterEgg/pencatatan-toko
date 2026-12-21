# Aturan Tambahan: Tiga Tampilan untuk HP, Tablet, dan Laptop (Tugas 61 sampai 67)

> **Tugas 81 dan sesudahnya:** fitur offline (PWA, database lokal, sinkronisasi) dihapus. Setelah file ini, baca juga `00f-aturan-tanpa-offline.md`. Bagian 3 file itu menyebut aturan mana di sini yang tidak berlaku lagi. Jika bertentangan, `00f` yang berlaku.
>
> **Tugas 87 dan sesudahnya:** tema Modern Minimal, komponen shadcn, dan tampilan HP kecil. Setelah `00f`, baca juga `00g-aturan-tema-dan-hp-kecil.md`. Bagian 3 file itu menyebut aturan mana di sini yang tidak berlaku lagi. Jika bertentangan, `00g` yang berlaku.

Baca file ini setelah `00-aturan-umum.md` dan `00b-aturan-react-offline.md`, setiap kali mengerjakan tugas 61 atau sesudahnya. Aturan yang bertanda "sejak tugas 66" atau "sejak tugas 67" baru berlaku mulai tugas itu. Jika file ini bertentangan dengan dua file itu, **file ini yang berlaku** untuk tugas 61 dan sesudahnya. Untuk hal yang tidak disebut di sini, dua file itu tetap berlaku, termasuk semua aturan bisnis inti, aturan offline-first, dan kamus istilah.

## 1. Gambaran besar

Sampai tugas 60 semua halaman memakai satu tampilan: satu kolom selebar `max-w-5xl` dengan navbar atas yang dilipat menjadi tombol "Buka menu" di HP. Tugas 61 sampai 65 membuat tiga tampilan yang berbeda menurut lebar layar. Isi, teks, aturan bisnis, data, dan rute **tidak berubah**. Yang berubah hanya susunan dan navigasi.

| Tahap | Tugas | Isi |
|---|---|---|
| Tata letak | 61 | Navigasi per perangkat di `AppLayout`, halaman tamu di tengah layar |
| Beranda dan laporan | 62 | Dua kolom di tablet dan laptop |
| Form transaksi | 63 | Kolom kanan menempel di tablet dan laptop, total menempel di HP |
| Daftar dan detail | 64 | Kartu di HP, kartu dua kolom di tablet, tabel di laptop. Detail dua kolom |
| Penutup | 65 | Tes e2e tiga ukuran layar dan pemeriksaan akhir |
| Panduan Android dan iOS | 66 | Tombol Catat per platform, menu bawah gaya Material 3 dan iOS, tombol kembali, jarak aman layar iPhone |
| Keyboard dan ukuran sentuh | 67 | Menu bawah disembunyikan dan panel simpan diringkas saat keyboard terbuka. Kolom dan tombol 44px di HP |

Urutan tugas wajib diikuti. Setiap tugas meninggalkan aplikasi dalam keadaan bisa dipakai dan semua tes lulus.

Acuan gambar desainnya ada di artifact "Catatan Toko — tampilan HP, tablet, dan laptop" milik pemilik proyek. Kode di file tugas yang berlaku jika berbeda dengan gambar.

## 2. Keputusan yang sudah diambil

| Topik | Keputusan |
|---|---|
| Batas lebar | HP di bawah 768px. Tablet 768px sampai 1279px (tegak maupun mendatar). Laptop 1280px ke atas |
| Kelas Tailwind | Tanpa awalan = HP. `md:` = tablet ke atas. `xl:` = laptop. Jangan memakai `sm:`, `lg:`, atau `2xl:` di kode baru |
| Pengecualian | `lg:` yang sudah ada di `bulk-transactions-form.tsx` (tabel input transaksi terlewat mulai 1024px) dibiarkan |
| Navigasi HP | Navbar atas gelap (nama aplikasi dan status sinkron) dan menu bawah: Beranda, Transaksi, Catat, Barang, Lainnya. "Lainnya" membuka lembar berisi Pelanggan, Laporan, Input transaksi terlewat, Mode offline, Keluar |
| Navigasi HP (sejak tugas 66) | Menu bawah: Beranda, Transaksi, Barang, Pelanggan, Lainnya. Lembar "Lainnya": Laporan, Input transaksi terlewat, Mode offline, Keluar. Tombol Catat: melayang di kanan bawah halaman utama menu (Android dan lainnya), atau `+` di navbar (iOS). Di halaman selain halaman utama menu, nama aplikasi di navbar diganti tombol "Kembali" |
| Platform (sejak tugas 66) | Dikenali sekali di `lib/platform.ts`, dipasang sebagai `<html data-platform="ios|android|other">`. Gaya khusus iOS memakai varian CSS `ios:`. Gaya bawaan mengikuti Material 3 |
| Jarak aman layar (sejak tugas 66) | `viewport-fit=cover`. Bagian yang menempel di tepi layar memakai `env(safe-area-inset-*)` |
| Keyboard (sejak tugas 67) | `lib/keyboard.ts` memasang `<html data-keyboard="open">` selama keyboard HP terbuka. Gaya memakai varian CSS `keyboard:`. `interactive-widget=resizes-content` |
| Ukuran sentuh (sejak tugas 67) | Di HP kolom, pilihan, dan tombol 44px, kotak centang 20px. Mulai tablet ukuran shadcn |
| Navigasi tablet | Rail gelap selebar 80px di kiri: Catat, lima menu utama, Offline, Keluar. Navbar atas terang berisi status sinkron |
| Navigasi laptop | Sidebar terang selebar 240px di kiri: nama aplikasi, tombol Transaksi baru, menu dengan submenu (Input transaksi terlewat di bawah Transaksi, Ubah harga massal di bawah Barang), Mode offline, Keluar. Navbar atas terang berisi status sinkron |
| Pemakai per perangkat | HP dan tablet dipakai di kasir untuk mencatat. Laptop untuk merapikan barang, harga, dan laporan |
| Warna dan komponen | Tetap tema netral shadcn/ui dari tugas 43. Tidak ada warna, huruf, atau komponen UI baru |
| Cara membuat tampilan | Hanya kelas CSS (Tailwind). Jangan memakai `window.matchMedia`, `innerWidth`, atau hook ukuran layar di React. Pengecualian: `lib/platform.ts` (tugas 66) dan `lib/keyboard.ts` (tugas 67), yang hanya memasang atribut di `<html>`. Komponen tetap memakai varian CSS |
| Lebar isi | `max-w-7xl` (sebelumnya `max-w-5xl`). Jarak tepi `px-3` di HP, `md:px-6` di tablet, `xl:px-8` di laptop |
| Halaman offline | Tetap tanpa `AppLayout` (aturan `00b`), tetapi ikut lebar dan warna navbar yang baru (tugas 64) |

## 3. Penanda yang wajib tetap ada

Tes e2e lama berjalan di emulasi HP (Pixel 5) dan memakai penanda di bawah. Semuanya dipertahankan oleh kode di file tugas. Jangan mengubahnya:

| Penanda | Aturan |
|---|---|
| `nav.navbar` | Hanya **satu** di halaman. Gelap di HP, terang di tablet dan laptop |
| `.navbar-brand` | Hanya **satu**, di dalam `nav.navbar`, berisi `appName`. Tersembunyi di tablet dan laptop (nama aplikasi ada di rail/sidebar tanpa kelas ini) |
| `[data-sync-status]` | Hanya **satu** `SyncStatus` di halaman, di dalam `nav.navbar` |
| Tombol bernama "Buka menu" | Tombol "Lainnya" di menu bawah HP, memakai `aria-label="Buka menu"`, `aria-controls="mainNav"`, `aria-expanded` |
| `#mainNav` | Lembar "Lainnya". Berkelas `show` saat terbuka, tersembunyi saat tertutup, dan tertutup sendiri setiap pindah halaman |
| Tautan menu | Di HP, nama tautan "Beranda", "Transaksi", "Barang" hanya ada di menu bawah, dan "Pelanggan", "Laporan" hanya ada di lembar `#mainNav` (sejak tugas 66: "Pelanggan" pindah ke menu bawah, lembar berisi "Laporan"). Jangan menaruh nama yang sama di dua tempat yang sama-sama tampil di HP, karena `getByRole(..., { exact: true })` menjadi ganda |
| `nav[aria-label="Menu bawah"]` | Menu bawah HP (baru, tugas 61) |
| `nav[aria-label="Menu samping"]` | Rail tablet dan sidebar laptop (baru, tugas 61). Di satu ukuran layar hanya satu yang tampil |
| Tautan "Catat transaksi baru" | Sejak tugas 66. Ada dua (tombol melayang dan `+` di navbar), tetapi di satu perangkat hanya satu yang tampil |
| Tautan "Kembali" | Sejak tugas 66, di navbar halaman selain halaman utama menu. Tujuannya dari `backTarget()` di `lib/navigation.ts` |
| `html[data-platform]`, `html[data-keyboard]` | Sejak tugas 66 dan 67 |
| `data-product-row`, `data-product-name`, `data-transaction-row`, `data-customer-row`, `data-item-row`, `data-bulk-row`, `data-form-total`, `data-outstanding` | Tetap di elemen yang sama |

## 4. Pola yang dipakai

Pola ini sudah ditulis lengkap di file tugas. Bagian ini menjelaskan alasannya agar Anda tidak mengubahnya.

1. **Urutan HP tetap.** Dua kolom di tablet/laptop sering menaruh blok yang di HP ada di atas ke kolom kanan. Agar urutan di HP tidak berubah, blok tetap berurutan seperti dulu di kode, lalu ditempatkan dengan `md:col-start-*` dan `md:row-start-*` pada `md:grid`. Contoh: peringatan belum lunas di beranda (tugas 62).
2. **Kelas `contents`.** Pembungkus kolom kanan form transaksi memakai `contents` di HP, jadi isinya ikut diurutkan dengan `order-*` bersama blok lain, lalu `md:block` di tablet ke atas (tugas 63).
3. **Tinggi menu bawah.** `AppLayout` memasang variabel CSS `--bottom-nav-h` (`4rem` di HP, `0px` di tablet ke atas). Bagian yang menempel di bawah layar memakai `bottom-[var(--bottom-nav-h,0px)]`, agar tidak tertutup menu bawah. Halaman offline tidak punya menu bawah, jadi nilainya jatuh ke `0px`.
4. **Menempel di atas.** Kolom kanan yang menempel saat digulir memakai `md:sticky md:top-16`.
5. **Daftar tiga tampilan.** Komponen `ResponsiveList` dan fungsi `listRowClass()` (tugas 64). Kolom tabel di laptop ditulis sekali di konstanta `COLUMNS` per halaman, dan dipakai sama persis di baris judul dan setiap baris. Sel di laptop ditempatkan dengan `xl:col-start-*` dan `xl:row-start-1`, pembungkus yang tidak dibutuhkan di laptop memakai `xl:contents`.
6. **Tidak ada gulir mendatar.** Baris judul halaman yang berisi beberapa tombol memakai `flex-wrap`.
7. **Varian platform dan keyboard (sejak tugas 66 dan 67).** `ios:` dan `keyboard:` dibuat dengan `@custom-variant` di `tailwind.css`. Contoh: `ios:hidden`, `keyboard:hidden`, `max-md:keyboard:flex`. Jangan menulis `if (platform === 'ios')` di komponen.
8. **Jarak aman layar (sejak tugas 66).** Tinggi menu bawah `h-[calc(4rem+env(safe-area-inset-bottom))]` dengan `pb-[env(safe-area-inset-bottom)]`, bukan `h-16` ditambah padding (isinya akan terhimpit). `--bottom-nav-h` ikut ditambah jarak itu.

## 5. Tes

- Kriteria selesai setiap tugas tetap sama seperti `00b` bagian 8: `npm run typecheck`, `npm run test:unit`, `npm run build`, `php artisan test`, dan `npm run test:e2e` lulus semua.
- Tugas 61 sampai 64 tidak mengubah tes yang sudah ada dan tidak menambah tes. Jumlah tes tetap: 350 PHPUnit, 73 Vitest, 71 e2e.
- Tugas 65 menambah `tests/e2e/tampilan-tiga-layar.spec.js` (3 tes). Setelah tugas 65: 74 e2e.
- Tugas 66 menambah `tests/js/navigation.test.ts` (6 tes) dan `tests/e2e/platform-hp.spec.js` (2 tes): 79 Vitest, 76 e2e.
- Tugas 67 menambah `tests/js/keyboard.test.ts` (6 tes) dan `tests/e2e/keyboard-dan-sentuh.spec.js` (2 tes): 85 Vitest, 78 e2e.
- Tes iOS hanya mengganti user agent (`test.use({ userAgent })`). Jangan memakai `devices['iPhone ...']`, karena itu meminta browser WebKit yang tidak terpasang.
- Keyboard ditiru di tes e2e dengan memperkecil tinggi layar (`page.setViewportSize`) selama kolom ketik aktif.
- Tes e2e baru yang memeriksa ukuran layar memakai `page.setViewportSize()`. Pemeriksaan gulir mendatar membandingkan `document.documentElement.scrollWidth` dengan `window.visualViewport.width`, bukan `window.innerWidth`, karena di emulasi HP `innerWidth` ikut melebar jika isi halaman melebar.
- Tes PHPUnit tidak perlu diubah: props halaman tidak berubah.

## 6. Larangan tambahan

- Jangan mengubah teks di layar, nama tombol, label, atau `aria-label` yang sudah ada.
- Jangan mengubah props dari controller, `App\Support\Props`, rute, database lokal, atau logika sinkron. Tugas 61 sampai 65 hanya mengubah file `.tsx` dan satu tes e2e baru.
- Jangan memasang paket baru (termasuk pustaka ikon, pustaka media query, pustaka deteksi perangkat, atau Prettier). `lucide-react` sudah cukup untuk ikon.
- Jangan menambah komponen shadcn baru. Jangan memakai `dangerouslySetInnerHTML`.
- Jangan membuat dua salinan isi halaman (satu untuk HP, satu untuk laptop) yang disembunyikan bergantian. Satu isi, disusun ulang dengan kelas. Pengecualian hanya navigasi di `AppLayout`.
- Jangan menghapus atau melemahkan tes yang sudah ada.

## 7. Struktur folder (setelah tugas 67)

Sama seperti `00b` bagian 11, ditambah:

```
resources/js/components/responsive-list.tsx   daftar tiga tampilan (tugas 64)
tests/e2e/tampilan-tiga-layar.spec.js         tes tiga ukuran layar (tugas 65)
resources/js/lib/platform.ts                  data-platform di <html> (tugas 66)
resources/js/lib/navigation.ts                tujuan tombol Kembali (tugas 66)
resources/js/lib/keyboard.ts                  data-keyboard di <html> (tugas 67)
tests/js/navigation.test.ts, tests/e2e/platform-hp.spec.js            (tugas 66)
tests/js/keyboard.test.ts, tests/e2e/keyboard-dan-sentuh.spec.js      (tugas 67)
```

## 8. Format laporan selesai

Sama seperti `00b` bagian 12. Untuk tugas 65, 66, dan 67, tambahkan bagian `Pemeriksaan manual` seperti yang diminta file tugasnya.
