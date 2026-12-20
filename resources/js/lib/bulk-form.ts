// Logika tabel input transaksi terlewat (tugas 30, 38, 39; React dan offline-first sejak tugas 56).
// Padanan App\Livewire\BulkTransactionForm yang dihapus di tugas 56. Tidak menyentuh database.
//
// Satu baris = satu barang. Baris dengan nomor nota yang sama menjadi satu transaksi. Baris pertama
// sebuah nomor nota adalah "baris kepala": tanggal, pelanggan, jenis penjualan, dan status bayar nota diambil dari sana.
import { parseQuantity, parseRupiah } from '@/lib/format';
import { MAX_PRICE, MAX_QUANTITY, priceTooHigh, QUANTITY_TOO_HIGH } from '@/lib/limits';
import { calculateSubtotal, localDateTime } from '@/lib/transaction-form';

export const MAX_ROWS = 100;

export type BulkPaymentStatus = 'paid' | 'unpaid';

export type BulkRow = {
    key: string;
    nota: string;
    date: string; // "YYYY-MM-DD"
    customer_uuid: string | null;
    customer_label: string;
    customer_search: string;
    sale_type: 'retail' | 'wholesale';
    payment_status: BulkPaymentStatus;
    product_search: string;
    product_uuid: string | null;
    name: string;
    unit: string;
    quantity: string;
    unit_price: string;
    reference_price: number | null; // harga acuan saat harga diisi otomatis
};

export type BulkState = {
    defaultPaymentStatus: BulkPaymentStatus;
    rows: BulkRow[];
};

/** Galat per baris: [key baris] => [kolom => pesan]. */
export type BulkErrors = Record<string, Record<string, string>>;

const pad = (n: number) => String(n).padStart(2, '0');

export function dateOnly(date: Date): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function yesterday(now: Date = new Date()): string {
    const day = new Date(now);
    day.setDate(day.getDate() - 1);

    return dateOnly(day);
}

export function newRow(values: Partial<BulkRow> = {}, defaultPaymentStatus: BulkPaymentStatus = 'paid'): BulkRow {
    return {
        key: crypto.randomUUID(),
        nota: '1',
        date: '',
        customer_uuid: null,
        customer_label: '',
        customer_search: '',
        sale_type: 'retail',
        payment_status: defaultPaymentStatus,
        product_search: '',
        product_uuid: null,
        name: '',
        unit: '',
        quantity: '1',
        unit_price: '',
        reference_price: null,
        ...values,
    };
}

/** Tabel kosong: satu baris nota 1 bertanggal kemarin. */
export function freshState(now: Date = new Date(), defaultPaymentStatus: BulkPaymentStatus = 'paid'): BulkState {
    return { defaultPaymentStatus, rows: [newRow({ nota: '1', date: yesterday(now) }, defaultPaymentStatus)] };
}

/** "1", " 01 " menjadi "1". Isian yang bukan bilangan bulat lebih dari 0 menjadi null. */
export function notaKey(value: string): string | null {
    const text = value.trim();

    return /^\d+$/.test(text) && Number(text) > 0 ? String(Number(text)) : null;
}

function groupKey(row: BulkRow): string {
    return notaKey(row.nota) ?? `baris-${row.key}`;
}

/** [kunci nota => index baris kepala]. Baris dengan nomor nota tidak sah menjadi kepala bagi dirinya sendiri. */
export function headerIndexes(rows: BulkRow[]): Map<string, number> {
    const headers = new Map<string, number>();
    rows.forEach((row, i) => {
        if (!headers.has(groupKey(row))) {
            headers.set(groupKey(row), i);
        }
    });

    return headers;
}

export function headerIndexFor(rows: BulkRow[], index: number): number {
    return headerIndexes(rows).get(groupKey(rows[index]))!;
}

export function isHeader(rows: BulkRow[], index: number): boolean {
    return headerIndexFor(rows, index) === index;
}

/** Baris yang barangnya belum dipilih dan belum diketik. */
export function isBlankRow(row: BulkRow): boolean {
    return row.product_uuid === null && row.product_search.trim() === '';
}

function headerValues(
    row: BulkRow,
): Pick<BulkRow, 'date' | 'customer_uuid' | 'customer_label' | 'sale_type' | 'payment_status'> {
    return {
        date: row.date,
        customer_uuid: row.customer_uuid,
        customer_label: row.customer_label,
        sale_type: row.sale_type,
        payment_status: row.payment_status,
    };
}

/** Tambah baris kosong yang ikut nota baris terakhir (tidak lebih dari MAX_ROWS). */
export function addRow(state: BulkState): BulkRow[] {
    const rows = state.rows;

    if (rows.length >= MAX_ROWS) {
        return rows;
    }

    const last = rows[rows.length - 1];
    const header = rows[headerIndexFor(rows, rows.length - 1)];

    return [...rows, newRow({ ...headerValues(header), nota: last.nota }, state.defaultPaymentStatus)];
}

