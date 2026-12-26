// Logika form transaksi (tugas 55, disimpan langsung ke server sejak tugas 83): keadaan form, hitungan, validasi, dan kiriman.
// Pesan galat sama dengan TransactionService::validate di server. Server tetap memvalidasi ulang.
import { parseQuantity, parseRupiah, quantityInput, thousands } from '@/lib/format';
import { MAX_PRICE, MAX_QUANTITY, priceTooHigh, QUANTITY_TOO_HIGH } from '@/lib/limits';
import type { TransactionFormData } from '@/types';

export type SaveStatus = 'confirmed' | 'draft';

export type PriceMode = 'this_only' | 'new_price' | 'customer_price';

export type FormRow = {
    key: string; // kunci React, bukan uuid barang
    mode: 'search' | 'existing' | 'new';
    search: string;
    product_id: number | null; // barang lama. null untuk barang baru
    name: string;
    unit: string;
    list_price: number | null; // harga umum saat ini
    customer_price: number | null; // harga pelanggan saat ini
    cost_price: string; // barang baru
    quantity: string;
    unit_price: string;
    discount: string;
    price_mode: PriceMode;
};

export type CustomerMode = 'none' | 'existing' | 'new';

export type FormState = {
    uuid: string; // dibuat saat form kosong dibuka, agar kiriman ulang tidak membuat transaksi ganda
    transactionId: number | null; // null untuk transaksi baru
    originalStatus: 'draft' | 'confirmed' | null;
    version: number | null; // versi transaksi saat form ubah dibuka
    transactedAt: string; // nilai kolom datetime-local, "YYYY-MM-DDTHH:mm"
    autoTime: boolean;
    saleType: 'retail' | 'wholesale';
    paymentStatus: 'paid' | 'partial' | 'unpaid';
    paidAmount: string;
    note: string;
    customerMode: CustomerMode;
    customerId: number | null;
    customerLabel: string;
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    items: FormRow[];
};

export type FormErrors = Record<string, string>;

const pad = (n: number) => String(n).padStart(2, '0');

/** Waktu perangkat dalam format kolom datetime-local. */
export function localDateTime(date: Date = new Date()): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function newKey(): string {
    return crypto.randomUUID();
}

export function emptyRow(): FormRow {
    return {
        key: newKey(),
        mode: 'search',
        search: '',
        product_id: null,
        name: '',
        unit: '',
        list_price: null,
        customer_price: null,
        cost_price: '',
        quantity: '1',
        unit_price: '',
        discount: '0',
        price_mode: 'this_only',
    };
}

export function emptyForm(now: Date = new Date()): FormState {
    return {
        uuid: crypto.randomUUID(),
        transactionId: null,
        originalStatus: null,
        version: null,
        transactedAt: localDateTime(now),
        autoTime: true,
        saleType: 'retail',
        paymentStatus: 'paid',
        paidAmount: '',
        note: '',
        customerMode: 'none',
        customerId: null,
        customerLabel: '',
        customerName: '',
        customerPhone: '',
        customerAddress: '',
        items: [emptyRow()],
    };
}

/** Baris kosong: mode cari dan belum diketik (tugas 38). */
export function isBlankRow(row: FormRow): boolean {
    return row.mode === 'search' && row.search.trim() === '';
}

/** Selalu tepat satu baris kosong di paling bawah (tugas 38). */
export function ensureTrailingRow(items: FormRow[]): FormRow[] {
    const last = items.at(-1);

    return last && isBlankRow(last) ? items : [...items, emptyRow()];
}

/** Isi form untuk dibandingkan (sudah diubah atau belum), tanpa baris kosong dan waktu yang berjalan sendiri. */
export function formContent(state: FormState): string {
    return JSON.stringify({
        ...state,
        transactedAt: state.autoTime ? null : state.transactedAt,
        items: state.items.filter((row) => !isBlankRow(row)),
    });
}

/** Padanan TransactionService::calculateSubtotal. */
export function calculateSubtotal(quantity: number, unitPrice: number, discount = 0): number {
    return Math.round(quantity * unitPrice) - discount;
}

export function rowSubtotal(row: FormRow): number {
    const quantity = parseQuantity(row.quantity);
    const unitPrice = parseRupiah(row.unit_price);

    if (quantity === null || Number.isNaN(quantity) || unitPrice === null || Number.isNaN(unitPrice)) {
        return 0;
    }

    const discount = parseRupiah(row.discount);

    return calculateSubtotal(quantity, unitPrice, discount === null || Number.isNaN(discount) ? 0 : discount);
}

export function total(state: FormState): number {
    return state.items.reduce((sum, row) => sum + rowSubtotal(row), 0);
}

