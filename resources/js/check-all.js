// Kotak centang bertanda data-check-all="<selektor>" mencentang atau mengosongkan semua kotak yang cocok.
// Kotak di dalam elemen yang disembunyikan dengan kelas d-none tidak diubah (sejak tugas 31).
document.addEventListener('change', (event) => {
    const source = event.target;

    if (!(source instanceof HTMLInputElement) || !source.matches('[data-check-all]')) {
        return;
    }

    document.querySelectorAll(source.dataset.checkAll).forEach((box) => {
        if (box.closest('.d-none') === null) {
            box.checked = source.checked;
        }
    });
});
