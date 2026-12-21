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

// Tugas 95: warna sebagai [r, g, b] (0 sampai 255). Warna tema tweakcn ditulis browser sebagai oklch, dan nilainya
// diringkas saat build, jadi dibandingkan setelah digambar ke kanvas. property boleh variabel CSS, misalnya '--primary'.
export function rgbOf(locator, property = 'background-color') {
    return locator.evaluate((el, p) => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.fillStyle = getComputedStyle(el).getPropertyValue(p).trim();
        ctx.fillRect(0, 0, 1, 1);
        return Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3));
    }, property);
}

// Tugas 97: tutup menu samping HP (Sidebar resmi, tampil sebagai Sheet) dengan mengetuk di luar menu, seperti di HP.
// Escape tidak dipakai: fokus bisa berada di tombol bertooltip, dan Escape pertama menutup tooltip itu dulu.
export async function closeMobileMenu(page) {
    const { width, height } = page.viewportSize();
    await page.mouse.click(width - 8, Math.round(height / 2));
    await page.locator('[data-slot="sidebar"][data-mobile="true"]').waitFor({ state: 'detached' });
}

// Tugas 95: dua warna [r, g, b] dianggap sama jika setiap kanal berbeda paling banyak 2 (pembulatan oklch ke RGB).
export function sameColor(actual, expected) {
    return actual.every((value, i) => Math.abs(value - expected[i]) <= 2);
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
