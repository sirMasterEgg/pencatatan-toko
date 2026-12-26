# Aturan Tambahan: Komponen shadcn/ui Resmi dan Tema tweakcn (Tugas 95 sampai 103)

Baca file ini setelah `00-aturan-umum.md`, `00b-aturan-react-offline.md`, `00f-aturan-tanpa-offline.md`, dan `00g-aturan-tema-dan-hp-kecil.md`, setiap kali mengerjakan tugas 95 atau sesudahnya. Jika file ini bertentangan dengan file aturan mana pun (`00` sampai `00g`), `CLAUDE.md`, atau `DESIGN.md`, **file ini yang berlaku**.

## 1. Gambaran besar

Sampai tugas 94 komponen di `resources/js/components/ui/` ditulis tangan dan banyak diubah: tinggi 44px di HP, padding kartu 16px, varian lencana buatan sendiri, tabel bertumpuk (`data-stack`), menu bawah, dan tombol melayang. Pemilik memutuskan: **pakai komponen shadcn/ui resmi apa adanya dan gaya dari tema tweakcn saja.** Komponen boleh di-extend (dibungkus komponen lain), tetapi file resmi tidak boleh diubah. Jika butuh komponen yang tidak ada di shadcn, tanyakan pemilik dulu.

| Tugas | Isi |
|---|---|
| 95 | Tema tweakcn "Modern Minimal" persis, huruf Inter (`@fontsource/inter`), skrip perbaikan import `cn` |
| 96 | 14 komponen lama ditimpa versi resmi lewat CLI, ditambah Field dan Switch. Extend: `StatusBadge`, `StatusAlert` |
| 97 | Navigasi: Sidebar resmi di semua ukuran. Menu bawah HP, tombol Catat melayang, dan gaya per platform dihapus |
| 98 | Pesan flash menjadi toast Sonner resmi. Peringatan koneksi memakai Alert |
| 99 | Form memakai FieldGroup, InputGroup, ToggleGroup, Checkbox dan Switch dengan FieldLabel. Kolom tag dari Badge + InputGroup |
| 100 | Daftar memakai Item, Empty, dan Pagination resmi. `ResponsiveList` dihapus |
| 101 | Halaman detail memakai Card (CardHeader), Item, dan Table resmi. CSS `data-stack` dihapus |
| 102 | Form transaksi dan input transaksi terlewat: CardHeader, InputGroup, RadioGroup, Field |
| 103 | Tes form transaksi, README proyek, pemeriksaan akhir |

Urutan tugas wajib diikuti. Setiap tugas meninggalkan aplikasi dalam keadaan bisa dipakai dan semua tes lulus. Props, rute, controller, database, dan aturan bisnis **tidak berubah**. Teks di layar tetap, kecuali yang disebut di file tugas (misalnya "Lainnya" hilang bersama menu bawah).

## 2. Keputusan yang sudah diambil

