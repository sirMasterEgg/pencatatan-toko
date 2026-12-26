import { expect } from '@playwright/test';

export const owner = { email: 'pemilik@toko.test', password: 'rahasia-e2e-123' };

export async function login(page) {
    await page.goto('/login');
    await page.getByLabel('Username atau email').fill(owner.email);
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

// Date picker dan time picker (pola resmi shadcn), pengganti <input type="date"> dan "datetime-local" agar sama di Safari.
// pickDate: buka kalender lewat tombol tanggal (locator), pilih bulan dan tahun di pilihan kalender, lalu klik harinya.
// value: "2026-12-21".
export async function pickDate(page, trigger, value) {
    const [y, m] = value.split('-').map(Number);
    await trigger.click();
    const popover = page.locator('[data-slot="popover-content"]');
    await popover.waitFor();
    const [monthSelect, yearSelect] = [popover.locator('select').nth(0), popover.locator('select').nth(1)];
    await yearSelect.selectOption(String(y));
    await monthSelect.selectOption(String(m - 1));
    await popover.locator(`td[data-day="${value}"]:not([data-outside]) button`).click();
    await popover.waitFor({ state: 'hidden' });
}

// pickDateTime: tanggal lewat pickDate, lalu jam lewat kolom waktu "Jam" (contoh Time Picker resmi shadcn).
// label: label kolom (misalnya "Tanggal"). value: "2026-12-21T15:04".
export async function pickDateTime(page, label, value) {
    const [date, time] = value.split('T');
    const field = dateTimeField(page, label);
    await pickDate(page, page.getByLabel(label, { exact: true }), date);
    await field.getByLabel('Jam').fill(time);
    await expect(field).toHaveAttribute('data-value', value);
}

// Combobox (pengganti <select> bawaan): buka lewat tombolnya (trigger), lalu klik pilihan bernilai value.
// value "" untuk pilihan "semua" ("Semua status", "Pilih aksi", dan seterusnya).
export async function chooseOption(trigger, value) {
    const page = trigger.page();
    await trigger.click();
    const popover = page.locator('[data-slot="popover-content"]');
    await popover.locator(`[role="option"][data-value="${value === '' ? '__kosong__' : value}"]`).click();
    await popover.waitFor({ state: 'hidden' });
    await expect(trigger).toHaveAttribute('data-value', value);
}

// Wadah date time picker berlabel label. Nilainya ("2026-12-21T15:04") ada di atribut data-value.
export function dateTimeField(page, label) {
    return page.locator('[data-value]').filter({ has: page.getByLabel(label, { exact: true }) });
}
