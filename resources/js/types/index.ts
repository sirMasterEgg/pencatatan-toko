// Tipe data bersama halaman React (tugas 43).

/** Nilai App\Enums\Permission, ditambah 'users.manage' yang hanya dimiliki grup Pemilik. */
export type Permission =
    | 'transactions.record'
    | 'transactions.prices'
    | 'transactions.cancel'
    | 'transactions.bulk'
    | 'products.view'
    | 'products.cost'
    | 'products.manage'
    | 'customers.manage'
    | 'customers.prices'
    | 'reports.view'
    | 'settings.manage'
    | 'users.manage';

/** Satu hak akses di form grup dan pengguna, dari App\Enums\Permission::options(). */
export type PermissionOption = { value: string; label: string; description: string | null; requires: string | null };

export type SharedProps = {
    appName: string;
    shop: { units: string[]; decimal_units: string[]; unit_colors: Record<string, string> };
    auth: { user: { id: number; name: string } | null; permissions: Permission[] };
    flash: { success: string | null; error: string | null };
    errors: Record<string, string>;
};

/** Pilihan untuk <select>: nilai yang dikirim dan label di layar. */
export type Option = { value: string; label: string };

/** Hasil paginate() Laravel yang dikirim ke React. */
export type Paginated<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    total: number;
    prev_page_url: string | null;
    next_page_url: string | null;
};

/** Ringkasan transaksi dari App\Support\Props::transactionSummary() (tugas 44). */
export type TransactionSummary = {
    id: number;
    number: string;
    total: number;
    remaining: number;
    date: string;
    time: string;
    customer_name: string | null;
    payment_status: 'paid' | 'partial' | 'unpaid';
    payment_status_label: string;
};

/** Satu baris barang terlaris dari DailyReportService (tugas 37). */
export type TopProduct = {
    product_id: number;
    name: string;
    unit: string;
    quantity: number;
    revenue: number;
};

/** Hasil App\Support\Props::dailyReport() (tugas 44). */
export type DailyReport = {
    date: string;
    date_label: string;
    revenue: number;
    transaction_count: number;
    average: number;
    unpaid_total: number;
    unpaid_count: number;
    cancelled_count: number;
    new_products_count: number;
    top_products_retail: TopProduct[];
    top_products_wholesale: TopProduct[];
    transactions: TransactionSummary[];
};

/** Hasil App\Support\Props::outstanding() (tugas 44). */
export type Outstanding = {
    count: number;
    total: number;
    transactions: TransactionSummary[];
};

/** Satu baris daftar barang dari App\Support\Props::productRow() (tugas 45). */
export type ProductRow = {
    id: number;
    name: string;
    unit: string;
    status: 'active' | 'needs_review' | 'merged' | 'inactive';
    status_label: string;
    sell_price: number | null;
    tags: string[];
    sold_quantity: number | null;
};

/** Barang dari App\Support\Props::product() (tugas 46). */
export type Product = {
    id: number;
    name: string;
    unit: string;
    code: string | null;
    status: 'active' | 'needs_review' | 'merged' | 'inactive';
    status_label: string;
    tags: string[];
    sell_price: number | null;
    cost_price: number | null;
    /** Ongkos kirim + bongkar ditambahkan ke harga modal barang ini. */
    include_handling_cost: boolean;
    /** Ongkos khusus barang ini, atau null jika memakai ongkos umum toko. */
    handling_cost_override: number | null;
    /** Ongkos umum toko. */
    default_handling_cost: number;
    /** Ongkos yang ditambahkan: ongkos khusus atau ongkos umum jika dinyalakan, 0 jika tidak. */
    handling_cost: number;
    cost_with_handling: number | null;
};

/** Pelanggan dari App\Support\Props::customer() (tugas 48). */
export type Customer = {
    id: number;
    name: string;
    display_name: string;
    phone: string | null;
    address: string | null;
    note: string | null;
    sale_type: 'retail' | 'wholesale';
    sale_type_label: string;
};

/** Satu baris daftar transaksi dari App\Support\Props::transactionRow() (tugas 49). */
export type TransactionRow = {
    id: number;
    number: string;
    total: number;
    remaining: number;
    transacted_at: string;
    customer_name: string | null;
    status: 'draft' | 'confirmed' | 'cancelled';
    status_label: string;
    payment_status: 'paid' | 'partial' | 'unpaid';
    payment_status_label: string;
    sale_type: 'retail' | 'wholesale';
    sale_type_label: string;
    archived: boolean;
};

/** Item transaksi di halaman detail (tugas 49). */
export type TransactionItemDetail = {
    id: number;
    product_id: number;
    product_name: string;
    quantity: number;
    unit: string;
    unit_price: number;
    list_price: number | null;
    customer_price: number | null;
    discount: number;
    subtotal: number;
};

/** Detail transaksi dari App\Support\Props::transactionDetail() (tugas 49). */
export type TransactionDetail = TransactionRow & {
    paid_amount: number;
    note: string | null;
    /** Nama pencatat, atau null untuk transaksi lama. */
    created_by: string | null;
    customer: { id: number; display_name: string; phone: string | null } | null;
    cancelled_at: string | null;
    cancel_reason: string | null;
    archived_at: string | null;
    editable: boolean;
    items: TransactionItemDetail[];
};

/** Barang yang bisa dipilih di form transaksi (tugas 83). prices urut dari yang terbaru. */
export type CatalogProduct = {
    id: number;
    name: string;
    unit: string;
    prices: { sell_price: number; effective_from: string }[];
};

export type CatalogCustomer = {
    id: number;
    name: string;
    phone: string | null;
    address: string | null;
    sale_type: 'retail' | 'wholesale';
};

/** Barang, pelanggan, dan harga pelanggan dari App\Services\FormCatalogService (tugas 81 dan 83). */
export type FormCatalog = {
    products: CatalogProduct[];
    customers: CatalogCustomer[];
    customer_prices: {
        customer_id: number;
        product_id: number;
        sell_price: number | null; // null: harga khusus dihentikan
        effective_from: string;
    }[];
};

/** Transaksi untuk form ubah dari App\Support\Props::transactionForm() (tugas 83). */
export type TransactionFormData = {
    id: number;
    uuid: string;
    version: number;
    number: string;
    status: 'draft' | 'confirmed';
    transacted_at: string; // "YYYY-MM-DDTHH:mm"
    sale_type: 'retail' | 'wholesale';
    payment_status: 'paid' | 'partial' | 'unpaid';
    paid_amount: number;
    note: string | null;
    customer: { id: number; display_name: string; phone: string | null } | null;
    items: {
        product_id: number;
        product_name: string;
        unit: string;
        quantity: number;
        unit_price: number;
        discount: number;
        list_price: number | null; // harga umum saat ini
        customer_price: number | null; // harga pelanggan saat ini
    }[];
};
