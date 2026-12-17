// Aksi massal di daftar barang (tugas 42).
// Menghitung barang yang dipilih, menampilkan isian yang sesuai aksi, dan meminta konfirmasi sebelum dikirim.
const form = document.querySelector('[data-product-bulk]');

if (form) {
    const count = form.querySelector('[data-bulk-count]');
    const scope = form.querySelector('[data-bulk-scope]');
    const action = form.querySelector('select[name="action"]');
    const submit = form.querySelector('[data-bulk-submit]');
    const pageBox = form.querySelector('[data-check-all]');
    const items = () => Array.from(document.querySelectorAll('[data-bulk-item]'));

    const selectedCount = () => (scope.checked ? Number(form.dataset.total) : items().filter((box) => box.checked).length);

    const refresh = () => {
        const total = selectedCount();

        count.textContent = `${total} barang dipilih`;

        // "Semua hasil filter" menggantikan centang per barang.
        items().forEach((box) => {
            box.disabled = scope.checked;
        });
        pageBox.disabled = scope.checked;

        form.querySelectorAll('[data-bulk-field]').forEach((field) => {
            field.classList.toggle('d-none', !field.dataset.bulkField.split(' ').includes(action.value));
        });

        submit.disabled = total === 0 || action.value === '';
    };

    document.addEventListener('change', refresh);

    form.addEventListener('submit', (event) => {
        const label = action.options[action.selectedIndex].text;

        if (!window.confirm(`${label} untuk ${selectedCount()} barang?`)) {
            event.preventDefault();
        }
    });

    refresh();
}