/** Sisa yang belum dibayar untuk status "Sebagian". */
export function remaining(state: FormState): number {
    const paid = parseRupiah(state.paidAmount);

    return Math.max(0, total(state) - (paid === null || Number.isNaN(paid) ? 0 : paid));
}

/** Pilihan "Hanya nota ini / Jadikan harga baru / Jadikan harga pelanggan" tampil jika harga diketik beda dari acuan. */
export function needsPriceChoice(row: FormRow): boolean {
    const typed = parseRupiah(row.unit_price);
    const reference = row.customer_price ?? row.list_price;

    return (
        row.mode === 'existing' &&
        row.list_price !== null &&
        typed !== null &&
        !Number.isNaN(typed) &&
        typed !== reference
    );
}

/**
 * Setelah pelanggan berganti: baris yang harganya belum diubah mengikuti acuan baru
 * (harga pelanggan, atau harga umum). customerPriceOf: harga pelanggan baru untuk satu barang.
 */
export function applyCustomerPrices(
    state: FormState,
    customerPriceOf: (productId: number) => number | null,
): FormRow[] {
    return state.items.map((row) => {
        if (row.mode !== 'existing' || row.product_id === null) {
            return row;
        }

        const oldReference = row.customer_price ?? row.list_price;
        const customerPrice = customerPriceOf(row.product_id);
        const next = { ...row, customer_price: customerPrice };

        if (parseRupiah(row.unit_price) === oldReference) {
            next.unit_price = thousands(customerPrice ?? row.list_price);
        }

        if (row.price_mode === 'customer_price' && state.customerMode === 'none') {
            next.price_mode = 'this_only';
        }

        return next;
    });
}

/** "+ Pelanggan baru": teks berupa angka masuk ke Nomor HP, selain itu ke Nama. */
export function newCustomerFromSearch(search: string): { customerName: string; customerPhone: string } {
    return /^[\d\s+-]+$/.test(search)
        ? { customerName: '', customerPhone: search }
        : { customerName: search, customerPhone: '' };
}

/** Baris yang akan disimpan: semua kecuali baris kosong. */
export function filledRows(items: FormRow[]): FormRow[] {
    return items.filter((row) => !isBlankRow(row));
}

/**
 * Validasi sebelum menyimpan. Kunci galat memakai nomor baris di antara baris terisi,
 * sama seperti kunci galat dari server (items.<n>.quantity).
 */
export function validateForm(state: FormState, decimalUnits: string[], now: Date = new Date()): FormErrors {
    const errors: FormErrors = {};
    const rows = filledRows(state.items);

    rows.forEach((row, i) => {
        if (row.mode === 'search') {
            errors[`items.${i}.search`] = 'Pilih barang dari daftar atau buat sebagai barang baru.';
        }
    });

    if (Object.keys(errors).length > 0) {
        return errors;
    }

    if (rows.length === 0) {
        return { items: 'Pilih atau buat barang terlebih dahulu.' };
    }

    if (!state.autoTime && Date.parse(state.transactedAt) > now.getTime()) {
        errors.transacted_at = 'Tanggal transaksi tidak boleh di masa depan.';
    }

    if (state.customerMode === 'new' && state.customerName.trim() === '') {
        errors['customer.name'] = 'Kolom nama pelanggan wajib diisi.';
    }

    rows.forEach((row, i) => {
        if (row.mode === 'new' && row.name.trim() === '') {
            errors[`items.${i}.new_product.name`] = 'Kolom nama barang wajib diisi.';
        }

        const quantity = parseQuantity(row.quantity);
        if (quantity === null) {
            errors[`items.${i}.quantity`] = 'Kolom jumlah wajib diisi.';
        } else if (Number.isNaN(quantity)) {
            errors[`items.${i}.quantity`] = 'Kolom jumlah harus berupa angka.';
        } else if (quantity <= 0) {
            errors[`items.${i}.quantity`] = 'Kolom jumlah harus lebih dari 0.';
        } else if (quantity > MAX_QUANTITY) {
            errors[`items.${i}.quantity`] = QUANTITY_TOO_HIGH;
        } else if (/\.\d{4,}$/.test(String(row.quantity).replace(',', '.'))) {
            errors[`items.${i}.quantity`] = 'Jumlah paling banyak 3 angka di belakang koma.';
        } else if (!decimalUnits.includes(row.unit) && !Number.isInteger(quantity)) {
            errors[`items.${i}.quantity`] = `Jumlah untuk satuan ${row.unit} harus bilangan bulat.`;
        }

        const unitPrice = parseRupiah(row.unit_price);
        if (unitPrice === null) {
            errors[`items.${i}.unit_price`] = 'Kolom harga satuan wajib diisi.';
        } else if (Number.isNaN(unitPrice)) {
            errors[`items.${i}.unit_price`] = 'Kolom harga satuan harus berupa bilangan bulat.';
        } else if (unitPrice > MAX_PRICE) {
            errors[`items.${i}.unit_price`] = priceTooHigh('harga satuan');
        }

        if (row.mode === 'new' && (parseRupiah(row.cost_price) ?? 0) > MAX_PRICE) {
            errors[`items.${i}.new_product.cost_price`] = priceTooHigh('harga modal');
        }

        const discount = parseRupiah(row.discount);
        if (discount !== null && Number.isNaN(discount)) {
            errors[`items.${i}.discount`] = 'Kolom diskon harus berupa bilangan bulat.';
        } else if (!errors[`items.${i}.quantity`] && !errors[`items.${i}.unit_price`] && rowSubtotal(row) < 0) {
            errors[`items.${i}.discount`] = 'Diskon melebihi nilai baris.';
        }

        if (row.price_mode === 'customer_price' && state.customerMode === 'none') {
            errors[`items.${i}.price_mode`] = 'Pilih pelanggan dulu untuk menyimpan harga pelanggan.';
        }
    });

    if (state.paymentStatus === 'partial') {
        const paid = parseRupiah(state.paidAmount);

        if (paid === null || Number.isNaN(paid) || paid < 1) {
            errors.paid_amount = 'Isi nominal yang sudah dibayar.';
        } else if (paid >= total(state)) {
            errors.paid_amount = 'Nominal dibayar harus kurang dari total. Pilih "Lunas" jika sudah dibayar penuh.';
        }
    }

    return errors;
}

