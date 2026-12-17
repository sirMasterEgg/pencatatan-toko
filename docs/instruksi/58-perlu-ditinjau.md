# Tugas 58: Daftar "Perlu Ditinjau" untuk Konflik dan Penolakan

Baca dulu: `00-aturan-umum.md`, lalu `00b-aturan-react-offline.md`
Prasyarat: tugas 01 sampai 57 selesai.

## Tujuan

Sejak tugas 53, operasi yang kalah konflik (`conflict`) atau ditolak server (`rejected`) dipindah ke tabel lokal `problems`. Tugas ini menampilkannya kepada pemilik dan memberi tindakan, sesuai keputusan "yang pertama sinkron menang, tidak ada data yang hilang diam-diam".

| Bagian | Isi |
|---|---|
| Peringatan | Di setiap halaman setelah login: "N perubahan dari HP ini perlu ditinjau. Tinjau" (tautan ke `/offline?view=problems`) |
| Daftar | Menu "Perlu ditinjau" di mode offline. Setiap kartu: jenis perubahan ("Ubah transaksi", "Barang baru", ...), status ("Bentrok dengan perubahan lain" atau "Ditolak server"), pesan dari server, galat per kolom, dan waktu dicatat |
| Lihat data | Membuka data yang bersangkutan di mode offline. Untuk konflik, data di HP sudah mengikuti server; pemilik memutuskan sendiri apakah perlu mengulang perubahannya |
| Perbaiki | Untuk data yang **dibuat** di HP lalu ditolak (transaksi, barang, pelanggan baru): membuka form-nya. Menyimpan lagi membuat operasi pembuatan baru |
| Buang dari HP | Untuk data yang dibuat di HP lalu ditolak: menghapus data itu dari HP (setelah `window.confirm`) |
| Tutup | Menghapus catatan masalah saja. Data di HP tidak berubah |

Dua aturan kecil ditambahkan agar "Perbaiki" bekerja:

1. Transaksi di HP yang belum pernah diterima server (`id` masih `null`) dibuka sebagai transaksi baru (`editing: false`), bukan ubah transaksi.
2. Jika `*.create` untuk uuid yang sama masih menunggu di outbox, operasi baru menggantikan isiannya (server tidak pernah menerima dua pembuatan dengan uuid yang sama).

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 53, `enqueue()` | Menggabungkan ubah ke buat, ubah ke ubah | Ditambah: buat ke buat (aturan 2 di atas) |
| 55, `formFromTransaction` | Selalu `editing: true` | `editing` hanya jika transaksi sudah punya `id` dari server |
| 44, `AppLayout` | Pesan flash | Ditambah `ProblemsAlert` di bawah pesan flash |

Tidak ada tes lama yang diubah.

## Yang dibuat

- `resources/js/lib/problems.ts`
- `resources/js/components/offline/problems.tsx`
- `resources/js/components/problems-alert.tsx`
- `tests/js/problems.test.ts`
- `tests/e2e/perlu-ditinjau.spec.js`

## Yang diubah

- `resources/js/lib/sync.ts`
- `resources/js/lib/transaction-load.ts`
- `resources/js/components/offline/offline-nav.ts`
- `resources/js/layouts/app-layout.tsx`
- `resources/js/pages/offline.tsx`
- `README.md` di akar proyek

## Langkah

### 1. Logika

Di `resources/js/lib/sync.ts`, fungsi `enqueue`, ganti:

```ts
        const sameUpdate = pending.find((op) => op.type === type && type.endsWith('.update'));
```

dengan:

```ts
        // Data yang dibuat ulang sebelum pembuatannya terkirim (misalnya transaksi ditolak lalu diperbaiki, tugas 58):
        // isian operasi pembuatan yang lama diganti, agar server tidak menerima dua pembuatan dengan uuid yang sama.
        const sameCreate = pending.find((op) => op.type === type && type.endsWith('.create'));

        if (sameCreate) {
            await db.outbox.update(sameCreate.seq!, { payload });

            return;
        }

        const sameUpdate = pending.find((op) => op.type === type && type.endsWith('.update'));
```

Di `resources/js/lib/transaction-load.ts`, ganti:

```ts
        uuid: transaction.uuid,
        editing: true,
```

dengan:

```ts
        uuid: transaction.uuid,
        // Transaksi yang belum pernah diterima server (ditolak, tugas 58) disimpan lagi sebagai transaksi baru.
        editing: transaction.id !== null,
```

