// Navigasi di dalam mode offline (tugas 57). Tidak mengubah alamat browser: halaman /offline
// adalah satu halaman yang tampil dari cache service worker saat tidak ada internet.
export type OfflineView =
    | { name: 'home' }
    | { name: 'transaction-new' }
    | { name: 'bulk' }
    | { name: 'transactions' }
    | { name: 'transaction'; uuid: string }
    | { name: 'transaction-edit'; uuid: string }
    | { name: 'products' }
    | { name: 'product'; uuid: string }
    | { name: 'product-form'; uuid: string | null }
    | { name: 'customers' }
    | { name: 'customer'; uuid: string }
    | { name: 'customer-form'; uuid: string | null }
    | { name: 'problems' };

export type OfflineNav = {
    go(view: OfflineView): void;
    back(): void;
};
