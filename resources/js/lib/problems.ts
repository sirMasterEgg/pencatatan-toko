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

    await db.transaction(
        'rw',
        [db.problems, db.transactions, db.products, db.productPrices, db.customers, db.customerPrices, db.outbox],
        async () => {
            if (uuid && (await db.outbox.where('entity_uuid').equals(uuid).count()) === 0) {
                if (summary.entity === 'transaction') {
                    await db.transactions.delete(uuid);
                    // Barang baru dari nota itu tetap ada di HP (sama seperti draf yang dihapus), jadi harganya juga (tugas 69).
                    const unsent = new Set(await db.products.filter((row) => row.id === null).primaryKeys());
                    await db.productPrices
                        .where('key')
                        .startsWith(`l:tx:${uuid}:`)
                        .filter((row) => !unsent.has(row.product_uuid))
                        .delete();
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
        },
    );
}
