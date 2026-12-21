# Tugas 44: Tata Letak React, Beranda, dan Laporan Harian

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, lalu `00b-aturan-react-offline.md`
Prasyarat: tugas 01 sampai 43 selesai.

## Tujuan

Memindahkan beranda (`/`) dan laporan harian (`/reports/daily`) ke React, dan membuat tata letak halaman setelah masuk (navbar, pesan flash) untuk semua halaman React berikutnya.

| Hal | Aturan |
|---|---|
| Halaman React baru | `dashboard` (beranda) dan `reports/daily` (laporan harian) |
| Isi dan teks | Sama seperti versi Blade: angka ringkasan, peringatan belum lunas, barang terlaris eceran/grosir, daftar transaksi |
| Navbar | Menu Transaksi, Barang, Pelanggan, Laporan, dan tombol Keluar. Di HP tersembunyi di balik tombol "Buka menu" |
| Data ke React | Lewat kelas baru `App\Support\Props`. Tanggal sudah diformat di PHP, uang dikirim sebagai bilangan bulat |
| Menu ke halaman Blade | Tetap memakai `<Link>`. Middleware `FullReloadForBladePages` (tugas 43) membuat browser memuat ulang penuh |

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 01 dan 09, beranda | `resources/views/dashboard.blade.php` | `resources/js/pages/dashboard.tsx` |
| 09, laporan harian | `resources/views/reports/daily.blade.php`, `_summary`, `_outstanding` | `resources/js/pages/reports/daily.tsx` dan komponen di `resources/js/components/` |
| 36, peringatan belum lunas | Partial `_outstanding.blade.php` | Komponen `OutstandingWarning`, tetap bertanda `data-outstanding` |
| 01, navbar | Di `layouts/app.blade.php` | Halaman React memakai `resources/js/layouts/app-layout.tsx`. Halaman Blade tetap memakai `layouts/app.blade.php` |

`resources/views/transactions/_payment_badge.blade.php` tetap ada karena masih dipakai halaman transaksi Blade.

### Tes lama yang diubah

Halaman React tidak berisi teks HTML dari server, jadi `assertSee` diganti `assertInertia` yang memeriksa data (props) halaman. Ini pengecualian yang diizinkan. Ubah hanya tes yang disebut di langkah "Tes lama yang diubah" di bawah:

- `tests/Feature/AppTitleTest.php` (1 tes)
- `tests/Feature/CustomerNameTest.php` (1 tes)
- `tests/Feature/DailyReportTest.php` (4 tes)
- `tests/Feature/FullFlowTest.php` (2 baris)
- `tests/Feature/OutstandingWarningTest.php` (4 tes)
- `tests/Feature/SingleChannelTest.php` (1 baris)
- `tests/Feature/TopProductsBySaleTypeTest.php` (2 tes)
- `tests/e2e/setup-proyek.spec.js` (1 tes: pemeriksaan gaya Bootstrap diganti pemeriksaan Tailwind)
- `tests/e2e/terlaris-eceran-grosir.spec.js` (penanda kartu `.card` diganti `[data-slot="card"]`)

## Yang dibuat

- `app/Support/Props.php`
- `resources/js/layouts/app-layout.tsx`
- `resources/js/components/payment-badge.tsx`
- `resources/js/components/report-summary.tsx`
- `resources/js/components/outstanding-warning.tsx`
- `resources/js/components/transaction-list.tsx`
- `resources/js/pages/dashboard.tsx`
- `resources/js/pages/reports/daily.tsx`
- `tests/Feature/PropsTest.php`
- `tests/e2e/beranda-laporan-react.spec.js`

## Yang diubah

- `app/Http/Controllers/DashboardController.php`
- `app/Http/Controllers/DailyReportController.php`
- `resources/js/types/index.ts`
- tes yang disebut di atas
- `README.md` di akar proyek

## Yang dihapus

- `resources/views/dashboard.blade.php`
- `resources/views/reports/daily.blade.php`
- `resources/views/reports/_summary.blade.php`
- `resources/views/reports/_outstanding.blade.php`
- folder `resources/views/reports` (kosong)

## Langkah

### 1. Kelas Props

Buat `app/Support/Props.php` dengan isi persis ini. Semua halaman React berikutnya menambah method di kelas ini:

```php
<?php

namespace App\Support;

use App\Models\Transaction;

/**
 * Mengubah model menjadi array sederhana untuk halaman React (sejak tugas 44).
 *
 * Aturan: tanggal sudah diformat di sini (zona Asia/Jakarta), uang dikirim sebagai bilangan bulat
 * dan diformat di React dengan rupiah() dari resources/js/lib/format.ts.
 * Jangan mengirim model Eloquent langsung ke Inertia::render().
 */
class Props
{
    /**
     * Ringkasan transaksi untuk daftar (beranda, laporan, peringatan belum lunas).
     */
    public static function transactionSummary(Transaction $transaction): array
    {
        return [
            'id' => $transaction->id,
            'number' => $transaction->number,
            'total' => $transaction->total,
            'remaining' => $transaction->remainingAmount(),
            'date' => $transaction->transacted_at->format('d/m/Y'),
            'time' => $transaction->transacted_at->format('H:i'),
            'customer_name' => $transaction->customer?->displayName(),
            'payment_status' => $transaction->payment_status->value,
            'payment_status_label' => $transaction->payment_status->label(),
        ];
    }

    /**
     * Hasil DailyReportService::forDate() untuk React.
     */
    public static function dailyReport(array $report): array
    {
        return [
            'date' => $report['date']->format('Y-m-d'),
            'date_label' => $report['date']->format('d/m/Y'),
            'revenue' => $report['revenue'],
            'transaction_count' => $report['transaction_count'],
            'average' => $report['average'],
            'unpaid_total' => $report['unpaid_total'],
            'unpaid_count' => $report['unpaid_count'],
            'cancelled_count' => $report['cancelled_count'],
            'new_products_count' => $report['new_products_count'],
            'top_products_retail' => $report['top_products_retail'],
            'top_products_wholesale' => $report['top_products_wholesale'],
            'transactions' => $report['transactions']->map(fn (Transaction $t) => self::transactionSummary($t))->values()->all(),
        ];
    }

    /**
     * Hasil DailyReportService::outstanding() untuk React (peringatan belum lunas, tugas 36).
     */
    public static function outstanding(array $outstanding): array
    {
        return [
            'count' => $outstanding['count'],
            'total' => $outstanding['total'],
            'transactions' => $outstanding['transactions']->map(fn (Transaction $t) => self::transactionSummary($t))->values()->all(),
        ];
    }
}
```

### 2. Controller

Ganti seluruh isi `app/Http/Controllers/DashboardController.php` dengan:

```php
<?php

namespace App\Http\Controllers;

use App\Enums\ProductStatus;
use App\Models\Product;
use App\Services\DailyReportService;
use App\Support\Props;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(DailyReportService $service): Response
    {
        return Inertia::render('dashboard', [
            'report' => Props::dailyReport($service->forDate(today())),
            'outstanding' => Props::outstanding($service->outstanding()),
            'needsReviewCount' => Product::where('status', ProductStatus::NeedsReview)->count(),
        ]);
    }
}
```

Ganti seluruh isi `app/Http/Controllers/DailyReportController.php` dengan:

```php
<?php

namespace App\Http\Controllers;

use App\Services\DailyReportService;
use App\Support\Props;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DailyReportController extends Controller
{
    public function __invoke(Request $request, DailyReportService $service): Response
    {
        $validated = $request->validate(['date' => ['nullable', 'date_format:Y-m-d']]);

        $date = empty($validated['date']) ? today() : Carbon::createFromFormat('Y-m-d', $validated['date'])->startOfDay();

        return Inertia::render('reports/daily', [
            'report' => Props::dailyReport($service->forDate($date)),
            'outstanding' => Props::outstanding($service->outstanding()),
            'previousDate' => $date->copy()->subDay()->format('Y-m-d'),
            'nextDate' => $date->copy()->addDay()->format('Y-m-d'),
            'isToday' => $date->isSameDay(today()),
        ]);
    }
}
```

`DailyReportService` tidak diubah.

### 3. Tipe data

Tambahkan di akhir `resources/js/types/index.ts` (setelah tipe `Paginated`), sehingga seluruh file menjadi:

