import { test, expect } from '@playwright/test';

// Tugas 72 sampai 75: empat tampilan sesuai desain (HP Android, HP iPhone, tablet, laptop).
// Proyek e2e memakai Pixel 5 (Android). iPhone ditiru dengan user agent saja (tanpa WebKit),
// laptop dengan user agent desktop dan layar 1440px.
const IPHONE_UA =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const DESKTOP_UA =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const iphone = { userAgent: IPHONE_UA };
const tablet = { viewport: { width: 1024, height: 768 } };
const laptop = { userAgent: DESKTOP_UA, viewport: { width: 1440, height: 900 }, isMobile: false };

const radius = (locator) => locator.evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));

test.describe('Tugas 72: warna biru dan sudut per platform', () => {
    test('Android: warna utama biru, tombol berbentuk pil', async ({ page }) => {
        await page.goto('/transactions');
        const primary = await page.evaluate(() =>
            getComputedStyle(document.documentElement).getPropertyValue('--primary').trim(),
        );
        // Browser menulis ulang angkanya (misalnya 48.8%), jadi yang diperiksa rona birunya.
        expect(primary).toContain('264.376');
        expect(
            await radius(page.getByRole('main').getByRole('link', { name: 'Transaksi baru', exact: true })),
        ).toBeGreaterThan(100);
    });

    test.describe('iPhone', () => {
        test.use(iphone);

        test('tombol bersudut 16px', async ({ page }) => {
            await page.goto('/transactions');
            await expect(page.locator('html')).toHaveAttribute('data-platform', 'ios');
            expect(
                await radius(page.getByRole('main').getByRole('link', { name: 'Transaksi baru', exact: true })),
            ).toBe(16);
        });
    });

    test.describe('laptop', () => {
        test.use(laptop);

        test('tombol bersudut 12px', async ({ page }) => {
            await page.goto('/transactions');
            await expect(page.locator('html')).toHaveAttribute('data-platform', 'other');
            expect(
                await radius(page.getByRole('main').getByRole('link', { name: 'Transaksi baru', exact: true })),
            ).toBe(12);
        });
    });
});

test.describe('Tugas 73: navigasi terang dan form layar penuh di HP', () => {
    // Warna latar sebagai [r, g, b], digambar di atas putih (warna Tailwind v4 ditulis browser sebagai oklch/oklab).
    const rgb = (locator) =>
        locator.evaluate((el) => {
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 1;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, 0, 1, 1);
            ctx.fillStyle = getComputedStyle(el).backgroundColor;
            ctx.fillRect(0, 0, 1, 1);
            return Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3));
        });
    // Terang: setiap kanal di atas 200 (bukan hitam atau biru tua).
    const isLight = (color) => color.every((n) => n > 200);

    test('Android: navbar terang, menu aktif berlatar pil biru muda', async ({ page }) => {
        await page.goto('/');
        expect(isLight(await rgb(page.locator('nav.navbar')))).toBe(true);
        await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f8fafc');
        const active = page.getByRole('navigation', { name: 'Menu bawah' }).getByRole('link', { name: 'Beranda' });
        // Pil biru muda: terang, tetapi kanal biru lebih tinggi dari merah.
        const [r, , b] = await rgb(active.locator('span').first());
        expect(isLight([r, b, b])).toBe(true);
        expect(b).toBeGreaterThan(r);
    });

    test('Android: form transaksi tanpa menu bawah, panel simpan menempel di bawah layar', async ({ page }) => {
        for (const url of ['/transactions/create', '/transactions/bulk']) {
            await page.goto(url);
            await expect(page.getByRole('navigation', { name: 'Menu bawah' })).toBeHidden();
            await expect(page.getByRole('link', { name: 'Kembali' })).toBeVisible();
        }
        await page.goto('/transactions/create');
        const panel = page.locator('[data-form-total]').locator('xpath=ancestor::div[contains(@class,"sticky")][1]');
        const box = await panel.boundingBox();
        expect(Math.round(box.y + box.height)).toBe(page.viewportSize().height);

        // Halaman lain tetap punya menu bawah.
        await page.getByRole('link', { name: 'Kembali' }).click();
        await expect(page).toHaveURL(/\/transactions$/);
        await expect(page.getByRole('navigation', { name: 'Menu bawah' })).toBeVisible();
    });

    test.describe('iPhone', () => {
        test.use(iphone);

        test('menu aktif dan tombol + berwarna biru', async ({ page }) => {
            await page.goto('/');
            const active = page.getByRole('navigation', { name: 'Menu bawah' }).getByRole('link', { name: 'Beranda' });
            const blue = await page
                .getByRole('link', { name: 'Catat transaksi baru' })
                .evaluate((el) => getComputedStyle(el).color);
            expect(await active.evaluate((el) => getComputedStyle(el).color)).toBe(blue);
            expect(blue).not.toBe('rgb(0, 0, 0)');
        });
    });

    test.describe('tablet', () => {
        test.use(tablet);

        test('rail terang', async ({ page }) => {
            await page.goto('/transactions');
            const rail = page.getByRole('navigation', { name: 'Menu samping' });
            expect(isLight(await rgb(rail))).toBe(true);
            await expect(rail.getByRole('link', { name: 'Transaksi', exact: true })).toHaveAttribute(
                'aria-current',
                'page',
            );
        });
    });
});