| Topik | Keputusan |
|---|---|
| Sumber komponen | Registry resmi shadcn gaya `new-york` lewat CLI yang versinya dikunci: `npx shadcn@4.24.1 add <nama> --overwrite -y`. File di `components/ui/` dan `hooks/use-mobile.ts` tidak pernah diubah tangan |
| Tema | tweakcn "Modern Minimal" (`https://tweakcn.com/r/themes/modern-minimal.json`): semua warna oklch, bayangan, tracking, font, dan radius 0.375rem persis. Ditulis rapi di `resources/css/tailwind.css` (tugas 95), nilainya sama dengan hasil CLI tema |
| Tambahan di luar tweakcn | Hanya `--success` (hijau) dan `--warning` (kuning), untuk lencana dan peringatan status (keputusan pemilik) |
| Lencana satuan | `UnitBadge` dan `UnitPrice` (`components/unit-badge.tsx`). Warnanya diatur pemilik di halaman Pengaturan (`units.color`, prop `shop.unit_colors`), dan teks serta latarnya dihitung `lib/unit-color.ts`. Tanpa warna berarti abu-abu. Pemilih warnanya `components/unit-color-picker.tsx` (keputusan pemilik) |
| Mode gelap | Blok `.dark` dari tweakcn ikut ditulis, tetapi tidak ada tombol mode gelap (di luar lingkup). `Toaster` diberi `theme="light"` |
| Huruf | Paket `@fontsource/inter` (bobot 400, 500, 600, 700, diimpor di `app.tsx`), karena tema memanggil nama huruf `Inter`. `@fontsource-variable/inter` dicopot |
| Ukuran di HP | Mengikuti komponen resmi: Input, NativeSelect, dan Button `h-9` (36px) di semua layar. Aturan 44px (tugas 67) dihapus |
| Sudut | Mengikuti komponen resmi: tombol dan kolom `rounded-md` (4px), Card `rounded-xl` (10px), Badge `rounded-full` |
| Warna status | `StatusBadge` (`components/status-badge.tsx`) dan `StatusAlert` (`components/status-alert.tsx`) membungkus Badge dan Alert resmi dan menambah varian `success` dan `warning`. Varian lain diteruskan apa adanya |
| Navigasi | `SidebarProvider` + `Sidebar collapsible="icon"` + `SidebarInset` resmi. HP: menu tersembunyi, dibuka tombol "Buka menu" (`SidebarTrigger`), tampil sebagai Sheet dari kiri. Tablet dan laptop: tampil di kiri, bisa diciutkan jadi ikon; keadaannya disimpan Sidebar di cookie `sidebar_state` |
| Tombol Catat | Di navbar kanan (`aria-label="Catat transaksi baru"`), hanya di halaman utama menu (halaman tanpa tombol "Kembali"). Di dalam Sidebar ada tombol "Transaksi baru" (pola "Quick Create" dari blok resmi dashboard-01) |
| Pesan flash | Toast Sonner resmi (`toast.success`, `toast.error`) dari `components/flash-messages.tsx`. `<Toaster />` dipasang sebelum `<FlashMessages />` |
| Form | `FieldGroup` + `Field` resmi. `components/field.tsx` tetap dipakai, sekarang disusun dari `Field`, `FieldLabel`, `FieldError`, `FieldDescription`, dengan prop `hideLabel` (label `sr-only`) untuk kolom yang dulu hanya punya `aria-label` |
| Kolom cari | `InputGroup` + `InputGroupInput` + `InputGroupAddon` berisi ikon `Search` |
| Kolom tag | shadcn tidak punya kolom tag. Disusun dari `InputGroup`, `InputGroupAddon align="block-start"` berisi chip, dan setiap chip `Badge variant="secondary" asChild` berupa tombol "Hapus tag ..." (keputusan pemilik) |
| Filter tag | `ChipInput` dengan `allowNew={false}`: cari tag yang sudah ada, yang dipilih menjadi chip di dalam kolom (keputusan pemilik, dulu `ToggleGroup`) |
| Pilihan harga di form transaksi | `RadioGroup` + `RadioGroupItem` + `FieldLabel` |
| Daftar | `ItemGroup` + `Item` resmi di semua ukuran (dua kolom di tablet). Bukan tabel di laptop |
| Tabel | `Table` resmi untuk riwayat harga, riwayat harga khusus, dan isi nota. Di HP tabel digulir ke samping di dalam wadahnya (`overflow-x-auto` bawaan Table). Kartu berlabel `data-stack` dihapus |
| Hasil kosong | `Empty` resmi di daftar barang, pelanggan, transaksi, dan log harga massal |
| Halaman | `Pagination` resmi. Tautannya `Button asChild` berisi `Link` Inertia, bukan `PaginationPrevious` yang bertulisan "Previous" |
| Tombol berbahaya | Aksi tingkat halaman (Hapus pelanggan, Hapus draf, Hapus kelompok, Batalkan semua) memakai `variant="destructive"`. Aksi per baris (Hentikan, Batalkan, Hapus baris) memakai `variant="outline"`. Tidak ada lagi `className="text-destructive"` pada tombol |
| Paket baru | `@fontsource/inter` (95), `sonner` dan `next-themes` (98, dipasang CLI shadcn). Komponen lain cukup `radix-ui`, `cmdk`, dan `lucide-react` yang sudah ada |

## 3. Memasang komponen resmi

Registry shadcn saat ini (gaya `new-york-v4`) menulis `import { cn } from "cn"` di setiap komponen dan memasang paket npm asing bernama `cn`. Proyek ini memakai `cn()` dari `@/lib/utils`. Karena itu **setiap** pemasangan komponen selalu tiga perintah ini, berurutan:

```bash
npx shadcn@4.24.1 add <nama komponen ...> --overwrite -y
node scripts/shadcn-perbaiki-cn.mjs
npm uninstall cn
```

