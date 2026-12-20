// Bentuk data di database lokal perangkat (tugas 53). Sama dengan data dari /sync/pull (SyncService di server),
// ditambah kunci lokal untuk baris yang belum tersinkron.

export type LocalProduct = {
    uuid: string;
    id: number | null; // null jika dibuat di perangkat dan belum tersinkron
    name: string;
    unit: string;
    code: string | null;
    status: 'active' | 'needs_review' | 'merged' | 'inactive';
    tags: string[];
    version: number;
    created_at: string | null;
};

export type LocalProductPrice = {
    key: string; // "s:<id server>" atau "l:<id operasi>" untuk harga yang belum tersinkron
    id: number | null;
    product_uuid: string;
    sell_price: number;
    cost_price: number | null;
    effective_from: string; // ISO 8601
    note: string | null;
};

export type LocalCustomer = {
    uuid: string;
    id: number | null;
    name: string;
    phone: string | null;
    address: string | null;
    note: string | null;
    sale_type: 'retail' | 'wholesale';
    version: number;
};

export type LocalCustomerPrice = {
    key: string;
    id: number | null;
    customer_uuid: string;
    product_uuid: string;
    sell_price: number | null; // null = harga khusus dihentikan
    effective_from: string;
    note: string | null;
};

export type LocalTransactionItem = {
    product_uuid: string;
    quantity: number;
    unit: string;
    unit_price: number;
    list_price: number | null;
    customer_price: number | null;
    discount: number;
    subtotal: number;
};

export type LocalTransaction = {
    uuid: string;
    id: number | null;
    number: string | null; // null sampai tersinkron: nomor dibuat server
    transacted_at: string;
    customer_uuid: string | null;
    sale_type: 'retail' | 'wholesale';
    status: 'draft' | 'confirmed' | 'cancelled';
    payment_status: 'paid' | 'partial' | 'unpaid';
    total: number;
    paid_amount: number;
    note: string | null;
    input_source: 'form' | 'bulk';
    archived: boolean;
    version: number;
    items: LocalTransactionItem[];
};

export type OperationType =
    | 'transaction.create'
    | 'transaction.update'
    | 'transaction.delete_draft'
    | 'product.create'
    | 'product.update'
    | 'product.add_price'
    | 'customer.create'
    | 'customer.update'
    | 'customer_price.set'
    | 'customer_price.stop';

/** Perubahan yang dicatat di perangkat dan menunggu dikirim ke /sync/push. */
export type OutboxOperation = {
    seq?: number;
    id: string; // uuid operasi, dipakai server agar tidak memproses dua kali
    type: OperationType;
    entity_uuid: string; // data yang diubah operasi ini
    payload: Record<string, unknown>;
    created_at: string;
    /** Sudah pernah dikirim (tugas 70): server mungkin sudah memprosesnya, jadi isinya tidak boleh diubah lagi. */
    sent?: boolean;
};

/** Operasi yang ditolak server atau kalah konflik, untuk ditinjau pemilik (tugas 58). */
export type SyncProblem = {
    id?: number;
    op_id: string;
    type: OperationType;
    status: 'conflict' | 'rejected';
    message: string;
    errors?: Record<string, string[]>; // galat per kolom dari server (sejak tugas 55)
    payload: Record<string, unknown>;
    created_at: string;
};

export type MetaRow = { key: string; value: string | null };
