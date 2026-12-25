import { describe, expect, it } from 'vite-plus/test';
import { badgeColors, contrast, RECOMMENDED_COLORS, suggestColor } from '@/lib/unit-color';

describe('warna lencana satuan', () => {
    it('tulisan tetap terbaca untuk rekomendasi dan warna bebas yang ekstrem', () => {
        const extremes = ['#ffffff', '#ffff00', '#00ff00', '#808080', '#000000'];
        for (const base of [...RECOMMENDED_COLORS.map(({ value }) => value), ...extremes]) {
            const { color, backgroundColor } = badgeColors(base);
            expect(contrast(color, backgroundColor), base).toBeGreaterThanOrEqual(7);
        }
    });

    it('menyarankan rekomendasi yang belum dipakai', () => {
        expect(suggestColor([])).toBe(RECOMMENDED_COLORS[0].value);
        expect(suggestColor([null, RECOMMENDED_COLORS[0].value])).toBe(RECOMMENDED_COLORS[1].value);
        expect(suggestColor(RECOMMENDED_COLORS.map(({ value }) => value))).toBeNull();
    });
});
