import { Head, Link, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Pagination } from '@/components/pagination';
import { Button } from '@/components/ui/button';
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from '@/components/ui/item';
import type { Customer, Paginated } from '@/types';

// Daftar pelanggan (tugas 05, React sejak tugas 48). Cari nama atau nomor HP, tekan Enter.
// Sejak tugas 100: Item resmi di semua ukuran layar, dua kolom di tablet.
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

            {/* Sejak tugas 99: InputGroup resmi shadcn dengan ikon cari. */}
            <form onSubmit={submit} className="mb-3 md:max-w-md">
                <InputGroup>
                    <InputGroupInput
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Cari nama atau nomor HP"
                        aria-label="Cari"
                    />
                    <InputGroupAddon>
                        <Search />
                    </InputGroupAddon>
                </InputGroup>
            </form>

            {customers.data.length === 0 ? (
                <Empty className="border">
                    <EmptyHeader>
                        <EmptyTitle>Belum ada pelanggan.</EmptyTitle>
                    </EmptyHeader>
                </Empty>
            ) : (
                <>
                    {/* Sejak tugas 100: ItemGroup dan Item resmi shadcn, setiap baris tautan ke detail pelanggan. */}
                    <ItemGroup className="gap-2 md:grid md:grid-cols-2 xl:grid-cols-1">
                        {customers.data.map((customer) => (
                            <Item key={customer.id} asChild variant="outline" size="sm">
                                <Link href={`/customers/${customer.id}`} data-customer-row>
                                    <ItemContent className="min-w-0">
                                        <ItemTitle className="wrap-anywhere">{customer.display_name}</ItemTitle>
                                        <ItemDescription>{customer.phone || 'Tanpa nomor HP'}</ItemDescription>
                                    </ItemContent>
                                    <ItemActions>
                                        <ChevronRight className="size-4" />
                                    </ItemActions>
                                </Link>
                            </Item>
                        ))}
                    </ItemGroup>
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