```ts
// Tipe data bersama halaman React (tugas 43).

export type SharedProps = {
    appName: string;
    auth: { user: { id: number; name: string } | null };
    flash: { success: string | null; error: string | null };
    errors: Record<string, string>;
};

/** Pilihan untuk <select>: nilai yang dikirim dan label di layar. */
export type Option = { value: string; label: string };

/** Hasil paginate() Laravel yang dikirim ke React. */
export type Paginated<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    total: number;
    prev_page_url: string | null;
    next_page_url: string | null;
};

/** Ringkasan transaksi dari App\Support\Props::transactionSummary() (tugas 44). */
export type TransactionSummary = {
    id: number;
    number: string;
    total: number;
    remaining: number;
    date: string;
    time: string;
    customer_name: string | null;
    payment_status: 'paid' | 'partial' | 'unpaid';
    payment_status_label: string;
};

/** Satu baris barang terlaris dari DailyReportService (tugas 37). */
export type TopProduct = {
    product_id: number;
    name: string;
    unit: string;
    quantity: number;
    revenue: number;
};

/** Hasil App\Support\Props::dailyReport() (tugas 44). */
export type DailyReport = {
    date: string;
    date_label: string;
    revenue: number;
    transaction_count: number;
    average: number;
    unpaid_total: number;
    unpaid_count: number;
    cancelled_count: number;
    new_products_count: number;
    top_products_retail: TopProduct[];
    top_products_wholesale: TopProduct[];
    transactions: TransactionSummary[];
};

/** Hasil App\Support\Props::outstanding() (tugas 44). */
export type Outstanding = {
    count: number;
    total: number;
    transactions: TransactionSummary[];
};
```

### 4. Tata letak dan komponen

Buat `resources/js/layouts/app-layout.tsx`. Kelas `navbar`, `navbar-brand`, dan id `mainNav` dengan kelas `show` sengaja dipertahankan sebagai penanda tes e2e lama:

```tsx
import { Link, router, usePage } from '@inertiajs/react';
import { useState, type ReactNode } from 'react';
import { Menu } from 'lucide-react';
import { FlashMessages } from '@/components/flash-messages';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { SharedProps } from '@/types';

const menu = [
    { href: '/transactions', label: 'Transaksi' },
    { href: '/products', label: 'Barang' },
    { href: '/customers', label: 'Pelanggan' },
    { href: '/reports/daily', label: 'Laporan' },
];

// Tata letak halaman setelah masuk (tugas 44): navbar dan pesan flash.
// Kelas navbar, navbar-brand, dan id mainNav (dengan kelas show saat terbuka) sengaja dipertahankan
// sebagai penanda untuk tes e2e lama. Tailwind tidak memberi gaya apa pun pada kelas itu.
export default function AppLayout({ children }: { children: ReactNode }) {
    const { appName } = usePage<SharedProps>().props;
    const [open, setOpen] = useState(false);

    return (
        <>
            <nav className="navbar bg-primary text-primary-foreground">
                <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-3 py-2">
                    <Link href="/" className="navbar-brand text-lg font-semibold">
                        {appName}
                    </Link>
                    <button
                        type="button"
                        className="ml-auto rounded-md border border-primary-foreground/30 p-1.5 md:hidden"
                        aria-controls="mainNav"
                        aria-expanded={open}
                        aria-label="Buka menu"
                        onClick={() => setOpen(!open)}
                    >
                        <Menu className="size-5" />
                    </button>
                    <div
                        id="mainNav"
                        className={cn(
                            'w-full flex-col gap-2 pb-2 md:flex md:w-auto md:flex-1 md:flex-row md:items-center md:pb-0',
                            open ? 'show flex' : 'hidden',
                        )}
                    >
                        <ul className="flex flex-col gap-1 md:flex-row md:gap-4">
                            {menu.map((item) => (
                                <li key={item.href}>
                                    <Link href={item.href} className="block py-1 text-primary-foreground/80 hover:text-primary-foreground">
                                        {item.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="w-fit border-primary-foreground/40 bg-transparent text-primary-foreground md:ml-auto"
                            onClick={() => router.post('/logout')}
                        >
                            Keluar
                        </Button>
                    </div>
                </div>
            </nav>
            <main className="mx-auto w-full max-w-5xl px-3 py-3">
                <FlashMessages />
                {children}
            </main>
        </>
    );
}
```

Buat `resources/js/components/payment-badge.tsx`:

```tsx
import { Badge } from '@/components/ui/badge';

// Lencana status bayar (padanan transactions/_payment_badge.blade.php).
export function PaymentBadge({ status, label }: { status: 'paid' | 'partial' | 'unpaid'; label: string }) {
    const variant = status === 'paid' ? 'success' : status === 'partial' ? 'warning' : 'destructive';

    return <Badge variant={variant}>{label}</Badge>;
}
```

Buat `resources/js/components/report-summary.tsx`:

