# Aturan Tambahan: Tema Modern Minimal, Komponen shadcn, dan HP Kecil (Tugas 87 sampai 94)

Baca file ini setelah `00-aturan-umum.md`, `00b-aturan-react-offline.md`, dan `00f-aturan-tanpa-offline.md`, setiap kali mengerjakan tugas 87 atau sesudahnya. Jika file ini bertentangan dengan `00`, `00b`, `00c`, `00d`, `00e`, atau `00f`, **file ini yang berlaku**.

> Sejak tugas 95 sebagian aturan file ini diganti `00h-aturan-shadcn-resmi.md` (komponen shadcn resmi lewat CLI, tema tweakcn persis, Sidebar, tanpa tabel bertumpuk). Daftarnya ada di `00h` bagian 4.

`00c` dan `00d` tidak wajib dibaca: bagian yang masih penting diulang di bagian 3 dan 4 file ini. Desain dari pemilik ada di `DESIGN.md` (folder yang sama). Cara memakainya di aplikasi ini ada di bagian 2; jika `DESIGN.md` bertentangan dengan file ini, file ini yang berlaku.

## 1. Gambaran besar

Pemilik memakai HP kecil di toko. Banyak halaman meluap ke samping atau bertumpuk di layar selebar 320px: nama barang panjang mendorong tombol keluar layar, kolom Jumlah/Harga/Diskon terlalu sempit sehingga angka terpotong, tabel riwayat harga harus digulir ke samping, dan panel simpan form transaksi memakan sepertiga layar. Sekaligus, rupa aplikasi diganti ke tema "Modern Minimal" (`DESIGN.md`) dan elemen buatan sendiri diganti komponen shadcn/ui.

| Tugas | Isi |
|---|---|
| 87 | Tema Modern Minimal: warna, huruf Inter, sudut 6px, latar putih. Gaya khusus Android/iPhone dihapus |
| 88 | Navigasi satu gaya. Lembar "Lainnya" di HP memakai Sheet shadcn, ditambah Separator |
| 89 | Dialog konfirmasi AlertDialog menggantikan `window.confirm()` |
| 90 | Tabel shadcn. Di HP tabel tampil sebagai kartu berlabel, tanpa gulir ke samping |
| 91 | Daftar hasil cari barang dan pelanggan memakai Command shadcn (`cmdk`) |
| 92 | Form transaksi dan input transaksi terlewat rapi di HP 320px |
| 93 | Halaman lain (detail, daftar, beranda, laporan) rapi di HP 320px |
| 94 | Tes 320px di semua halaman, README, pemeriksaan akhir |

Urutan tugas wajib diikuti. Setiap tugas meninggalkan aplikasi dalam keadaan bisa dipakai dan semua tes lulus. Isi halaman, teks di layar, props, rute, database, dan aturan bisnis **tidak berubah**.

## 2. Keputusan yang sudah diambil

