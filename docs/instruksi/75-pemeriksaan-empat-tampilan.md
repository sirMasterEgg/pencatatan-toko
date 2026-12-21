# Tugas 75: Pemeriksaan Akhir Empat Tampilan

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, `00c-aturan-tampilan-tiga-layar.md`, lalu `00d-aturan-empat-tampilan.md`
Prasyarat: tugas 01 sampai 74 selesai.

## Tujuan

- Tes penutup: sepuluh halaman utama di HP Android, HP iPhone, tablet, dan laptop tanpa gulir mendatar dan tanpa galat konsol.
- README proyek menjelaskan empat tampilan.
- Pemeriksaan kode dan pemeriksaan manual di perangkat sungguhan.

### Tes lama yang diubah

Tidak ada.

## Yang diubah

- `README.md` (akar proyek)
- `tests/e2e/empat-tampilan.spec.js`

## Langkah

### 1. Tes penutup

Tambahkan di akhir `tests/e2e/empat-tampilan.spec.js`, lalu rapikan dengan `npx vp fmt tests/e2e/empat-tampilan.spec.js`:

```js
test.describe('Tugas 75: pemeriksaan akhir empat tampilan', () => {
    const urls = [
        '/',
        '/reports/daily',
        '/transactions',
        '/transactions/create',
        '/transactions/bulk',
        '/products',
        '/products/create',
        '/products/bulk-price',
        '/customers',
        '/customers/create',
    ];
    // Sama seperti tampilan-tiga-layar.spec.js: dibandingkan dengan lebar layar yang benar-benar terlihat.
    const overflow = (page) =>
        page.evaluate(() => document.documentElement.scrollWidth > Math.ceil(window.visualViewport.width));

    const screens = [
        { name: 'Android', config: {} },
        { name: 'iPhone', config: iphone },
        { name: 'tablet', config: tablet },
        { name: 'laptop', config: laptop },
    ];

    for (const { name, config } of screens) {
        test.describe(name, () => {
            test.use(config);

            test(`semua halaman tanpa gulir mendatar dan tanpa galat (${name})`, async ({ page }) => {
                const errors = [];
                page.on('pageerror', (e) => errors.push(e.message));
                page.on('console', (m) => m.type() === 'error' && errors.push(`${page.url()} ${m.text()}`));

                for (const url of urls) {
                    await page.goto(url);
                    await expect(page.locator('main h1').first()).toBeVisible();
                    expect(await overflow(page), `gulir mendatar di ${url}`).toBe(false);
                }
                expect(errors).toEqual([]);
            });
        });
    }
});
```

Daftar `screens` ditulis sebagai objek (`{ name, config }`), bukan pasangan `[name, config]`, agar lint TypeScript tidak memberi peringatan pada `${name}`.

### 2. README proyek

`README.md`:

Ganti (1 dari 4):

```markdown

Status: **tahap 1, migrasi ke React, offline-first, dan tiga tampilan selesai** (Tugas 01 sampai 71 di `docs/instruksi/`).
```

menjadi:

```markdown

Status: **tahap 1, migrasi ke React, offline-first, dan empat tampilan selesai** (Tugas 01 sampai 75 di `docs/instruksi/`).
```

Ganti (2 dari 4):

```markdown

Tes e2e berjalan dengan satu worker dan emulasi layar HP, karena semua tes berbagi satu sesi login. Tes `tampilan-tiga-layar.spec.js` mengubah ukuran layar ke HP (375px), tablet (1024px), dan laptop (1440px). Jika Chromium sudah terpasang di tempat lain, atur `PLAYWRIGHT_CHROMIUM_PATH` ke berkas peramban itu.
```

menjadi:

```markdown

Tes e2e berjalan dengan satu worker dan emulasi layar HP, karena semua tes berbagi satu sesi login. Tes `tampilan-tiga-layar.spec.js` mengubah ukuran layar ke HP (375px), tablet (1024px), dan laptop (1440px). Tes `empat-tampilan.spec.js` juga meniru iPhone (lewat user agent) dan laptop desktop. Jika Chromium sudah terpasang di tempat lain, atur `PLAYWRIGHT_CHROMIUM_PATH` ke berkas peramban itu.
```

Ganti (3 dari 4):

```markdown
- **Tiga tampilan**: HP memakai menu bawah dengan tombol "Catat" di tengah. Tablet memakai rail ikon di kiri, dengan form transaksi dua kolom yang total dan tombol simpannya selalu terlihat (untuk kasir). Laptop memakai sidebar dengan submenu, daftar berbentuk tabel, dan filter barang di kolom kiri (untuk merapikan barang, harga, dan laporan)
```