```tsx
import { Card, CardContent } from '@/components/ui/card';
import { rupiah } from '@/lib/format';
import type { DailyReport } from '@/types';

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
    return (
        <Card className="py-3">
            <CardContent className="px-3">
                <div className="text-sm text-muted-foreground">{label}</div>
                <div className="text-lg font-semibold">{value}</div>
                {note && <div className="text-sm text-muted-foreground">{note}</div>}
            </CardContent>
        </Card>
    );
}

// Empat angka ringkasan laporan harian (padanan reports/_summary.blade.php).
export function ReportSummary({ report }: { report: DailyReport }) {
    return (
        <>
            <div className="mb-3 grid grid-cols-2 gap-2 md:grid-cols-4">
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

Buat `resources/js/components/outstanding-warning.tsx`:

```tsx
import { Link } from '@inertiajs/react';
import { PaymentBadge } from '@/components/payment-badge';
import { Alert } from '@/components/ui/alert';
import { rupiah } from '@/lib/format';
import type { Outstanding } from '@/types';

// Peringatan transaksi belum lunas dari semua tanggal (tugas 36, padanan reports/_outstanding.blade.php).
export function OutstandingWarning({ outstanding }: { outstanding: Outstanding }) {
    if (outstanding.count === 0) {
        return null;
    }

    return (
        <Alert variant="warning" className="mb-3" data-outstanding>
            <div className="font-semibold">{outstanding.count} transaksi belum lunas</div>
            <div className="text-sm">
                Total piutang semua tanggal: <strong>{rupiah(outstanding.total)}</strong>
            </div>
            <ul className="mt-2 text-sm">
                {outstanding.transactions.map((transaction) => (
                    <li key={transaction.id} className="flex items-start justify-between gap-2 border-t border-warning/40 py-1">
                        <Link href={`/transactions/${transaction.id}`}>
                            {transaction.date} · {transaction.number}
                            <span className="block text-muted-foreground">{transaction.customer_name ?? 'Pembeli umum'}</span>
                        </Link>
                        <span className="text-right whitespace-nowrap">
                            <PaymentBadge status={transaction.payment_status} label={transaction.payment_status_label} />
                            <span className="block font-semibold">Kurang {rupiah(transaction.remaining)}</span>
                        </span>
                    </li>
                ))}
            </ul>
            {outstanding.count > outstanding.transactions.length && (
                <div className="border-t border-warning/40 pt-1 text-sm">
                    Menampilkan {outstanding.transactions.length} terlama. Lihat semua:{' '}
                    <Link href="/transactions?status=confirmed&payment_status=unpaid" className="underline">
                        Belum bayar
                    </Link>
                    {' · '}
                    <Link href="/transactions?status=confirmed&payment_status=partial" className="underline">
                        Sebagian
                    </Link>
                </div>
            )}
        </Alert>
    );
}
```

Buat `resources/js/components/transaction-list.tsx`:

```tsx
import { Link } from '@inertiajs/react';
import { rupiah } from '@/lib/format';
import type { TransactionSummary } from '@/types';

// Daftar transaksi singkat: nomor, total, jam, pelanggan (beranda dan laporan harian, tugas 44).
export function TransactionList({ transactions }: { transactions: TransactionSummary[] }) {
    return (
        <div className="divide-y">
            {transactions.map((transaction) => (
                <Link key={transaction.id} href={`/transactions/${transaction.id}`} className="block py-2 hover:bg-accent">
                    <div className="flex justify-between">
                        <span className="font-semibold">{transaction.number}</span>
                        <span>{rupiah(transaction.total)}</span>
                    </div>
                    <small className="text-muted-foreground">
                        {transaction.time} · {transaction.customer_name ?? 'Pembeli umum'}
                    </small>
                </Link>
            ))}
        </div>
    );
}
```

### 5. Halaman

Buat `resources/js/pages/dashboard.tsx`:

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

// Beranda (tugas 01 dan 09, React sejak tugas 44).
export default function Dashboard({ report, outstanding, needsReviewCount }: Props) {
    return (
        <AppLayout>
            <Head title="Beranda" />
            <h1 className="mb-3 text-2xl font-semibold">Beranda</h1>

            <Button asChild size="lg" className="mb-3 w-full">
                <Link href="/transactions/create">+ Transaksi baru</Link>
            </Button>

            <h2 className="mb-2 text-sm text-muted-foreground">Hari ini, {report.date_label}</h2>

            <ReportSummary report={report} />

            <OutstandingWarning outstanding={outstanding} />

            {needsReviewCount > 0 && (
                <Alert variant="warning" className="mb-3">
                    {needsReviewCount} barang perlu dirapikan.{' '}
                    <Link href="/products?status=needs_review" className="underline">
                        Lihat
                    </Link>
                </Alert>
            )}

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
        </AppLayout>
    );
}
```

Buat `resources/js/pages/reports/daily.tsx`:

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

