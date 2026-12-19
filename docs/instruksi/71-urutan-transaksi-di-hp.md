# Tugas 71: Urutan "Transaksi di HP" dan Pemeriksaan Akhir Perbaikan

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, lalu `00c-aturan-tampilan-tiga-layar.md`
Prasyarat: tugas 01 sampai 70 selesai.

## Masalah

Daftar "Transaksi di HP" seharusnya menampilkan yang terbaru di atas. Dexie mengurutkan `transacted_at` sebagai teks, padahal formatnya dua macam: dari server `2026-12-19T10:00:00+07:00`, dari HP `2026-12-19T03:05:00.000Z`. Nota yang baru dicatat dan belum terkirim tampil sampai 7 jam lebih lama, biasanya paling bawah (bug 7).

## Tujuan

1. Urutkan menurut waktu, bukan teks.
2. Cabut tanda "memang gagal" yang terakhir, lalu pastikan semua bug dari pemeriksaan sudah punya tes yang lulus.

Jumlahnya tetap 100 transaksi. Data yang tersimpan tidak diubah, jadi tidak ada migrasi database lokal.

## Yang dibuat

- `tests/js/local-transactions.test.ts`

## Yang diubah

- `resources/js/lib/local-queries.ts`
- `resources/js/components/offline/local-transactions.tsx`
- `tests/js/offline-edit.test.ts`, `tests/e2e/ubah-sebelum-terkirim.spec.js` (tanda "memang gagal" dan komentar pembuka)
- `README.md` di akar proyek

## Langkah

### 1. Urutan

Di `resources/js/lib/local-queries.ts`, cari:

```ts
import type { LocalCustomer, LocalCustomerPrice, LocalProduct, LocalProductPrice } from '@/types/local';
```

Ganti dengan:

```ts
import type { LocalCustomer, LocalCustomerPrice, LocalProduct, LocalProductPrice, LocalTransaction } from '@/types/local';
```

Di `resources/js/lib/local-queries.ts`, cari:

```ts
}

/** "NAMA - ALAMAT", atau "NAMA" jika alamat kosong. Padanan Customer::displayName(). */
```

Ganti dengan:

```ts
}

/**
 * Transaksi di perangkat, terbaru di atas (tugas 71). Diurutkan menurut waktunya, bukan teksnya: transaksi dari server
 * memakai "+07:00" dan yang dicatat di HP memakai "Z", jadi urutan teks (orderBy Dexie) salah sampai 7 jam.
 */
export async function recentTransactions(db: LocalDatabase, limit = 100): Promise<LocalTransaction[]> {
    const all = await db.transactions.toArray();

    return all.sort((a, b) => Date.parse(b.transacted_at) - Date.parse(a.transacted_at)).slice(0, limit);
}

/** "NAMA - ALAMAT", atau "NAMA" jika alamat kosong. Padanan Customer::displayName(). */
```

Di `resources/js/components/offline/local-transactions.tsx`, cari:

```tsx
import { customerDisplayName } from '@/lib/local-queries';
```

Ganti dengan:

```tsx
import { customerDisplayName, recentTransactions } from '@/lib/local-queries';
```

Di `resources/js/components/offline/local-transactions.tsx`, cari:

```tsx
    const transactions = useLiveQuery(() => db.transactions.orderBy('transacted_at').reverse().limit(100).toArray(), [], [] as LocalTransaction[]);
```

Ganti dengan:

```tsx
    const transactions = useLiveQuery(() => recentTransactions(db), [], [] as LocalTransaction[]);
```

### 2. Tes yang diubah

Di `tests/e2e/ubah-sebelum-terkirim.spec.js`, cari:

```js
// test.fail() menandai BUG yang sudah dipastikan (lihat tests/js/offline-edit.test.ts). Isi tes adalah perilaku yang
// BENAR; setelah bug diperbaiki Playwright melaporkan tes itu "expected to fail", lalu hapus baris test.fail().
```

Ganti dengan:

```js
// Semuanya pernah gagal dan diperbaiki di tugas 68 sampai 71 (lihat juga tests/js/offline-edit.test.ts).
```

Di `tests/e2e/ubah-sebelum-terkirim.spec.js`, cari:

```js
test('BUG 7: transaksi terbaru yang belum terkirim tampil paling atas di Transaksi di HP', async ({ page, context }) => {
    test.fail();
```

Ganti dengan:

```js
// Tugas 71 (dulu BUG 7): waktu "Z" dan "+07:00" dulu diurutkan sebagai teks.
test('transaksi terbaru yang belum terkirim tampil paling atas di Transaksi di HP', async ({ page, context }) => {
```

