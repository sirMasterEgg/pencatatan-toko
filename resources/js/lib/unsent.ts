// Barang dan pelanggan yang dibuat di perangkat dan belum dikenal server (tugas 69). Cirinya: id masih null.
//
// Form transaksi hanya mengingat uuid barang dan pelanggan. Untuk data yang belum dikenal server, uuid saja tidak cukup:
// server menjawab "Barang tidak ditemukan." Karena itu nama dan satuannya ikut ditulis di isian operasi transaksi.
import type { LocalDatabase } from '@/lib/db';
import { priceAt } from '@/lib/local-queries';
import type { OutboxOperation } from '@/types/local';

type Row = Record<string, unknown>;
type NewData = { uuid?: string; name?: string } | null | undefined;

const isCatalogCreate = (op: OutboxOperation) => op.type === 'product.create' || op.type === 'customer.create';

/**
 * Lengkapi isian transaksi (transaction.create / transaction.update): barang dan pelanggan yang belum dikenal server
 * dikirim lengkap, kecuali jika operasi pembuatannya sendiri masih di antrean (sendOrder() mengirimnya lebih dulu).
 * Aman walaupun data yang sama ikut di beberapa transaksi: server memakai yang sudah dibuat dengan uuid itu.
 */
export async function embedUnsent(db: LocalDatabase, data: Row): Promise<Row> {
    const queued = new Set((await db.outbox.toArray()).filter(isCatalogCreate).map((op) => op.entity_uuid));

    const items = await Promise.all(
        ((data.items ?? []) as Row[]).map(async (item) => {
            const product = item.product_uuid ? await db.products.get(item.product_uuid as string) : undefined;

            if (!product || product.id !== null || queued.has(product.uuid)) {
                return item;
            }

            const { product_uuid: _uuid, ...rest } = item;
            const price = priceAt(await db.productPrices.where('product_uuid').equals(product.uuid).toArray());

            return {
                ...rest,
                new_product: {
                    uuid: product.uuid,
                    name: product.name,
                    unit: product.unit,
                    cost_price: price?.cost_price ?? null,
                },
            };
        }),
    );

    const chosen = data.customer as NewData;
    const customer = chosen?.uuid && !chosen.name ? await db.customers.get(chosen.uuid) : undefined;

    if (!customer || customer.id !== null || queued.has(customer.uuid)) {
        return { ...data, items };
    }

    return {
        ...data,
        items,
        customer: { uuid: customer.uuid, name: customer.name, phone: customer.phone, address: customer.address },
    };
}

/** Apakah antrean masih berisi operasi yang akan membuat barang atau pelanggan ini di server. */
export async function creationQueued(db: LocalDatabase, uuid: string): Promise<boolean> {
    return (await db.outbox.toArray()).some((op) => {
        const data = op.payload.data as { customer?: NewData; items?: { new_product?: NewData }[] } | undefined;

        return (
            (isCatalogCreate(op) && op.entity_uuid === uuid) ||
            (data?.customer?.uuid === uuid && !!data.customer.name) ||
            !!data?.items?.some((item) => item.new_product?.uuid === uuid)
        );
    });
}

/**
 * Urutan kirim: sesuai urutan dicatat, kecuali "barang baru" dan "pelanggan baru" yang dicatat belakangan
 * tetapi dipakai transaksi yang lebih dulu ada di antrean. Server memproses berurutan, jadi pembuatannya didahulukan.
 */
export function sendOrder(operations: OutboxOperation[]): OutboxOperation[] {
    const creates = new Map(operations.filter(isCatalogCreate).map((op) => [op.entity_uuid, op]));
    const ordered = new Set<OutboxOperation>();

    for (const op of operations) {
        const data = op.payload.data as { customer?: NewData; items?: { product_uuid?: string }[] } | undefined;

        for (const uuid of [data?.customer?.uuid, ...(data?.items ?? []).map((item) => item.product_uuid)]) {
            const create = uuid ? creates.get(uuid) : undefined;

            if (create) {
                ordered.add(create);
            }
        }

        ordered.add(op);
    }

    return [...ordered];
}
