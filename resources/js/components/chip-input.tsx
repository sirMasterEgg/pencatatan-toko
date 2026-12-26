import { useEffect, useId, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { PlusIcon, TagIcon, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Command, CommandEmpty, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover';

// Kolom tag berbentuk chip (tugas 33, React sejak tugas 45).
// Sejak halaman "Lengkapi data barang" kolom ini combobox pola shadcn (Popover + Command), pengganti datalist:
// - Mengetik menampilkan saran tag yang sudah ada di bawah kolom. Tag yang sudah dipilih tidak disarankan lagi.
// - Pilihan pertama selalu persis yang diketik: tag yang sudah ada dengan ejaan lamanya, atau "Tambah tag baru".
// - Enter memilih pilihan yang disorot (panah atas/bawah memindah sorotan). Mengetuk saran juga memilihnya.
// - Koma: teks menjadi chip. Nama tag selalu huruf kapital; nama ganda diabaikan.
// - Backspace di kolom kosong menghapus chip terakhir. Mengetuk chip menghapus chip itu.
// - Teks yang belum menjadi chip disimpan di "draft". Saat form dikirim, pakai withDraft(tags, draft).
// - allowNew={false} (filter daftar barang): hanya tag yang sudah ada yang bisa dipilih. Teks yang tidak cocok tidak
//   menjadi chip, dan Enter di kolom kosong mengirim form.
// Chip adalah Badge resmi berbentuk tombol (Badge asChild) di InputGroupAddon di atas kolom.

// Nama tag selalu huruf kapital, sama dengan ProductService::normalizeTags().
const clean = (text: string) => text.replace(/\s+/g, ' ').trim().toUpperCase();

/** Tambah satu nama ke daftar chip, kecuali kosong atau sudah ada (tanpa beda huruf besar/kecil). */
export function addTag(tags: string[], text: string): string[] {
    const name = clean(text);

    if (name === '' || tags.some((tag) => tag.toUpperCase() === name)) {
        return tags;
    }

    return [...tags, name];
}

/** Daftar chip ditambah teks yang belum menjadi chip. Dipakai saat form dikirim. */
export function withDraft(tags: string[], draft: string): string[] {
    return draft.split(',').reduce(addTag, tags);
}

export type TagSuggestion = { value: string; name: string; isNew: boolean };

/**
 * Pilihan di bawah kolom tag. Jika ada teks: pilihan pertama adalah tag yang persis sama (ejaan lama dipakai)
 * atau tag baru, lalu tag lain yang mengandung teks itu. Tanpa teks: semua tag yang belum dipilih.
 * allowNew = false: tag baru tidak ditawarkan.
 */
export function tagSuggestions(options: string[], tags: string[], draft: string, allowNew = true): TagSuggestion[] {
    const query = clean(draft);
    const chosen = new Set(tags.map((tag) => tag.toUpperCase()));
    const available = options.filter((option) => !chosen.has(option.toUpperCase()));

    if (query === '') {
        return available.map((name) => ({ value: `tag:${name}`, name, isNew: false }));
    }

    const result: TagSuggestion[] = [];
    const exact = available.find((option) => option.toUpperCase() === query);

    if (exact !== undefined) {
        result.push({ value: `tag:${exact}`, name: exact, isNew: false });
    } else if (allowNew && !chosen.has(query)) {
        result.push({ value: `new:${query}`, name: query, isNew: true });
    }

    for (const option of available) {
        if (option !== exact && option.toUpperCase().includes(query)) {
            result.push({ value: `tag:${option}`, name: option, isNew: false });
        }
    }

    return result;
}

export function ChipInput({
    id,
    tags,
    onTagsChange,
    draft,
    onDraftChange,
    options,
    invalid = false,
    allowNew = true,
    placeholder = 'Ketik untuk cari atau tambah tag',
}: {
    id: string;
    tags: string[];
    onTagsChange: (tags: string[]) => void;
    draft: string;
    onDraftChange: (draft: string) => void;
    options: string[];
    invalid?: boolean;
    allowNew?: boolean;
    placeholder?: string;
}) {
    const listId = useId();
    const anchorRef = useRef<HTMLDivElement>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState('');

    const suggestions = tagSuggestions(options, tags, draft, allowNew);
    const highlighted = suggestions.some((item) => item.value === active) ? active : (suggestions[0]?.value ?? '');
    const notFound = !allowNew && suggestions.length === 0 && draft.trim() !== '';
    const showList = open && (suggestions.length > 0 || notFound);

    // Pilihan yang disorot dengan panah tetap terlihat di daftar yang digulir.
    useEffect(() => {
        if (!showList || highlighted === '') {
            return;
        }

        const items = listRef.current?.querySelectorAll<HTMLElement>('[cmdk-item]') ?? [];
        Array.from(items)
            .find((item) => item.dataset.value === highlighted)
            ?.scrollIntoView({ block: 'nearest' });
    }, [highlighted, showList]);

    // Saran selalu di bawah kolom. Jika ruang di bawah tidak cukup (HP, keyboard terbuka), kolom digulir ke atas layar.
    useEffect(() => {
        const anchor = anchorRef.current;

        if (!showList || anchor === null) {
            return;
        }

        const viewport = window.visualViewport?.height ?? window.innerHeight;

        if (anchor.getBoundingClientRect().bottom + 200 > viewport) {
            anchor.scrollIntoView({ block: 'start', behavior: 'smooth' });
        }
    }, [showList]);

    /** Teks yang diketik menjadi chip. Tanpa allowNew hanya jika tagnya ada. */
    function addTyped(current: string[], text: string): string[] {
        return allowNew || options.some((option) => option.toUpperCase() === clean(text))
            ? addTag(current, text)
            : current;
    }

    function pick(item: TagSuggestion) {
        onTagsChange(addTag(tags, item.name));
        onDraftChange('');
        setActive('');
        setOpen(false);
    }

    function move(step: number) {
        if (suggestions.length === 0) {
            return;
        }

        const index = suggestions.findIndex((item) => item.value === highlighted);
        const next = (index + step + suggestions.length) % suggestions.length;
        setActive(suggestions[next].value);
        setOpen(true);
    }

    function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            move(event.key === 'ArrowDown' ? 1 : -1);
        } else if (event.key === 'Enter') {
            if (!allowNew && draft.trim() === '' && active === '') {
                return;
            }

            event.preventDefault();
            const item = showList ? suggestions.find((s) => s.value === highlighted) : undefined;

            if (item) {
                pick(item);
            } else if (!notFound) {
                onTagsChange(addTyped(tags, draft));
                onDraftChange('');
            }
        } else if (event.key === ',') {
            event.preventDefault();
            onTagsChange(addTyped(tags, draft));
            onDraftChange('');
        } else if (event.key === 'Backspace' && draft === '' && tags.length > 0) {
            onTagsChange(tags.slice(0, -1));
        } else if (event.key === 'Escape') {
            setOpen(false);
        }
    }

    function handleChange(event: ChangeEvent<HTMLInputElement>) {
        const value = event.target.value;
        setOpen(true);
        setActive('');

        // Keyboard HP sering tidak mengirim keydown untuk koma, jadi koma juga diperiksa di sini.
        if (value.includes(',')) {
            const parts = value.split(',');
            const last = parts.pop() ?? '';
            onTagsChange(parts.reduce(addTyped, tags));
            onDraftChange(last.trimStart());

            return;
        }

        onDraftChange(value);
    }

    return (
        <Popover open={showList} onOpenChange={(next) => !next && setOpen(false)}>
            <PopoverAnchor asChild>
                <div ref={anchorRef} className="scroll-mt-20">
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
                            role="combobox"
                            aria-expanded={showList}
                            aria-controls={showList ? listId : undefined}
                            aria-autocomplete="list"
                            autoComplete="off"
                            autoCapitalize="characters"
                            className="uppercase"
                            enterKeyHint="enter"
                            placeholder={placeholder}
                            value={draft}
                            onFocus={() => setOpen(true)}
                            onClick={() => setOpen(true)}
                            onKeyDown={handleKeyDown}
                            onChange={handleChange}
                            aria-invalid={invalid}
                        />
                    </InputGroup>
                </div>
            </PopoverAnchor>
            <PopoverContent
                align="start"
                // Saran selalu di bawah kolom, tidak dibalik ke atas walaupun ruang di bawah sempit (halaman tetap bisa digulir).
                side="bottom"
                avoidCollisions={false}
                className="w-(--radix-popover-trigger-width) min-w-48 p-0"
                // Fokus tetap di kolom ketik: daftar tidak merebut fokus saat muncul, hilang, atau diketuk.
                onOpenAutoFocus={(event) => event.preventDefault()}
                onCloseAutoFocus={(event) => event.preventDefault()}
                onMouseDown={(event) => event.preventDefault()}
                onInteractOutside={(event) => {
                    if (anchorRef.current?.contains(event.target as Node)) {
                        event.preventDefault();
                    }
                }}
            >
                <Command shouldFilter={false} value={highlighted} onValueChange={setActive}>
                    <CommandList id={listId} ref={listRef} aria-label="Saran tag">
                        {notFound && <CommandEmpty>Tag tidak ditemukan.</CommandEmpty>}
                        <CommandGroup heading={draft.trim() === '' ? 'Tag yang sudah ada' : undefined}>
                            {suggestions.map((item) => (
                                <CommandItem key={item.value} value={item.value} onSelect={() => pick(item)}>
                                    {item.isNew ? <PlusIcon /> : <TagIcon />}
                                    <span className="min-w-0 wrap-anywhere">
                                        {item.isNew ? `Tambah tag baru "${item.name}"` : item.name}
                                    </span>
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}
