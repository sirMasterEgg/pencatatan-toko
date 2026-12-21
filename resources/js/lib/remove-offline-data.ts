// Membersihkan sisa mode offline (tugas 52 sampai 81) dari browser yang pernah membuka versi lama (tugas 82).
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
}
