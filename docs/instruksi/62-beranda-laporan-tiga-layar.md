# Tugas 62: Beranda dan Laporan Harian untuk Tiga Layar

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, lalu `00c-aturan-tampilan-tiga-layar.md`
Prasyarat: tugas 01 sampai 61 selesai.

## Tujuan

Menyusun ulang beranda (`/`) dan laporan harian (`/reports/daily`) untuk tiga layar. Isi dan teks tidak berubah.

| Layar | Beranda | Laporan harian |
|---|---|---|
| HP | Satu kolom, urutan sama seperti sebelumnya | Satu kolom, urutan sama seperti sebelumnya |
| Tablet | Judul dan tombol "+ Transaksi baru" satu baris. Kiri (lebih lebar): angka ringkasan 2 x 2 dan transaksi terakhir. Kanan: peringatan belum lunas dan barang perlu dirapikan | Judul dan pilihan tanggal satu baris. Angka ringkasan 2 x 2. Kiri: daftar transaksi. Kanan: peringatan, barang baru, barang terlaris eceran dan grosir bertumpuk |
| Laptop | Sama seperti tablet, angka ringkasan empat dalam satu baris, kolom kiri dua pertiga | Sama seperti tablet, angka ringkasan empat dalam satu baris, kolom kiri dua pertiga |

Daftar transaksi singkat (`TransactionList`) menjadi satu baris berkolom (jam, nomor, pelanggan, total) mulai tablet.

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 44, beranda | Satu kolom di semua layar | Dua kolom mulai tablet |
| 44, laporan harian | Satu kolom, barang terlaris dua kolom mulai `md` | Dua kolom mulai tablet, barang terlaris bertumpuk di kolom kanan |
| 44, `ReportSummary` | `grid-cols-2 md:grid-cols-4` | `grid-cols-2 xl:grid-cols-4`, angka sedikit lebih besar di tablet dan laptop |
| 44, `TransactionList` | Dua baris per transaksi di semua layar | Dua baris di HP, satu baris berkolom mulai tablet |
| 36, peringatan belum lunas | Di bawah angka ringkasan | Di HP tetap di bawah angka ringkasan. Mulai tablet di kolom kanan |

Urutan di HP dijaga dengan menempatkan blok lewat `md:col-start-*` dan `md:row-start-*` (lihat `00c` bagian 4, pola 1). Tidak ada tes yang diubah.

## Yang dibuat

Tidak ada file baru.

## Yang diubah

- `resources/js/pages/dashboard.tsx`
- `resources/js/pages/reports/daily.tsx`
- `resources/js/components/report-summary.tsx`
- `resources/js/components/transaction-list.tsx`

## Langkah

### 1. Angka ringkasan

Ganti seluruh isi `resources/js/components/report-summary.tsx` dengan kode ini:

```tsx
import { Card, CardContent } from '@/components/ui/card';
import { rupiah } from '@/lib/format';
import type { DailyReport } from '@/types';

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
    return (
        <Card className="py-3">
            <CardContent className="px-3">
                <div className="text-sm text-muted-foreground">{label}</div>
                <div className="text-lg font-semibold md:text-xl xl:text-2xl">{value}</div>
                {note && <div className="text-sm text-muted-foreground">{note}</div>}
            </CardContent>
        </Card>
    );
}

// Empat angka ringkasan laporan harian (padanan reports/_summary.blade.php).
// 2 x 2 di HP dan tablet, satu baris berisi empat di laptop (tugas 62).
export function ReportSummary({ report }: { report: DailyReport }) {
    return (
        <>
            <div className="mb-3 grid grid-cols-2 gap-2 md:gap-3 xl:grid-cols-4">
                <Stat label="Omzet" value={rupiah(report.revenue)} />
                <Stat label="Transaksi" value={String(report.transaction_count)} />
                <Stat label="Rata-rata nota" value={rupiah(report.average)} />
                <Stat label="Belum lunas" value={rupiah(report.unpaid_total)} note={`${report.unpaid_count} transaksi`} />
            </div>
            {report.cancelled_count > 0 && (
                <p className="mb-3 text-sm text-muted-foreground">{report.cancelled_count} transaksi dibatalkan</p>
            )}
        </>
    );
}
```

### 2. Daftar transaksi singkat

Ganti seluruh isi `resources/js/components/transaction-list.tsx` dengan kode ini:

