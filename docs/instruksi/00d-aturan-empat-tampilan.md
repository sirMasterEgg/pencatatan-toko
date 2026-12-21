# Aturan Tambahan: Empat Tampilan sesuai Desain (Tugas 72 sampai 75)

> **Tugas 81 dan sesudahnya:** fitur offline (PWA, database lokal, sinkronisasi) dihapus. Setelah file ini, baca juga `00f-aturan-tanpa-offline.md`. Bagian 3 file itu menyebut aturan mana di sini yang tidak berlaku lagi. Jika bertentangan, `00f` yang berlaku.
>
> **Tugas 87 dan sesudahnya:** tema Modern Minimal, komponen shadcn, dan tampilan HP kecil. Setelah `00f`, baca juga `00g-aturan-tema-dan-hp-kecil.md`. Bagian 3 file itu menyebut aturan mana di sini yang tidak berlaku lagi. Jika bertentangan, `00g` yang berlaku.

Baca file ini setelah `00-aturan-umum.md`, `00b-aturan-react-offline.md`, dan `00c-aturan-tampilan-tiga-layar.md`, setiap kali mengerjakan tugas 72 atau sesudahnya. Jika file ini bertentangan dengan tiga file itu, **file ini yang berlaku** untuk tugas 72 dan sesudahnya. Untuk hal yang tidak disebut di sini, `00c` tetap berlaku, termasuk semua penanda tes (bagian 3), pola tata letak (bagian 4), dan larangan (bagian 6).

## 1. Gambaran besar

Tugas 61 sampai 67 sudah membuat tiga tata letak (HP, tablet, laptop) dan membedakan HP Android dengan iPhone. Tugas 72 sampai 75 menyelaraskan rupa aplikasi dengan desain baru pemilik, artifact "Catatan Toko: 4 tampilan perangkat" (artboard HP Android, HP iPhone, tablet, laptop). Susunan halaman, isi, teks, data, dan rute **tidak berubah**. Yang berubah: warna, bentuk komponen, navbar dan rail, gaya iPhone, dan form transaksi di HP.

| Tugas | Isi |
|---|---|
| 72 | Warna utama biru `#1D4ED8`, tombol berbentuk pil di Android, sudut kartu dan lencana |
| 73 | Navbar HP, rail tablet, dan halaman offline menjadi terang. Menu aktif berlatar biru muda. Form transaksi tampil layar penuh di HP (tanpa menu bawah) |
| 74 | Gaya iPhone: judul halaman besar 34px, latar abu iOS, kartu tanpa garis, lembar "Lainnya" bergaya action sheet dengan tombol Batal |
| 75 | Tes akhir empat tampilan dan README proyek |

Urutan tugas wajib diikuti. Setiap tugas meninggalkan aplikasi dalam keadaan bisa dipakai dan semua tes lulus.

## 2. Keputusan yang sudah diambil

Keputusan di tabel ini menggantikan baris `00c` bagian 2 yang membahas hal yang sama.

| Topik | Keputusan |
|---|---|
| Warna | Biru `#1D4ED8` (Tailwind blue-700, `oklch(0.488 0.243 264.376)`) untuk `--primary`. Teks dan garis abu kebiruan (slate). Menggantikan "tema netral" di `00c` |
| Mode gelap | Tidak dibuat |
| Sudut tombol | Android: bulat penuh (pil, Material 3). iPhone dan iPad: `rounded-xl` (16px). Laptop dan lainnya: `rounded-lg` (12px). Diatur di `components/ui/button.tsx` lewat varian `android:` dan `ios:` |
| Varian platform | `ios:` (sudah ada sejak tugas 66) dan `android:` (baru di tugas 72), keduanya `@custom-variant` di `tailwind.css` |
| Navbar HP | Terang (`bg-slate-50/95`), nama aplikasi 22px tipis (Android) atau 17px tebal (iPhone). iPhone memberi garis bawah |
| Menu bawah HP | Android: latar `#eef2f9` tanpa garis, menu aktif berlatar pil biru muda (`bg-secondary`). iPhone: tembus pandang dengan garis atas, menu aktif berwarna biru (`text-primary`) |
| Rail tablet | Terang dengan garis kanan. Tombol Catat dan menu aktif berlatar biru muda. Isi menu tidak berubah |
| Sidebar laptop | Menu aktif berlatar biru muda. Isi tidak berubah |
| `theme-color` | `#f8fafc` (sama dengan navbar terang), di `inertia.blade.php`, `offline.html`, dan `manifest.webmanifest` |
| Form transaksi di HP | `/transactions/create`, `/transactions/{id}/edit`, dan `/transactions/bulk` tampil layar penuh: menu bawah tidak tampil, tombol "Kembali" di navbar tetap ada, panel simpan menempel di tepi bawah layar dengan jarak aman garis bawah iPhone. Ditentukan oleh `isFullScreenForm()` di `lib/navigation.ts` |
| Judul halaman iPhone | Di HP iOS, `<h1>` di dalam `<main data-app-main>` menjadi 34px tebal. Diatur satu aturan CSS di akhir `tailwind.css` (di luar `@layer`), bukan dengan mengubah setiap halaman. Android dan tablet/laptop tetap 24px |
| Latar iPhone | `<body>` memakai `ios:bg-[#f2f2f7]` (abu iOS). Kartu di iPhone tanpa garis dan bayangan |
| Lembar "Lainnya" iPhone | Action sheet: kartu membulat yang melayang, teks di tengah berwarna biru, Keluar merah, tombol "Batal" terpisah di bawahnya. Android tetap lembar dari bawah tanpa tombol Batal |
| Judul halaman Android | Tetap 24px (tidak mengikuti 28px di desain), agar tes lama tidak perlu diubah |
| Tablet di desain | Desain menggambar daftar dan detail transaksi berdampingan di tablet. Itu butuh data daftar di halaman detail (mengubah controller), jadi tidak dibuat. Detail dua kolom dari tugas 64 tetap dipakai |

