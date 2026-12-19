// Platform perangkat (tugas 66): iOS dan iPadOS, Android, atau lainnya (laptop dan komputer).
// Dipakai hanya untuk memberi atribut data-platform di <html>. Komponen memakai varian CSS ios: dari tailwind.css,
// bukan membaca platform di JavaScript.
export type Platform = 'ios' | 'android' | 'other';

export function detectPlatform(userAgent: string, platform: string, maxTouchPoints: number): Platform {
    // iPadOS 13 ke atas mengaku sebagai Mac. Bedanya: Mac tidak punya layar sentuh.
    if (/iPhone|iPad|iPod/.test(userAgent) || (platform === 'MacIntel' && maxTouchPoints > 1)) {
        return 'ios';
    }

    return /Android/.test(userAgent) ? 'android' : 'other';
}

export function applyPlatform(): Platform {
    const result = detectPlatform(navigator.userAgent, navigator.platform, navigator.maxTouchPoints);
    document.documentElement.dataset.platform = result;
    return result;
}
