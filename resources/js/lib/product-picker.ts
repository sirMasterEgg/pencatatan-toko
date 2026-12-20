import { rupiah } from '@/lib/format';
import { matchProducts } from '@/lib/search';

// Pilihan barang dengan kolom cari (tugas 80), dipakai form harga khusus di halaman pelanggan dan mode offline.

export type PickerProduct = {
    key: string; // id server sebagai teks, atau uuid di mode offline
    name: string;
    unit: string;
    code?: string | null;
    sell_price?: number | null; // tidak diisi di mode offline
};

export const MAX_PICKER_RESULTS = 20;

/** "NAMA (satuan) - Rp18.000", atau "NAMA (satuan)" jika harga tidak diisi. Sama dengan teks <option> lama. */
export function pickerLabel(product: PickerProduct): string {
    const price =
        product.sell_price === null || product.sell_price === undefined ? '' : ` - ${rupiah(product.sell_price)}`;

    return `${product.name} (${product.unit})${price}`;
}

/** Paling banyak 20 barang yang cocok dengan nama atau kode, tahan salah ketik (sama dengan server). */
export function pickerResults(products: PickerProduct[], term: string): PickerProduct[] {
    return matchProducts(products, term, true).slice(0, MAX_PICKER_RESULTS);
}