- `--overwrite` wajib: komponen yang sudah ada (misalnya `button` sebagai dependensi) ditimpa dengan versi resmi yang sama. Tanpa `--overwrite` CLI berhenti menunggu jawaban.
- `scripts/shadcn-perbaiki-cn.mjs` (tugas 95) hanya mengganti baris import `cn`. Jika registry sudah diperbaiki, skrip menulis "Tidak ada import "cn" yang perlu diperbaiki." dan itu normal.
- `npm uninstall cn` boleh menulis "up to date" jika paketnya tidak terpasang.
- Sesudahnya periksa: `grep -rn 'from "cn"' resources/js` harus kosong, dan `git status` hanya menunjukkan file yang disebut file tugas, ditambah `package.json` dan `package-lock.json` jika file tugas menyebutnya.
- Isi komponen bisa berbeda sedikit dari saat file tugas ditulis, karena registry diambil dari internet (versi CLI dikunci, isi registry tidak). Pegangannya adalah tes: semua tes harus lulus.
- Jangan pernah mengubah file di `resources/js/components/ui/` atau `resources/js/hooks/use-mobile.ts`. Keduanya dikecualikan dari lint dan format di `vite.config.ts`.

## 4. Yang tidak berlaku lagi

| File | Bagian | Keadaan sekarang |
|---|---|---|
| `00b` | Bagian 2, "CLI shadcn (`npx shadcn`) tidak dipakai", komponen ditulis tangan | Komponen dipasang lewat CLI (bagian 3 file ini) |
| `00b` | Bagian 2, Checkbox dan Select bawaan browser | Checkbox resmi (Radix, `role="checkbox"`, `onCheckedChange`). NativeSelect resmi (tetap `<select>` bawaan, tes tetap `selectOption()`) |
| `00c` | Bagian 3, menu bawah HP, rail tablet, sidebar laptop, `#mainNav`, `--bottom-nav-h` | Satu Sidebar resmi (bagian 2). `#mainNav`, "Menu bawah", "Lainnya", dan `--bottom-nav-h` tidak ada lagi |
| `00c` | Bagian 4, `ResponsiveList` dan `listRowClass()` | Dihapus di tugas 100. Daftar memakai `ItemGroup` + `Item` |
| `00c`, `00g` | "Jangan `matchMedia` atau `innerWidth`" | Tetap berlaku untuk kode aplikasi. `hooks/use-mobile.ts` resmi dari Sidebar memakainya dan itu dibolehkan |
| `00c`, `00g` | "Jangan kelas `sm:`, `lg:`, `2xl:`" | Tetap berlaku untuk kode aplikasi. Komponen resmi di `components/ui/` boleh memakainya |
| `00d` | Varian `ios:`, `html[data-platform]`, `lib/platform.ts` | Dihapus di tugas 97. Android dan iPhone sama persis |
| `00d` | "Form transaksi di HP tampil layar penuh tanpa menu bawah", `isFullScreenForm()` | Tidak ada menu bawah lagi, jadi `isFullScreenForm()` dihapus. Panel simpan tetap menempel di bawah (`sticky bottom-0`) |
| `00g` | Bagian 2, warna heks di `:root`, `--primary: #3b82f6` | Warna oklch dari tweakcn (sama dengan `#3b82f6`). Tes membandingkan warna dengan `rgbOf()` dan `sameColor()` |
| `00g` | Bagian 2, sudut tombol 6px, kartu `px-4 py-4` | Mengikuti komponen resmi (bagian 2 file ini) |
| `00g` | Bagian 2, "Sheet, Separator, AlertDialog, Table, Command ditulis di file tugas, bukan lewat CLI" | Ditimpa versi resmi lewat CLI di tugas 96 |
| `00g` | Bagian 2 dan 4, lembar "Menu lainnya" `#mainNav` dengan tombol "Batal" | Diganti Sidebar resmi (tugas 97) |
| `00g` | Bagian 2 dan 4, tabel bertumpuk `<Table data-stack>` dan `data-label` | Dihapus di tugas 101 |
| `00g` | Bagian 2, "Popover tidak dipakai" | Tetap tidak dipakai. Hasil cari tetap Command di bawah kolom |
| `00g` | Bagian 8, "Jangan memakai `npx shadcn add`" dan "hanya paket `@fontsource-variable/inter` dan `cmdk`" | Diganti bagian 3 dan bagian 2 (baris "Paket baru") file ini |
| `00` dan `CLAUDE.md` | Kolom dan tombol 44px di HP (tugas 67) | Dihapus di tugas 96 |
| `DESIGN.md` | Komentar di bagian atas (cara tema ditulis tangan, padding kartu 16px) | Tema mengikuti tweakcn persis dan komponen resmi apa adanya |

