// Pencarian dan harga acuan di form transaksi dan input transaksi terlewat (tugas 83).
// Datanya dimuat bersama halaman (App\Services\FormCatalogService), jadi tidak ada permintaan ke server saat mengetik.
// Aturannya sama dengan server: ProductSearchService, ProductService::priceAt(), dan CustomerPriceService::priceAt().
import { normalizePhone } from '@/lib/phone';
import { productSearchResults } from '@/lib/search';
import type { CatalogCustomer, CatalogProduct, FormCatalog } from '@/types';

export type ProductOption = CatalogProduct & { price: number | null };

type DatedPrice = { sell_price: number | null; effective_from: string };

/**
 * Harga yang berlaku pada waktu tertentu dari daftar harga yang sudah urut terbaru dulu. at null berarti sekarang:
 * harga terbaru, tanpa membandingkan jam HP dengan jam server.
 */
export function priceAt<T extends DatedPrice>(prices: T[], at: Date | null = null): T | null {
    if (at === null) {
        return prices[0] ?? null;
    }

    return prices.find((price) => Date.parse(price.effective_from) <= at.getTime()) ?? null;
}

/**
 * Harga jual umum satu barang, atau null jika belum punya harga. Jika barang belum punya harga pada waktu itu,
 * dipakai harga pertamanya (sama dengan ProductService::priceAt()).
 */
export function productPrice(catalog: FormCatalog, productId: number, at: Date | null = null): number | null {
    const prices = catalog.products.find((product) => product.id === productId)?.prices ?? [];

    return (priceAt(prices, at) ?? prices.at(-1))?.sell_price ?? null;
}

/** Harga pelanggan untuk satu barang, atau null (tidak ada atau sudah dihentikan). */
export function customerPrice(
    catalog: FormCatalog,
    customerId: number | null,
    productId: number,
    at: Date | null = null,
): number | null {
    const prices = catalog.customer_prices.filter(
        (price) => price.customer_id === customerId && price.product_id === productId,
    );

    return priceAt(prices, at)?.sell_price ?? null;
}

/** Hasil cari barang beserta harga jual saat ini: paling banyak 20, dikelompokkan per satuan. */
export function searchProducts(catalog: FormCatalog, term: string, units: string[]): ProductOption[] {
    return productSearchResults(catalog.products, term, units).map((product) => ({
        ...product,
        price: priceAt(product.prices)?.sell_price ?? null,
    }));
}

/** Cari pelanggan: nama mengandung kata kunci, atau nomor HP mengandung nomor yang dinormalkan. Urut nama, paling banyak 8. */
export function searchCustomers(catalog: FormCatalog, term: string): CatalogCustomer[] {
    const text = term.trim().toLowerCase();

    if (text === '') {
        return [];
    }

    const phone = normalizePhone(term);

    return catalog.customers
        .filter(
            (customer) =>
                customer.name.toLowerCase().includes(text) ||
                (phone !== null && (customer.phone ?? '').includes(phone)),
        )
        .slice(0, 8);
}

/** "NAMA - ALAMAT", atau "NAMA" jika alamat kosong. Sama dengan Customer::displayName(). */
export function customerDisplayName(customer: Pick<CatalogCustomer, 'name' | 'address'>): string {
    return customer.address ? `${customer.name} - ${customer.address}` : customer.name;
}