Di `tests/js/offline-edit.test.ts`, cari:

```ts
//
// Tes bertanda it.fails mencatat BUG yang sudah dipastikan: isinya perilaku yang BENAR, dan sekarang gagal.
// Setelah bug diperbaiki, Vitest akan melaporkan tes itu; ganti it.fails menjadi it.
```

Ganti dengan:

```ts
// Semuanya pernah gagal dan diperbaiki di tugas 69 dan 70.
```

### 3. README proyek

Di `README.md`, cari:

```md
Status: **tahap 1, migrasi ke React, dan offline-first selesai** (Tugas 01 sampai 60 di `docs/instruksi/`).
```

Ganti dengan:

```md
Status: **tahap 1, migrasi ke React, offline-first, dan tiga tampilan selesai** (Tugas 01 sampai 71 di `docs/instruksi/`).
```

Di `README.md`, cari:

```md
- **Beberapa perangkat**: data disinkronkan antara HP dan laptop. Jika data yang sama diubah di dua perangkat saat offline, yang pertama sinkron yang dipakai, dan perubahan lainnya masuk daftar "Perlu ditinjau"
```

Ganti dengan:

```md
- **Beberapa perangkat**: data disinkronkan antara HP dan laptop. Jika data yang sama diubah di dua perangkat saat offline, yang pertama sinkron yang dipakai, dan perubahan lainnya masuk daftar "Perlu ditinjau"
- **Batas angka**: jumlah paling banyak 999.999 dan harga paling banyak Rp999.999.999, agar barcode yang terketik di kolom Jumlah langsung ditolak
```

## Tes yang wajib ada

Buat `tests/js/local-transactions.test.ts` dengan isi persis ini:

```ts
import { describe, expect, it } from 'vitest';
import { LocalDatabase } from '@/lib/db';
import { recentTransactions } from '@/lib/local-queries';
import type { LocalTransaction } from '@/types/local';

// Tugas 71: urutan "Transaksi di HP".

describe('recentTransactions', () => {
    it('mengurutkan menurut waktu walaupun zona waktunya ditulis berbeda, dan membatasi jumlahnya', async () => {
        const db = new LocalDatabase('tes-urutan');
        const at = (uuid: string, transacted_at: string): LocalTransaction => ({
            uuid, id: null, number: null, transacted_at, customer_uuid: null, sale_type: 'retail', status: 'confirmed',
            payment_status: 'paid', total: 0, paid_amount: 0, note: null, input_source: 'form', archived: false, version: 1, items: [],
        });
        await db.transactions.bulkPut([
            at('server-10.00', '2026-12-19T10:00:00+07:00'),
            at('hp-10.05', '2026-12-19T03:05:00.000Z'),
            at('server-09.00', '2026-12-19T09:00:00+07:00'),
            at('hp-kemarin', '2026-12-18T16:00:00.000Z'),
        ]);

        expect((await recentTransactions(db)).map((row) => row.uuid)).toEqual(['hp-10.05', 'server-10.00', 'server-09.00', 'hp-kemarin']);
        expect((await recentTransactions(db, 2)).map((row) => row.uuid)).toEqual(['hp-10.05', 'server-10.00']);
    });
});
```

## Pemeriksaan manual

Lakukan sekali dengan HP sungguhan atau emulasi HP di browser, urut dari atas:

1. Matikan internet, buka mode offline, catat nota "Belum bayar" dengan barang baru. Nota itu paling atas di "Transaksi di HP".
2. Ubah jumlahnya, simpan, lalu nyalakan internet dan ketuk status sinkron. Nota mendapat nomor.
3. Di form transaksi, isi Jumlah dengan barcode. Form menolak dengan pesan batas jumlah, dan nota berikutnya tetap tersimpan.
4. "Perlu ditinjau" kosong.

Tulis hasilnya di laporan apa adanya, atau "tidak diperiksa".

## Kriteria selesai

- [ ] `npm run typecheck` berhasil.
- [ ] `npm run test:unit` lulus semua: 129 tes (bertambah 1).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua: 377 tes.
- [ ] `npm run test:e2e` lulus semua: 85 tes, tanpa tanda ✘.
- [ ] Tidak ada lagi `it.fails` atau `test.fail()` di folder `tests/`.
- [ ] `README.md` proyek sudah diperbarui.

## Jangan lakukan

- Jangan mengubah format `transacted_at` yang tersimpan atau dikirim.
- Jangan memakai `orderBy('transacted_at')` di kode baru. Pakai `recentTransactions()`.