Buat `resources/js/lib/problems.ts`:

```ts
// Daftar "Perlu ditinjau" (tugas 58): perubahan dari perangkat ini yang ditolak server ("rejected")
// atau kalah konflik dengan perangkat lain ("conflict"). Dicatat oleh applyPushResults (tugas 53).
import type { LocalDatabase } from '@/lib/db';
import type { OperationType, SyncProblem } from '@/types/local';

export const OPERATION_LABELS: Record<OperationType, string> = {
    'transaction.create': 'Transaksi baru',
    'transaction.update': 'Ubah transaksi',
    'transaction.delete_draft': 'Hapus draf',
    'product.create': 'Barang baru',
    'product.update': 'Ubah barang',
    'product.add_price': 'Harga barang',
    'customer.create': 'Pelanggan baru',
    'customer.update': 'Ubah pelanggan',
    'customer_price.set': 'Harga khusus pelanggan',
    'customer_price.stop': 'Hentikan harga khusus',
};

export type ProblemSummary = {
    id: number;
    title: string;
    status: string;
    message: string;
    details: string[];
    /** uuid data yang bisa dibuka atau dibuang. */
    entityUuid: string | null;
    entity: 'transaction' | 'product' | 'customer' | null;
    /** Data yang dibuat di perangkat tetapi ditolak server: masih ada di HP dan bisa dibuang atau diperbaiki. */
    rejectedCreate: boolean;
};

function entityOf(type: OperationType): ProblemSummary['entity'] {
    if (type.startsWith('transaction.')) return 'transaction';
    if (type.startsWith('product.')) return 'product';
    if (type.startsWith('customer.')) return 'customer';
    if (type.startsWith('customer_price.')) return 'customer';

    return null;
}

export function describeProblem(problem: SyncProblem): ProblemSummary {
    const payload = problem.payload as Record<string, unknown>;
    const uuid = (payload.uuid ?? payload.customer_uuid ?? payload.product_uuid ?? null) as string | null;
    const details = Object.values(problem.errors ?? {}).flat();

    return {
        id: problem.id!,
        title: OPERATION_LABELS[problem.type],
        status: problem.status === 'conflict' ? 'Bentrok dengan perubahan lain' : 'Ditolak server',
        message: problem.message,
        details: details.filter((detail) => detail !== problem.message),
        entityUuid: uuid,
        entity: entityOf(problem.type),
        rejectedCreate: problem.status === 'rejected' && problem.type.endsWith('.create'),
    };
}

/** Tutup: pemilik sudah melihatnya. Data di HP tidak diubah. */
export async function dismissProblem(db: LocalDatabase, id: number): Promise<void> {
    await db.problems.delete(id);
}

/** Buang data yang dibuat di HP tetapi ditolak server, lalu tutup masalahnya. */
export async function discardRejected(db: LocalDatabase, summary: ProblemSummary): Promise<void> {
    const uuid = summary.entityUuid;

    await db.transaction('rw', [db.problems, db.transactions, db.products, db.productPrices, db.customers, db.customerPrices, db.outbox], async () => {
        if (uuid && (await db.outbox.where('entity_uuid').equals(uuid).count()) === 0) {
            if (summary.entity === 'transaction') {
                await db.transactions.delete(uuid);
                await db.productPrices.where('key').startsWith(`l:tx:${uuid}:`).delete();
                await db.customerPrices.where('key').startsWith(`l:tx:${uuid}:`).delete();
            } else if (summary.entity === 'product') {
                await db.products.delete(uuid);
                await db.productPrices.where('product_uuid').equals(uuid).delete();
            } else if (summary.entity === 'customer') {
                await db.customers.delete(uuid);
                await db.customerPrices.where('customer_uuid').equals(uuid).delete();
            }
        }

        await db.problems.delete(summary.id);
    });
}
```

### 2. Tampilan

Buat `resources/js/components/offline/problems.tsx`:

```tsx
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useLiveQuery } from '@/hooks/use-live-query';
import { db } from '@/lib/db';
import { describeProblem, discardRejected, dismissProblem, type ProblemSummary } from '@/lib/problems';
import { localDateLabel } from './local-transactions';
import type { OfflineNav } from './offline-nav';

/** Buka data yang bermasalah di mode offline. */
function openTarget(summary: ProblemSummary, nav: OfflineNav): void {
    if (!summary.entityUuid) {
        return;
    }

    if (summary.entity === 'transaction') {
        nav.go(summary.rejectedCreate ? { name: 'transaction-edit', uuid: summary.entityUuid } : { name: 'transaction', uuid: summary.entityUuid });
    } else if (summary.entity === 'product') {
        nav.go(summary.rejectedCreate ? { name: 'product-form', uuid: summary.entityUuid } : { name: 'product', uuid: summary.entityUuid });
    } else if (summary.entity === 'customer') {
        nav.go(summary.rejectedCreate ? { name: 'customer-form', uuid: summary.entityUuid } : { name: 'customer', uuid: summary.entityUuid });
    }
}

/**
 * Perlu ditinjau (tugas 58): perubahan dari HP ini yang ditolak server atau kalah konflik.
 * Konflik: data server sudah menggantikan data di HP; pemilik memutuskan apakah perlu mengulang perubahannya.
 * Ditolak: data buatan HP masih ada di HP; pemilik memperbaikinya lalu menyimpan lagi, atau membuangnya.
 */
export function ProblemList({ nav }: { nav: OfflineNav }) {
    const problems = useLiveQuery(() => db.problems.reverse().toArray(), [], []);

    return (
        <>
            <h2 className="mb-2 text-xl font-semibold">Perlu ditinjau</h2>
            <p className="mb-3 text-sm text-muted-foreground">
                Perubahan dari HP ini yang ditolak server atau sudah diubah dari perangkat lain lebih dulu. Data di server tidak ikut berubah.
            </p>
            {problems.length === 0 ? (
                <p className="text-muted-foreground">Tidak ada yang perlu ditinjau.</p>
            ) : (
                <div className="grid gap-3">
                    {problems.map((problem) => {
                        const summary = describeProblem(problem);

                        return (
                            <Card key={summary.id} data-problem>
                                <CardContent className="grid gap-2">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="font-semibold">{summary.title}</span>
                                        <Badge variant={problem.status === 'conflict' ? 'warning' : 'destructive'}>{summary.status}</Badge>
                                    </div>
                                    <p>{summary.message}</p>
                                    {summary.details.length > 0 && (
                                        <ul className="list-disc pl-5 text-sm text-muted-foreground">
                                            {summary.details.map((detail) => (
                                                <li key={detail}>{detail}</li>
                                            ))}
                                        </ul>
                                    )}
                                    <p className="text-xs text-muted-foreground">Dicatat {localDateLabel(problem.created_at)}</p>
                                    <div className="flex flex-wrap gap-2">
                                        {summary.entityUuid && summary.entity && (
                                            <Button type="button" size="sm" variant="outline" onClick={() => openTarget(summary, nav)}>
                                                {summary.rejectedCreate ? 'Perbaiki' : 'Lihat data'}
                                            </Button>
                                        )}
                                        {summary.rejectedCreate && (
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                className="text-destructive"
                                                onClick={() => {
                                                    if (window.confirm('Buang data ini dari HP? Data ini belum pernah tersimpan di server.')) {
                                                        void discardRejected(db, summary);
                                                    }
                                                }}
                                            >
                                                Buang dari HP
                                            </Button>
                                        )}
                                        <Button type="button" size="sm" variant="ghost" onClick={() => void dismissProblem(db, summary.id)}>
                                            Tutup
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}
        </>
    );
}
```

Buat `resources/js/components/problems-alert.tsx`:

```tsx
import { Alert } from '@/components/ui/alert';
import { useLiveQuery } from '@/hooks/use-live-query';
import { db } from '@/lib/db';

// Peringatan di setiap halaman (tugas 58) jika ada perubahan dari HP ini yang perlu ditinjau.
export function ProblemsAlert() {
    const count = useLiveQuery(() => db.problems.count(), [], 0);

    if (count === 0) {
        return null;
    }

    return (
        <Alert variant="warning" className="mb-3" data-problems-alert>
            {count} perubahan dari HP ini perlu ditinjau.{' '}
            <a href="/offline?view=problems" className="font-semibold underline">
                Tinjau
            </a>
        </Alert>
    );
}
```

Di `resources/js/components/offline/offline-nav.ts`, tambahkan pilihan terakhir pada tipe `OfflineView`, sehingga seluruh file menjadi:

