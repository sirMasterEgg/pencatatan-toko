// Menyimpan form transaksi ke database lokal lalu mengirimnya (tugas 55).
//
// 1. saveLocal(): transaksi (beserta barang baru, pelanggan baru, dan harga baru) ditulis ke database lokal,
//    dan satu operasi transaction.create / transaction.update dicatat di outbox. Ini selalu berhasil, online atau offline.
// 2. submitTransaction(): jika online, langsung sinkron dan melaporkan hasilnya:
//    - saved: server menerima; record berisi nomor dan id dari server.
//    - rejected / conflict: server menolak; perubahan lokal dibatalkan, galat ditampilkan di form.
//    - queued: belum bisa dikirim (offline atau server tidak terjangkau); tersimpan di perangkat dan dikirim nanti.
import type { LocalDatabase } from '@/lib/db';
import { enqueue, type SyncEngine } from '@/lib/sync';
import { parseQuantity, parseRupiah } from '@/lib/format';
import { normalizePhone } from '@/lib/phone';
import { filledRows, operationData, rowSubtotal, total, type FormErrors, type FormState } from '@/lib/transaction-form';
import { embedUnsent } from '@/lib/unsent';
import type { LocalCustomer, LocalProduct, LocalTransaction } from '@/types/local';

export type SaveStatus = 'confirmed' | 'draft';

export type SubmitResult =
    | { kind: 'saved'; record: LocalTransaction }
    | { kind: 'queued' }
    | { kind: 'rejected'; errors: FormErrors; message: string }
    | { kind: 'conflict'; message: string };

type Snapshot = {
    transaction: LocalTransaction | undefined;
    createdProducts: string[];
    createdCustomer: string | null;
};

/** Tulis transaksi ke database lokal dan catat operasinya di outbox. */
export async function saveLocal(
    db: LocalDatabase,
    state: FormState,
    status: SaveStatus,
    now: Date = new Date(),
): Promise<Snapshot> {
    const data = operationData(state, now);
    const rows = filledRows(state.items);
    const priceKey = (productUuid: string) => `l:tx:${state.uuid}:${productUuid}`;
    const sum = total(state);
    const nowIso = now.toISOString();

    const snapshot: Snapshot = {
        transaction: await db.transactions.get(state.uuid),
        createdProducts: [],
        createdCustomer: null,
    };

    await db.transaction(
        'rw',
        [db.transactions, db.products, db.productPrices, db.customers, db.customerPrices, db.outbox],
        async () => {
            // Barang baru: dibuat lokal berstatus "Perlu dirapikan" dengan harga jual dari baris ini (sama seperti server).
            for (const row of rows) {
                if (row.mode === 'new' && row.product_uuid && !(await db.products.get(row.product_uuid))) {
                    const product: LocalProduct = {
                        uuid: row.product_uuid,
                        id: null,
                        name: row.name.trim().replace(/\s+/g, ' ').toUpperCase(),
                        unit: row.unit,
                        code: null,
                        status: 'needs_review',
                        tags: [],
                        version: 1,
                        created_at: nowIso,
                    };
                    await db.products.put(product);
                    await db.productPrices.put({
                        key: priceKey(row.product_uuid),
                        id: null,
                        product_uuid: row.product_uuid,
                        sell_price: parseRupiah(row.unit_price) ?? 0,
                        cost_price: parseRupiah(row.cost_price),
                        effective_from: nowIso,
                        note: null,
                    });
                    snapshot.createdProducts.push(row.product_uuid);
                }

                // "Jadikan harga baru" dan "Jadikan harga pelanggan": langsung terlihat di perangkat.
                if (row.mode === 'existing' && row.product_uuid && row.price_mode === 'new_price') {
                    await db.productPrices.put({
                        key: priceKey(row.product_uuid),
                        id: null,
                        product_uuid: row.product_uuid,
                        sell_price: parseRupiah(row.unit_price) ?? 0,
                        cost_price: null,
                        effective_from: nowIso,
                        note: null,
                    });
                }

                if (
                    row.mode === 'existing' &&
                    row.product_uuid &&
                    row.price_mode === 'customer_price' &&
                    state.customerUuid
                ) {
                    await db.customerPrices.put({
                        key: priceKey(row.product_uuid),
                        id: null,
                        customer_uuid: state.customerUuid,
                        product_uuid: row.product_uuid,
                        sell_price: parseRupiah(row.unit_price) ?? 0,
                        effective_from: nowIso,
                        note: null,
                    });
                }
            }

            if (state.customerMode === 'new' && state.customerUuid && !(await db.customers.get(state.customerUuid))) {
                const customer: LocalCustomer = {
                    uuid: state.customerUuid,
                    id: null,
                    name: state.customerName.trim().replace(/\s+/g, ' ').toUpperCase(),
                    phone: normalizePhone(state.customerPhone),
                    address:
                        state.customerAddress.trim() === ''
                            ? null
                            : state.customerAddress.trim().replace(/\s+/g, ' ').toUpperCase(),
                    note: null,
                    sale_type: state.saleType,
                    version: 1,
                };
                await db.customers.put(customer);
                snapshot.createdCustomer = state.customerUuid;
            }

            const paid =
                state.paymentStatus === 'paid'
                    ? sum
                    : state.paymentStatus === 'unpaid'
                      ? 0
                      : (parseRupiah(state.paidAmount) ?? 0);

            await db.transactions.put({
                uuid: state.uuid,
                id: snapshot.transaction?.id ?? null,
                number: snapshot.transaction?.number ?? null,
                transacted_at: String(data.transacted_at),
                customer_uuid: state.customerMode === 'none' ? null : state.customerUuid,
                sale_type: state.saleType,
                status,
                payment_status: state.paymentStatus,
                total: sum,
                paid_amount: paid,
                note: state.note.trim() === '' ? null : state.note,
                input_source: snapshot.transaction?.input_source ?? 'form',
                archived: false,
                version: snapshot.transaction?.version ?? 1,
                items: rows.map((row) => ({
                    product_uuid: row.product_uuid!,
                    quantity: parseQuantity(row.quantity) ?? 0,
                    unit: row.unit,
                    unit_price: parseRupiah(row.unit_price) ?? 0,
                    list_price: row.mode === 'new' ? null : row.list_price,
                    customer_price: row.customer_price,
                    discount: parseRupiah(row.discount) ?? 0,
                    subtotal: rowSubtotal(row),
                })),
            });

            const payload = { uuid: state.uuid, status, input_source: 'form', data: await embedUnsent(db, data) };

            // Form yang dibuka sebelum transaksinya diterima server tetap dianggap mengubah, bukan membuat lagi (tugas 70).
            if (state.editing || (snapshot.transaction?.id ?? null) !== null) {
                await enqueue(db, 'transaction.update', state.uuid, { ...payload, base_version: state.baseVersion });
            } else {
                await enqueue(db, 'transaction.create', state.uuid, payload);
            }
        },
    );

    return snapshot;
}