```tsx
import { Link } from '@inertiajs/react';
import { rupiah } from '@/lib/format';
import type { TransactionSummary } from '@/types';

// Daftar transaksi singkat: nomor, total, jam, pelanggan (beranda dan laporan harian, tugas 44).
// HP: dua baris per transaksi. Tablet dan laptop: satu baris berkolom jam, nomor, pelanggan, total (tugas 62).
export function TransactionList({ transactions }: { transactions: TransactionSummary[] }) {
    return (
        <div className="divide-y">
            {transactions.map((transaction) => (
                <Link
                    key={transaction.id}
                    href={`/transactions/${transaction.id}`}
                    className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 py-2 hover:bg-accent md:grid-cols-[3.5rem_minmax(0,11rem)_minmax(0,1fr)_auto] md:items-center"
                >
                    <span className="font-semibold md:col-start-2 md:row-start-1">{transaction.number}</span>
                    <span className="text-right md:col-start-4 md:row-start-1 md:font-semibold">{rupiah(transaction.total)}</span>
                    <small className="col-span-2 text-muted-foreground md:contents">
                        <span className="md:col-start-1 md:row-start-1">{transaction.time}</span>
                        <span className="md:hidden"> · </span>
                        <span className="md:col-start-3 md:row-start-1 md:truncate">{transaction.customer_name ?? 'Pembeli umum'}</span>
                    </small>
                </Link>
            ))}
        </div>
    );
}
```

Catatan: `<small>` memakai `md:contents` mulai tablet, sehingga jam dan nama pelanggan menjadi sel grid sendiri. Tanda ` · ` hanya tampil di HP.

### 3. Beranda

Ganti seluruh isi `resources/js/pages/dashboard.tsx` dengan kode ini:

```tsx
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { OutstandingWarning } from '@/components/outstanding-warning';
import { ReportSummary } from '@/components/report-summary';
import { TransactionList } from '@/components/transaction-list';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { DailyReport, Outstanding } from '@/types';

type Props = {
    report: DailyReport;
    outstanding: Outstanding;
    needsReviewCount: number;
};

// Beranda (tugas 01 dan 09, React sejak tugas 44, tiga tampilan sejak tugas 62).
// HP satu kolom. Tablet dan laptop dua kolom: ringkasan dan transaksi di kiri, peringatan di kanan.
export default function Dashboard({ report, outstanding, needsReviewCount }: Props) {
    return (
        <AppLayout>
            <Head title="Beranda" />
            <div className="mb-3 md:flex md:items-end md:justify-between md:gap-4">
                <div>
                    <h1 className="text-2xl font-semibold xl:text-3xl">Beranda</h1>
                    <h2 className="mb-3 text-sm text-muted-foreground md:mb-0">Hari ini, {report.date_label}</h2>
                </div>
                <Button asChild size="lg" className="mb-3 w-full md:mb-0 md:w-auto">
                    <Link href="/transactions/create">+ Transaksi baru</Link>
                </Button>
            </div>

            <div className="md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:gap-x-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] xl:gap-x-6">
                <div className="md:col-start-1">
                    <ReportSummary report={report} />
                </div>

                <div className="md:col-start-2 md:row-span-2 md:row-start-1">
                    <OutstandingWarning outstanding={outstanding} />

                    {needsReviewCount > 0 && (
                        <Alert variant="warning" className="mb-3">
                            {needsReviewCount} barang perlu dirapikan.{' '}
                            <Link href="/products?status=needs_review" className="underline">
                                Lihat
                            </Link>
                        </Alert>
                    )}
                </div>

                <div className="md:col-start-1">
                    <Card className="mb-3">
                        <CardContent>
                            <h2 className="mb-2 font-semibold">Transaksi terakhir hari ini</h2>
                            {report.transactions.length === 0 ? (
                                <p className="text-muted-foreground">Belum ada transaksi.</p>
                            ) : (
                                <TransactionList transactions={report.transactions.slice(0, 5)} />
                            )}
                        </CardContent>
                    </Card>

                    <Link href="/reports/daily" className="underline">
                        Lihat laporan lengkap
                    </Link>
                </div>
            </div>
        </AppLayout>
    );
}
```

Tautan "+ Transaksi baru" tetap ada dengan teks yang sama (dipakai tes `beranda-laporan-react.spec.js`).

### 4. Laporan harian

Ganti seluruh isi `resources/js/pages/reports/daily.tsx` dengan kode ini:

```tsx
import { Head, Link, router, usePage } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { OutstandingWarning } from '@/components/outstanding-warning';
import { ReportSummary } from '@/components/report-summary';
import { TransactionList } from '@/components/transaction-list';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { quantity, rupiah } from '@/lib/format';
import type { DailyReport, Outstanding, SharedProps, TopProduct } from '@/types';

type Props = {
    report: DailyReport;
    outstanding: Outstanding;
    previousDate: string;
    nextDate: string;
    isToday: boolean;
};

function TopProductsCard({ title, rows }: { title: string; rows: TopProduct[] }) {
    return (
        <Card className="h-full">
            <CardContent>
                <h2 className="mb-2 font-semibold">{title}</h2>
                {rows.length === 0 ? (
                    <p className="text-muted-foreground">Belum ada penjualan.</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b text-left">
                                    <th className="py-1">Barang</th>
                                    <th className="py-1">Jumlah</th>
                                    <th className="py-1 text-right">Omzet</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((row) => (
                                    <tr key={row.product_id} className="border-b last:border-0">
                                        <td className="py-1">{row.name}</td>
                                        <td className="py-1">
                                            {quantity(row.quantity)} {row.unit}
                                        </td>
                                        <td className="py-1 text-right">{rupiah(row.revenue)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

// Laporan harian (tugas 09, React sejak tugas 44, tiga tampilan sejak tugas 62).
// Tablet dan laptop: daftar transaksi di kiri; peringatan dan barang terlaris di kanan.
export default function DailyReportPage({ report, outstanding, previousDate, nextDate, isToday }: Props) {
    const { errors } = usePage<SharedProps>().props;
    const [date, setDate] = useState(report.date);

    function submit(event: FormEvent) {
        event.preventDefault();
        router.get('/reports/daily', { date });
    }

    return (
        <AppLayout>
            <Head title="Laporan harian" />
            <div className="md:flex md:items-start md:justify-between md:gap-4">
                <h1 className="mb-3 text-2xl font-semibold xl:text-3xl">Laporan harian</h1>

                <form onSubmit={submit} className="mb-3 flex flex-wrap gap-2">
                    <Button asChild variant="outline">
                        <Link href={`/reports/daily?date=${previousDate}`}>‹ Sebelumnya</Link>
                    </Button>
                    <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-auto" aria-label="Tanggal" />
                    <Button type="submit">Lihat</Button>
                    {!isToday && (
                        <Button asChild variant="outline">
                            <Link href={`/reports/daily?date=${nextDate}`}>Berikutnya ›</Link>
                        </Button>
                    )}
                </form>
            </div>
            {errors.date && (
                <Alert variant="destructive" className="mb-3">
                    {errors.date}
                </Alert>
            )}

            <p className="mb-3 text-muted-foreground">{report.date_label}</p>

            <ReportSummary report={report} />

            <div className="md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:gap-x-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] xl:gap-x-6">
                <div className="md:col-start-2 md:row-start-1">
                    <OutstandingWarning outstanding={outstanding} />

                    {report.new_products_count > 0 && (
                        <Alert variant="warning" className="mb-3">
                            {report.new_products_count} barang baru perlu dirapikan.{' '}
                            <Link href="/products?status=needs_review" className="underline">
                                Lihat
                            </Link>
                        </Alert>
                    )}

                    {/* Barang terlaris dipisah per jenis penjualan (tugas 37). Bertumpuk, juga di kolom kanan tablet dan laptop. */}
                    <div className="mb-3 grid gap-3">
                        <TopProductsCard title="Barang terlaris eceran" rows={report.top_products_retail} />
                        <TopProductsCard title="Barang terlaris grosir" rows={report.top_products_wholesale} />
                    </div>
                </div>

                <Card className="mb-3 md:col-start-1 md:row-start-1">
                    <CardContent>
                        <h2 className="mb-2 font-semibold">Transaksi</h2>
                        {report.transactions.length === 0 ? (
                            <p className="text-muted-foreground">Belum ada transaksi pada tanggal ini.</p>
                        ) : (
                            <TransactionList transactions={report.transactions} />
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
```

### 5. Pemeriksaan cepat

Buka beranda dan laporan harian di lebar 375px, 1024px, dan 1440px (mode perangkat di alat pengembang browser). Pastikan tidak ada gulir mendatar, peringatan belum lunas ada di kolom kanan mulai 1024px, dan urutan di 375px sama seperti sebelum tugas ini. Tulis hasilnya di laporan apa adanya.

## Kriteria selesai

- [ ] `npm run typecheck` berhasil.
- [ ] `npm run test:unit` lulus: 73 tes.
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua: 350 tes.
- [ ] `npm run test:e2e` lulus semua: 71 tes. Tidak ada tes yang diubah.

## Jangan lakukan

- Jangan mengubah props, `DashboardController`, `DailyReportController`, atau `App\Support\Props`.
- Jangan mengubah teks atau penanda `data-outstanding`.
- Jangan memakai `sm:` atau `lg:`.
