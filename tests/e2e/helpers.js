export const owner = { email: 'pemilik@toko.test', password: 'rahasia-e2e-123' };

export async function login(page) {
    await page.goto('/login');
    await page.getByLabel('Email').fill(owner.email);
    await page.getByLabel('Kata sandi').fill(owner.password);
    await page.getByRole('button', { name: 'Masuk' }).click();
    await page.waitForURL('/');
}

// Tugas 89: jawab dialog konfirmasi (AlertDialog) yang menggantikan window.confirm().
// message: teks pertanyaan yang diharapkan (boleh dikosongkan). accept: true = "Ya, lanjutkan", false = "Batal".
export async function answerConfirm(page, { message, accept = true } = {}) {
    const dialog = page.getByRole('alertdialog');
    await dialog.waitFor();
    if (message) {
        await dialog.getByRole('heading', { name: message, exact: true }).waitFor();
    }
    await dialog.getByRole('button', { name: accept ? 'Ya, lanjutkan' : 'Batal', exact: true }).click();
    await dialog.waitFor({ state: 'hidden' });
}

// Tugas 90 sampai 94: elemen yang keluar dari tepi kiri atau kanan layar, juga yang tidak membuat halaman bisa digulir
// mendatar (misalnya terpotong overflow-hidden). Elemen di dalam wadah gulir mendatar (overflow-x auto/scroll) diabaikan,
// begitu juga bilah progres Inertia (#nprogress) yang meluncur dari kiri layar sesaat setelah pindah halaman.
// Hasilnya daftar keterangan singkat, kosong jika rapi.
export function overflowingElements(page) {
    return page.evaluate(() => {
        const width = Math.ceil(window.visualViewport.width);
        const found = [];
        const insideScroller = (el) => {
            for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
                const x = getComputedStyle(p).overflowX;
                if (x === 'auto' || x === 'scroll') return true;
            }
            return false;
        };
        for (const el of document.querySelectorAll('body *')) {
            if (el.closest('#nprogress')) continue;
            const style = getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') continue;
            const box = el.getBoundingClientRect();
            if (box.width === 0 || box.height === 0) continue;
            if ((box.right > width + 1 || box.left < -1) && !insideScroller(el)) {
                const text = (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 40);
                found.push(
                    `<${el.tagName.toLowerCase()}> "${text}" (${Math.round(box.left)}..${Math.round(box.right)})`,
                );
            }
        }
        return found;
    });
}
