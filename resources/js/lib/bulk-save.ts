// Harga acuan, draf, dan simpan untuk input transaksi terlewat (tugas 56).
import type { LocalDatabase } from '@/lib/db';
import { parseQuantity, parseRupiah, thousands } from '@/lib/format';
import { customerPriceAt, priceOnDate } from '@/lib/local-queries';
import { enqueue, type SyncEngine } from '@/lib/sync';
import { embedUnsent } from '@/lib/unsent';
import {
    errorTarget,
    headerIndexFor,
    notaGroups,
    notaOperationData,
    rowSubtotal,
    transactedAtFor,
    validateNota,
    type BulkErrors,
    type BulkRow,
    type BulkState,
} from '@/lib/bulk-form';

/** Kunci draf di tabel meta. Draf input transaksi terlewat disimpan per perangkat sejak tugas 56. */
export const DRAFT_KEY = 'bulk_draft';

export type StoredDraft = { saved_at: string; state: BulkState };

/**
 * Harga acuan satu barang pada tanggal nota: harga pelanggan pada tanggal itu, atau harga umum pada tanggal itu
 * (harga pertama jika tanggalnya sebelum harga pertama). Padanan BulkTransactionForm::referencePrice.
 */
export async function referencePrice(
    db: LocalDatabase,
    productUuid: string,
    header: BulkRow,
    now: Date = new Date(),
): Promise<number | null> {
    const at = transactedAtFor(header.date, now) ?? now;

    if (header.customer_uuid) {
        const rows = await db.customerPrices
            .where('customer_uuid')
            .equals(header.customer_uuid)
            .filter((row) => row.product_uuid === productUuid)
            .toArray();
        const customerPrice = customerPriceAt(rows, at);

        if (customerPrice !== null) {
            return customerPrice;
        }
    }

    return priceOnDate(db, productUuid, at);
}

/** Baris yang harganya kosong atau belum diubah mengikuti harga acuan terbaru (setelah barang, tanggal, pelanggan, atau nota berubah). */
export async function refreshPrices(db: LocalDatabase, rows: BulkRow[], now: Date = new Date()): Promise<BulkRow[]> {
    return Promise.all(
        rows.map(async (row, i) => {
            if (row.product_uuid === null) {
                return row;
            }

            const reference = await referencePrice(db, row.product_uuid, rows[headerIndexFor(rows, i)], now);
            const untouched = row.unit_price.trim() === '' || parseRupiah(row.unit_price) === row.reference_price;

            return {
                ...row,
                unit_price: untouched ? thousands(reference) : row.unit_price,
                reference_price: reference,
            };
        }),
    );
}

/**
 * Gabungkan hasil refreshPrices ke baris terbaru (pengguna mungkin sudah mengetik lagi selama harga dihitung).
 * Hanya baris dengan barang yang sama yang diperbarui, dan harga ketikan pengguna tidak ditimpa.
 */
export function mergePrices(current: BulkRow[], refreshed: BulkRow[]): BulkRow[] {
    const byKey = new Map(refreshed.map((row) => [row.key, row]));

    return current.map((row) => {
        const next = byKey.get(row.key);

        if (!next || next.product_uuid !== row.product_uuid || row.product_uuid === null) {
            return row;
        }

        const untouched = row.unit_price.trim() === '' || parseRupiah(row.unit_price) === row.reference_price;

        return {
            ...row,
            reference_price: next.reference_price,
            unit_price: untouched ? thousands(next.reference_price) : row.unit_price,
        };
    });
}

export async function loadDraft(db: LocalDatabase): Promise<StoredDraft | null> {
    const value = (await db.meta.get(DRAFT_KEY))?.value;

    return value ? (JSON.parse(value) as StoredDraft) : null;
}

export async function saveDraft(db: LocalDatabase, state: BulkState, now: Date = new Date()): Promise<StoredDraft> {
    const draft = { saved_at: now.toISOString(), state };
    await db.meta.put({ key: DRAFT_KEY, value: JSON.stringify(draft) });

    return draft;
}