## 5. Penanda tes

| Penanda | Aturan |
|---|---|
| `header.navbar` | Navbar di dalam `SidebarInset`. Berisi tombol "Buka menu", lalu `.navbar-brand` (halaman utama, disembunyikan mulai tablet) atau tautan "Kembali", lalu tautan "Catat transaksi baru" (halaman utama saja). Sebelumnya `nav.navbar` |
| `main[data-app-main]` | `SidebarInset` resmi (elemen `<main>`), berisi navbar dan isi halaman |
| Tombol "Buka menu" | `SidebarTrigger` resmi dengan `aria-label="Buka menu"`, di semua ukuran. Di HP membuka menu, di tablet dan laptop menciutkan/membuka Sidebar |
| `[data-slot="sidebar"][data-mobile="true"]` | Menu samping di HP (Sheet). Hanya ada di DOM selama terbuka. Ditutup dengan mengetuk di luar menu (`closeMobileMenu()` di `tests/e2e/helpers.js`), atau otomatis setelah pindah halaman |
| `navigation` bernama "Menu samping" | Daftar menu di dalam Sidebar. Di HP hanya ada selama menu terbuka |
| `[data-slot="sidebar"]` `data-state` dan `data-collapsible` | Keadaan Sidebar di tablet dan laptop: `expanded`/`collapsed`, `icon` saat diciutkan |
| `[data-sonner-toast]` | Toast pesan flash, `data-type="success"` atau `"error"` |
| `[data-connection-banner]` | Alert resmi (`data-slot="alert"`, `data-status="warning"`) saat internet putus |
| `[data-slot="badge"][data-status]` | Lencana hijau atau kuning dari `StatusBadge` |
| `[data-chip]` | Chip tag: `Badge` berupa tombol bernama "Hapus tag ...". Kolom ketiknya `combobox` bernama "Tag" |
| `[data-product-row]`, `[data-customer-row]`, `[data-transaction-row]`, `[data-bulk-price-log]` | `Item` resmi (`data-slot="item"`) di daftar. `[data-product-name]` ada di tautan nama barang di dalam `ItemTitle` |
| `[data-transaction-item]` | Baris `TableRow` isi nota di detail transaksi |
| `[data-slot="table-container"]` | Wadah Table resmi, `overflow-x: auto` |
| `[data-slot="empty"]` | Hasil kosong di daftar |
| Dialog konfirmasi | Tetap seperti `00g` bagian 4 (`role="alertdialog"`, `answerConfirm()`) |

## 6. Pola tata letak

Pola `00g` bagian 5 nomor 1, 2, 3, 6, dan 8 tetap berlaku. Tambahan:

1. **Isi form di dalam `FieldGroup`, bukan `div grid` tanpa kolom.** `grid` tanpa `grid-cols-*` ukurannya mengikuti isi: kolom `datetime-local` dan `date` melebarkan kartu melewati tepinya di HP 320px. `FieldGroup` (flex kolom) tidak punya masalah ini. Jika tetap butuh `grid`, beri `grid-cols-1`.
2. **Field vertikal resmi melebarkan anaknya** (`[&>*]:w-full`). NativeSelect resmi lebarnya mengikuti isi (`w-fit`), jadi selalu taruh di dalam `Field` agar selebar kolom.
3. **Alert resmi berbentuk grid**: isinya harus `AlertTitle` dan/atau `AlertDescription`. Teks yang berisi tautan di tengah kalimat dibungkus `<p>` di dalam `AlertDescription`.
4. **Card resmi berjarak 24px.** Di HP 320px isi Card hanya ±240px. Dua kolom angka di dalam Card memakai pembagian lebar (`grid-cols-[minmax(0,2fr)_minmax(0,3fr)]`), dan empat angka ringkasan laporan ada di satu Card, bukan empat.
5. **Judul Card** memakai `CardHeader` + `CardTitle` berisi `<h2>` (tes mencari heading).
6. **Kotak centang dan sakelar** memakai `Field orientation="horizontal"` + `FieldLabel` (diimpor sebagai `Field as FieldRoot` jika berkas itu juga memakai `Field` dari `components/field.tsx`).
7. **`className` hanya untuk tata letak** (lebar, jarak, `grid`, `flex`, `order`, `hidden`), bukan untuk mengganti warna atau bentuk komponen resmi. Pengecualian yang sudah diputuskan: tombol "Transaksi baru" di Sidebar (pola resmi dashboard-01) dan `StatusBadge`/`StatusAlert`.

