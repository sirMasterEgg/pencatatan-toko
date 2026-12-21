// Harga acuan dan kiriman input transaksi terlewat (tugas 56, disimpan langsung ke server sejak tugas 84).
import {
    dateOnly,
    errorTarget,
    headerIndexFor,
    notaGroups,
    notaPayload,
    transactedAtFor,
    validateNota,
    type BulkErrors,
    type BulkRow,
    type NotaPayload,
} from '@/lib/bulk-form';
import { customerPrice, productPrice } from '@/lib/catalog';
import { parseRupiah, thousands } from '@/lib/format';
import type { FormCatalog } from '@/types';

/**
 * Harga acuan satu barang pada tanggal nota: harga pelanggan pada tanggal itu, atau harga umum pada tanggal itu
 * (harga pertama jika tanggalnya sebelum harga pertama). Nota hari ini memakai harga terbaru.
 */
export function referencePrice(
    catalog: FormCatalog,
    productId: number,
    header: BulkRow,
    now: Date = new Date(),
): number | null {
    const at = header.date === dateOnly(now) ? null : transactedAtFor(header.date, now);

    return customerPrice(catalog, header.customer_id, productId, at) ?? productPrice(catalog, productId, at);
}

/** Baris yang harganya kosong atau belum diubah mengikuti harga acuan terbaru (setelah barang, tanggal, pelanggan, atau nota berubah). */
export function refreshPrices(catalog: FormCatalog, rows: BulkRow[], now: Date = new Date()): BulkRow[] {
    return rows.map((row, i) => {
        if (row.product_id === null) {
            return row;
        }

        const reference = referencePrice(catalog, row.product_id, rows[headerIndexFor(rows, i)], now);
        const untouched = row.unit_price.trim() === '' || parseRupiah(row.unit_price) === row.reference_price;

        return {
            ...row,
            unit_price: untouched ? thousands(reference) : row.unit_price,
            reference_price: reference,
        };
    });
}

/** Hasil simpan dari server (BulkTransactionController::store), per uuid nota. */
export type BulkResult = {
    saved: { uuid: string; id: number; number: string }[];
    failed: Record<string, Record<string, string>>;
};

/** Nota yang lolos pemeriksaan di browser, dan galat nota yang tidak lolos. */
export function checkNotas(
    rows: BulkRow[],
    decimalUnits: string[],
    now: Date = new Date(),
): { notas: NotaPayload[]; errors: BulkErrors } {
    const notas: NotaPayload[] = [];
    const errors: BulkErrors = {};

    for (const group of notaGroups(rows)) {
        const found = validateNota(group, decimalUnits, now);

        if (Object.keys(found).length > 0) {
            Object.assign(errors, found);
        } else {
            notas.push(notaPayload(group, now));
        }
    }

    return { notas, errors };
}

/** Baris yang belum tersimpan beserta galatnya, setelah server menjawab. Galat dari browser ikut dipertahankan. */
export function applyResult(
    rows: BulkRow[],
    result: BulkResult,
    localErrors: BulkErrors,
): { rows: BulkRow[]; errors: BulkErrors } {
    const saved = new Set(result.saved.map((nota) => nota.uuid));
    const errors: BulkErrors = { ...localErrors };
    const left: BulkRow[] = [];

    for (const group of notaGroups(rows)) {
        // uuid nota adalah key baris kepalanya (lihat notaPayload).
        const uuid = group[0].key;

        if (saved.has(uuid)) {
            continue;
        }

        left.push(...group);

        for (const [field, message] of Object.entries(result.failed[uuid] ?? {})) {
            const [key, column] = errorTarget(field, group);
            errors[key] = { ...(errors[key] ?? {}), [column]: errors[key]?.[column] ?? message };
        }
    }

    return { rows: left, errors };
}