```ts
// Navigasi di dalam mode offline (tugas 57). Tidak mengubah alamat browser: halaman /offline
// adalah satu halaman yang tampil dari cache service worker saat tidak ada internet.
export type OfflineView =
    | { name: 'home' }
    | { name: 'transaction-new' }
    | { name: 'bulk' }
    | { name: 'transactions' }
    | { name: 'transaction'; uuid: string }
    | { name: 'transaction-edit'; uuid: string }
    | { name: 'products' }
    | { name: 'product'; uuid: string }
    | { name: 'product-form'; uuid: string | null }
    | { name: 'customers' }
    | { name: 'customer'; uuid: string }
    | { name: 'customer-form'; uuid: string | null }
    | { name: 'problems' };

export type OfflineNav = {
    go(view: OfflineView): void;
    back(): void;
};
```

Di `resources/js/layouts/app-layout.tsx`, tambahkan import:

```tsx
import { ProblemsAlert } from '@/components/problems-alert';
```

lalu tambahkan `<ProblemsAlert />` tepat di bawah `<FlashMessages />`.

Ganti seluruh isi `resources/js/pages/offline.tsx` dengan isi berikut. Yang berubah dari tugas 57: import `ProblemList`; tumpukan awal membaca `?view=problems`; jumlah masalah di `counts`; `case 'problems'`; dan menu "Perlu ditinjau":

