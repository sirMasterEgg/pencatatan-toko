// Keyboard di layar (tugas 67). Saat keyboard HP terbuka, menu bawah disembunyikan dan panel simpan diringkas,
// agar isian dan hasil pencarian tidak tertutup. Modul ini hanya memasang atribut data-keyboard="open" di <html>.
// Komponen memakai varian CSS keyboard: dari tailwind.css, bukan membaca keadaan ini di JavaScript.

// Tinggi minimal yang dianggap keyboard. Bilah alamat browser yang muncul dan hilang lebih pendek dari ini.
export const MIN_KEYBOARD_HEIGHT = 150;

// Jenis <input> yang tidak memunculkan keyboard ketik (pilihan, tanggal, dan tombol memakai pemilih sendiri).
const NON_TEXT_TYPES = new Set([
    'button',
    'checkbox',
    'color',
    'date',
    'datetime-local',
    'file',
    'hidden',
    'image',
    'month',
    'radio',
    'range',
    'reset',
    'submit',
    'time',
    'week',
]);

type FocusTarget = {
    tagName: string;
    type?: string;
    readOnly?: boolean;
    disabled?: boolean;
    isContentEditable?: boolean;
};

export function isTextEntry(el: FocusTarget | null): boolean {
    if (!el || el.disabled || el.readOnly) {
        return false;
    }
    if (el.tagName === 'TEXTAREA') {
        return true;
    }
    if (el.tagName === 'INPUT') {
        return !NON_TEXT_TYPES.has((el.type ?? 'text').toLowerCase());
    }

    return el.isContentEditable === true;
}

// Keyboard dianggap terbuka jika kolom ketik sedang aktif dan layar yang terlihat menyusut paling sedikit MIN_KEYBOARD_HEIGHT.
// Kolom yang masih aktif setelah keyboard ditutup (tombol kembali Android) tidak dihitung, karena layarnya sudah kembali penuh.
export function isKeyboardOpen(visibleHeight: number, fullHeight: number, textEntryFocused: boolean): boolean {
    return textEntryFocused && fullHeight - visibleHeight >= MIN_KEYBOARD_HEIGHT;
}

export function watchKeyboard(win: Window = window): () => void {
    // Tinggi penuh layar dicatat per lebar, karena memutar HP mengubah keduanya.
    const fullHeights = new Map<number, number>();
    let open = false;

    const update = () => {
        const viewport = win.visualViewport;
        // Dikali skala agar memperbesar tampilan dengan dua jari tidak dikira keyboard.
        const visible = viewport ? viewport.height * viewport.scale : win.innerHeight;
        const width = Math.round(win.innerWidth);
        const full = Math.max(fullHeights.get(width) ?? 0, win.innerHeight, visible);
        fullHeights.set(width, full);

        const root = win.document.documentElement;
        const active = win.document.activeElement;
        const nowOpen = isKeyboardOpen(visible, full, isTextEntry(active as FocusTarget | null));
        if (nowOpen) {
            root.dataset.keyboard = 'open';
        } else {
            delete root.dataset.keyboard;
        }
        // Keyboard baru terbuka: geser kolom yang diketik ke tengah layar, agar kolom dan hasil pencariannya
        // tidak tertutup panel simpan di bawah. Ditunggu satu bingkai, setelah menu bawah disembunyikan.
        if (nowOpen && !open && active instanceof HTMLElement) {
            win.requestAnimationFrame(() => active.scrollIntoView({ block: 'center' }));
        }
        open = nowOpen;
    };
    // Saat focusout, elemen aktif yang baru belum terpasang. Baca sesudahnya.
    const later = () => win.setTimeout(update, 0);

    win.visualViewport?.addEventListener('resize', update);
    win.addEventListener('resize', update);
    win.addEventListener('focusin', update);
    win.addEventListener('focusout', later);
    update();

    return () => {
        win.visualViewport?.removeEventListener('resize', update);
        win.removeEventListener('resize', update);
        win.removeEventListener('focusin', update);
        win.removeEventListener('focusout', later);
    };
}
