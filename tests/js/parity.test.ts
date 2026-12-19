import { describe, expect, it } from 'vite-plus/test';
import { normalizeTags } from '@/lib/catalog-save';
import {
    formatRupiahTyping,
    parseQuantity,
    parseRupiah,
    quantity,
    quantityInput,
    rupiah,
    thousands,
} from '@/lib/format';
import { MAX_PRICE, MAX_QUANTITY } from '@/lib/limits';
import { normalizePhone } from '@/lib/phone';
import { matchProducts } from '@/lib/search';
import { calculateSubtotal } from '@/lib/transaction-form';
import parity from '../fixtures/parity.json';

// Aturan di perangkat dan di server harus sama persis (00b). Kasusnya satu file, tests/fixtures/parity.json,
// dan diperiksa di dua sisi: di sini (TypeScript) dan di tests/Feature/ParityTest.php (PHP).

type Cases = [input: never, expected: unknown][];

describe('sama dengan versi PHP', () => {
    it.each([
        ['rupiah', parity.rupiah, rupiah],
        ['thousands', parity.thousands, thousands],
        ['quantity', parity.quantity, quantity],
        ['quantityInput', parity.quantityInput, quantityInput],
        ['phone', parity.phone, normalizePhone],
        ['tags', parity.tags, normalizeTags],
    ] as [string, unknown, (value: never) => unknown][])('%s', (_group, cases, convert) => {
        for (const [input, expected] of cases as Cases) {
            expect(convert(input), JSON.stringify(input)).toEqual(expected);
        }
    });

    it.each([
        ['parseRupiah', parity.parseRupiah, parseRupiah],
        ['parseQuantity', parity.parseQuantity, parseQuantity],
    ] as [string, unknown, (value: never) => unknown][])('%s', (_group, cases, parse) => {
        for (const [input, expected] of cases as Cases) {
            expect(parse(input), JSON.stringify(input)).toEqual(expected === 'invalid' ? Number.NaN : expected);
        }
    });

    it('batas jumlah dan harga', () => {
        expect({ quantity: MAX_QUANTITY, price: MAX_PRICE }).toEqual(parity.limits);
    });

    it('subtotal', () => {
        for (const [qty, price, discount, expected] of parity.subtotal) {
            expect(calculateSubtotal(qty, price, discount), `${qty} x ${price} - ${discount}`).toBe(expected);
        }
    });

    it('cari barang', () => {
        for (const { names, term, result } of parity.search) {
            expect(
                matchProducts(
                    names.map((name) => ({ name })),
                    term,
                ).map((p) => p.name),
                term,
            ).toEqual(result);
        }
    });
});

describe('formatRupiahTyping', () => {
    it('memberi titik ribuan saat diketik, membuang huruf dan nol di depan', () => {
        expect(formatRupiahTyping('15000')).toBe('15.000');
        expect(formatRupiahTyping('15.0000')).toBe('150.000');
        expect(formatRupiahTyping('Rp 0075a')).toBe('75');
        expect(formatRupiahTyping('0')).toBe('0');
        expect(formatRupiahTyping('')).toBe('');
    });
});
