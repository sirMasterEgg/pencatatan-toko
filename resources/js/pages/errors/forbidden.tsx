import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty';

// Halaman yang dibuka tanpa hak akses (403, lihat bootstrap/app.php).
export default function Forbidden() {
    return (
        <AppLayout>
            <Head title="Tidak punya akses" />
            <Empty className="border">
                <EmptyHeader>
                    <EmptyTitle>
                        <h1>Anda tidak punya akses ke halaman ini</h1>
                    </EmptyTitle>
                    <EmptyDescription>Minta pemilik toko jika Anda membutuhkannya.</EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                    <Button asChild variant="outline">
                        <Link href="/">Ke beranda</Link>
                    </Button>
                </EmptyContent>
            </Empty>
        </AppLayout>
    );
}