/**
 * Kiriman ke POST /transactions (transaksi baru) atau PUT /transactions/{id} (ubah). Kunci galat dari server memakai
 * nomor baris yang sama dengan validateForm(). transacted_at null: tanggal berjalan, server memakai waktunya sendiri.
 */
export function formPayload(state: FormState, status: SaveStatus, startNew = false) {
    return {
        uuid: state.uuid,
        version: state.version,
        status,
        start_new: startNew,
        transacted_at: state.autoTime ? null : state.transactedAt,
        sale_type: state.saleType,
        payment_status: state.paymentStatus,
        paid_amount: state.paymentStatus === 'partial' ? parseRupiah(state.paidAmount) : null,
        note: state.note.trim() === '' ? null : state.note,
        customer:
            state.customerMode === 'existing'
                ? { id: state.customerId }
                : state.customerMode === 'new'
                  ? { name: state.customerName, phone: state.customerPhone, address: state.customerAddress }
                  : null,
        items: filledRows(state.items).map((row) => {
            const base = {
                quantity: String(parseQuantity(row.quantity)),
                unit_price: parseRupiah(row.unit_price),
                discount: parseRupiah(row.discount) ?? 0,
            };

            return row.mode === 'existing'
                ? { ...base, product_id: row.product_id, price_mode: row.price_mode }
                : {
                      ...base,
                      new_product: { name: row.name, unit: row.unit, cost_price: parseRupiah(row.cost_price) },
                  };
        }),
    };
}

/** Isi form ubah dari transaksi yang dikirim server (App\Support\Props::transactionForm()). */
export function formFromTransaction(transaction: TransactionFormData): FormState {
    const { customer } = transaction;

    return {
        ...emptyForm(),
        uuid: transaction.uuid,
        transactionId: transaction.id,
        originalStatus: transaction.status,
        version: transaction.version,
        transactedAt: transaction.transacted_at,
        autoTime: false,
        // Jenis penjualan asli nota, bukan jenis bawaan pelanggan.
        saleType: transaction.sale_type,
        paymentStatus: transaction.payment_status,
        paidAmount: transaction.payment_status === 'partial' ? thousands(transaction.paid_amount) : '',
        note: transaction.note ?? '',
        customerMode: customer ? 'existing' : 'none',
        customerId: customer?.id ?? null,
        customerLabel: customer
            ? customer.phone
                ? `${customer.display_name} (${customer.phone})`
                : customer.display_name
            : '',
        items: ensureTrailingRow(
            transaction.items.map((item) => ({
                ...emptyRow(),
                mode: 'existing',
                product_id: item.product_id,
                name: item.product_name,
                unit: item.unit,
                list_price: item.list_price,
                customer_price: item.customer_price,
                quantity: quantityInput(item.quantity),
                unit_price: thousands(item.unit_price),
                discount: thousands(item.discount),
            })),
        ),
    };
}
