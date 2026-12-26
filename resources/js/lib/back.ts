// Perilaku tombol kembali, sama untuk tombol/gestur kembali HP, tombol kembali browser, dan "Kembali" di navbar:
// 1. Halaman yang dibuka lagi lewat kembali langsung memuat data terbaru dari server (Inertia sendiri hanya
//    menampilkan salinan lama dari riwayat browser).
// 2. Form yang sudah disimpan dilepas dari riwayat, jadi kembali tidak membukanya lagi.
// 3. Form yang terisi menanyakan dulu sebelum ditinggal (useUnsavedGuard).
// 4. Kembali menutup menu samping HP atau dialog konfirmasi, tanpa pindah halaman.
import { router } from '@inertiajs/react';
import { useEffect } from 'react';
import { askConfirm } from '@/components/confirm-dialog';
import { backTarget, entriesToDrop, isFormUrl } from '@/lib/navigation';

/** Catatan di setiap entri riwayat: urutannya, dan alamat entri-entri sebelumnya (yang terdekat paling akhir). */
type Nav = { index: number; trail: string[] };

/** Kunjungan yang menimpa entri sekarang: kiriman form, atau tautan yang ditekan di menu samping. */
type Replacing = { id: string; start: string; fromMenu: boolean };

const MAX_TRAIL = 20;

let position = 0;
let dirty = false;
let closeMenu: (() => void) | null = null;
let closeDialog: (() => void) | null = null;
let replacing: Replacing | null = null;
// Langkah riwayat yang dibuat file ini sendiri: popstate-nya tidak diteruskan ke Inertia.
let ownStep: (() => void) | null = null;

const here = () => window.location.pathname + window.location.search;
const navOf = (state: unknown): Nav | undefined => (state as { nav?: Nav } | null)?.nav;
const currentNav = (): Nav => navOf(window.history.state) ?? { index: 0, trail: [] };

function step(delta: number, done: () => void) {
    ownStep = done;
    window.history.go(delta);
}

// Pesan sukses tidak ikut disimpan di riwayat, agar tidak tampil lagi saat kembali.
function withoutFlash(state: unknown): object {
    const page = (state as { page?: { props?: object } } | null)?.page;

    return page?.props
        ? { ...(state as object), page: { ...page, props: { ...page.props, flash: {} } } }
        : { ...(state as object | null) };
}

function tagHistoryEntries() {
    const push = window.history.pushState.bind(window.history);
    const replace = window.history.replaceState.bind(window.history);

    window.history.pushState = (state, unused, url) => {
        const { index, trail } = currentNav();
        const nav: Nav = { index: index + 1, trail: [...trail, here()].slice(-MAX_TRAIL) };
        push({ ...withoutFlash(state), nav }, unused, url);
        position = nav.index;
    };
    window.history.replaceState = (state, unused, url) =>
        replace({ ...withoutFlash(state), nav: currentNav() }, unused, url);
}

async function confirmDiscard(): Promise<boolean> {
    const discard = await askConfirm('Isian belum disimpan. Buang isian ini?', {
        accept: 'Buang isian',
        cancel: 'Tetap di form',
    });

    if (discard) {
        dirty = false;
    }

    return discard;
}

function handlePopState(event: PopStateEvent) {
    const target = navOf(event.state)?.index;

    if (ownStep) {
        const done = ownStep;
        ownStep = null;
        position = target ?? position;
        event.stopImmediatePropagation();
        done();

        return;
    }

    if (target === undefined) {
        return;
    }

    const delta = target - position;

    // Menu samping terbuka: entri tambahannya sudah terlepas, halamannya tetap.
    if (closeMenu && delta === -1) {
        const close = closeMenu;
        closeMenu = null;
        position = target;
        event.stopImmediatePropagation();
        if (replacing) {
            router.cancelAll();
        }
        close();

        return;
    }

    if ((closeDialog || dirty) && delta !== 0) {
        event.stopImmediatePropagation();
        // Browser sudah berpindah entri. Kembalikan dulu, baru tutup dialog atau tanyakan.
        step(-delta, () => {
            if (closeDialog) {
                closeDialog();
            } else {
                void confirmDiscard().then((discard) => discard && window.history.go(delta));
            }
        });

        return;
    }

    position = target;
}

// Setelah form tersimpan, lepas form itu dan entri kembar di belakangnya: daftar > detail > ubah > detail
// menjadi daftar > detail.
function settle({ start, fromMenu }: Replacing) {
    const landing = here();

    if (landing === start && !fromMenu) {
        return;
    }

    const drop = entriesToDrop(currentNav().trail, landing, !fromMenu && isFormUrl(start));

    if (drop > 0) {
        const state: unknown = window.history.state;
        step(-drop, () => window.history.replaceState(state, '', landing));
    }
}