/** Pastikan baris terakhir adalah baris kosong (tugas 38). */
export function ensureTrailingRow(state: BulkState): BulkRow[] {
    return isBlankRow(state.rows[state.rows.length - 1]) ? state.rows : addRow(state);
}

/** "+ Nota baru": baris kosong yang hanya ikut nota sebelumnya diganti baris nota berikutnya. */
export function addNota(state: BulkState): BulkRow[] {
    let rows = state.rows;

    if (rows.length >= MAX_ROWS) {
        return rows;
    }

    const lastIndex = rows.length - 1;
    if (rows.length > 1 && isBlankRow(rows[lastIndex]) && !isHeader(rows, lastIndex)) {
        rows = rows.slice(0, -1);
    }

    const numbers = rows
        .map((row) => notaKey(row.nota))
        .filter((key): key is string => key !== null)
        .map(Number);
    const next = numbers.length === 0 ? 1 : Math.max(...numbers) + 1;
    const header = rows[headerIndexFor(rows, rows.length - 1)];

    return [...rows, newRow({ nota: String(next), date: header.date }, state.defaultPaymentStatus)];
}

/** Jika baris ini kepala nota, data kepalanya diberikan ke baris berikutnya dengan nomor nota yang sama. */
export function handOverHeader(rows: BulkRow[], index: number): BulkRow[] {
    if (!isHeader(rows, index)) {
        return rows;
    }

    const key = notaKey(rows[index].nota);
    const next = rows.findIndex((row, i) => i > index && key !== null && notaKey(row.nota) === key);

    return next === -1 ? rows : rows.map((row, i) => (i === next ? { ...row, ...headerValues(rows[index]) } : row));
}

export function removeRow(state: BulkState, index: number, now: Date = new Date()): BulkRow[] {
    const rows = handOverHeader(state.rows, index).filter((_, i) => i !== index);

    if (rows.length === 0) {
        return freshState(now, state.defaultPaymentStatus).rows;
    }

    return ensureTrailingRow({ ...state, rows });
}

/** Ganti nomor nota satu baris. Jika baris itu kepala nota, datanya diwariskan dulu ke baris berikutnya. */
export function changeNota(rows: BulkRow[], index: number, nota: string): BulkRow[] {
    return handOverHeader(rows, index).map((row, i) => (i === index ? { ...row, nota } : row));
}

/** Bawaan status bayar ikut mengubah nota yang masih memakai bawaan lama. */
export function changeDefaultPaymentStatus(state: BulkState, value: BulkPaymentStatus): BulkState {
    return {
        defaultPaymentStatus: value,
        rows: state.rows.map((row) =>
            row.payment_status === state.defaultPaymentStatus ? { ...row, payment_status: value } : row,
        ),
    };
}

/** Tanggal "YYYY-MM-DD" menjadi waktu transaksi: hari ini memakai jam sekarang, tanggal lain jam 12:00. */
export function transactedAtFor(date: string, now: Date = new Date()): Date | null {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return null;
    }

    const [year, month, day] = date.split('-').map(Number);
    const value = new Date(year, month - 1, day, 12, 0, 0);

    if (dateOnly(value) !== date) {
        return null;
    }

    return date === dateOnly(now) ? now : value;
}

export function rowSubtotal(row: BulkRow): number {
    const quantity = parseQuantity(row.quantity);
    const unitPrice = parseRupiah(row.unit_price);

    if (quantity === null || Number.isNaN(quantity) || unitPrice === null || Number.isNaN(unitPrice)) {
        return 0;
    }

    return calculateSubtotal(quantity, unitPrice);
}

export function total(rows: BulkRow[]): number {
    return rows.reduce((sum, row) => sum + rowSubtotal(row), 0);
}

/** Jumlah nota yang punya minimal satu barang. */
export function notaCount(rows: BulkRow[]): number {
    return new Set(rows.filter((row) => !isBlankRow(row)).map(groupKey)).size;
}

export function filledRowCount(rows: BulkRow[]): number {
    return rows.filter((row) => !isBlankRow(row)).length;
}

/** Baris yang disimpan sebagai draf: semua kecuali baris kosong yang hanya ikut nota lain. */
export function draftRows(rows: BulkRow[]): BulkRow[] {
    return rows.filter((row, i) => !isBlankRow(row) || isHeader(rows, i));
}

