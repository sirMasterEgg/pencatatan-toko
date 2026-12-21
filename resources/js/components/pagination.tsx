import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Pagination as PaginationRoot, PaginationContent, PaginationItem } from '@/components/ui/pagination';

// Navigasi halaman untuk hasil Props::paginated() (tugas 45). Tidak tampil jika hanya satu halaman.
// Sejak tugas 100 disusun dari Pagination resmi shadcn. Tautannya Button resmi berisi Link Inertia (bukan PaginationPrevious
// yang bertulisan "Previous"), agar teks tetap bahasa Indonesia dan pindah halaman tanpa muat ulang.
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
        <PaginationRoot aria-label="Halaman" className="mt-3">
            <PaginationContent className="w-full justify-between">
                <PaginationItem>
                    {prevUrl && (
                        <Button asChild variant="ghost">
                            <Link href={prevUrl} preserveScroll={false}>
                                <ChevronLeft />
                                Sebelumnya
                            </Link>
                        </Button>
                    )}
                </PaginationItem>
                <PaginationItem className="text-sm text-muted-foreground">
                    Halaman {currentPage} dari {lastPage}
                </PaginationItem>
                <PaginationItem>
                    {nextUrl && (
                        <Button asChild variant="ghost">
                            <Link href={nextUrl}>
                                Berikutnya
                                <ChevronRight />
                            </Link>
                        </Button>
                    )}
                </PaginationItem>
            </PaginationContent>
        </PaginationRoot>
    );
}
