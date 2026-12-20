// Query data lokal untuk form offline (tugas 54). Aturannya sama dengan server.
import type { LocalDatabase } from '@/lib/db';
import { normalizePhone } from '@/lib/phone';
import { productSearchResults } from '@/lib/search';
import type {
    LocalCustomer,
    LocalCustomerPrice,
    LocalProduct,
    LocalProductPrice,
    LocalTransaction,
} from '@/types/local';

export type Settings = { units: string[]; decimal_units: string[] };

/** Pengaturan toko (daftar satuan) dari sinkron terakhir. */
export async function settings(db: LocalDatabase): Promise<Settings> {
    const value = (await db.meta.get('settings'))?.value;

    return value ? (JSON.parse(value) as Settings) : { units: [], decimal_units: [] };
}

// Harga yang belum tersinkron (id null) dianggap paling baru di antara harga dengan waktu yang sama.
function newerFirst(
    a: { effective_from: string; id: number | null },
    b: { effective_from: string; id: number | null },
): number {
    const time = Date.parse(b.effective_from) - Date.parse(a.effective_from);

    if (time !== 0) {
        return time;
    }

    return (b.id ?? Number.MAX_SAFE_INTEGER) - (a.id ?? Number.MAX_SAFE_INTEGER);
}

/**
 * Harga jual umum yang berlaku pada waktu tertentu (padanan Product::currentPrice): null jika belum ada.
 * Dengan firstAsFallback, harga pertama dipakai jika belum ada harga pada waktu itu (padanan ProductService::priceAt()).
 */
export function priceAt(
    prices: LocalProductPrice[],
    at: Date = new Date(),
    firstAsFallback = false,
): LocalProductPrice | null {
    const sorted = [...prices].sort(newerFirst);
    const current = sorted.find((price) => Date.parse(price.effective_from) <= at.getTime()) ?? null;

    return current ?? (firstAsFallback ? (sorted.at(-1) ?? null) : null);
}

/** Harga pelanggan yang berlaku untuk satu barang, atau null (tidak ada atau dihentikan). Padanan CustomerPriceService::priceAt(). */
export function customerPriceAt(prices: LocalCustomerPrice[], at: Date = new Date()): number | null {
    const current = [...prices].sort(newerFirst).find((price) => Date.parse(price.effective_from) <= at.getTime());

    return current?.sell_price ?? null;
}

export type ProductOption = LocalProduct & { price: number | null };

/** Barang yang bisa dipilih di transaksi: Aktif atau Perlu dirapikan. */
export async function selectableProducts(db: LocalDatabase): Promise<LocalProduct[]> {
    return db.products.where('status').anyOf('active', 'needs_review').toArray();
}

/** Hasil cari barang di form transaksi beserta harga jual saat ini. */
export async function searchProducts(db: LocalDatabase, term: string): Promise<ProductOption[]> {
    if (term.trim() === '') {
        return [];
    }

    const results = productSearchResults(await selectableProducts(db), term, (await settings(db)).units);

    return Promise.all(
        results.map(async (product) => ({
            ...product,
            price:
                priceAt(await db.productPrices.where('product_uuid').equals(product.uuid).toArray())?.sell_price ??
                null,
        })),
    );
}

/** Harga jual umum yang berlaku untuk satu barang pada waktu itu (null jika belum ada). */
export async function currentPrice(
    db: LocalDatabase,
    productUuid: string,
    at: Date = new Date(),
): Promise<LocalProductPrice | null> {
    return priceAt(await db.productPrices.where('product_uuid').equals(productUuid).toArray(), at);
}

/** Harga acuan pada tanggal transaksi untuk input transaksi terlewat (padanan ProductService::priceAt()). */
export async function priceOnDate(db: LocalDatabase, productUuid: string, at: Date): Promise<number | null> {
    return (
        priceAt(await db.productPrices.where('product_uuid').equals(productUuid).toArray(), at, true)?.sell_price ??
        null
    );
}

/** Harga pelanggan saat ini untuk satu barang. */
export async function currentCustomerPrice(
    db: LocalDatabase,
    customerUuid: string,
    productUuid: string,
    at: Date = new Date(),
): Promise<number | null> {
    const rows = await db.customerPrices
        .where('customer_uuid')
        .equals(customerUuid)
        .filter((row) => row.product_uuid === productUuid)
        .toArray();

    return customerPriceAt(rows, at);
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
export function customerDisplayName(customer: Pick<LocalCustomer, 'name' | 'address'>): string {
    return customer.address ? `${customer.name} - ${customer.address}` : customer.name;
}

/** Cari pelanggan: nama mengandung kata kunci, atau nomor HP mengandung nomor yang dinormalkan. Urut nama, paling banyak 8. */
export async function searchCustomers(db: LocalDatabase, term: string): Promise<LocalCustomer[]> {
    const text = term.trim().toLowerCase();

    if (text === '') {
        return [];
    }

    const phone = normalizePhone(term);
    const all = await db.customers.toArray();

    return all
        .filter(
            (customer) =>
                customer.name.toLowerCase().includes(text) ||
                (phone !== null && (customer.phone ?? '').includes(phone)),
        )
        .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
        .slice(0, 8);
}