/** Kelompok baris per nota, sesuai urutan di tabel. Baris kosong tidak ikut. */
export function notaGroups(rows: BulkRow[]): BulkRow[][] {
    const groups = new Map<string, BulkRow[]>();

    rows.filter((row) => !isBlankRow(row)).forEach((row) => {
        const key = groupKey(row);
        groups.set(key, [...(groups.get(key) ?? []), row]);
    });

    return [...groups.values()];
}

/** Validasi satu nota di perangkat. Pesan sama dengan BulkTransactionForm dan TransactionService. */
export function validateNota(rows: BulkRow[], decimalUnits: string[], now: Date = new Date()): BulkErrors {
    const header = rows[0];
    const errors: BulkErrors = {};
    const add = (row: BulkRow, field: string, message: string) => {
        errors[row.key] = { ...(errors[row.key] ?? {}), [field]: errors[row.key]?.[field] ?? message };
    };

    if (notaKey(header.nota) === null) {
        add(header, 'nota', 'Nomor nota harus angka 1 atau lebih.');
    }

    const at = transactedAtFor(header.date, now);
    if (at === null) {
        add(header, 'date', 'Isi tanggal transaksi.');
    } else if (at.getTime() > now.getTime()) {
        add(header, 'date', 'Tanggal transaksi tidak boleh di masa depan.');
    }

    rows.forEach((row) => {
        if (row.product_uuid === null) {
            add(row, 'product_search', 'Pilih barang dari daftar.');

            return;
        }

        const quantity = parseQuantity(row.quantity);
        if (quantity === null) {
            add(row, 'quantity', 'Kolom jumlah wajib diisi.');
        } else if (Number.isNaN(quantity)) {
            add(row, 'quantity', 'Kolom jumlah harus berupa angka.');
        } else if (quantity <= 0) {
            add(row, 'quantity', 'Kolom jumlah harus lebih dari 0.');
        } else if (quantity > MAX_QUANTITY) {
            add(row, 'quantity', QUANTITY_TOO_HIGH);
        } else if (/\.\d{4,}$/.test(row.quantity.replace(',', '.'))) {
            add(row, 'quantity', 'Jumlah paling banyak 3 angka di belakang koma.');
        } else if (!decimalUnits.includes(row.unit) && !Number.isInteger(quantity)) {
            add(row, 'quantity', `Jumlah untuk satuan ${row.unit} harus bilangan bulat.`);
        }

        const price = parseRupiah(row.unit_price);
        if (price === null) {
            add(row, 'unit_price', 'Kolom harga satuan wajib diisi.');
        } else if (Number.isNaN(price)) {
            add(row, 'unit_price', 'Kolom harga satuan harus berupa bilangan bulat.');
        } else if (price > MAX_PRICE) {
            add(row, 'unit_price', priceTooHigh('harga satuan'));
        }
    });

    return errors;
}

/** Isian "data" untuk transaction.create dengan input_source "bulk". */
export function notaOperationData(rows: BulkRow[], now: Date = new Date()): Record<string, unknown> {
    const header = rows[0];

    return {
        transacted_at: (transactedAtFor(header.date, now) ?? now).toISOString(),
        sale_type: header.sale_type,
        payment_status: header.payment_status,
        paid_amount: null,
        note: null,
        customer: header.customer_uuid ? { uuid: header.customer_uuid } : null,
        items: rows.map((row) => ({
            product_uuid: row.product_uuid,
            quantity: String(parseQuantity(row.quantity)),
            unit_price: parseRupiah(row.unit_price),
            discount: 0,
        })),
    };
}

/**
 * Galat dari server ("items.0.quantity", "transacted_at", ...) menjadi [key baris, kolom].
 * Padanan BulkTransactionForm::errorTarget.
 */
export function errorTarget(field: string, rows: BulkRow[]): [string, string] {
    const headerKey = rows[0].key;
    const item = /^items\.(\d+)\.(\w+)/.exec(field);

    if (item && rows[Number(item[1])]) {
        const column = item[2] === 'quantity' ? 'quantity' : item[2] === 'product_id' ? 'product_search' : 'unit_price';

        return [rows[Number(item[1])].key, column];
    }

    if (field === 'transacted_at') return [headerKey, 'date'];
    if (field.startsWith('customer')) return [headerKey, 'customer_search'];
    if (field === 'payment_status') return [headerKey, 'payment_status'];
    if (field === 'sale_type') return [headerKey, 'sale_type'];

    return [headerKey, 'nota'];
}

/** Waktu draf disimpan, untuk teks "Draf tersimpan dd/mm/yyyy hh:mm". */
export function draftTimeLabel(iso: string): string {
    const value = localDateTime(new Date(iso));

    return `${value.slice(8, 10)}/${value.slice(5, 7)}/${value.slice(0, 4)} ${value.slice(11, 16)}`;
}
