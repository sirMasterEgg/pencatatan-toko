import { Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';

// Navigasi halaman untuk hasil Props::paginated() (tugas 45). Tidak tampil jika hanya satu halaman.
export function Pagination({
    currentPage,
    lastPage,
    prevUrl,
    nextUrl,
}: {
    currentPage: number;
    lastPage: number;
    prevUrl: string | null;
    nextUrl: string | null;
}) {
    if (lastPage <= 1) {
        return null;
    }

    return (
        <nav aria-label="Halaman" className="flex items-center justify-between gap-2">
            {prevUrl ? (
                <Button asChild variant="outline" size="sm">
                    <Link href={prevUrl} preserveScroll={false}>
                        ‹ Sebelumnya
                    </Link>
                </Button>
            ) : (
                <span />
            )}
            <span className="text-sm text-muted-foreground">
                Halaman {currentPage} dari {lastPage}
            </span>
            {nextUrl ? (
                <Button asChild variant="outline" size="sm">
                    <Link href={nextUrl}>Berikutnya ›</Link>
                </Button>
            ) : (
                <span />
            )}
        </nav>
    );
}
