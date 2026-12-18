import Dexie, { type EntityTable } from 'dexie';
import type {
    LocalCustomer,
    LocalCustomerPrice,
    LocalProduct,
    LocalProductPrice,
    LocalTransaction,
    MetaRow,
    OutboxOperation,
    SyncProblem,
} from '@/types/local';

// Database lokal di browser (IndexedDB lewat Dexie, tugas 53). Nama database: "catatan-toko".
// Jika skema diubah di tugas berikutnya, tambah db.version(<n+1>) baru. Jangan mengubah versi yang sudah ada.
export class LocalDatabase extends Dexie {
    products!: EntityTable<LocalProduct, 'uuid'>;
    productPrices!: EntityTable<LocalProductPrice, 'key'>;
    customers!: EntityTable<LocalCustomer, 'uuid'>;
    customerPrices!: EntityTable<LocalCustomerPrice, 'key'>;
    transactions!: EntityTable<LocalTransaction, 'uuid'>;
    outbox!: EntityTable<OutboxOperation, 'seq'>;
    problems!: EntityTable<SyncProblem, 'id'>;
    meta!: EntityTable<MetaRow, 'key'>;

    constructor(name = 'catatan-toko') {
        super(name);

        this.version(1).stores({
            products: '&uuid, id, name, status',
            productPrices: '&key, product_uuid',
            customers: '&uuid, id, name, phone',
            customerPrices: '&key, customer_uuid, product_uuid',
            transactions: '&uuid, id, transacted_at, status',
            outbox: '++seq, &id, entity_uuid',
            problems: '++id, op_id',
            meta: '&key',
        });
    }
}

export const db = new LocalDatabase();

export async function getMeta(key: string): Promise<string | null> {
    return (await db.meta.get(key))?.value ?? null;
}

export async function setMeta(key: string, value: string | null): Promise<void> {
    await db.meta.put({ key, value });
}
