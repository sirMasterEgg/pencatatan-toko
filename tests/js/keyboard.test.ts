import { describe, expect, it } from 'vite-plus/test';
import { isKeyboardOpen, isTextEntry, MIN_KEYBOARD_HEIGHT } from '@/lib/keyboard';

describe('isTextEntry (tugas 67)', () => {
    it('kolom ketik memunculkan keyboard', () => {
        expect(isTextEntry({ tagName: 'INPUT', type: 'text' })).toBe(true);
        expect(isTextEntry({ tagName: 'INPUT', type: 'search' })).toBe(true);
        expect(isTextEntry({ tagName: 'INPUT', type: 'tel' })).toBe(true);
        expect(isTextEntry({ tagName: 'INPUT' })).toBe(true);
        expect(isTextEntry({ tagName: 'TEXTAREA' })).toBe(true);
        expect(isTextEntry({ tagName: 'DIV', isContentEditable: true })).toBe(true);
    });

    it('pilihan, tanggal, tombol, dan kolom terkunci tidak', () => {
        for (const type of ['checkbox', 'radio', 'date', 'datetime-local', 'submit', 'button', 'file']) {
            expect(isTextEntry({ tagName: 'INPUT', type })).toBe(false);
        }
        expect(isTextEntry({ tagName: 'SELECT' })).toBe(false);
        expect(isTextEntry({ tagName: 'BUTTON' })).toBe(false);
        expect(isTextEntry({ tagName: 'INPUT', type: 'text', readOnly: true })).toBe(false);
        expect(isTextEntry({ tagName: 'INPUT', type: 'text', disabled: true })).toBe(false);
        expect(isTextEntry(null)).toBe(false);
    });
});

describe('isKeyboardOpen (tugas 67)', () => {
    it('terbuka jika kolom ketik aktif dan layar menyusut cukup banyak', () => {
        expect(isKeyboardOpen(500, 851, true)).toBe(true);
        expect(isKeyboardOpen(851 - MIN_KEYBOARD_HEIGHT, 851, true)).toBe(true);
    });

    it('bilah alamat yang muncul bukan keyboard', () => {
        expect(isKeyboardOpen(851 - 60, 851, true)).toBe(false);
    });

    it('keyboard ditutup tetapi kolom masih aktif: dianggap tertutup', () => {
        expect(isKeyboardOpen(851, 851, true)).toBe(false);
    });

    it('layar kecil tanpa kolom ketik aktif: tertutup', () => {
        expect(isKeyboardOpen(500, 851, false)).toBe(false);
    });
});