```tsx
import { Head } from '@inertiajs/react';
import { ArrowLeft, WifiOff } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { BulkTransactionsForm } from '@/components/bulk-transactions-form';
import { LocalCustomerDetail, LocalCustomerForm, LocalCustomerList, LocalProductDetail, LocalProductForm, LocalProductList } from '@/components/offline/local-catalog';
import { LocalTransactionDetail, LocalTransactionEdit, LocalTransactionList } from '@/components/offline/local-transactions';
import type { OfflineNav, OfflineView } from '@/components/offline/offline-nav';
import { ProblemList } from '@/components/offline/problems';
import { SyncStatus } from '@/components/sync-status';
import { TransactionForm } from '@/components/transaction-form';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useLiveQuery } from '@/hooks/use-live-query';
import { useOnline } from '@/hooks/use-online';
import { db } from '@/lib/db';
import { settings as loadSettings, type Settings } from '@/lib/local-queries';
import { syncEngine } from '@/lib/sync-engine';

function MenuButton({ onClick, children, note }: { onClick: () => void; children: ReactNode; note?: string }) {
    return (
        <Button type="button" variant="outline" className="h-auto w-full justify-between py-3" onClick={onClick}>
            <span>{children}</span>
            {note && <span className="text-sm text-muted-foreground">{note}</span>}
        </Button>
    );
}

/**
 * Mode offline (tugas 52, diperluas tugas 57). Tampil dari cache service worker saat halaman yang dibuka butuh internet,
 * atau dibuka langsung di /offline. Semua isinya dibaca dan ditulis ke database lokal, lalu terkirim saat sinkron.
 * Sengaja tidak memakai AppLayout: menu di navbar butuh server.
 */
export default function Offline({ appName }: { appName: string }) {
    const online = useOnline();
    // /offline?view=problems membuka langsung daftar "Perlu ditinjau" (tugas 58).
    const [stack, setStack] = useState<OfflineView[]>(() =>
        new URLSearchParams(window.location.search).get('view') === 'problems' ? [{ name: 'home' }, { name: 'problems' }] : [{ name: 'home' }],
    );
    const [config, setConfig] = useState<Settings>({ units: [], decimal_units: [] });
    const counts = useLiveQuery(
        async () => ({
            transactions: await db.transactions.count(),
            products: await db.products.count(),
            customers: await db.customers.count(),
            problems: await db.problems.count(),
        }),
        [],
        { transactions: 0, products: 0, customers: 0, problems: 0 },
    );
    const view = stack[stack.length - 1];

    const nav: OfflineNav = {
        go: (next) => {
            setStack((current) => (next.name === 'home' ? [next] : [...current, next]));
            window.scrollTo({ top: 0 });
        },
        back: () => setStack((current) => (current.length > 1 ? current.slice(0, -1) : current)),
    };

    useEffect(() => {
        syncEngine.start();
        void loadSettings(db).then(setConfig);
    }, []);

    let content: ReactNode;
    switch (view.name) {
        case 'transaction-new':
            content = (
                <>
                    <h2 className="mb-3 text-xl font-semibold">Transaksi baru</h2>
                    <TransactionForm />
                </>
            );
            break;
        case 'bulk':
            content = (
                <>
                    <h2 className="mb-3 text-xl font-semibold">Input transaksi terlewat</h2>
                    <BulkTransactionsForm legacyDraft={null} />
                </>
            );
            break;
        case 'transactions':
            content = <LocalTransactionList nav={nav} />;
            break;
        case 'transaction':
            content = <LocalTransactionDetail uuid={view.uuid} nav={nav} />;
            break;
        case 'transaction-edit':
            content = <LocalTransactionEdit uuid={view.uuid} />;
            break;
        case 'products':
            content = <LocalProductList nav={nav} />;
            break;
        case 'product':
            content = <LocalProductDetail uuid={view.uuid} nav={nav} />;
            break;
        case 'product-form':
            content = <LocalProductForm uuid={view.uuid} settings={config} nav={nav} />;
            break;
        case 'customers':
            content = <LocalCustomerList nav={nav} />;
            break;
        case 'customer':
            content = <LocalCustomerDetail uuid={view.uuid} nav={nav} />;
            break;
        case 'customer-form':
            content = <LocalCustomerForm uuid={view.uuid} nav={nav} />;
            break;
        case 'problems':
            content = <ProblemList nav={nav} />;
            break;
        default:
            content = (
                <>
                    <Card className="mb-3">
                        <CardContent className="grid gap-3">
                            <div className="flex items-center gap-2">
                                <WifiOff className="size-5" />
                                <h1 className="text-xl font-semibold">{online ? 'Koneksi kembali' : 'Sedang offline'}</h1>
                            </div>
                            <p className="text-muted-foreground">
                                {online
                                    ? 'Internet sudah tersambung lagi. Buka beranda untuk melanjutkan.'
                                    : 'Halaman ini butuh internet. Data yang sudah dicatat tetap aman. Menu di bawah bisa dipakai tanpa internet dan dikirim saat online.'}
                            </p>
                            <Button type="button" onClick={() => window.location.assign('/')}>
                                Buka beranda
                            </Button>
                        </CardContent>
                    </Card>
                    <div className="grid gap-2">
                        <MenuButton onClick={() => nav.go({ name: 'transaction-new' })}>Transaksi baru</MenuButton>
                        <MenuButton onClick={() => nav.go({ name: 'bulk' })}>Input transaksi terlewat</MenuButton>
                        <MenuButton onClick={() => nav.go({ name: 'transactions' })} note={`${counts.transactions}`}>
                            Transaksi di HP
                        </MenuButton>
                        <MenuButton onClick={() => nav.go({ name: 'products' })} note={`${counts.products}`}>
                            Barang
                        </MenuButton>
                        <MenuButton onClick={() => nav.go({ name: 'customers' })} note={`${counts.customers}`}>
                            Pelanggan
                        </MenuButton>
                        <MenuButton onClick={() => nav.go({ name: 'problems' })} note={`${counts.problems}`}>
                            Perlu ditinjau
                        </MenuButton>
                    </div>
                </>
            );
    }

    return (
        <>
            <Head title="Offline" />
            <nav className="bg-primary text-primary-foreground">
                <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-3 py-2">
                    <span className="text-lg font-semibold">{appName}</span>
                    <SyncStatus />
                </div>
            </nav>
            <main className="mx-auto w-full max-w-5xl px-3 py-3">
                {view.name !== 'home' && (
                    <div className="mb-3 flex gap-2">
                        <Button type="button" variant="ghost" size="sm" onClick={nav.back}>
                            <ArrowLeft /> Kembali
                        </Button>
                        <Button type="button" variant="ghost" size="sm" onClick={() => nav.go({ name: 'home' })}>
                            Menu offline
                        </Button>
                    </div>
                )}
                {content}
            </main>
        </>
    );
}
```

### 3. README proyek

Perbarui `README.md` di akar proyek: pada baris `Status`, ganti `Tugas 01 sampai 57` menjadi `Tugas 01 sampai 58`.

## Tes yang wajib ada

Buat `tests/js/problems.test.ts` dengan isi persis ini:

```ts
import { beforeEach, describe, expect, it } from 'vitest';
import { LocalDatabase } from '@/lib/db';
import { describeProblem, discardRejected, dismissProblem } from '@/lib/problems';
import { enqueue } from '@/lib/sync';
import { formFromTransaction } from '@/lib/transaction-load';
import type { LocalTransaction, SyncProblem } from '@/types/local';

// Tugas 58: daftar "Perlu ditinjau".

let db: LocalDatabase;
let counter = 0;

beforeEach(async () => {
    db = new LocalDatabase(`tes-tinjau-${++counter}`);
    await db.open();
});

const problem = (extra: Partial<SyncProblem>): SyncProblem => ({
    op_id: 'op', type: 'transaction.update', status: 'conflict', message: 'Transaksi ini sudah diubah dari perangkat lain.',
    payload: { uuid: 't1' }, created_at: '2026-12-17T10:00:00Z', ...extra,
});

const transaction = (extra: Partial<LocalTransaction> = {}): LocalTransaction => ({
    uuid: 't1', id: null, number: null, transacted_at: '2026-12-17T10:00:00Z', customer_uuid: null, sale_type: 'retail', status: 'confirmed',
    payment_status: 'paid', total: 0, paid_amount: 0, note: null, input_source: 'form', archived: false, version: 1, items: [], ...extra,
});

describe('ringkasan masalah', () => {
    it('konflik dan penolakan diberi judul dan status yang mudah dibaca', () => {
        const conflict = describeProblem({ ...problem({}), id: 1 });
        expect(conflict).toMatchObject({ title: 'Ubah transaksi', status: 'Bentrok dengan perubahan lain', entity: 'transaction', entityUuid: 't1', rejectedCreate: false });

        const rejected = describeProblem({
            ...problem({ type: 'product.create', status: 'rejected', message: 'Kolom nama wajib diisi.', payload: { uuid: 'p1' }, errors: { name: ['Kolom nama wajib diisi.'], unit: ['Kolom satuan wajib diisi.'] } }),
            id: 2,
        });
        expect(rejected).toMatchObject({ title: 'Barang baru', status: 'Ditolak server', entity: 'product', entityUuid: 'p1', rejectedCreate: true, details: ['Kolom satuan wajib diisi.'] });

        const price = describeProblem({ ...problem({ type: 'customer_price.set', status: 'rejected', payload: { customer_uuid: 'c1', product_uuid: 'p1' } }), id: 3 });
        expect(price).toMatchObject({ entity: 'customer', entityUuid: 'c1', rejectedCreate: false });
    });
});

describe('tindakan', () => {
    it('tutup hanya menghapus catatan masalah', async () => {
        await db.transactions.put(transaction());
        const id = (await db.problems.add(problem({}))) as number;

        await dismissProblem(db, id);

        expect(await db.problems.count()).toBe(0);
        expect(await db.transactions.count()).toBe(1);
    });

    it('buang dari HP menghapus data yang ditolak beserta harga lokalnya', async () => {
        await db.products.put({ uuid: 'p1', id: null, name: 'X', unit: 'pcs', code: null, status: 'active', tags: [], version: 1, created_at: null });
        await db.productPrices.put({ key: 'l:p:p1', id: null, product_uuid: 'p1', sell_price: 1, cost_price: null, effective_from: 'x', note: null });
        const id = (await db.problems.add(problem({ type: 'product.create', status: 'rejected', payload: { uuid: 'p1' } }))) as number;

        await discardRejected(db, describeProblem({ ...(await db.problems.get(id))!, id }));

        expect(await db.products.count()).toBe(0);
        expect(await db.productPrices.count()).toBe(0);
        expect(await db.problems.count()).toBe(0);
    });

    it('transaksi yang belum pernah diterima server dibuka ulang sebagai transaksi baru', async () => {
        const fresh = await formFromTransaction(db, transaction({ id: null }));
        expect(fresh.editing).toBe(false);

        const synced = await formFromTransaction(db, transaction({ id: 4, number: 'TRX-1' }));
        expect(synced.editing).toBe(true);
    });

    it('pembuatan ulang data yang sama mengganti operasi pembuatan yang belum terkirim', async () => {
        await enqueue(db, 'transaction.create', 't1', { uuid: 't1', note: 'lama' });
        await enqueue(db, 'transaction.create', 't1', { uuid: 't1', note: 'baru' });

        const ops = await db.outbox.toArray();
        expect(ops).toHaveLength(1);
        expect(ops[0].payload).toEqual({ uuid: 't1', note: 'baru' });
    });
});
```

Buat `tests/e2e/perlu-ditinjau.spec.js` dengan isi persis ini:

```js
import { test, expect } from '@playwright/test';

// Tugas 58: perubahan offline yang kalah konflik masuk daftar "Perlu ditinjau".
test('ubah transaksi offline yang sudah dibayar dari perangkat lain menjadi konflik', async ({ page, context, browser }) => {
    const name = `Konflik ${Date.now()}`;

    // Transaksi belum bayar dibuat online.
    await page.goto('/transactions/create');
    await page.getByLabel('Status bayar').selectOption('unpaid');
    await page.getByPlaceholder('Ketik nama barang').fill(name);
    await page.getByRole('button', { name: `+ Tambah "${name}" sebagai barang baru` }).click();
    await page.getByLabel('Harga jual').fill('5000');
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
    const url = new URL(page.url()).pathname;
    const number = (await page.getByRole('heading', { level: 1 }).textContent()).trim();
    await page.evaluate(async () => {
        await navigator.serviceWorker.ready;
        if (!navigator.serviceWorker.controller) {
            await new Promise((resolve) => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }));
        }
    });
    await expect(page.locator('[data-sync-status="idle"]')).toBeVisible();

    // HP ini offline dan mengubah jumlahnya.
    await context.setOffline(true);
    await page.getByRole('link', { name: 'Buka mode offline' }).click();
    await page.getByRole('button', { name: /^Transaksi di HP/ }).click();
    await page.locator('[data-local-transaction]').filter({ hasText: number }).click();
    await page.getByRole('button', { name: 'Ubah transaksi' }).click();
    await page.getByLabel('Jumlah').fill('3');
    await page.getByRole('button', { name: 'Simpan perubahan' }).click();
    await expect(page.getByText('Tersimpan di HP. Nomor transaksi dibuat saat terhubung ke internet.')).toBeVisible();

    // Sementara itu, perangkat lain menandai transaksi itu lunas.
    const other = await browser.newContext({ storageState: 'tests/e2e/.auth/owner.json' });
    const otherPage = await other.newPage();
    await otherPage.goto(url);
    await otherPage.getByLabel('Status bayar', { exact: true }).selectOption('paid');
    await otherPage.getByRole('button', { name: 'Simpan status bayar' }).click();
    await expect(otherPage.getByText('Status bayar diperbarui.')).toBeVisible();
    await other.close();

    // HP ini online lagi: versinya sudah ketinggalan, jadi perubahannya kalah konflik.
    await context.setOffline(false);
    await page.locator('[data-sync-status]').click();
    await expect(page.locator('[data-sync-status="idle"]')).toBeVisible();

    await page.goto('/');
    await expect(page.locator('[data-problems-alert]')).toContainText('1 perubahan dari HP ini perlu ditinjau.');
    await page.getByRole('link', { name: 'Tinjau' }).click();
    await expect(page.getByRole('heading', { name: 'Perlu ditinjau' })).toBeVisible();
    const card = page.locator('[data-problem]');
    await expect(card).toContainText('Ubah transaksi');
    await expect(card).toContainText('Bentrok dengan perubahan lain');
    await expect(card).toContainText('Transaksi ini sudah diubah dari perangkat lain.');

    // Data di HP sudah mengikuti server: jumlah tetap 1 dan lunas.
    await card.getByRole('button', { name: 'Lihat data' }).click();
    await expect(page.getByText('Lunas')).toBeVisible();
    await expect(page.getByText('Rp5.000').first()).toBeVisible();

    await page.getByRole('button', { name: 'Kembali' }).click();
    await page.locator('[data-problem]').getByRole('button', { name: 'Tutup' }).click();
    await expect(page.getByText('Tidak ada yang perlu ditinjau.')).toBeVisible();

    // Server tidak berubah.
    await page.goto(url);
    await expect(page.getByText('Rp5.000').first()).toBeVisible();
});
```

## Kriteria selesai

- [ ] `npm run typecheck` berhasil.
- [ ] `npm run test:unit` lulus: 73 tes (bertambah 5).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua: 349 tes.
- [ ] `npm run test:e2e` lulus semua: 69 tes (bertambah 1).
- [ ] `README.md` proyek sudah diperbarui.

## Jangan lakukan

- Jangan mengirim ulang operasi yang kalah konflik secara otomatis. Pemilik yang memutuskan.
- Jangan mengubah data server dari daftar ini. Semua tindakan hanya mengubah data di HP.
- Jangan menghapus atau melemahkan tes.
