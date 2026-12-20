// Mengisi form transaksi dari transaksi yang tersimpan di database lokal (tugas 55, ubah transaksi dan draf).
// Padanan TransactionForm::fillFromTransaction (Livewire) yang dihapus.
import type { LocalDatabase } from '@/lib/db';
import { quantityInput, thousands } from '@/lib/format';
import { currentCustomerPrice, currentPrice, customerDisplayName } from '@/lib/local-queries';
import { emptyForm, ensureTrailingRow, localDateTime, newKey, type FormState } from '@/lib/transaction-form';
import type { LocalTransaction } from '@/types/local';

export async function formFromTransaction(db: LocalDatabase, transaction: LocalTransaction): Promise<FormState> {
    const customer = transaction.customer_uuid ? await db.customers.get(transaction.customer_uuid) : undefined;
    const form = emptyForm();

    const items = await Promise.all(
        transaction.items.map(async (item) => {
            const product = await db.products.get(item.product_uuid);

            return {
                key: newKey(),
                mode: 'existing' as const,
                search: '',
                product_uuid: item.product_uuid,
                name: product?.name ?? '',
                unit: product?.unit ?? item.unit,
                list_price: (await currentPrice(db, item.product_uuid))?.sell_price ?? null,
                customer_price: customer ? await currentCustomerPrice(db, customer.uuid, item.product_uuid) : null,
                cost_price: '',
                quantity: quantityInput(item.quantity),
                unit_price: thousands(item.unit_price),
                discount: thousands(item.discount),
                price_mode: 'this_only' as const,
            };
        }),
    );

    return {
        ...form,
        uuid: transaction.uuid,
        // Transaksi yang belum pernah diterima server (ditolak, tugas 58) disimpan lagi sebagai transaksi baru.
        editing: transaction.id !== null,
        originalStatus: transaction.status === 'draft' ? 'draft' : 'confirmed',
        baseVersion: transaction.version,
        transactedAt: localDateTime(new Date(transaction.transacted_at)),
        autoTime: false,
        // Jenis penjualan asli nota, bukan jenis bawaan pelanggan.
        saleType: transaction.sale_type,
        paymentStatus: transaction.payment_status,
        paidAmount: transaction.payment_status === 'partial' ? thousands(transaction.paid_amount) : '',
        note: transaction.note ?? '',
        customerMode: customer ? 'existing' : 'none',
        customerUuid: customer?.uuid ?? null,
        customerLabel: customer
            ? customer.phone
                ? `${customerDisplayName(customer)} (${customer.phone})`
                : customerDisplayName(customer)
            : '',
        items: ensureTrailingRow(items),
    };
}

/**
 * Pastikan transaksi dari server dan data yang dirujuknya ada di database lokal.
 * Transaksi yang masih punya perubahan belum terkirim tidak ditimpa.
 */
export async function ensureLocalTransaction(
    db: LocalDatabase,
    record: LocalTransaction,
    syncNow: () => Promise<void>,
): Promise<LocalTransaction | undefined> {
    const pending = await db.outbox.where('entity_uuid').equals(record.uuid).count();

    if (pending === 0) {
        await db.transactions.put(record);
    }

    const missingProduct = (await Promise.all(record.items.map((item) => db.products.get(item.product_uuid)))).some(
        (row) => !row,
    );
    const missingCustomer = record.customer_uuid !== null && !(await db.customers.get(record.customer_uuid));

    if (missingProduct || missingCustomer) {
        await syncNow();
    }

    return db.transactions.get(record.uuid);
}