/** Batalkan perubahan lokal setelah server menolak. */
async function rollback(db: LocalDatabase, uuid: string, snapshot: Snapshot): Promise<void> {
    await db.transaction(
        'rw',
        [db.transactions, db.products, db.productPrices, db.customers, db.customerPrices],
        async () => {
            if (snapshot.transaction) {
                await db.transactions.put(snapshot.transaction);
            } else {
                await db.transactions.delete(uuid);
            }

            await db.products.bulkDelete(snapshot.createdProducts);
            if (snapshot.createdCustomer) {
                await db.customers.delete(snapshot.createdCustomer);
            }

            await db.productPrices.where('key').startsWith(`l:tx:${uuid}:`).delete();
            await db.customerPrices.where('key').startsWith(`l:tx:${uuid}:`).delete();
        },
    );
}

/** Simpan lokal, lalu (jika online) kirim sekarang dan laporkan hasilnya. */
export async function submitTransaction(
    db: LocalDatabase,
    engine: Pick<SyncEngine, 'syncNow'>,
    state: FormState,
    status: SaveStatus,
    online: boolean = navigator.onLine,
): Promise<SubmitResult> {
    const startedAt = new Date().toISOString();
    const snapshot = await saveLocal(db, state, status);

    if (!online) {
        return { kind: 'queued' };
    }

    await engine.syncNow();

    if ((await db.outbox.where('entity_uuid').equals(state.uuid).count()) > 0) {
        return { kind: 'queued' };
    }

    const problem = (await db.problems.where('op_id').notEqual('').toArray())
        .filter((row) => row.payload.uuid === state.uuid && row.created_at >= startedAt)
        .at(-1);

    if (problem) {
        await db.problems.delete(problem.id!);

        if (problem.status === 'conflict') {
            return { kind: 'conflict', message: problem.message };
        }

        await rollback(db, state.uuid, snapshot);
        const errors = Object.fromEntries(
            Object.entries(problem.errors ?? {}).map(([key, messages]) => [key, messages[0]]),
        );

        return { kind: 'rejected', errors, message: problem.message };
    }

    const record = await db.transactions.get(state.uuid);

    return record && record.id !== null ? { kind: 'saved', record } : { kind: 'queued' };
}

/** Pesan sukses setelah tersimpan di server. Sama dengan pesan TransactionForm (Livewire) dulu. */
export function successMessage(
    record: LocalTransaction,
    status: SaveStatus,
    originalStatus: FormState['originalStatus'],
): string {
    if (status === 'draft') {
        return `Draf ${record.number} berhasil disimpan.`;
    }

    return originalStatus === 'confirmed'
        ? `Transaksi ${record.number} berhasil diperbarui.`
        : `Transaksi ${record.number} berhasil disimpan.`;
}