test.describe('Tugas 74: gaya iPhone', () => {
    const fontSize = (locator) => locator.evaluate((el) => getComputedStyle(el).fontSize);

    test('Android: judul tetap 24px dan lembar Lainnya tanpa tombol Batal', async ({ page }) => {
        await page.goto('/');
        expect(await fontSize(page.locator('main h1'))).toBe('24px');
        await page.getByRole('button', { name: 'Buka menu' }).click();
        await expect(page.locator('#mainNav')).toHaveClass(/\bshow\b/);
        await expect(page.locator('#mainNav').getByRole('button', { name: 'Batal' })).toBeHidden();
    });

    test.describe('iPhone', () => {
        test.use(iphone);

        test('judul besar, latar abu iOS, dan kartu tanpa garis', async ({ page }) => {
            for (const url of ['/', '/transactions', '/products/create']) {
                await page.goto(url);
                expect(await fontSize(page.locator('main h1').first()), url).toBe('34px');
            }
            expect(await page.locator('body').evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
                'rgb(242, 242, 247)',
            );
            const card = page.locator('[data-slot="card"]').first();
            expect(await card.evaluate((el) => getComputedStyle(el).borderTopColor)).toBe('rgba(0, 0, 0, 0)');
        });

        test('lembar Lainnya bergaya action sheet, ditutup dengan Batal', async ({ page }) => {
            await page.goto('/');
            await page.getByRole('button', { name: 'Buka menu' }).click();
            const sheet = page.locator('#mainNav');
            await expect(sheet).toHaveClass(/\bshow\b/);
            await expect(sheet.getByRole('link', { name: 'Laporan', exact: true })).toBeVisible();
            await expect(sheet.getByRole('button', { name: 'Keluar' })).toBeVisible();
            await sheet.getByRole('button', { name: 'Batal' }).click();
            await expect(sheet).not.toHaveClass(/\bshow\b/);
            await expect(sheet).toBeHidden();
        });
    });

    test.describe('tablet', () => {
        test.use({ ...tablet, ...iphone });

        test('iPad: judul kembali 24px', async ({ page }) => {
            await page.goto('/transactions');
            expect(await fontSize(page.locator('main h1'))).toBe('24px');
        });
    });
});

test.describe('Tugas 75: pemeriksaan akhir empat tampilan', () => {
    const urls = [
        '/',
        '/reports/daily',
        '/transactions',
        '/transactions/create',
        '/transactions/bulk',
        '/products',
        '/products/create',
        '/products/bulk-price',
        '/customers',
        '/customers/create',
    ];
    // Sama seperti tampilan-tiga-layar.spec.js: dibandingkan dengan lebar layar yang benar-benar terlihat.
    const overflow = (page) =>
        page.evaluate(() => document.documentElement.scrollWidth > Math.ceil(window.visualViewport.width));

    const screens = [
        { name: 'Android', config: {} },
        { name: 'iPhone', config: iphone },
        { name: 'tablet', config: tablet },
        { name: 'laptop', config: laptop },
    ];

    for (const { name, config } of screens) {
        test.describe(name, () => {
            test.use(config);

            test(`semua halaman tanpa gulir mendatar dan tanpa galat (${name})`, async ({ page }) => {
                const errors = [];
                page.on('pageerror', (e) => errors.push(e.message));
                page.on('console', (m) => m.type() === 'error' && errors.push(`${page.url()} ${m.text()}`));

                for (const url of urls) {
                    await page.goto(url);
                    await expect(page.locator('main h1').first()).toBeVisible();
                    expect(await overflow(page), `gulir mendatar di ${url}`).toBe(false);
                }
                expect(errors).toEqual([]);
            });
        });
    }
});
