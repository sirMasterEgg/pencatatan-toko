// Tunggu huruf Inter siap sebelum halaman pertama digambar, agar saat aplikasi dibuka teks tidak tampil dulu
// dengan huruf bawaan HP lalu berganti ke Inter (terlihat seperti halaman refresh).
// Berkas hurufnya sudah dipreload di inertia.blade.php, jadi biasanya sudah siap. Paling lama ditunggu timeoutMs.
export const FONT_WEIGHTS = [400, 500, 600, 700] as const;

export function waitForFonts(fonts: FontFaceSet | undefined, timeoutMs = 800): Promise<void> {
    if (!fonts) {
        return Promise.resolve();
    }

    const loaded = Promise.all(FONT_WEIGHTS.map((weight) => fonts.load(`${weight} 1em Inter`))).then(
        () => undefined,
        () => undefined,
    );
    const timeout = new Promise<void>((resolve) => setTimeout(resolve, timeoutMs));

    return Promise.race([loaded, timeout]);
}
