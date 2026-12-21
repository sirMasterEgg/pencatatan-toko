// Membuat ikon aplikasi untuk layar utama HP (tugas 52) tanpa paket tambahan: kotak gelap berisi gambar nota putih.
// Jalankan sekali: node scripts/make-icons.mjs. Hasilnya di public/icons/ dan ikut di-commit.
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
});

function crc32(buffer) {
    let c = 0xffffffff;
    for (const byte of buffer) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, crc]);
}

// paint(x, y) mengembalikan [r, g, b, a] untuk satu piksel, x dan y dari 0 sampai 1.
function png(size, paint) {
    const raw = Buffer.alloc((size * 4 + 1) * size);
    for (let y = 0; y < size; y++) {
        raw[y * (size * 4 + 1)] = 0;
        for (let x = 0; x < size; x++) {
            const [r, g, b, a] = paint((x + 0.5) / size, (y + 0.5) / size);
            const i = y * (size * 4 + 1) + 1 + x * 4;
            raw[i] = r;
            raw[i + 1] = g;
            raw[i + 2] = b;
            raw[i + 3] = a;
        }
    }
    const header = Buffer.alloc(13);
    header.writeUInt32BE(size, 0);
    header.writeUInt32BE(size, 4);
    header[8] = 8; // bit depth
    header[9] = 6; // RGBA
    return Buffer.concat([
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        chunk('IHDR', header),
        chunk('IDAT', deflateSync(raw)),
        chunk('IEND', Buffer.alloc(0)),
    ]);
}

const DARK = [23, 23, 23, 255];
const WHITE = [255, 255, 255, 255];
const CLEAR = [0, 0, 0, 0];

function insideRoundedSquare(x, y, margin, radius) {
    const min = margin;
    const max = 1 - margin;
    if (x < min || x > max || y < min || y > max) return false;
    const cx = Math.min(Math.max(x, min + radius), max - radius);
    const cy = Math.min(Math.max(y, min + radius), max - radius);
    return (x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2;
}

// Gambar nota: kertas putih dengan tiga garis gelap.
function receipt(x, y, scale) {
    const left = 0.5 - 0.2 * scale;
    const right = 0.5 + 0.2 * scale;
    const top = 0.5 - 0.27 * scale;
    const bottom = 0.5 + 0.27 * scale;
    if (x < left || x > right || y < top || y > bottom) return null;
    for (const line of [0.38, 0.5, 0.62]) {
        const ly = 0.5 + (line - 0.5) * scale * 1.5;
        if (Math.abs(y - ly) < 0.02 * scale && x > left + 0.05 * scale && x < right - 0.05 * scale) return DARK;
    }
    return WHITE;
}

mkdirSync('public/icons', { recursive: true });

for (const size of [192, 512]) {
    writeFileSync(
        `public/icons/icon-${size}.png`,
        png(size, (x, y) => {
            if (!insideRoundedSquare(x, y, 0.02, 0.18)) return CLEAR;
            return receipt(x, y, 1) ?? DARK;
        }),
    );
}

// Maskable: penuh sampai tepi, gambar di zona aman tengah.
writeFileSync(
    'public/icons/icon-maskable-512.png',
    png(512, (x, y) => receipt(x, y, 0.75) ?? DARK),
);

console.log('Ikon dibuat di public/icons/');