type HistoryPage = { scrollProps?: Record<string, { currentPage?: number | string | null }> };

function refresh() {
    const path = window.location.pathname;

    // Pratinjau adalah hasil kiriman form, tidak bisa dimuat ulang.
    if (path.endsWith('/preview')) {
        return;
    }

    // Daftar gulir tanpa batas: minta sebanyak yang sudah tampil, agar posisi gulir tidak berubah.
    const page = (window.history.state as { page?: HistoryPage } | null)?.page;
    const loaded = Object.values(page?.scrollProps ?? {})[0]?.currentPage;

    router.visit(window.location.href, {
        async: true,
        replace: true,
        preserveScroll: true,
        // Form ubah diisi ulang dengan data terbaru, kecuali sudah mulai diketik.
        preserveState: () => !path.endsWith('/edit') || dirty,
        headers: loaded ? { 'X-Loaded-Pages': String(loaded) } : {},
        onBeforeUpdate: (next) => {
            // Hitungan halaman InfiniteScroll dimulai dari data baru, bukan dari yang diingat.
            next.rememberedState = Object.fromEntries(
                Object.entries(next.rememberedState ?? {}).filter(
                    ([key]) => !key.startsWith('inertia:infinite-scroll'),
                ),
            );
        },
        onHttpException: (response) => {
            // Datanya sudah dihapus: buka halaman di atasnya.
            if (response.status === 404) {
                router.visit(backTarget(path) ?? '/', { replace: true });
            }

            return false;
        },
    });
}

/** Dipanggil sekali di app.tsx, sebelum createInertiaApp, agar popstate sampai ke sini lebih dulu. */
export function watchBackButton() {
    position = currentNav().index;
    tagHistoryEntries();
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('pageshow', (event) => event.persisted && refresh());

    router.on('before', ({ detail: { visit } }) => {
        if (visit.async || visit.prefetch) {
            return;
        }

        const reads = visit.method === 'get';

        if (dirty && (reads || visit.url.pathname === '/logout')) {
            const { url, method, data, replace, preserveScroll, preserveState } = visit;
            void confirmDiscard().then(
                (discard) => discard && router.visit(url, { method, data, replace, preserveScroll, preserveState }),
            );

            return false;
        }

        if (closeMenu || (!reads && !visit.url.pathname.endsWith('/preview'))) {
            visit.replace = true;
            replacing = { id: visit.id, start: here(), fromMenu: closeMenu !== null };
        }
    });
    router.on('success', ({ detail: { visitId } }) => {
        if (replacing && replacing.id === visitId) {
            const done = replacing;
            replacing = null;
            closeMenu = null;
            settle(done);
        }
    });
    router.on('finish', ({ detail: { visit } }) => {
        if (replacing?.id === visit.id) {
            replacing = null;
        }
    });
    router.on('navigate', ({ detail: { type } }) => {
        if (type === 'history') {
            refresh();
        }
    });
}

/** Tombol "Kembali" di navbar: true jika ada halaman aplikasi sebelum halaman ini. */
export function canGoBack(): boolean {
    return currentNav().index > 0;
}

/** Selama dirty, meninggalkan halaman ditanyakan dulu: "Buang isian" atau "Tetap di form". */
export function useUnsavedGuard(isDirty: boolean) {
    useEffect(() => {
        dirty = isDirty;

        return () => {
            dirty = false;
        };
    }, [isDirty]);
}

/** Tombol kembali menutup dialog konfirmasi. */
export function useBackClosesDialog(open: boolean, close: () => void) {
    useEffect(() => {
        closeDialog = open ? close : null;

        return () => {
            closeDialog = null;
        };
    });
}

/**
 * Tombol kembali menutup menu samping HP. Menu yang terbuka mendapat entri riwayat sendiri, jadi berlaku juga
 * di halaman pertama yang dibuka (tanpa itu, tombol kembali menutup aplikasi).
 */
export function useBackClosesMenu(open: boolean, setOpen: (open: boolean) => void) {
    useEffect(() => {
        if (!open) {
            return;
        }

        window.history.pushState(window.history.state, '');
        closeMenu = () => setOpen(false);

        return () => {
            // Ditutup tanpa tombol kembali dan tanpa pindah halaman: lepas entri tambahannya.
            if (closeMenu && !replacing) {
                step(-1, () => undefined);
            }
            closeMenu = null;
        };
    }, [open, setOpen]);
}