// Laporan harian (tugas 09, React sejak tugas 44).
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
            <h1 className="mb-3 text-2xl font-semibold">Laporan harian</h1>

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
            {errors.date && (
                <Alert variant="destructive" className="mb-3">
                    {errors.date}
                </Alert>
            )}

            <p className="mb-3 text-muted-foreground">{report.date_label}</p>

            <ReportSummary report={report} />

            <OutstandingWarning outstanding={outstanding} />

            {report.new_products_count > 0 && (
                <Alert variant="warning" className="mb-3">
                    {report.new_products_count} barang baru perlu dirapikan.{' '}
                    <Link href="/products?status=needs_review" className="underline">
                        Lihat
                    </Link>
                </Alert>
            )}

            {/* Barang terlaris dipisah per jenis penjualan (tugas 37). */}
            <div className="mb-3 grid gap-3 md:grid-cols-2">
                <TopProductsCard title="Barang terlaris eceran" rows={report.top_products_retail} />
                <TopProductsCard title="Barang terlaris grosir" rows={report.top_products_wholesale} />
            </div>

            <Card className="mb-3">
                <CardContent>
                    <h2 className="mb-2 font-semibold">Transaksi</h2>
                    {report.transactions.length === 0 ? (
                        <p className="text-muted-foreground">Belum ada transaksi pada tanggal ini.</p>
                    ) : (
                        <TransactionList transactions={report.transactions} />
                    )}
                </CardContent>
            </Card>
        </AppLayout>
    );
}
```

### 6. Hapus view Blade lama

Hapus empat file Blade yang disebut di bagian "Yang dihapus", lalu folder `resources/views/reports` yang sudah kosong. Jangan menghapus `resources/views/transactions/_payment_badge.blade.php`.

### 7. README proyek

Perbarui `README.md` di akar proyek: pada baris `Status`, ganti `Tugas 01 sampai 43` menjadi `Tugas 01 sampai 44`.

## Tes yang wajib ada

### Tes lama yang diubah

Di `tests/Feature/AppTitleTest.php`, ganti:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
```

dengan:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
```

Masih di file itu, ganti:

```php
            ->get('/')
            ->assertOk()
            ->assertSee('<a class="navbar-brand" href="'.url('/').'">Catatan Toko</a>', false)
            ->assertDontSee('pencatatan-toko');
```

dengan:

```php
            ->get('/')
            ->assertOk()
            // Beranda React (sejak tugas 44): navbar menampilkan prop bersama appName.
            ->assertInertia(fn (Assert $page) => $page->where('appName', 'Catatan Toko'))
            ->assertDontSee('pencatatan-toko');
```

Di `tests/Feature/CustomerNameTest.php`, ganti:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
```

dengan:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
```

Masih di file itu, ganti:

```php
        foreach (['/transactions', "/transactions/{$transaction->id}", '/', '/reports/daily'] as $url) {
            $this->get($url)->assertOk()->assertSee('BU SARI - JL. MAWAR 1');
        }
```

dengan:

```php
        foreach (['/transactions', "/transactions/{$transaction->id}"] as $url) {
            $this->get($url)->assertOk()->assertSee('BU SARI - JL. MAWAR 1');
        }

        // Beranda dan laporan harian adalah halaman React sejak tugas 44.
        foreach (['/', '/reports/daily'] as $url) {
            $this->get($url)->assertOk()->assertInertia(fn (Assert $page) => $page
                ->where('report.transactions.0.customer_name', 'BU SARI - JL. MAWAR 1'));
        }
```

Di `tests/Feature/DailyReportTest.php`, ganti:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
```

dengan:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
```

Masih di file itu, ganti:

```php
        $this->get('/reports/daily?date='.$this->yesterday->format('Y-m-d'))->assertOk()->assertSee('Rp366.000');
```

dengan:

```php
        $this->get('/reports/daily?date='.$this->yesterday->format('Y-m-d'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('reports/daily')
                ->where('report.revenue', 366000)
                ->where('report.date', $this->yesterday->format('Y-m-d'))
                ->where('report.date_label', $this->yesterday->format('d/m/Y'))
                ->where('isToday', false)
                ->has('report.transactions', 2));
```

Masih di file itu, ganti:

```php
        $this->get('/reports/daily')->assertOk();
    }
```

dengan:

```php
        $this->get('/reports/daily')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('report.date', today()->format('Y-m-d'))
                ->where('isToday', true)
                ->where('previousDate', today()->subDay()->format('Y-m-d')));
    }
