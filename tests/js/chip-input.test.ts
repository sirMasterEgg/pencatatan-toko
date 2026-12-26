import { describe, expect, it } from 'vite-plus/test';
import { addTag, tagSuggestions, withDraft } from '@/components/chip-input';

describe('kolom tag combobox', () => {
    const options = ['PAKAN BURUNG', 'PAKAN IKAN', 'OBAT & VITAMIN'];

    it('tanpa teks: semua tag yang belum dipilih', () => {
        expect(tagSuggestions(options, ['pakan ikan'], '').map((s) => s.name)).toEqual([
            'PAKAN BURUNG',
            'OBAT & VITAMIN',
        ]);
    });

    it('pilihan pertama tag baru jika tidak ada yang persis sama, lalu tag yang mengandung teks', () => {
        const result = tagSuggestions(options, [], 'pakan');
        expect(result[0]).toEqual({ value: 'new:PAKAN', name: 'PAKAN', isNew: true });
        expect(result.slice(1).map((s) => s.name)).toEqual(['PAKAN BURUNG', 'PAKAN IKAN']);
    });

    it('teks persis sama dengan tag lama: ejaan lama dipakai, tanpa pilihan tag baru', () => {
        const result = tagSuggestions(options, [], '  pakan   ikan ');
        expect(result).toEqual([{ value: 'tag:PAKAN IKAN', name: 'PAKAN IKAN', isNew: false }]);
    });

    it('teks sama dengan chip yang sudah dipilih: tidak ada pilihan tag baru', () => {
        expect(tagSuggestions(options, ['SEMBAKO'], 'sembako')).toEqual([]);
    });

    it('allowNew = false (filter): hanya tag yang sudah ada', () => {
        expect(tagSuggestions(options, [], 'pakan', false).map((s) => s.name)).toEqual(['PAKAN BURUNG', 'PAKAN IKAN']);
        expect(tagSuggestions(options, [], 'sabun', false)).toEqual([]);
    });

    it('addTag dan withDraft membuat huruf kapital dan mengabaikan nama ganda', () => {
        expect(addTag(['SEMBAKO'], ' sembako ')).toEqual(['SEMBAKO']);
        expect(addTag([], 'bumbu   dapur')).toEqual(['BUMBU DAPUR']);
        expect(withDraft(['A'], 'b, a ,c')).toEqual(['A', 'B', 'C']);
    });
});
