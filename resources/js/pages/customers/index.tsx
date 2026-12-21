import { Head, Link, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Pagination } from '@/components/pagination';
import { ResponsiveList, listRowClass } from '@/components/responsive-list';
import { Button } from '@/components/ui/button';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import type { Customer, Paginated } from '@/types';

// Kolom tabel di laptop (tugas 64): nama dan alamat, nomor HP.
const COLUMNS = 'xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]';

// Daftar pelanggan (tugas 05, React sejak tugas 48). Cari nama atau nomor HP, tekan Enter.
// Tiga tampilan sejak tugas 64: kartu di HP, dua kolom di tablet, tabel di laptop.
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
                <p className="text-muted-foreground">Belum ada pelanggan.</p>
            ) : (
                <>
                    <ResponsiveList
                        columns={COLUMNS}
                        header={
                            <>
                                <span>Nama</span>
                                <span>Nomor HP</span>
                            </>
                        }
                    >
                        {customers.data.map((customer) => (
                            <Link
                                key={customer.id}
                                href={`/customers/${customer.id}`}
                                className={listRowClass(COLUMNS, 'hover:bg-accent')}
                                data-customer-row
                            >
                                <div className="font-semibold wrap-anywhere">{customer.display_name}</div>
                                <small className="text-muted-foreground xl:text-sm">
                                    {customer.phone || 'Tanpa nomor HP'}
                                </small>
                            </Link>
                        ))}
                    </ResponsiveList>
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
