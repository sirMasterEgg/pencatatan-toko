// Angka paling besar yang diterima form (tugas 68). Harus sama dengan config('shop.max_quantity') dan
// config('shop.max_price') di server; diperiksa tests/js/parity.test.ts dan tests/Feature/ParityTest.php.
import { quantity, rupiah } from '@/lib/format';

export const MAX_QUANTITY = 999_999;
export const MAX_PRICE = 999_999_999;

/** Pesan jika jumlah melebihi batas. Sama dengan TransactionService::validate. */
export const QUANTITY_TOO_HIGH = `Kolom jumlah tidak boleh lebih dari ${quantity(MAX_QUANTITY)}.`;

/** Pesan jika uang melebihi batas. Sama dengan lang/id/validation.php dan TransactionService::validate. */
export function priceTooHigh(label: string): string {
    return `Kolom ${label} tidak boleh lebih dari ${rupiah(MAX_PRICE)}.`;
}
