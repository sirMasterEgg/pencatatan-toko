// Tambah dan ubah barang, pelanggan, dan harga di perangkat (tugas 57).
// Data ditulis ke database lokal lalu dicatat di outbox. Validasi sama dengan server
// (ProductController, CustomerController, CustomerPriceController); server tetap memvalidasi ulang.
import type { LocalDatabase } from '@/lib/db';
import { parseRupiah } from '@/lib/format';
import { MAX_PRICE, priceTooHigh } from '@/lib/limits';
import { priceAt } from '@/lib/local-queries';
import { normalizePhone } from '@/lib/phone';
import { enqueue, newId } from '@/lib/sync';
import { creationQueued } from '@/lib/unsent';
import type { LocalCustomer, LocalProduct } from '@/types/local';

export type FieldErrors = Record<string, string>;

const normalizeText = (value: string) => value.trim().replace(/\s+/g, ' ').toUpperCase();

/** Padanan ProductService::normalizeTags: rapikan, buang kosong dan ganda (tanpa beda huruf besar/kecil). */
export function normalizeTags(tags: string[]): string[] {
    const result: string[] = [];

    for (const tag of tags) {
        const name = tag.replace(/\s+/g, ' ').trim();

        if (name !== '' && !result.some((existing) => existing.toLowerCase() === name.toLowerCase())) {
            result.push(name);
        }
    }

    return result;
}

export type ProductInput = {
    name: string;
    unit: string;
    tags: string[];
    code: string;
    sell_price: string;
    cost_price: string;
    status: string;
};

async function validateProduct(
    db: LocalDatabase,
    input: ProductInput,
    units: string[],
    current: LocalProduct | null,
): Promise<FieldErrors> {
    const errors: FieldErrors = {};
    const tags = normalizeTags(input.tags);

    if (input.name.trim() === '') {
        errors.name = 'Kolom nama wajib diisi.';
    }

    if (!units.includes(input.unit)) {
        errors.unit = 'Kolom satuan wajib diisi.';
    }

    if (tags.length > 10) {
        errors.tags = 'Tag paling banyak 10.';
    } else if (tags.some((tag) => tag.length > 50)) {
        errors.tags = 'Nama tag paling banyak 50 huruf.';
    }

    if (current === null) {
        const sell = parseRupiah(input.sell_price);
        if (sell === null) {
            errors.sell_price = 'Kolom harga jual wajib diisi.';
        } else if (Number.isNaN(sell)) {
            errors.sell_price = 'Kolom harga jual harus berupa bilangan bulat.';
        } else if (sell > MAX_PRICE) {
            errors.sell_price = priceTooHigh('harga jual');
        }

        const cost = parseRupiah(input.cost_price);
        if (cost !== null && Number.isNaN(cost)) {
            errors.cost_price = 'Kolom harga modal harus berupa bilangan bulat.';
        } else if (cost !== null && cost > MAX_PRICE) {
            errors.cost_price = priceTooHigh('harga modal');
        }
    }

    if (!errors.name && !errors.unit) {
        const name = input.name.trim().toLowerCase();
        const same = await db.products
            .filter(
                (p) =>
                    p.uuid !== current?.uuid &&
                    p.unit === input.unit &&
                    p.name.toLowerCase() === name &&
                    (p.status === 'active' || p.status === 'needs_review'),
            )
            .first();

        if (same) {
            errors.name = 'Barang dengan nama dan satuan ini sudah ada.';
        }
    }

    // Satuan barang yang sudah dipakai di transaksi (yang ada di HP) tidak bisa diubah. Server memeriksa ulang semua transaksi.
    if (
        current &&
        input.unit !== current.unit &&
        (await db.transactions.filter((t) => t.items.some((item) => item.product_uuid === current.uuid)).count()) > 0
    ) {
        errors.unit = 'Satuan tidak bisa diubah karena barang sudah dipakai di transaksi.';
    }

    const code = input.code.trim();
    if (code !== '' && (await db.products.filter((p) => p.uuid !== current?.uuid && p.code === code).count()) > 0) {
        errors.code = 'Kode sudah dipakai.';
    }

    return errors;
}

