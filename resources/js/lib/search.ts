// Pencarian barang tahan salah ketik di browser (tugas 54). Padanan persis App\Services\ProductSearchService,
// agar hasil cari di form transaksi sama dengan hasil cari di daftar barang (server).
//
// 1. Kata kunci dan nama barang dipecah menjadi kata (huruf dan angka saja), huruf besar.
// 2. Cocok persis: setiap kata kunci ada di dalam salah satu kata nama (atau kode), atau kata kunci
//    tanpa spasi ada di dalam nama tanpa spasi ("gulapasir" cocok dengan "GULA PASIR").
// 3. Jika ada yang cocok persis, hanya itu yang dikembalikan, urut nama.
// 4. Jika tidak ada, cocok mirip: setiap kata kunci boleh salah ketik (0 salah untuk 1-3 huruf,
//    1 untuk 4-7 huruf, 2 untuk 8 huruf atau lebih), urut dari yang paling sedikit salahnya, lalu nama.

/** Kata-kata huruf besar dari sebuah teks. Sama dengan ProductSearchService::words(). */
export function words(text: string | null | undefined): string[] {
    return (text ?? '')
        .trim()
        .toUpperCase()
        .split(/[^\p{L}\p{N}]+/u)
        .filter((part) => part !== '');
}

/** Jumlah salah ketik yang dibolehkan untuk satu kata kunci. */
export function allowedTypos(word: string): number {
    const length = [...word].length;

    return length >= 8 ? 2 : length >= 4 ? 1 : 0;
}

/** Jarak salah ketik (tambah, hapus, ganti, tukar huruf bersebelahan). Sama dengan ProductSearchService::distance(). */
export function distance(first: string, second: string): number {
    const a = [...first];
    const b = [...second];
    const d: number[][] = [];

    for (let i = 0; i <= a.length; i++) {
        d[i] = [i];
    }
    for (let j = 0; j <= b.length; j++) {
        d[0][j] = j;
    }

    for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
            const cost = a[i - 1] === b[j - 1] ? 0 : 1;
            d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);

            if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
                d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
            }
        }
    }

    return d[a.length][b.length];
}

function bestDistance(word: string, candidateWords: string[]): number | null {
    const allowed = allowedTypos(word);

    if (allowed === 0) {
        return null;
    }

    const length = [...word].length;
    let best: number | null = null;

    for (const candidate of candidateWords) {
        const letters = [...candidate];
        const options = [candidate];

        for (const prefixLength of [length - 1, length, length + 1]) {
            if (prefixLength > 0 && prefixLength < letters.length) {
                options.push(letters.slice(0, prefixLength).join(''));
            }
        }

        for (const option of options) {
            if (Math.abs([...option].length - length) > allowed) {
                continue;
            }

            const value = distance(word, option);

            if (value <= allowed && (best === null || value < best)) {
                best = value;
            }
        }
    }

    return best;
}

// Urutan nama seperti strcmp di PHP: berdasarkan kode huruf, bukan aturan bahasa.
const byName = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

export type Searchable = { name: string; code?: string | null };

/** Barang yang cocok dengan kata kunci, sudah diurutkan. Padanan ProductSearchService::matchingIds(). */
export function matchProducts<T extends Searchable>(items: T[], term: string, includeCode = false): T[] {
    const termWords = words(term);

    if (termWords.length === 0) {
        return [];
    }

    const candidates = items.map((item) => {
        const text = item.name + (includeCode && item.code ? ` ${item.code}` : '');
        const itemWords = words(text);

        return { item, words: itemWords, compact: itemWords.join('') };
    });

    const compactTerm = termWords.join('');
    const exact = candidates
        .filter((c) => c.compact.includes(compactTerm) || termWords.every((w) => c.words.some((cw) => cw.includes(w))))
        .sort((x, y) => byName(x.item.name, y.item.name))
        .map((c) => c.item);

    if (exact.length > 0) {
        return exact;
    }

    return candidates
        .map((c) => {
            let total = 0;

            for (const word of termWords) {
                const best = bestDistance(word, c.words);

                if (best === null) {
                    return null;
                }

                total += best;
            }

            return { item: c.item, total };
        })
        .filter((row): row is { item: T; total: number } => row !== null)
        .sort((x, y) => x.total - y.total || byName(x.item.name, y.item.name))
        .map((row) => row.item);
}

/**
 * Hasil cari barang di form transaksi (tugas 23 dan 28): paling banyak 20 barang menurut urutan matchProducts,
 * lalu dikelompokkan per satuan (urutan satuan dari pengaturan) dan urut nama di dalam kelompok.
 */
export function productSearchResults<T extends Searchable & { unit: string }>(
    items: T[],
    term: string,
    units: string[],
): T[] {
    const order = (unit: string) => {
        const index = units.indexOf(unit);

        return index === -1 ? Number.MAX_SAFE_INTEGER : index;
    };

    return matchProducts(items, term)
        .slice(0, 20)
        .sort((a, b) => order(a.unit) - order(b.unit) || byName(a.name, b.name));
}
