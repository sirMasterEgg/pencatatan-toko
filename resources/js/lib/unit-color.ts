// Warna lencana satuan. Pemilik memilih satu warna dasar per satuan di halaman Pengaturan; warna teks, latar, dan garis
// tepinya dihitung dari situ, agar tulisannya tetap terbaca walau warna yang dipilih sangat muda.

/** Rekomendasi di pemilih warna. Hijau dan kuning tidak ada, karena dipakai lencana status. */
export const RECOMMENDED_COLORS = [
    { name: 'Biru', value: '#2563eb' },
    { name: 'Oranye', value: '#ea580c' },
    { name: 'Ungu', value: '#9333ea' },
    { name: 'Merah muda', value: '#db2777' },
    { name: 'Toska', value: '#0d9488' },
    { name: 'Merah', value: '#dc2626' },
    { name: 'Biru langit', value: '#0284c7' },
    { name: 'Cokelat', value: '#78350f' },
] as const;

const MIN_CONTRAST = 7; // WCAG AAA

type Rgb = [number, number, number];

function parse(hex: string): Rgb {
    return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16)) as Rgb;
}

function toHex(rgb: Rgb): string {
    return `#${rgb.map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('')}`;
}

/** Campuran dua warna. amount 0 = from, 1 = to. */
function mix(from: Rgb, to: Rgb, amount: number): Rgb {
    return from.map((channel, i) => channel + (to[i] - channel) * amount) as Rgb;
}

function luminance(rgb: Rgb): number {
    const [r, g, b] = rgb.map((channel) => {
        const c = channel / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Rasio kontras WCAG dua warna heks, 1 sampai 21. */
export function contrast(a: string, b: string): number {
    const [light, dark] = [luminance(parse(a)), luminance(parse(b))].sort((x, y) => y - x);
    return (light + 0.05) / (dark + 0.05);
}

/** Warna teks, latar, dan garis tepi lencana dari satu warna dasar "#rrggbb". */
export function badgeColors(color: string): { color: string; backgroundColor: string; borderColor: string } {
    const base = parse(color);
    const white: Rgb = [255, 255, 255];
    const backgroundColor = toHex(mix(base, white, 0.88));
    let text = toHex(base);
    for (let step = 1; step <= 20 && contrast(text, backgroundColor) < MIN_CONTRAST; step++) {
        text = toHex(mix(base, [0, 0, 0], step / 20));
    }

    return { color: text, backgroundColor, borderColor: toHex(mix(base, white, 0.55)) };
}

/** Rekomendasi pertama yang belum dipakai satuan lain, atau null (abu-abu) jika semua sudah dipakai. */
export function suggestColor(used: (string | null)[]): string | null {
    return RECOMMENDED_COLORS.find(({ value }) => !used.includes(value))?.value ?? null;
}
