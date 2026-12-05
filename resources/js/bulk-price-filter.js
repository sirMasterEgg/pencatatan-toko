// Halaman ubah harga massal (tugas 31): kolom cari bertanda data-filter-list="<selektor daftar>"
// menyaring barang di browser tanpa muat ulang, jadi centang yang sudah dibuat tidak hilang.
// - Barang tampil jika setiap kata yang diketik ada di data-filter-text (nama dan kode, huruf kecil).
// - "Tampilkan hanya yang dipilih" (data-only-selected) menyembunyikan barang yang tidak dicentang.
// - Barang disembunyikan dengan kelas d-none. "Pilih semua" (check-all.js) melewati barang tersembunyi.
const words = (text) => text.toLowerCase().split(/\s+/).filter(Boolean);

function refresh(input) {
    const list = document.querySelector(input.dataset.filterList);

    if (!list) {
        return;
    }

    const terms = words(input.value);
    const onlySelected = document.querySelector('[data-only-selected]')?.checked ?? false;
    const visibleBoxes = [];
    let selected = 0;

    list.querySelectorAll('[data-filter-text]').forEach((item) => {
        const box = item.querySelector('input[type="checkbox"]');
        const show = terms.every((term) => item.dataset.filterText.includes(term)) && (!onlySelected || box.checked);

        item.classList.toggle('d-none', !show);

        if (show) {
            visibleBoxes.push(box);
        }

        if (box.checked) {
            selected++;
        }
    });

    const checkedVisible = visibleBoxes.filter((box) => box.checked).length;
    const checkAll = document.querySelector('[data-check-all]');

    if (checkAll) {
        checkAll.checked = visibleBoxes.length > 0 && checkedVisible === visibleBoxes.length;
        checkAll.indeterminate = checkedVisible > 0 && checkedVisible < visibleBoxes.length;
    }

    document.querySelectorAll('[data-visible-count]').forEach((el) => {
        el.textContent = visibleBoxes.length;
    });
    document.querySelectorAll('[data-selected-count]').forEach((el) => {
        el.textContent = `${selected} barang dipilih`;
    });
    document.querySelectorAll('[data-filter-empty]').forEach((el) => {
        el.classList.toggle('d-none', visibleBoxes.length > 0);
    });
}

const refreshAll = () => document.querySelectorAll('[data-filter-list]').forEach(refresh);

document.addEventListener('input', (event) => {
    if (event.target instanceof HTMLInputElement && event.target.matches('[data-filter-list]')) {
        refresh(event.target);
    }
});

// Dipasang setelah check-all.js (lihat app.js), jadi "Pilih semua" sudah mengubah kotak sebelum dihitung.
document.addEventListener('change', (event) => {
    if (event.target instanceof HTMLInputElement && event.target.type === 'checkbox') {
        refreshAll();
    }
});

// Saat halaman dibuka (termasuk ?q= dan centang dari old()) dan saat kembali lewat tombol Back.
document.addEventListener('DOMContentLoaded', refreshAll);
window.addEventListener('pageshow', refreshAll);