| Topik | Keputusan |
|---|---|
| Tema | "Modern Minimal" dari `DESIGN.md`. Warna ditulis sebagai heks di `:root` pada `resources/css/tailwind.css`, persis seperti `DESIGN.md`. Tidak memakai `npx shadcn add @shadcnblocks/...` |
| Warna utama | `#3b82f6` persis (keputusan pemilik), juga untuk tombol utama dengan tulisan putih |
| Warna status | `--warning` (kuning) dan `--success` (hijau) tetap, hanya untuk lencana dan peringatan (Belum lunas, Barang baru, Lunas, peringatan piutang). Navigasi, tombol, dan kartu hanya biru, abu, putih, dan merah |
| Mode gelap | Tidak dibuat. Warna `dark-*` di `DESIGN.md` diabaikan |
| Huruf | Inter dari paket npm `@fontsource-variable/inter` (diimpor di `app.tsx`), tanpa CDN. Source Serif 4 dan JetBrains Mono tidak dipakai |
| Sudut | `--radius: 0.375rem`. Tombol, kolom, pilihan: `rounded-lg` (6px). Kartu dan dialog: `rounded-xl` (10px) |
| Gaya per platform | **Satu gaya** untuk Android, iPhone, tablet, dan laptop. Tombol pil Android, sudut 16px iPhone, latar abu iOS, judul 34px iOS, dan action sheet iOS dihapus |
| Yang tetap beda per platform | Hanya letak tombol Catat: melayang di kanan bawah (Android dan lainnya), `+` di navbar (iOS). Karena itu varian `ios:` tetap ada, varian `android:` dihapus |
| Kartu | Putih, bergaris, tanpa bayangan. Isi kartu tetap `px-4 py-4` (bukan 24px seperti `DESIGN.md`) agar muat di layar 320px |
| Komponen shadcn baru | Sheet, Separator (tugas 88), AlertDialog (89), Table (90), Command (91). Ditulis lengkap di file tugas, **bukan** lewat `npx shadcn add`, karena kelas `sm:`/`lg:` bawaan shadcn diganti `md:` (aturan tiga tampilan) |
| Popover | Tidak dipakai. Daftar hasil cari tampil di bawah kolom (Command tanpa Popover), karena Popover yang melayang di HP 320px dengan keyboard terbuka sering keluar layar atau tertutup keyboard |
| Select dan Checkbox | Tetap elemen bawaan browser (`NativeSelect`, `Checkbox`), seperti `00b`. Tes memakai `selectOption()` dan `check()` |
| Konfirmasi | AlertDialog lewat `askConfirm()` dari `components/confirm-dialog.tsx`. Teks pertanyaan sama persis dengan teks `window.confirm()` yang lama. Tombol: "Batal" dan "Ya, lanjutkan". `window.confirm()` tidak boleh dipakai lagi |
| HP kecil | Acuan 320 x 568. Semua halaman tanpa gulir ke samping dan tanpa elemen yang keluar dari tepi layar di 320px |
| Panel simpan form transaksi | Di HP: total dan "Simpan transaksi" sebaris, "Simpan & transaksi baru" selebar panel di bawahnya (keputusan pemilik). "Simpan draf" pindah ke atas panel (tidak menempel). Selama keyboard terbuka panel tinggal satu baris |
| Paket baru | Hanya `@fontsource-variable/inter` (tugas 87) dan `cmdk` (tugas 91). `radix-ui` yang sudah terpasang sudah berisi Dialog, AlertDialog, dan Separator |

## 3. Yang tidak berlaku lagi

| File | Bagian | Keadaan sekarang |
|---|---|---|
| `00b` | Bagian 2, "CLI shadcn (`npx shadcn`) tidak dipakai" | Tetap tidak dipakai. Komponen ditulis lengkap di file tugas |
| `00b` | Bagian 2, "Konfirmasi tetap `window.confirm()`" | Diganti `askConfirm()` (tugas 89) |
| `00b` | Bagian 3, daftar paket | Ditambah `@fontsource-variable/inter` dan `cmdk` |
| `00c` | Bagian 2, "Warna dan komponen: tidak ada warna, huruf, atau komponen UI baru" | Diganti bagian 2 file ini |
| `00c` | Bagian 3, `#mainNav` "tersembunyi saat tertutup" | Sejak tugas 88 `#mainNav` adalah SheetContent: **hanya ada di DOM selama terbuka**. Tes memakai `toHaveCount(0)` untuk keadaan tertutup |
| `00c` | Bagian 4 pola 1 sampai 8 | Tetap berlaku |
| `00d` | Bagian 2: warna `#1D4ED8`, sudut per platform, navbar `bg-slate-50/95`, menu bawah `#eef2f9`/`#f9f9f9`, `theme-color` `#f8fafc`, judul 34px iOS, latar `#f2f2f7`, kartu tanpa garis di iOS, action sheet iOS | Diganti bagian 2 file ini. `theme-color` menjadi `#ffffff` |
| `00d` | Bagian 2: "Form transaksi di HP tampil layar penuh" | Tetap berlaku |
| `00d` | Bagian 3: tombol "Batal" di `#mainNav` hanya tampil di iOS | Sejak tugas 88 tampil di semua perangkat |
| `00d` | Bagian 6: "Jangan menambah warna di luar variabel... (`#eef2f9`, `#f9f9f9`, `#f2f2f7`)" | Ketiga nilai itu dihapus. Warna hanya dari variabel di `tailwind.css` |

## 4. Penanda tes