## 7. Tes

- Tes e2e baru ada di satu file `tests/e2e/shadcn-resmi.spec.js`, dibuat di tugas 95 dan ditambah satu `test.describe` per tugas.
- `tests/e2e/helpers.js` mendapat `rgbOf()` dan `sameColor()` (tugas 95) dan `closeMobileMenu()` (tugas 97).
- Tes lama hanya diubah jika disebut di bagian "Tes lama yang diubah atau dihapus" pada file tugas. Alasannya selalu salah satu dari: warna oklch (95), ukuran dan sudut komponen resmi (96), menu bawah dan lembar "Lainnya" yang dihapus (97), filter tag yang menjadi ToggleGroup (99), atau tabel `data-stack` yang dihapus (101).
- Kriteria selesai setiap tugas: `npm run check` (tanpa galat, peringatan tidak lebih dari 12), `npm run typecheck`, `npm run test:unit`, `npm run build`, `php artisan test`, dan `npm run test:e2e` lulus semua.

Jumlah tes:

| Setelah tugas | PHPUnit | Vitest | e2e (termasuk `setup`) |
|---|---|---|---|
| 94 (awal) | 393 | 82 | 106 |
| 95 | 393 | 82 | 107 |
| 96 | 393 | 82 | 109 |
| 97 | 393 | 77 | 108 |
| 98 | 393 | 77 | 110 |
| 99 | 393 | 77 | 111 |
| 100 | 393 | 77 | 112 |
| 101 | 393 | 77 | 112 |
| 102 | 393 | 77 | 112 |
| 103 | 393 | 77 | 113 |

Jika jumlahnya berbeda sebelum Anda mulai tugas 95, catat jumlah awalnya dan bandingkan selisihnya.

## 8. Cara menerapkan ubahan

File tugas memakai tiga bentuk:

- **Perintah CLI** (bagian 3): untuk komponen resmi. Jangan menulis file `components/ui/` dengan tangan.
- **Isi lengkap file** atau **Ganti seluruh isi file dengan**: salin persis.
- **Ganti ... menjadi ...**: cari teks di blok "Ganti" (persis, termasuk spasi di awal baris; teks itu hanya muncul sekali di file), lalu ganti dengan blok "menjadi". Kerjakan blok berurutan dari atas. Jika satu blok tidak ditemukan, berhenti dan laporkan, jangan menebak.

Setelah semua ubahan satu tugas selesai, rapikan format **hanya** file yang Anda ubah atau buat (bukan file `components/ui/`):

```bash
npx vp fmt <file1> <file2> ...
```

Jangan menjalankan `npm run check:fix` untuk seluruh proyek. Kode di file tugas sudah rapi, jadi perapi format semestinya tidak mengubah apa pun.

## 9. Larangan tambahan

- Jangan mengubah file di `resources/js/components/ui/` atau `resources/js/hooks/use-mobile.ts`. Perlu tampilan lain? Bungkus komponen resmi di file sendiri (seperti `status-badge.tsx`), atau tanyakan pemilik.
- Jangan memasang komponen yang tidak disebut file tugas. Jangan memasang komponen dari registry selain `@shadcn` (misalnya `@shadcnblocks`, `@magicui`).
- Jangan memasang paket selain yang disebut di bagian 2.
- Jangan menulis warna heks atau oklch di komponen, dan jangan `className` yang mengganti warna komponen resmi (misalnya `text-destructive` pada Button).
- Jangan membuat komponen yang tidak ada di shadcn tanpa persetujuan pemilik. Yang sudah disetujui hanya kolom tag (tugas 99).
- Jangan memakai `window.confirm()`, `window.alert()`, atau `window.prompt()`.
- Jangan mengubah props, rute, controller, atau database.
- Jangan mengubah file yang tidak disebut di "Yang dibuat", "Yang diubah", atau "Yang dihapus".

## 10. Format laporan selesai

```
Tugas: <nomor dan judul>
Perintah CLI shadcn yang dijalankan: <daftar, beserta keluaran skrip perbaikan cn>
File dibuat: <daftar>
File diubah: <daftar>
File dihapus: <daftar>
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
