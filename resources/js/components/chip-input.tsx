import { useId, useRef, type ChangeEvent, type KeyboardEvent } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

// Kolom tag berbentuk chip (tugas 33, React sejak tugas 45). Padanan chip-input.js:
// - Enter atau koma: teks menjadi chip (nama ganda tanpa beda huruf besar/kecil diabaikan).
// - Memilih saran dari datalist langsung menjadi chip.
// - Backspace di kolom kosong menghapus chip terakhir. Tombol x menghapus chip itu.
// - Teks yang belum menjadi chip disimpan di "draft". Saat form dikirim, pakai withDraft(tags, draft).

const clean = (text: string) => text.replace(/\s+/g, ' ').trim();

/** Tambah satu nama ke daftar chip, kecuali kosong atau sudah ada (tanpa beda huruf besar/kecil). */
export function addTag(tags: string[], text: string): string[] {
    const name = clean(text);

    if (name === '' || tags.some((tag) => tag.toLowerCase() === name.toLowerCase())) {
        return tags;
    }

    return [...tags, name];
}

/** Daftar chip ditambah teks yang belum menjadi chip. Dipakai saat form dikirim. */
export function withDraft(tags: string[], draft: string): string[] {
    return draft.split(',').reduce(addTag, tags);
}

export function ChipInput({
    id,
    tags,
    onTagsChange,
    draft,
    onDraftChange,
    options,
    invalid = false,
}: {
    id: string;
    tags: string[];
    onTagsChange: (tags: string[]) => void;
    draft: string;
    onDraftChange: (draft: string) => void;
    options: string[];
    invalid?: boolean;
}) {
    const listId = useId();
    const inputRef = useRef<HTMLInputElement>(null);

    function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key === 'Enter' || event.key === ',') {
            event.preventDefault();
            onTagsChange(addTag(tags, draft));
            onDraftChange('');
        } else if (event.key === 'Backspace' && draft === '' && tags.length > 0) {
            onTagsChange(tags.slice(0, -1));
        }
    }

    function handleChange(event: ChangeEvent<HTMLInputElement>) {
        const value = event.target.value;
        const native = event.nativeEvent as InputEvent;

        // Saran dari datalist dipilih.
        if (native.inputType === 'insertReplacementText') {
            onTagsChange(addTag(tags, value));
            onDraftChange('');

            return;
        }

        // Keyboard HP sering tidak mengirim keydown untuk koma, jadi koma juga diperiksa di sini.
        if (value.includes(',')) {
            const parts = value.split(',');
            const last = parts.pop() ?? '';
            onTagsChange(parts.reduce(addTag, tags));
            onDraftChange(last.trimStart());

            return;
        }

        onDraftChange(value);
    }

    return (
        <div
            className={cn(
                'flex min-h-9 w-full cursor-text flex-wrap items-center gap-1 rounded-md border border-input bg-background px-2 py-1 shadow-xs',
                'focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50',
                invalid && 'border-destructive',
            )}
            onClick={(event) => {
                if (event.target === event.currentTarget) {
                    inputRef.current?.focus();
                }
            }}
        >
            {tags.map((tag) => (
                <span
                    key={tag.toLowerCase()}
                    className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-sm"
                    data-chip
                >
                    <span>{tag}</span>
                    <button
                        type="button"
                        className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                        aria-label={`Hapus tag ${tag}`}
                        onClick={() => onTagsChange(tags.filter((t) => t !== tag))}
                    >
                        <X className="size-3" />
                    </button>
                </span>
            ))}
            <input
                ref={inputRef}
                id={id}
                type="text"
                list={listId}
                autoComplete="off"
                enterKeyHint="enter"
                placeholder="Ketik lalu Enter"
                className="min-w-32 flex-1 border-0 bg-transparent p-0 text-base outline-none md:text-sm"
                value={draft}
                onKeyDown={handleKeyDown}
                onChange={handleChange}
            />
            <datalist id={listId}>
                {options.map((option) => (
                    <option key={option} value={option} />
                ))}
            </datalist>
        </div>
    );
}
