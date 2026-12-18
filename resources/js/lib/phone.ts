// Padanan App\Support\Phone::normalize() (tugas 54): "0812-3456" menjadi "628123456".
export function normalizePhone(phone: string | null | undefined): string | null {
    const digits = (phone ?? '').replace(/\D+/g, '');

    if (digits === '') {
        return null;
    }

    if (digits.startsWith('62')) {
        return digits;
    }

    if (digits.startsWith('0')) {
        return `62${digits.slice(1)}`;
    }

    if (digits.startsWith('8')) {
        return `62${digits}`;
    }

    return digits;
}