menjadi:

```markdown
- **Tiga tampilan**: HP memakai menu bawah dengan tombol "Catat" di tengah. Tablet memakai rail ikon di kiri, dengan form transaksi dua kolom yang total dan tombol simpannya selalu terlihat (untuk kasir). Laptop memakai sidebar dengan submenu, daftar berbentuk tabel, dan filter barang di kolom kiri (untuk merapikan barang, harga, dan laporan)
- **Empat tampilan** (tugas 72 sampai 75): warna utama biru, navbar dan rail terang. HP Android mengikuti Material 3 (tombol berbentuk pil, menu aktif berlatar pil biru muda, tombol Catat melayang). HP iPhone mengikuti panduan iOS (judul halaman besar 34px, latar abu iOS, kartu tanpa garis, menu aktif biru, lembar "Lainnya" bergaya action sheet dengan tombol Batal). Di HP, form transaksi dan input transaksi terlewat tampil layar penuh tanpa menu bawah
```

Ganti (4 dari 4):

```markdown

Aturan lengkap dan kamus istilah ada di `docs/instruksi/00-aturan-umum.md`, `docs/instruksi/00b-aturan-react-offline.md`, `docs/instruksi/00c-aturan-tampilan-tiga-layar.md`, dan `docs/instruksi/CLAUDE.md`.
```

menjadi:

```markdown

Aturan lengkap dan kamus istilah ada di `docs/instruksi/00-aturan-umum.md`, `docs/instruksi/00b-aturan-react-offline.md`, `docs/instruksi/00c-aturan-tampilan-tiga-layar.md`, `docs/instruksi/00d-aturan-empat-tampilan.md`, dan `docs/instruksi/CLAUDE.md`.
```


### 3. Pemeriksaan otomatis

```bash
npm run check
npm run typecheck
npm run test:unit
npm run build
php artisan test
npm run test:e2e
grep -rn "bg-primary" resources/js/layouts/app-layout.tsx resources/js/pages/offline.tsx   # hanya tombol (Catat, Transaksi baru), bukan navbar atau rail
grep -rn "data-app-main" resources/js                                                         # hanya app-layout.tsx
```

### 4. Pemeriksaan kode

- [ ] Tidak ada perubahan di `app/`, `routes/`, `database/`, `resources/js/hooks/`, `resources/js/types/` sejak tugas 71.
- [ ] Di `resources/js/lib/` hanya `navigation.ts` yang berubah (fungsi `isFullScreenForm`).
- [ ] Di `resources/js/pages/` hanya `offline.tsx` yang berubah (navbar terang).
- [ ] Tidak ada paket baru di `package.json` dan `composer.json`.
- [ ] Tidak ada `if (platform === ...)` atau pembacaan `data-platform` di komponen.

### 5. Pemeriksaan manual (untuk pemilik, laporkan apa adanya)

Model tidak bisa memeriksa ini. Tulis "tidak diperiksa" di laporan.

| Perangkat | Yang dicek |
|---|---|
| HP Android (Chrome) | Navbar terang, tombol berbentuk pil berwarna biru, menu aktif berlatar pil biru muda, tombol Catat melayang di Beranda, form transaksi tanpa menu bawah dan tombol Kembali berfungsi |
| iPhone (Safari, juga setelah "Tambahkan ke Layar Utama") | Judul halaman besar, latar abu, kartu tanpa garis, menu aktif biru, lembar "Lainnya" bergaya action sheet dengan "Batal", panel simpan form tidak tertutup garis bawah layar |
| Tablet | Rail terang di kiri, menu aktif berlatar biru muda |
| Laptop | Sidebar dengan menu aktif biru muda, tombol "Transaksi baru" biru |

## Kriteria selesai

- [ ] `npm run check` tanpa galat (peringatan lama boleh tetap ada, jumlahnya tidak bertambah).
- [ ] `npm run typecheck` lulus.
- [ ] `npm run test:unit` lulus (131 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus (377 tes).
- [ ] `npm run test:e2e` lulus (100 tes termasuk `setup`).
- [ ] Hasil kedua perintah `grep` di langkah 3 sesuai keterangannya.
- [ ] Semua butir pemeriksaan kode terpenuhi.

## Jangan lakukan

- Jangan memperbaiki tampilan halaman lain di tugas ini. Jika pemeriksaan menemukan masalah, laporkan.
- Jangan menambah proyek Playwright atau memasang WebKit.