```

Masih di file itu, ganti:

```php
        $this->get('/')->assertOk()->assertSee('Transaksi baru');
```

dengan:

```php
        $this->get('/')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('report.date', today()->format('Y-m-d'))
            ->where('needsReviewCount', 0));
```

Masih di file itu, ganti:

```php
        $this->get('/reports/daily?date=2020-01-01')->assertOk()->assertSee('Rp0');
```

dengan:

```php
        $this->get('/reports/daily?date=2020-01-01')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('report.revenue', 0)
            ->where('report.average', 0)
            ->has('report.transactions', 0));
```

Di `tests/Feature/FullFlowTest.php`, ganti:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
```

dengan:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
```

Masih di file itu, ganti:

```php
        $this->get('/reports/daily')->assertOk()->assertSee('Rp248.000');
```

dengan:

```php
        $this->get('/reports/daily')->assertOk()->assertInertia(fn (Assert $page) => $page->where('report.revenue', 248000));
```

Masih di file itu, ganti:

```php
        $this->get('/reports/daily')->assertOk()->assertSee('Rp0');
```

dengan:

```php
        $this->get('/reports/daily')->assertOk()->assertInertia(fn (Assert $page) => $page->where('report.revenue', 0));
```

Di `tests/Feature/OutstandingWarningTest.php`, ganti:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
```

dengan:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
```

Masih di file itu, ganti:

```php
        $this->get('/reports/daily')
            ->assertOk()
            ->assertSee('1 transaksi belum lunas')
            ->assertSee('Total piutang semua tanggal: <strong>Rp35.000</strong>', false)
            ->assertSee($old->number)
            ->assertSee('BU SARI')
            ->assertSee('Kurang Rp35.000')
            ->assertSee(route('transactions.show', $old));
```

dengan:

```php
        $this->get('/reports/daily')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('outstanding.count', 1)
                ->where('outstanding.total', 35000)
                ->where('outstanding.transactions.0.id', $old->id)
                ->where('outstanding.transactions.0.number', $old->number)
                ->where('outstanding.transactions.0.customer_name', 'BU SARI')
                ->where('outstanding.transactions.0.remaining', 35000)
                ->where('outstanding.transactions.0.payment_status', 'partial')
                ->where('outstanding.transactions.0.payment_status_label', 'Sebagian'));
```

Masih di file itu, ganti:

```php
        $this->get('/')->assertOk()->assertSee('1 transaksi belum lunas')->assertSee($old->number);
```

dengan:

```php
        $this->get('/')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('outstanding.count', 1)
            ->where('outstanding.transactions.0.number', $old->number));
```

Masih di file itu, ganti:

```php
        $this->get('/reports/daily')->assertOk()->assertDontSee('data-outstanding', false);
        $this->get('/')->assertOk()->assertDontSee('data-outstanding', false);
```

dengan:

```php
        $this->get('/reports/daily')->assertOk()->assertInertia(fn (Assert $page) => $page->where('outstanding.count', 0));
        $this->get('/')->assertOk()->assertInertia(fn (Assert $page) => $page->where('outstanding.count', 0));
```

Masih di file itu, ganti:

```php
        $this->get('/reports/daily')
            ->assertOk()
            ->assertSee('11 transaksi belum lunas')
            ->assertSee('Menampilkan 10 terlama.')
            ->assertSee(e(route('transactions.index', ['status' => 'confirmed', 'payment_status' => 'unpaid'])), false);
```

dengan:

```php
        // Tautan "Belum bayar" dan "Sebagian" ke daftar lengkap diperiksa di tes e2e.
        $this->get('/reports/daily')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('outstanding.count', 11)
                ->has('outstanding.transactions', 10));
```

Di `tests/Feature/SingleChannelTest.php`, ganti:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
```

dengan:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
```

Masih di file itu, ganti:

```php
        $this->get('/reports/daily')->assertOk()->assertDontSee('Per saluran');
```

dengan:

```php
        $this->get('/reports/daily')->assertOk()->assertInertia(fn (Assert $page) => $page->missing('report.by_channel'));
```

Di `tests/Feature/TopProductsBySaleTypeTest.php`, ganti:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
```

dengan:

```php
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
```

Masih di file itu, ganti:

```php
            ->assertOk()
            ->assertSeeInOrder(['Barang terlaris eceran', 'BERAS', '1 sak', 'GULA', '3,5 kg', 'Barang terlaris grosir', 'BERAS', '10 sak', 'Rp2.800.000', 'GULA', '50 kg']);
```

dengan:

