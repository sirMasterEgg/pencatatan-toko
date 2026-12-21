import { describe, expect, it } from 'vite-plus/test';
import { FONT_WEIGHTS, waitForFonts } from '@/lib/fonts';

function fakeFonts(load: (font: string) => Promise<unknown>): FontFaceSet {
    return { load } as unknown as FontFaceSet;
}

describe('waitForFonts', () => {
    it('memuat semua ketebalan Inter', async () => {
        const requested: string[] = [];
        await waitForFonts(
            fakeFonts((font) => {
                requested.push(font);
                return Promise.resolve([]);
            }),
        );

        expect(requested).toEqual(FONT_WEIGHTS.map((weight) => `${weight} 1em Inter`));
    });

    it('tidak menunggu lebih lama dari batas waktu', async () => {
        const start = Date.now();
        await waitForFonts(
            fakeFonts(() => new Promise(() => undefined)),
            50,
        );

        expect(Date.now() - start).toBeLessThan(1000);
    });

    it('tetap lanjut jika huruf gagal dimuat atau browser tidak punya document.fonts', async () => {
        await expect(waitForFonts(fakeFonts(() => Promise.reject(new Error('gagal'))))).resolves.toBeUndefined();
        await expect(waitForFonts(undefined)).resolves.toBeUndefined();
    });
});
