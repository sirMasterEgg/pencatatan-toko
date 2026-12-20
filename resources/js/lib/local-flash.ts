// Pesan sukses dari proses di browser (tugas 55), ditampilkan sekali di halaman berikutnya
// bersama pesan flash dari server. Disimpan di sessionStorage, jadi hilang saat tab ditutup.
const KEY = 'catatan-toko:flash';

export function setLocalFlash(message: string): void {
    sessionStorage.setItem(KEY, message);
}

export function takeLocalFlash(): string | null {
    const message = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);

    return message;
}