```php
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('report.top_products_retail.0.name', 'BERAS')
                ->where('report.top_products_retail.0.quantity', 1)
                ->where('report.top_products_retail.1.name', 'GULA')
                ->where('report.top_products_retail.1.quantity', 3.5)
                ->where('report.top_products_wholesale.0.name', 'BERAS')
                ->where('report.top_products_wholesale.0.quantity', 10)
                ->where('report.top_products_wholesale.0.revenue', 2800000)
                ->where('report.top_products_wholesale.1.name', 'GULA')
                ->where('report.top_products_wholesale.1.quantity', 50));
```

Masih di file itu, ganti:

```php
            ->assertOk()
            ->assertSeeInOrder(['Barang terlaris eceran', 'GULA', 'Barang terlaris grosir', 'Belum ada penjualan.']);
```

dengan:

```php
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('report.top_products_retail', 1)
                ->where('report.top_products_retail.0.name', 'GULA')
                ->has('report.top_products_wholesale', 0));
```

Di `tests/e2e/setup-proyek.spec.js`, ganti:

```js
    test('beranda menampilkan judul dan gaya Bootstrap', async ({ page }) => {
```

dengan:

```js
    test('beranda menampilkan judul dan gaya Tailwind', async ({ page }) => {
```

Masih di file itu, ganti:

```js
        // Bootstrap termuat: .container mendapat lebar/padding dari Bootstrap, bg-light berwarna.
        const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
        expect(bodyBg).toBe('rgb(248, 249, 250)');

        const fontSize = await page.evaluate(() => getComputedStyle(document.querySelector('h1')).fontSize);
        expect(fontSize).not.toBe('32px'); // .h4 Bootstrap = 1.5rem (24px), bukan h1 bawaan browser
```

dengan:

```js
        // Sejak tugas 44 beranda adalah halaman React dengan Tailwind (text-2xl = 24px, bukan h1 bawaan 32px).
        await expect(page.locator('#app nav.navbar')).toBeVisible();
        const fontSize = await page.evaluate(() => getComputedStyle(document.querySelector('h1')).fontSize);
        expect(fontSize).toBe('24px');
```

Di `tests/e2e/terlaris-eceran-grosir.spec.js`, ganti:

```js
    const retailCard = page.locator('.card', { has: page.getByRole('heading', { name: 'Barang terlaris eceran' }) });
    const wholesaleCard = page.locator('.card', { has: page.getByRole('heading', { name: 'Barang terlaris grosir' }) });
```

dengan:

```js
    // Kartu shadcn/ui ditandai data-slot="card" (laporan React sejak tugas 44).
    const retailCard = page.locator('[data-slot="card"]', { has: page.getByRole('heading', { name: 'Barang terlaris eceran' }) });
    const wholesaleCard = page.locator('[data-slot="card"]', { has: page.getByRole('heading', { name: 'Barang terlaris grosir' }) });
```

### Tes baru

Buat `tests/Feature/PropsTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\User;
use App\Services\DailyReportService;
use App\Services\TransactionService;
use App\Support\Props;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Tugas 44: App\Support\Props dan halaman React beranda serta laporan harian.
class PropsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        // Waktu tetap siang hari, agar transaksi "pagi ini" tidak berada di masa depan saat tes dijalankan dini hari.
        $this->travelTo(today()->setTime(14, 0));
        $this->actingAs(User::factory()->create());
    }

    private function makeTransaction(array $extra = [])
    {
        $product = Product::factory()->create(['unit' => 'pcs']);
        ProductPrice::factory()->for($product)->create(['sell_price' => 10000, 'effective_from' => now()->subDay()]);

        return app(TransactionService::class)->create(array_merge([
            'transacted_at' => now()->setTime(9, 5)->format('Y-m-d H:i'),
            'payment_status' => 'partial',
            'paid_amount' => 4000,
            'customer' => null,
            'items' => [['product_id' => $product->id, 'quantity' => 2, 'unit_price' => 10000]],
        ], $extra));
    }

    public function test_transaction_summary_shape(): void
    {
        $customer = Customer::factory()->create(['name' => 'BU SARI', 'address' => 'JL. MAWAR']);
        $transaction = $this->makeTransaction(['customer' => ['id' => $customer->id]]);

        $this->assertSame([
            'id' => $transaction->id,
            'number' => $transaction->number,
            'total' => 20000,
            'remaining' => 16000,
            'date' => now()->format('d/m/Y'),
            'time' => '09:05',
            'customer_name' => 'BU SARI - JL. MAWAR',
            'payment_status' => 'partial',
            'payment_status_label' => 'Sebagian',
        ], Props::transactionSummary($transaction->fresh('customer')));
    }

    public function test_general_buyer_has_null_customer_name(): void
    {
        $transaction = $this->makeTransaction();

        $this->assertNull(Props::transactionSummary($transaction)['customer_name']);
    }

    public function test_daily_report_props_have_no_models(): void
    {
        $this->makeTransaction();

        $props = Props::dailyReport(app(DailyReportService::class)->forDate(today()));

        $this->assertSame(today()->format('Y-m-d'), $props['date']);
        $this->assertSame(20000, $props['revenue']);
        $this->assertIsArray($props['transactions']);
        $this->assertIsArray($props['transactions'][0]);
        $this->assertArrayNotHasKey('top_products', $props);
    }

    public function test_dashboard_and_report_render_react_pages(): void
    {
        $transaction = $this->makeTransaction();

        $this->get('/')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('report.transactions.0.number', $transaction->number)
            ->where('outstanding.count', 1)
            ->where('outstanding.total', 16000));

        $this->get('/reports/daily')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('reports/daily')
            ->where('nextDate', today()->addDay()->format('Y-m-d'))
            ->where('report.unpaid_total', 16000)
            ->where('report.unpaid_count', 1));
    }

    public function test_old_blade_views_are_removed(): void
    {
        $this->assertFileDoesNotExist(resource_path('views/dashboard.blade.php'));
        $this->assertFileDoesNotExist(resource_path('views/reports/daily.blade.php'));
    }
}
```