/** Tambah barang (create) atau ubah barang (current berisi barang lama). Mengembalikan galat, atau {} jika tersimpan. */
export async function saveProduct(
    db: LocalDatabase,
    input: ProductInput,
    units: string[],
    current: LocalProduct | null,
    now: Date = new Date(),
): Promise<{ errors: FieldErrors; uuid: string }> {
    const errors = await validateProduct(db, input, units, current);
    const uuid = current?.uuid ?? crypto.randomUUID();

    if (Object.keys(errors).length > 0) {
        return { errors, uuid };
    }

    const tags = normalizeTags(input.tags);
    const code = input.code.trim() === '' ? null : input.code.trim();

    await db.transaction('rw', [db.products, db.productPrices, db.outbox], async () => {
        if (current === null) {
            await db.products.put({
                uuid,
                id: null,
                name: normalizeText(input.name),
                unit: input.unit,
                code,
                status: 'active',
                tags,
                version: 1,
                created_at: now.toISOString(),
            });
            await db.productPrices.put({
                key: `l:p:${uuid}`,
                id: null,
                product_uuid: uuid,
                sell_price: parseRupiah(input.sell_price) ?? 0,
                cost_price: parseRupiah(input.cost_price),
                effective_from: now.toISOString(),
                note: null,
            });
            await enqueue(db, 'product.create', uuid, {
                uuid,
                name: input.name,
                unit: input.unit,
                tags,
                code,
                sell_price: input.sell_price,
                cost_price: input.cost_price,
                effective_from: now.toISOString(),
            });
        } else {
            const status =
                current.status === 'needs_review' ? current.status : (input.status as LocalProduct['status']);
            const id = (await db.products.get(uuid))?.id ?? current.id; // terisi jika sinkron selesai saat form terbuka (tugas 70)
            await db.products.put({
                ...current,
                id,
                name: normalizeText(input.name),
                unit: input.unit,
                code,
                tags,
                status,
            });

            // Barang yang belum dikenal server (ditolak, tugas 58) dikirim lagi sebagai barang baru, dengan harga dari HP (tugas 69).
            if (id === null && !(await creationQueued(db, uuid))) {
                const price = priceAt(await db.productPrices.where('product_uuid').equals(uuid).toArray());
                await enqueue(db, 'product.create', uuid, {
                    uuid,
                    name: input.name,
                    unit: input.unit,
                    tags,
                    code,
                    sell_price: price?.sell_price ?? null,
                    cost_price: price?.cost_price ?? null,
                    effective_from: price?.effective_from ?? now.toISOString(),
                });

                return;
            }

            await enqueue(db, 'product.update', uuid, {
                uuid,
                base_version: current.version,
                name: input.name,
                unit: input.unit,
                tags,
                code,
                ...(current.status === 'needs_review' ? {} : { status: input.status }),
            });
        }
    });

    return { errors: {}, uuid };
}

/** "Tambah harga baru" (padanan ProductPriceController). Berlaku sejak waktu dicatat di perangkat. */
export async function addProductPrice(
    db: LocalDatabase,
    productUuid: string,
    input: { sell_price: string; cost_price: string; note: string },
    now: Date = new Date(),
): Promise<FieldErrors> {
    const sell = parseRupiah(input.sell_price);
    const cost = parseRupiah(input.cost_price);

    if (sell === null) return { sell_price: 'Kolom harga jual wajib diisi.' };
    if (Number.isNaN(sell)) return { sell_price: 'Kolom harga jual harus berupa bilangan bulat.' };
    if (sell > MAX_PRICE) return { sell_price: priceTooHigh('harga jual') };
    if (cost !== null && Number.isNaN(cost)) return { cost_price: 'Kolom harga modal harus berupa bilangan bulat.' };
    if (cost !== null && cost > MAX_PRICE) return { cost_price: priceTooHigh('harga modal') };

    const id = newId();
    const note = input.note.trim() === '' ? null : input.note.trim();

    await db.transaction('rw', [db.productPrices, db.outbox], async () => {
        await db.productPrices.put({
            key: `l:${id}`,
            id: null,
            product_uuid: productUuid,
            sell_price: sell,
            cost_price: cost,
            effective_from: now.toISOString(),
            note,
        });
        await enqueue(
            db,
            'product.add_price',
            productUuid,
            { product_uuid: productUuid, sell_price: sell, cost_price: cost, note, effective_from: now.toISOString() },
            id,
        );
    });

    return {};
}