Semua penanda di `00c` bagian 3 tetap ada, dengan perubahan di bawah. `[data-sync-status]` sudah tidak ada sejak tugas 85.

| Penanda | Aturan |
|---|---|
| Tombol bernama "Buka menu" | SheetTrigger di menu bawah HP, `aria-controls="mainNav"` |
| `#mainNav` | SheetContent dari bawah, berkelas `show`, ada di DOM hanya selama terbuka. Berisi tautan "Laporan", "Input transaksi terlewat", tombol "Keluar", dan tombol "Batal". Judulnya "Menu lainnya" (`role="dialog"`) |
| Dialog konfirmasi | `role="alertdialog"`, judul (`heading`) = teks pertanyaan, tombol "Batal" dan "Ya, lanjutkan". Tes memakai `answerConfirm()` dari `tests/e2e/helpers.js` |
| Hasil cari barang | `[data-product-results]` berisi `role="listbox"` bernama "Hasil cari barang". Setiap barang `role="option"`. Judul satuan dan setiap barang tetap bertanda `data-result-line` |
| Hasil cari pelanggan | `role="listbox"` bernama "Hasil cari pelanggan", setiap pelanggan `role="option"` |
| Pilih barang di harga pelanggan | `role="listbox"` bernama "Hasil cari barang", setiap barang `role="option"` dengan `data-product-option` |
| Tabel bertumpuk | `<Table data-stack>` dan setiap sel isi `<TableCell data-label="Judul kolom">` |
| `main[data-app-main]`, `html[data-platform]`, `html[data-keyboard]` | Tetap ada. `data-platform` sekarang hanya dipakai untuk letak tombol Catat |

## 5. Pola agar tidak meluap di HP kecil

Pola ini sudah ditulis lengkap di file tugas. Bagian ini menjelaskan alasannya agar Anda tidak menghapusnya.

1. **Teks panjang di dalam `flex`.** Anak `flex` tidak bisa lebih sempit dari kata terpanjangnya. Teks yang bisa panjang (nama barang, nama pelanggan, alamat, nomor nota) diberi `min-w-0 wrap-anywhere`. Tetangganya yang harus utuh (tombol, harga, lencana) diberi `shrink-0`.
2. **`wrap-anywhere` dan `wrap-break-word`.** Utilitas Tailwind v4 untuk `overflow-wrap: anywhere` dan `overflow-wrap: break-word`. `<body>` memakai `wrap-break-word` (tugas 93) agar kata tanpa spasi di paragraf biasa patah, bukan meluap. Di dalam `flex` dan `grid` tetap perlu `min-w-0 wrap-anywhere`.
3. **Kolom `grid` selalu `minmax(0, ...)`.** `grid-cols-[2fr_3fr]` menjadi `grid-cols-[minmax(0,2fr)_minmax(0,3fr)]`. `grid` tanpa `grid-cols-*` berisi tabel diberi `grid-cols-1`: tanpa itu kolomnya selebar isi tabel (sel shadcn `whitespace-nowrap`) dan halaman meluap di tablet.
4. **Kolom isian berlabel di `grid`** diberi `items-start`, agar kolom yang punya teks bantuan di bawahnya tidak menggeser kolom tetangganya.
5. **Paling banyak dua kolom isian di HP.** Tiga kolom angka di layar 320px hanya selebar ±80px dan angka ribuan terpotong. Kolom ketiga turun ke baris berikutnya; mulai tablet (`md:grid-cols-3`) kembali tiga.
6. **Baris tombol** memakai `flex-wrap` atau ditumpuk (`grid gap-2`), jangan `whitespace-nowrap` yang lebih lebar dari layar.
7. **Tabel di HP** memakai `<Table data-stack>`: judul kolom disembunyikan, setiap sel menjadi baris "label: isi" dari `data-label`. Label dari CSS memakai teks pengganti kosong (`content: attr(data-label) / ''`), jadi nama sel untuk pembaca layar dan tes tetap isinya saja (`getByRole('cell', { name: 'Dihentikan', exact: true })` tetap lulus).
8. **Command tanpa `h-full`.** Di dalam `grid` (misalnya Alert "Barang yang mirip"), `h-full` membuat daftar setinggi wadahnya dan menutupi kolom di bawahnya.

