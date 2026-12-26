import { Head, InfiniteScroll, Link, router, useForm, usePage } from '@inertiajs/react';
import { useRef, useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { askConfirm } from '@/components/confirm-dialog';
import { BackToTop } from '@/components/back-to-top';
import { ChipInput, withDraft } from '@/components/chip-input';
import { Field } from '@/components/field';
import { ProductStatusBadge } from '@/components/product-status-badge';
import { RupiahInput } from '@/components/rupiah-input';
import { TagList } from '@/components/tag-list';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { FieldDescription, FieldGroup, FieldLabel, Field as FieldRoot } from '@/components/ui/field';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from '@/components/ui/item';
import { Combobox } from '@/components/combobox';
import { useCan } from '@/hooks/use-can';
import { quantity, rupiah } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Option, Paginated, ProductRow, SharedProps } from '@/types';
import { UnitName, UnitPrice } from '@/components/unit-badge';

type Filters = {
    q: string;
    status: string;
    unit: string;
    tags: string[];
    min_price: string;
    max_price: string;
    sort: string;
};

type Props = {
    products: Paginated<ProductRow>;
    listKey: string;
    filters: Filters;
    filterQuery: string;
    statuses: Option[];
    units: string[];
    tags: string[];
    sorts: Option[];
    bulkActions: Option[];
    filtersOpen: boolean;
};

// Kunci galat aksi massal, ditampilkan satu yang pertama (tugas 42).
const BULK_ERROR_KEYS = ['action', 'scope', 'product_ids', 'tags', 'new_status', 'new_unit'];

function FilterForm({
    filters,
    statuses,
    units,
    tags,
    sorts,
    filtersOpen,
}: Omit<Props, 'products' | 'listKey' | 'filterQuery' | 'bulkActions'>) {
    const { errors } = usePage<SharedProps>().props;
    const [values, setValues] = useState<Filters>(filters);
    const [open, setOpen] = useState(filtersOpen);
    const [tagDraft, setTagDraft] = useState('');

    const set = <K extends keyof Filters>(key: K, value: Filters[K]) =>
        setValues((current) => ({ ...current, [key]: value }));

    function submit(event: FormEvent) {
        event.preventDefault();
        // Hanya tag yang sudah menjadi chip yang dipakai menyaring; sisa ketikan dibuang.
        setTagDraft('');
        // Kolom kosong tidak ikut dikirim, agar URL tetap pendek seperti form GET biasa.
        const query = Object.fromEntries(
            Object.entries(values).filter(([, value]) => (Array.isArray(value) ? value.length > 0 : value !== '')),
        );
        router.get('/products', query);
    }

    return (
        <Card className="mb-3 xl:sticky xl:top-20 xl:row-span-4">
            <CardHeader className="hidden xl:grid">
                <CardTitle>
                    <h2>Filter</h2>
                </CardTitle>
            </CardHeader>
            <CardContent>
                {/* Sejak tugas 99: FieldGroup, dan InputGroup resmi shadcn. Filter tag memakai ChipInput. */}
                <form onSubmit={submit}>
                    <FieldGroup>
                        <InputGroup>
                            <InputGroupInput
                                value={values.q}
                                onChange={(e) => set('q', e.target.value)}
                                placeholder="Cari nama atau kode"
                                aria-label="Cari"
                            />
                            <InputGroupAddon>
                                <Search />
                            </InputGroupAddon>
                        </InputGroup>
                        <div className="grid grid-cols-2 items-start gap-3">
                            <Field id="filter-status" label="Status" hideLabel>
                                <Combobox
                                    id="filter-status"
                                    value={values.status}
                                    options={[
                                        { value: '', label: 'Semua' },
                                        ...statuses.map((status) => ({ value: status.value, label: status.label })),
                                    ]}
                                    onChange={(value) => set('status', value)}
                                />
                            </Field>
                            <Field id="filter-sort" label="Urutkan" hideLabel>
                                <Combobox
                                    id="filter-sort"
                                    value={values.sort}
                                    options={sorts}
                                    onChange={(value) => set('sort', value)}
                                />
                            </Field>
                        </div>

                        <FieldGroup id="productFilters" className={cn(!open && 'hidden xl:flex')}>
                            <Field id="filter-unit" label="Satuan">
                                <Combobox
                                    id="filter-unit"
                                    value={values.unit}
                                    options={[
                                        { value: '', label: 'Semua satuan' },
                                        ...units.map((unit) => ({ value: unit, label: unit })),
                                    ]}
                                    onChange={(value) => set('unit', value)}
                                />
                            </Field>
                            {tags.length === 0 ? (
                                <FieldDescription>Belum ada tag.</FieldDescription>
                            ) : (
                                <Field id="filter-tags" label="Tag (pilih satu atau lebih)">
                                    <ChipInput
                                        id="filter-tags"
                                        tags={values.tags}
                                        onTagsChange={(value) => set('tags', value)}
                                        draft={tagDraft}
                                        onDraftChange={setTagDraft}
                                        options={tags}
                                        allowNew={false}
                                        placeholder="Cari tag"
                                    />
                                </Field>
                            )}
                            <div className="grid grid-cols-2 items-start gap-3">
                                <Field id="filter-min-price" label="Harga minimal" error={errors.min_price}>
                                    <RupiahInput
                                        id="filter-min-price"
                                        value={values.min_price}
                                        onValueChange={(v) => set('min_price', v)}
                                    />
                                </Field>
                                <Field id="filter-max-price" label="Harga maksimal" error={errors.max_price}>
                                    <RupiahInput
                                        id="filter-max-price"
                                        value={values.max_price}
                                        onValueChange={(v) => set('max_price', v)}
                                    />
                                </Field>
                            </div>
                        </FieldGroup>

                        <FieldRoot orientation="horizontal">
                            <Button type="submit" variant="outline">
                                Cari
                            </Button>
                            <Button
                                type="button"
                                variant="link"
                                className="xl:hidden"
                                aria-expanded={open}
                                aria-controls="productFilters"
                                onClick={() => setOpen(!open)}
                            >
                                Filter lainnya
                            </Button>
                            <Button asChild variant="link" className="ml-auto">
                                <Link href="/products">Reset</Link>
                            </Button>
                        </FieldRoot>
                    </FieldGroup>
                </form>
            </CardContent>
        </Card>
    );
}