## 3. Penanda tes

Semua penanda di `00c` bagian 3 tetap ada, termasuk tombol bernama "Buka menu", `#mainNav` dengan kelas `show`, satu `nav.navbar`, satu `.navbar-brand`, dan satu `[data-sync-status]`. Tambahan:

| Penanda | Aturan |
|---|---|
| `main[data-app-main]` | Hanya di `<main>` milik `AppLayout` (tugas 74). Dipakai aturan CSS judul besar iOS |
| Tombol "Batal" di `#mainNav` | Selalu ada di DOM, hanya tampil di iOS (`hidden ios:block`) |

## 4. Tes

- Tes e2e baru ada di satu file `tests/e2e/empat-tampilan.spec.js`, dibuat di tugas 72 dan ditambah satu `test.describe` per tugas.
- iPhone ditiru dengan user agent saja (`test.use({ userAgent: IPHONE_UA })`), sama seperti `platform-hp.spec.js`. Jangan memakai `devices['iPhone ...']`, karena meminta WebKit yang tidak terpasang.
- Laptop ditiru dengan user agent desktop, layar 1440px, dan `isMobile: false`. Tablet dengan layar 1024px.
- Warna dari Tailwind v4 dibaca browser sebagai `oklch(...)` atau `oklab(...)`, bukan `rgb(...)`. Tes yang memeriksa terang/gelap menggambar warna ke kanvas 1x1 lalu membaca nilai RGB-nya (fungsi `rgb()` di tugas 73).
- Kriteria selesai setiap tugas: `npm run check` (tanpa galat, jumlah peringatan tidak bertambah), `npm run typecheck`, `npm run test:unit`, `npm run build`, `php artisan test`, dan `npm run test:e2e` lulus semua.

Jumlah tes:

| Setelah tugas | PHPUnit | Vitest | e2e (termasuk `setup`) |
|---|---|---|---|
| 71 (awal) | 377 | 129 | 85 |
| 72 | 377 | 129 | 88 |
| 73 | 377 | 131 | 92 |
| 74 | 377 | 131 | 96 |
| 75 | 377 | 131 | 100 |

## 5. Merapikan format

Proyek memakai Vite+ (`vp`). `npm run check` memeriksa lint dan format. Setelah mengubah atau membuat file, rapikan **hanya file itu**:

```bash
npx vp fmt resources/js/layouts/app-layout.tsx tests/e2e/empat-tampilan.spec.js
```

Jangan menjalankan `npm run check:fix` atau `vp check --fix` untuk seluruh proyek: perintah itu juga mengubah file lain yang tidak termasuk tugas. Perapi format bisa mengurutkan ulang kelas Tailwind; itu wajar.

## 6. Larangan tambahan

- Jangan mengubah file di `app/`, `routes/`, `database/`, `resources/js/lib/` (kecuali `navigation.ts` di tugas 73), `resources/js/hooks/`, `resources/js/types/`, dan halaman di `resources/js/pages/` (kecuali `offline.tsx` di tugas 73).
- Jangan menambah warna di luar variabel di `tailwind.css` dan nilai bebas yang tertulis di file tugas (`#eef2f9`, `#f9f9f9`, `#f2f2f7`).
- Jangan menulis `if (platform === 'ios')` di komponen. Pakai varian `ios:` dan `android:`.
- Jangan mengubah tes lama selain yang disebut file tugas.

## 7. Format laporan selesai

Sama seperti `00b-aturan-react-offline.md` bagian 12, ditambah baris `Hasil npm run check: <jumlah galat dan peringatan>`.