## 6. Tes

- Tes e2e baru ada di satu file `tests/e2e/hp-kecil.spec.js`, dibuat di tugas 87 dan ditambah satu `test.describe` per tugas sampai tugas 93.
- HP kecil ditiru dengan `test.use({ viewport: { width: 320, height: 568 } })`. iPhone ditiru dengan user agent saja, seperti `00d` bagian 4.
- `tests/e2e/helpers.js` mendapat `answerConfirm()` (tugas 89) dan `overflowingElements()` (tugas 90). `overflowingElements()` mengembalikan daftar elemen yang keluar dari tepi layar, termasuk yang terpotong `overflow-hidden` dan tidak membuat halaman bisa digulir. Elemen di dalam wadah gulir mendatar diabaikan.
- Tes lama hanya diubah jika disebut di bagian "Tes lama yang diubah atau dihapus" pada file tugas. Alasannya selalu salah satu dari: gaya per platform yang dihapus (87, 88), `#mainNav` yang hilang dari DOM saat tertutup (88), dialog bawaan browser yang diganti AlertDialog (89), atau hasil cari yang menjadi `option` (91).
- Kriteria selesai setiap tugas: `npm run check` (tanpa galat, peringatan tidak lebih dari 12), `npm run typecheck`, `npm run test:unit`, `npm run build`, `php artisan test`, dan `npm run test:e2e` lulus semua.

Jumlah tes:

| Setelah tugas | PHPUnit | Vitest | e2e (termasuk `setup`) |
|---|---|---|---|
| 86 (awal) | 393 | 82 | 100 |
| 87 | 393 | 82 | 99 |
| 88 | 393 | 82 | 99 |
| 89 | 393 | 82 | 100 |
| 90 | 393 | 82 | 101 |
| 91 | 393 | 82 | 102 |
| 92 | 393 | 82 | 104 |
| 93 | 393 | 82 | 105 |
| 94 | 393 | 82 | 106 |

Jika jumlahnya berbeda sebelum Anda mulai tugas 87, catat jumlah awalnya dan bandingkan selisihnya.

## 7. Cara menerapkan ubahan

File tugas memakai dua bentuk:

- **Isi lengkap file**: untuk file baru, atau file yang diganti seluruhnya. Salin persis.
- **Ganti ... menjadi ...**: cari teks di blok "Ganti" (persis, termasuk spasi di awal baris; teks itu hanya muncul sekali di file), lalu ganti dengan blok "menjadi". Kerjakan blok berurutan dari atas. Jika satu blok tidak ditemukan, berhenti dan laporkan, jangan menebak.

Setelah semua ubahan satu tugas selesai, rapikan format **hanya** file yang Anda ubah atau buat:

```bash
npx vp fmt <file1> <file2> ...
vendor/bin/pint <file.php>
```

Jangan menjalankan `npm run check:fix` untuk seluruh proyek. Kode di file tugas sudah rapi, jadi perapi format semestinya tidak mengubah apa pun (atau hanya sedikit).

## 8. Larangan tambahan

- Jangan memasang paket selain `@fontsource-variable/inter` (tugas 87) dan `cmdk` (tugas 91). Jangan memakai `npx shadcn add`.
- Jangan memakai kelas `sm:`, `lg:`, atau `2xl:` di kode baru (kecuali `lg:` lama di `bulk-transactions-form.tsx`), dan jangan `window.matchMedia` atau `innerWidth`.
- Jangan menulis warna heks di komponen. Pakai kelas dari variabel (`bg-primary`, `bg-accent`, `text-muted-foreground`, `bg-sidebar`, dan seterusnya).
- Jangan memakai `window.confirm()`, `window.alert()`, atau `window.prompt()`.
- Jangan mengubah teks di layar, nama tombol, label, `aria-label` yang sudah ada, props, rute, controller, atau database.
- Jangan membuat dua salinan isi halaman (satu untuk HP, satu untuk laptop). Satu isi, disusun ulang dengan kelas.
- Jangan mengubah file yang tidak disebut di "Yang dibuat" atau "Yang diubah".

## 9. Format laporan selesai

```
Tugas: <nomor dan judul>
File dibuat: <daftar>
File diubah: <daftar>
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
