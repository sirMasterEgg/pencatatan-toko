// Membersihkan sisa mode offline dan database lokal dari browser yang pernah membuka versi lama (tugas 82 dan 85).
// Service worker lama tetap terpasang di HP sampai dicopot dari halaman, walaupun file sw.js di server sudah dihapus.
export async function removeOfflineData(): Promise<void> {
    if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map((registration) => registration.unregister()));
    }

    if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
    }

    // Database lokal Dexie (tugas 53 sampai 84).
    indexedDB.deleteDatabase('catatan-toko');
}