export type CustomerInput = { name: string; phone: string; address: string; sale_type: string; note: string };

/** Tambah atau ubah pelanggan (padanan CustomerController::validated). */
export async function saveCustomer(
    db: LocalDatabase,
    input: CustomerInput,
    current: LocalCustomer | null,
): Promise<{ errors: FieldErrors; uuid: string }> {
    const uuid = current?.uuid ?? crypto.randomUUID();
    const phone = normalizePhone(input.phone);
    const errors: FieldErrors = {};

    if (input.name.trim() === '') {
        errors.name = 'Kolom nama wajib diisi.';
    }

    if (phone !== null && (await db.customers.filter((c) => c.uuid !== uuid && c.phone === phone).count()) > 0) {
        errors.phone = 'Nomor HP ini sudah dipakai pelanggan lain.';
    }

    if (Object.keys(errors).length > 0) {
        return { errors, uuid };
    }

    const record: LocalCustomer = {
        uuid,
        id: current?.id ?? null,
        name: normalizeText(input.name),
        phone,
        address: input.address.trim() === '' ? null : normalizeText(input.address),
        note: input.note.trim() === '' ? null : input.note.trim(),
        sale_type: input.sale_type === 'wholesale' ? 'wholesale' : 'retail',
        version: current?.version ?? 1,
    };
    const payload = {
        uuid,
        name: input.name,
        phone: input.phone,
        address: input.address,
        note: input.note,
        sale_type: record.sale_type,
    };

    await db.transaction('rw', [db.customers, db.outbox], async () => {
        record.id = (await db.customers.get(uuid))?.id ?? record.id; // terisi jika sinkron selesai saat form terbuka (tugas 70)
        await db.customers.put(record);
        // Pelanggan yang belum dikenal server (ditolak, tugas 58) dikirim lagi sebagai pelanggan baru (tugas 69).
        const create = current === null || (record.id === null && !(await creationQueued(db, uuid)));
        await enqueue(
            db,
            create ? 'customer.create' : 'customer.update',
            uuid,
            create ? payload : { ...payload, base_version: current.version },
        );
    });

    return { errors: {}, uuid };
}

/** Harga khusus pelanggan (padanan CustomerPriceController::store), atau hentikan (sell_price null). */
export async function setCustomerPrice(
    db: LocalDatabase,
    customerUuid: string,
    productUuid: string,
    input: { sell_price: string | null; note: string },
    now: Date = new Date(),
): Promise<FieldErrors> {
    const stop = input.sell_price === null;
    const sell = stop ? null : parseRupiah(input.sell_price);

    if (!stop && sell === null) return { sell_price: 'Kolom harga pelanggan wajib diisi.' };
    if (!stop && Number.isNaN(sell)) return { sell_price: 'Kolom harga pelanggan harus berupa bilangan bulat.' };
    if (sell !== null && sell > MAX_PRICE) return { sell_price: priceTooHigh('harga pelanggan') };

    const id = newId();
    const note = stop ? 'Harga khusus dihentikan' : input.note.trim() === '' ? null : input.note.trim();

    await db.transaction('rw', [db.customerPrices, db.outbox], async () => {
        await db.customerPrices.put({
            key: `l:${id}`,
            id: null,
            customer_uuid: customerUuid,
            product_uuid: productUuid,
            sell_price: sell,
            effective_from: now.toISOString(),
            note,
        });
        await enqueue(
            db,
            stop ? 'customer_price.stop' : 'customer_price.set',
            customerUuid,
            {
                customer_uuid: customerUuid,
                product_uuid: productUuid,
                ...(stop ? {} : { sell_price: sell, note }),
                effective_from: now.toISOString(),
            },
            id,
        );
    });

    return {};
}
