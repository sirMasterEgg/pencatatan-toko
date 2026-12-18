import { Head, Link, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Pagination } from '@/components/pagination';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { Customer, Paginated } from '@/types';

// Daftar pelanggan (tugas 05, React sejak tugas 48). Cari nama atau nomor HP, tekan Enter.
export default function CustomerIndex({ customers, q }: { customers: Paginated<Customer>; q: string }) {
    const [search, setSearch] = useState(q);

    function submit(event: FormEvent) {
        event.preventDefault();
        router.get('/customers', search.trim() === '' ? {} : { q: search });
    }

    return (
        <AppLayout>
            <Head title="Pelanggan" />
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-2xl font-semibold">Pelanggan</h1>
                <Button asChild size="sm">
                    <Link href="/customers/create">Tambah pelanggan</Link>
                </Button>
            </div>

            <form onSubmit={submit} className="mb-3">
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama atau nomor HP" aria-label="Cari" />
            </form>

            {customers.data.length === 0 ? (
                <p className="text-muted-foreground">Belum ada pelanggan.</p>
            ) : (
                <>
                    <div className="mb-3 divide-y rounded-xl border bg-card">
                        {customers.data.map((customer) => (
                            <Link key={customer.id} href={`/customers/${customer.id}`} className="block p-3 hover:bg-accent" data-customer-row>
                                <div className="font-semibold">{customer.display_name}</div>
                                <small className="text-muted-foreground">{customer.phone || 'Tanpa nomor HP'}</small>
                            </Link>
                        ))}
                    </div>
                    <Pagination
                        currentPage={customers.current_page}
                        lastPage={customers.last_page}
                        prevUrl={customers.prev_page_url}
                        nextUrl={customers.next_page_url}
                    />
                </>
            )}
        </AppLayout>
    );
}
