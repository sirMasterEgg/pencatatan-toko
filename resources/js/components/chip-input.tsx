import { useId, type ChangeEvent, type KeyboardEvent } from 'react';
import { X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';

// Kolom tag berbentuk chip (tugas 33, React sejak tugas 45). Padanan chip-input.js:
// - Enter atau koma: teks menjadi chip (nama ganda tanpa beda huruf besar/kecil diabaikan).
// - Memilih saran dari datalist langsung menjadi chip.
// - Backspace di kolom kosong menghapus chip terakhir. Mengetuk chip menghapus chip itu.
// - Teks yang belum menjadi chip disimpan di "draft". Saat form dikirim, pakai withDraft(tags, draft).
// Sejak tugas 99 disusun dari komponen resmi shadcn (shadcn tidak punya kolom tag): InputGroup, InputGroupAddon
// di atas kolom berisi chip, dan setiap chip adalah Badge berbentuk tombol (Badge asChild).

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
        <>
            <InputGroup>
                {tags.length > 0 && (
                    <InputGroupAddon align="block-start" className="flex-wrap">
                        {tags.map((tag) => (
                            <Badge key={tag.toLowerCase()} variant="secondary" asChild data-chip>
                                <button
                                    type="button"
                                    aria-label={`Hapus tag ${tag}`}
                                    onClick={() => onTagsChange(tags.filter((t) => t !== tag))}
                                >
                                    {tag}
                                    <X />
                                </button>
                            </Badge>
                        ))}
                    </InputGroupAddon>
                )}
                <InputGroupInput
                    id={id}
                    type="text"
                    list={listId}
                    autoComplete="off"
                    enterKeyHint="enter"
                    placeholder="Ketik lalu Enter"
                    value={draft}
                    onKeyDown={handleKeyDown}
                    onChange={handleChange}
                    aria-invalid={invalid}
                />
            </InputGroup>
            <datalist id={listId}>
                {options.map((option) => (
                    <option key={option} value={option} />
                ))}
            </datalist>
        </>
    );
}
