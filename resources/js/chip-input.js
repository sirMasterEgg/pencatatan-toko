// Kolom chip tag (tugas 33, bernama "tag" sejak tugas 41). Elemen bertanda data-chip-input="<nama input>" berisi chip
// (data-chip, masing-masing punya <input type="hidden">) dan satu kolom ketik (data-chip-text).
// - Enter atau koma: teks di kolom ketik menjadi chip baru (nama ganda tanpa beda huruf besar/kecil diabaikan).
// - Memilih saran dari datalist juga langsung menjadi chip.
// - Backspace di kolom ketik yang kosong menghapus chip terakhir. Tombol x menghapus chip itu.
// - Saat form dikirim, teks yang belum menjadi chip ikut dijadikan chip.
const clean = (text) => text.replace(/\s+/g, ' ').trim();

function names(box) {
    return [...box.querySelectorAll('[data-chip] input[type="hidden"]')].map((input) => input.value.toLowerCase());
}

function addChip(box, text) {
    const name = clean(text);

    if (name === '' || names(box).includes(name.toLowerCase())) {
        return;
    }

    const chip = document.createElement('span');
    chip.className = 'badge rounded-pill text-bg-secondary d-inline-flex align-items-center gap-1';
    chip.dataset.chip = '';

    const label = document.createElement('span');
    label.textContent = name;

    const hidden = document.createElement('input');
    hidden.type = 'hidden';
    hidden.name = box.dataset.chipInput;
    hidden.value = name;

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'btn-close btn-close-white chip-close';
    remove.setAttribute('aria-label', `Hapus tag ${name}`);
    remove.dataset.chipRemove = '';

    chip.append(label, hidden, remove);
    box.insertBefore(chip, box.querySelector('[data-chip-text]'));
}

// Teks dipisah koma: semua bagian kecuali yang terakhir menjadi chip, bagian terakhir tetap di kolom.
function takeCommas(box, input) {
    if (!input.value.includes(',')) {
        return;
    }

    const parts = input.value.split(',');
    input.value = parts.pop().trimStart();
    parts.forEach((part) => addChip(box, part));
}

document.addEventListener('keydown', (event) => {
    const input = event.target;

    if (!(input instanceof HTMLInputElement) || !input.matches('[data-chip-text]')) {
        return;
    }

    const box = input.closest('[data-chip-input]');

    if (event.key === 'Enter' || event.key === ',') {
        event.preventDefault();
        addChip(box, input.value);
        input.value = '';
    } else if (event.key === 'Backspace' && input.value === '') {
        box.querySelectorAll('[data-chip]').forEach((chip, index, all) => {
            if (index === all.length - 1) {
                chip.remove();
            }
        });
    }
});

document.addEventListener('input', (event) => {
    const input = event.target;

    if (!(input instanceof HTMLInputElement) || !input.matches('[data-chip-text]')) {
        return;
    }

    const box = input.closest('[data-chip-input]');

    // Keyboard HP sering tidak mengirim keydown untuk koma, jadi koma juga diperiksa di sini.
    takeCommas(box, input);

    // Saran dari datalist dipilih.
    if (event.inputType === 'insertReplacementText') {
        addChip(box, input.value);
        input.value = '';
    }
});

document.addEventListener('click', (event) => {
    const remove = event.target instanceof Element ? event.target.closest('[data-chip-remove]') : null;

    if (remove) {
        remove.closest('[data-chip]').remove();

        return;
    }

    // Mengetuk area kotak (bukan chip) memfokuskan kolom ketik.
    const box = event.target instanceof Element ? event.target.closest('[data-chip-input]') : null;

    if (box && event.target === box) {
        box.querySelector('[data-chip-text]').focus();
    }
});

document.addEventListener('submit', (event) => {
    event.target.querySelectorAll('[data-chip-text]').forEach((input) => {
        addChip(input.closest('[data-chip-input]'), input.value);
        input.value = '';
    });
});