Buat `tests/e2e/beranda-laporan-react.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

// Tugas 44: beranda dan laporan harian adalah halaman React; menu tetap membuka halaman Blade.
test('beranda React: tombol, menu, dan pindah ke halaman Blade', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto('/');
    await expect(page).toHaveTitle('Beranda - Catatan Toko');
    await expect(page.locator('.navbar-brand')).toHaveText('Catatan Toko');
    await expect(page.getByRole('link', { name: '+ Transaksi baru' })).toHaveAttribute('href', '/transactions/create');

    // Menu Barang (masih Blade di tugas 44) terbuka dengan muat ulang penuh, tanpa galat.
    await page.getByRole('button', { name: 'Buka menu' }).click();
    await page.getByRole('link', { name: 'Barang', exact: true }).click();
    await page.waitForURL(/\/products$/);
    await expect(page.getByRole('heading', { name: 'Barang', level: 1 })).toBeVisible();
    await expect(page).toHaveTitle('Barang - Catatan Toko');

    // Dari halaman Blade kembali ke laporan React.
    await page.goto('/reports/daily');
    await expect(page).toHaveTitle('Laporan harian - Catatan Toko');
    expect(errors).toEqual([]);
});

test('laporan React: pilih tanggal lewat kolom tanggal', async ({ page }) => {
    await page.goto('/reports/daily');
    await page.getByLabel('Tanggal').fill('2020-01-01');
    await page.getByRole('button', { name: 'Lihat' }).click();

    await expect(page).toHaveURL(/date=2020-01-01/);
    await expect(page.getByText('01/01/2020')).toBeVisible();
    await expect(page.getByText('Belum ada transaksi pada tanggal ini.')).toBeVisible();
    await expect(page.getByText('Rp0').first()).toBeVisible();
});
```

## Kriteria selesai

- [ ] `npm run typecheck` berhasil.
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua: 396 tes (bertambah 5).
- [ ] `npm run test:e2e` lulus semua: 57 tes (bertambah 2).
- [ ] Di lebar 375px, beranda dan laporan harian tidak bisa digeser ke samping, dan tombol "Buka menu" membuka serta menutup menu.
- [ ] Menu Barang, Pelanggan, dan Transaksi dari beranda membuka halaman Blade tanpa galat.
- [ ] Empat file Blade di bagian "Yang dihapus" sudah tidak ada.
- [ ] `README.md` proyek sudah diperbarui.

Pada laporan selesai, tambahkan baris `Hasil npm run typecheck` dan `Hasil npm run test:e2e` di bawah `Hasil npm run build`.

## Jangan lakukan

- Jangan mengirim model Eloquent langsung ke `Inertia::render()`. Selalu lewat `Props`.
- Jangan memformat tanggal di React. Tanggal sudah berupa teks dari `Props`.
- Jangan mengubah `DailyReportService`.
- Jangan mengubah `layouts/app.blade.php` (masih dipakai halaman Blade).
- Jangan menghapus atau melemahkan tes selain perubahan yang disebut di atas.