// Daftar barang (tugas 04, 22, 33, 42; React sejak tugas 45).
// Tiga tampilan sejak tugas 64. HP: filter, aksi massal, lalu kartu barang. Tablet: kartu barang dua kolom.
// Laptop: filter menempel di kolom kiri; aksi massal dan tabel barang di kolom kanan.
export default function ProductIndex(props: Props) {
    const { products, listKey, filterQuery, units, tags, bulkActions, filters } = props;
    const { errors } = usePage<SharedProps>().props;
    const form = useForm({
        action: '',
        scope: 'selected' as 'selected' | 'filtered',
        product_ids: [] as number[],
        filter_query: '',
        tags: [] as string[],
        new_status: 'active',
        new_unit: units[0] ?? '',
    });
    const [tagDraft, setTagDraft] = useState('');
    const can = useCan();
    const canManage = can('products.manage');
    // Lengkapi data, harga massal, dan CSV memuat harga modal.
    const canManageCost = can('products.manage', 'products.cost');
    const listRef = useRef<HTMLDivElement>(null);

    const filtered = form.data.scope === 'filtered';
    // Barang yang sudah dimuat sejauh ini, bukan semua hasil filter.
    const loadedIds = products.data.map((product) => product.id);
    const allLoadedChecked = loadedIds.length > 0 && loadedIds.every((id) => form.data.product_ids.includes(id));
    const selectedCount = filtered ? products.total : form.data.product_ids.length;
    const showBulkActions = selectedCount > 0;
    const bulkError =
        BULK_ERROR_KEYS.map((key) => errors[key]).find(Boolean) ??
        Object.entries(errors).find(([key]) => key.startsWith('tags.'))?.[1];

    function toggleProduct(id: number) {
        const ids = form.data.product_ids;
        form.setData('product_ids', ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
    }

    function toggleLoaded() {
        form.setData('product_ids', allLoadedChecked ? [] : loadedIds);
    }

    async function submitBulk(event: FormEvent) {
        event.preventDefault();
        const label = bulkActions.find((action) => action.value === form.data.action)?.label ?? '';

        if (!(await askConfirm(`${label} untuk ${selectedCount} barang?`))) {
            return;
        }

        // Filter terbaru ikut dikirim agar server kembali ke daftar yang sama.
        form.transform((data) => ({ ...data, filter_query: filterQuery, tags: withDraft(data.tags, tagDraft) }));
        form.post('/products/bulk-action', {
            preserveScroll: true,
            onSuccess: () => {
                form.reset('product_ids', 'tags', 'scope');
                setTagDraft('');
            },
        });
    }

    return (
        <AppLayout>
            <Head title="Barang" />
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-2xl font-semibold">Barang</h1>
                <div className="flex flex-wrap gap-2">
                    {canManageCost && (
                        <>
                            <Button asChild variant="outline" size="sm">
                                <Link href="/products/complete">Lengkapi data</Link>
                            </Button>
                            <Button asChild variant="outline" size="sm">
                                <Link href="/products/bulk-price">Ubah harga massal</Link>
                            </Button>
                            <Button asChild variant="outline" size="sm">
                                <Link href="/products/import">Impor CSV</Link>
                            </Button>
                            {/* Unduhan file, jadi tautan biasa, bukan Link Inertia. Yang diekspor: barang hasil filter. */}
                            {products.total > 0 && (
                                <Button asChild variant="outline" size="sm">
                                    <a href={`/products/export${filterQuery ? `?${filterQuery}` : ''}`} download>
                                        Ekspor CSV
                                    </a>
                                </Button>
                            )}
                        </>
                    )}
                    {canManage && (
                        <Button asChild size="sm">
                            <Link href="/products/create">Tambah barang</Link>
                        </Button>
                    )}
                </div>
            </div>

            <div className="xl:grid xl:grid-cols-[17rem_minmax(0,1fr)] xl:grid-rows-[auto_auto_auto_1fr] xl:items-start xl:gap-x-6 xl:[&>*:not(:first-child)]:col-start-2">
                <FilterForm key={filterQuery} {...props} />

                {products.data.length === 0 ? (
                    <Empty className="border">
                        <EmptyHeader>
                            <EmptyTitle>Belum ada barang.</EmptyTitle>
                        </EmptyHeader>
                    </Empty>
                ) : (
                    <>
                        {/* Aksi massal (tugas 42). */}
                        {canManage && (
                            <Card className="mb-3">
                                <CardHeader>
                                    <CardTitle>
                                        <h2>Aksi massal</h2>
                                    </CardTitle>
                                    <CardAction className="text-sm text-muted-foreground">
                                        {selectedCount} barang dipilih
                                    </CardAction>
                                </CardHeader>
                                <CardContent>
                                    <form onSubmit={submitBulk}>
                                        <FieldGroup>
                                            {bulkError && (
                                                <Alert variant="destructive">
                                                    <AlertDescription>{bulkError}</AlertDescription>
                                                </Alert>
                                            )}
                                            <FieldGroup className="gap-3">
                                                <FieldRoot orientation="horizontal">
                                                    <Checkbox
                                                        id="bulk-check-loaded"
                                                        checked={allLoadedChecked}
                                                        disabled={filtered}
                                                        onCheckedChange={toggleLoaded}
                                                    />
                                                    <FieldLabel htmlFor="bulk-check-loaded" className="font-normal">
                                                        Pilih semua yang tampil
                                                    </FieldLabel>
                                                </FieldRoot>
                                                <FieldRoot orientation="horizontal">
                                                    <Checkbox
                                                        id="bulk-scope-filtered"
                                                        checked={filtered}
                                                        onCheckedChange={(checked) =>
                                                            form.setData(
                                                                'scope',
                                                                checked === true ? 'filtered' : 'selected',
                                                            )
                                                        }
                                                    />
                                                    <FieldLabel htmlFor="bulk-scope-filtered" className="font-normal">
                                                        Pilih semua {products.total} barang hasil filter
                                                    </FieldLabel>
                                                </FieldRoot>
                                            </FieldGroup>
                                            {/* Pilihan aksi baru tampil setelah ada barang yang dipilih. */}
                                            {showBulkActions && (
                                                <>
                                                    <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                                                        <Field id="bulk-action" label="Aksi">
                                                            <Combobox
                                                                id="bulk-action"
                                                                value={form.data.action}
                                                                options={[
                                                                    { value: '', label: 'Pilih aksi' },
                                                                    ...bulkActions.map((action) => ({
                                                                        value: action.value,
                                                                        label: action.label,
                                                                    })),
                                                                ]}
                                                                onChange={(value) => form.setData('action', value)}
                                                            />
                                                        </Field>
                                                        {(form.data.action === 'add_tags' ||
                                                            form.data.action === 'remove_tags') && (
                                                            <Field
                                                                id="bulk-tag-input"
                                                                label="Tag"
                                                                className="md:col-span-2"
                                                            >
                                                                <ChipInput
                                                                    id="bulk-tag-input"
                                                                    tags={form.data.tags}
                                                                    onTagsChange={(value) =>
                                                                        form.setData('tags', value)
                                                                    }
                                                                    draft={tagDraft}
                                                                    onDraftChange={setTagDraft}
                                                                    options={tags}
                                                                />
                                                            </Field>
                                                        )}
                                                        {form.data.action === 'set_status' && (
                                                            <Field
                                                                id="bulk-status"
                                                                label="Status baru"
                                                                className="md:col-span-2"
                                                            >
                                                                <Combobox
                                                                    id="bulk-status"
                                                                    value={form.data.new_status}
                                                                    options={[
                                                                        { value: 'active', label: 'Aktif' },
                                                                        { value: 'inactive', label: 'Nonaktif' },
                                                                    ]}
                                                                    onChange={(value) =>
                                                                        form.setData('new_status', value)
                                                                    }
                                                                />
                                                            </Field>
                                                        )}
                                                        {form.data.action === 'set_unit' && (
                                                            <Field
                                                                id="bulk-unit"
                                                                label="Satuan baru"
                                                                hint="Barang yang sudah dipakai di transaksi dilewati."
                                                                className="md:col-span-2"
                                                            >
                                                                <Combobox
                                                                    id="bulk-unit"
                                                                    value={form.data.new_unit}
                                                                    options={units.map((unit) => ({
                                                                        value: unit,
                                                                        label: unit,
                                                                    }))}
                                                                    onChange={(value) =>
                                                                        form.setData('new_unit', value)
                                                                    }
                                                                />
                                                            </Field>
                                                        )}
                                                    </div>
                                                    <FieldRoot orientation="horizontal">
                                                        <Button
                                                            type="submit"
                                                            disabled={
                                                                selectedCount === 0 ||
                                                                form.data.action === '' ||
                                                                form.processing
                                                            }
                                                        >
                                                            Terapkan
                                                        </Button>
                                                    </FieldRoot>
                                                </>
                                            )}
                                        </FieldGroup>
                                    </form>
                                </CardContent>
                            </Card>
                        )}

                        {/* Sejak tugas 100: ItemGroup dan Item resmi shadcn di semua ukuran layar (dua kolom di tablet). */}
                        {/* Barang berikutnya dimuat sendiri menjelang ujung daftar (buffer). Alamat tidak diberi ?page=,
                            agar muat ulang selalu mulai dari atas. */}
                        <div>
                            {/* key: setelah aksi massal daftar kembali ke 20 barang pertama, jadi hitungan halaman
                                di InfiniteScroll harus ikut mulai lagi. */}
                            <InfiniteScroll
                                key={listKey}
                                data="products"
                                itemsElement={listRef}
                                buffer={400}
                                preserveUrl
                                next={({ loading, failed, fetch }) => (
                                    <div
                                        role="status"
                                        className="flex flex-col items-center gap-2 py-4 text-sm text-muted-foreground"
                                    >
                                        {loading
                                            ? 'Memuat barang…'
                                            : failed
                                              ? 'Barang berikutnya gagal dimuat.'
                                              : `Menampilkan ${products.data.length} dari ${products.total} barang`}
                                        {failed && !loading && (
                                            <Button type="button" variant="outline" size="sm" onClick={() => fetch()}>
                                                Coba lagi
                                            </Button>
                                        )}
                                    </div>
                                )}
                            >
                                <ItemGroup ref={listRef} className="gap-2 md:grid md:grid-cols-2 xl:grid-cols-1">
                                    {products.data.map((product) => (
                                        <Item
                                            key={product.id}
                                            variant="outline"
                                            size="sm"
                                            // Seluruh kartu bisa diklik: tautan nama dibentangkan menutupi kartu (after:inset-0),
                                            // kotak centang di atasnya tetap bisa dicentang sendiri. z-10 harus di ItemMedia, bukan di
                                            // Checkbox: translate di ItemMedia mengurung z-index anaknya.
                                            className="relative isolate items-start"
                                            data-product-row
                                        >
                                            {canManage && (
                                                <ItemMedia className="relative z-10">
                                                    {/* Area sentuh 40px (after:-inset-3), agar ketukan yang meleset sedikit tidak membuka detail. */}
                                                    <Checkbox
                                                        className="relative after:absolute after:-inset-3"
                                                        checked={filtered || form.data.product_ids.includes(product.id)}
                                                        disabled={filtered}
                                                        onCheckedChange={() => toggleProduct(product.id)}
                                                        aria-label={`Pilih ${product.name}`}
                                                    />
                                                </ItemMedia>
                                            )}
                                            <ItemContent className="min-w-0">
                                                <ItemTitle>
                                                    <UnitName unit={product.unit}>
                                                        <Link
                                                            href={`/products/${product.id}`}
                                                            data-product-name
                                                            className="after:absolute after:inset-0 after:rounded-md"
                                                        >
                                                            {product.name}
                                                        </Link>
                                                    </UnitName>
                                                </ItemTitle>
                                                {filters.sort === 'best_selling' && (
                                                    <ItemDescription>
                                                        Terjual {quantity(product.sold_quantity)} {product.unit}
                                                    </ItemDescription>
                                                )}
                                                {product.tags.length > 0 && <TagList tags={product.tags} />}
                                            </ItemContent>
                                            <ItemActions className="flex-col items-end gap-1">
                                                <span className="text-sm font-semibold whitespace-nowrap">
                                                    <UnitPrice price={product.sell_price} unit={product.unit} />
                                                </span>
                                                <ProductStatusBadge
                                                    status={product.status}
                                                    label={product.status_label}
                                                />
                                            </ItemActions>
                                        </Item>
                                    ))}
                                </ItemGroup>
                            </InfiniteScroll>
                            <BackToTop />
                        </div>
                    </>
                )}
            </div>
        </AppLayout>
    );
}
