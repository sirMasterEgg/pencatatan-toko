// Padanan App\Support\Format dan App\Support\Parse untuk halaman React (tugas 43).
// Hasilnya harus sama persis dengan versi PHP.

type NumberLike = number | string | null | undefined;

function groupThousands(digits: string): string {
    return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function toNumber(value: NumberLike): number {
    const n = typeof value === 'number' ? value : Number(value ?? 0);

    return Number.isFinite(n) ? n : 0;
}

/** 248000 menjadi "Rp248.000", -5000 menjadi "Rp-5.000". Sama dengan Format::rupiah(). */
export function rupiah(amount: NumberLike): string {
    const n = Math.round(toNumber(amount));

    return 'Rp' + (n < 0 ? '-' : '') + groupThousands(String(Math.abs(n)));
}

/** 15000 menjadi "15.000", kosong tetap kosong. Sama dengan Format::thousands(). */
export function thousands(value: NumberLike): string {
    if (value === null || value === undefined || value === '') {
        return '';
    }

    if (typeof value === 'string' && !/^-?\d+(\.\d+)?$/.test(value)) {
        return value;
    }

    const n = Math.round(toNumber(value));

    return (n < 0 ? '-' : '') + groupThousands(String(Math.abs(n)));
}

/** 2 menjadi "2", 1234.5 menjadi "1.234,5". Sama dengan Format::quantity(). */
export function quantity(value: NumberLike): string {
    const [whole, fraction] = toNumber(value).toFixed(3).split('.');
    const text = `${groupThousands(whole)},${fraction}`;

    return text.replace(/0+$/, '').replace(/,$/, '');
}

/** Jumlah untuk kolom form: "0.500" menjadi "0,5", tanpa titik ribuan. Sama dengan Format::quantityInput(). */
export function quantityInput(value: NumberLike): string {
    return toNumber(value).toFixed(3).replace('.', ',').replace(/0+$/, '').replace(/,$/, '');
}

/** "15.000" menjadi 15000, kosong menjadi null, bukan angka menjadi NaN. Sama dengan Parse::rupiah(). */
export function parseRupiah(value: string | number | null | undefined): number | null {
    if (value === null || value === undefined) {
        return null;
    }

    const text = String(value).replace(/[.\s]/g, '');

    if (text === '') {
        return null;
    }

    return /^\d+$/.test(text) ? Number(text) : Number.NaN;
}

/** "0,5" dan "0.5" menjadi 0.5, kosong menjadi null, bukan angka menjadi NaN. Sama dengan Parse::quantity(). */
export function parseQuantity(value: string | number | null | undefined): number | null {
    if (value === null || value === undefined) {
        return null;
    }

    const text = String(value).replace(/\s/g, '').replace(',', '.');

    if (text === '') {
        return null;
    }

    return /^\d+(\.\d+)?$/.test(text) ? Number(text) : Number.NaN;
}

/** Isian uang saat diketik: "15000" menjadi "15.000" (padanan rupiah.js). */
export function formatRupiahTyping(text: string): string {
    const digits = text.replace(/\D/g, '').replace(/^0+(?=\d)/, '');

    return groupThousands(digits);
}