export async function discardDraft(db: LocalDatabase): Promise<void> {
    await db.meta.delete(DRAFT_KEY);
}

export type BulkSubmitResult = {
    saved: { id: number; number: string }[];
    queued: number;
    failedKeys: string[]; // key baris yang belum tersimpan
    errors: BulkErrors;
};

/**
 * Simpan semua nota. Setiap nota menjadi satu operasi transaction.create (input_source "bulk") dan disimpan
 * sendiri-sendiri: nota yang salah tidak membatalkan nota lain (aturan 18).
 */
export async function submitBulk(
    db: LocalDatabase,
    engine: Pick<SyncEngine, 'syncNow'>,
    state: BulkState,
    decimalUnits: string[],
    online: boolean = navigator.onLine,
    now: Date = new Date(),
): Promise<BulkSubmitResult> {
    const startedAt = now.toISOString();
    const result: BulkSubmitResult = { saved: [], queued: 0, failedKeys: [], errors: {} };
    const sent: { uuid: string; rows: BulkRow[] }[] = [];

    for (const rows of notaGroups(state.rows)) {
        const errors = validateNota(rows, decimalUnits, now);

        if (Object.keys(errors).length > 0) {
            Object.assign(result.errors, errors);
            result.failedKeys.push(...rows.map((row) => row.key));
            continue;
        }

        const uuid = crypto.randomUUID();
        const data = notaOperationData(rows, now);
        const sum = rows.reduce((total, row) => total + rowSubtotal(row), 0);
        const header = rows[0];

        await db.transaction(
            'rw',
            [db.transactions, db.products, db.productPrices, db.customers, db.outbox],
            async () => {
                await db.transactions.put({
                    uuid,
                    id: null,
                    number: null,
                    transacted_at: String(data.transacted_at),
                    customer_uuid: header.customer_uuid,
                    sale_type: header.sale_type,
                    status: 'confirmed',
                    payment_status: header.payment_status,
                    total: sum,
                    paid_amount: header.payment_status === 'paid' ? sum : 0,
                    note: null,
                    input_source: 'bulk',
                    archived: false,
                    version: 1,
                    items: rows.map((row) => ({
                        product_uuid: row.product_uuid!,
                        quantity: parseQuantity(row.quantity) ?? 0,
                        unit: row.unit,
                        unit_price: parseRupiah(row.unit_price) ?? 0,
                        list_price: row.reference_price,
                        customer_price: null,
                        discount: 0,
                        subtotal: rowSubtotal(row),
                    })),
                });
                await enqueue(db, 'transaction.create', uuid, {
                    uuid,
                    status: 'confirmed',
                    input_source: 'bulk',
                    data: await embedUnsent(db, data),
                });
            },
        );
        sent.push({ uuid, rows });
    }

    if (online && sent.length > 0) {
        await engine.syncNow();
    }

    const problems = await db.problems.toArray();

    for (const { uuid, rows } of sent) {
        if ((await db.outbox.where('entity_uuid').equals(uuid).count()) > 0) {
            result.queued++;
            continue;
        }

        const problem = problems.filter((row) => row.payload.uuid === uuid && row.created_at >= startedAt).at(-1);

        if (problem) {
            await db.problems.delete(problem.id!);
            await db.transactions.delete(uuid);
            result.failedKeys.push(...rows.map((row) => row.key));

            const errors = Object.entries(problem.errors ?? {});
            for (const [field, messages] of errors.length > 0
                ? errors
                : [['nota', [problem.message]] as [string, string[]]]) {
                const [key, column] = errorTarget(field, rows);
                result.errors[key] = {
                    ...(result.errors[key] ?? {}),
                    [column]: result.errors[key]?.[column] ?? messages[0],
                };
            }
            continue;
        }

        const record = await db.transactions.get(uuid);
        if (record?.id && record.number) {
            result.saved.push({ id: record.id, number: record.number });
        } else {
            result.queued++;
        }
    }

    return result;
}
