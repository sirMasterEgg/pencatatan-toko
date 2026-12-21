import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { askConfirm } from '@/components/confirm-dialog';
import { ChipInput, withDraft } from '@/components/chip-input';
import { Field } from '@/components/field';
import { Pagination } from '@/components/pagination';
import { ProductStatusBadge } from '@/components/product-status-badge';
import { ResponsiveList, listRowClass } from '@/components/responsive-list';
import { RupiahInput } from '@/components/rupiah-input';
import { TagList } from '@/components/tag-list';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
    FieldDescription,
    FieldGroup,
    FieldLabel,
    FieldLegend,
    Field as FieldRoot,
    FieldSet,
} from '@/components/ui/field';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { NativeSelect } from '@/components/ui/native-select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { quantity, rupiah } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Option, Paginated, ProductRow, SharedProps } from '@/types';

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
    filters: Filters;
    filterQuery: string;
    statuses: Option[];
    units: string[];
    tags: string[];
    sorts: Option[];
    bulkActions: Option[];
    filtersOpen: boolean;
};

// Kolom tabel di laptop (tugas 64): centang, nama, satuan, harga, tag, status.
const COLUMNS = 'xl:grid-cols-[1.5rem_minmax(0,2fr)_5rem_7.5rem_minmax(0,1.5fr)_8rem]';

// Kunci galat aksi massal, ditampilkan satu yang pertama (tugas 42).
const BULK_ERROR_KEYS = ['action', 'scope', 'product_ids', 'tags', 'new_status', 'new_unit'];

function FilterForm({
    filters,
    statuses,
    units,
    tags,
    sorts,
    filtersOpen,
}: Omit<Props, 'products' | 'filterQuery' | 'bulkActions'>) {
    const { errors } = usePage<SharedProps>().props;
    const [values, setValues] = useState<Filters>(filters);
    const [open, setOpen] = useState(filtersOpen);

    const set = <K extends keyof Filters>(key: K, value: Filters[K]) =>
        setValues((current) => ({ ...current, [key]: value }));

    function submit(event: FormEvent) {
        event.preventDefault();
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
                {/* Sejak tugas 99: FieldGroup, InputGroup, dan ToggleGroup resmi shadcn. */}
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
                                <NativeSelect
                                    id="filter-status"
                                    value={values.status}
                                    onChange={(e) => set('status', e.target.value)}
                                >
                                    <option value="">Semua</option>
                                    {statuses.map((status) => (
                                        <option key={status.value} value={status.value}>
                                            {status.label}
                                        </option>
                                    ))}
                                </NativeSelect>
                            </Field>
                            <Field id="filter-sort" label="Urutkan" hideLabel>
                                <NativeSelect
                                    id="filter-sort"
                                    value={values.sort}
                                    onChange={(e) => set('sort', e.target.value)}
                                >
                                    {sorts.map((sort) => (
                                        <option key={sort.value} value={sort.value}>
                                            {sort.label}
                                        </option>
                                    ))}
                                </NativeSelect>
                            </Field>
                        </div>

                        <FieldGroup id="productFilters" className={cn(!open && 'hidden xl:flex')}>
                            <Field id="filter-unit" label="Satuan">
                                <NativeSelect
                                    id="filter-unit"
                                    value={values.unit}
                                    onChange={(e) => set('unit', e.target.value)}
                                >
                                    <option value="">Semua satuan</option>
                                    {units.map((unit) => (
                                        <option key={unit} value={unit}>
                                            {unit}
                                        </option>
                                    ))}
                                </NativeSelect>
                            </Field>
                            <FieldSet>
                                <FieldLegend variant="label">
                                    Tag{' '}
                                    <span className="font-normal text-muted-foreground">(pilih satu atau lebih)</span>
                                </FieldLegend>
                                {tags.length === 0 ? (
                                    <FieldDescription>Belum ada tag.</FieldDescription>
                                ) : (
                                    <ToggleGroup
                                        type="multiple"
                                        variant="outline"
                                        size="sm"
                                        spacing={1}
                                        className="flex-wrap"
                                        value={values.tags}
                                        onValueChange={(value) => set('tags', value)}
                                    >
                                        {tags.map((tag) => (
                                            <ToggleGroupItem key={tag} value={tag} className="max-w-full">
                                                <span className="truncate">{tag}</span>
                                            </ToggleGroupItem>
                                        ))}
                                    </ToggleGroup>
                                )}
                            </FieldSet>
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
    const { products, filterQuery, units, tags, bulkActions, filters } = props;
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

    const filtered = form.data.scope === 'filtered';
    const pageIds = products.data.map((product) => product.id);
    const allPageChecked = pageIds.length > 0 && pageIds.every((id) => form.data.product_ids.includes(id));
    const selectedCount = filtered ? products.total : form.data.product_ids.length;
    const bulkError =
        BULK_ERROR_KEYS.map((key) => errors[key]).find(Boolean) ??
        Object.entries(errors).find(([key]) => key.startsWith('tags.'))?.[1];

    function toggleProduct(id: number) {
        const ids = form.data.product_ids;
        form.setData('product_ids', ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
    }

    function togglePage() {
        form.setData('product_ids', allPageChecked ? [] : pageIds);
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
                    <Button asChild variant="outline" size="sm">
                        <Link href="/products/bulk-price">Ubah harga massal</Link>
                    </Button>
                    <Button asChild size="sm">
                        <Link href="/products/create">Tambah barang</Link>
                    </Button>
                </div>
            </div>

            <div className="xl:grid xl:grid-cols-[17rem_minmax(0,1fr)] xl:grid-rows-[auto_auto_auto_1fr] xl:items-start xl:gap-x-6 xl:[&>*:not(:first-child)]:col-start-2">
                <FilterForm key={filterQuery} {...props} />

                {products.data.length === 0 ? (
                    <p className="text-muted-foreground">Belum ada barang.</p>
                ) : (
                    <>
                        {/* Aksi massal (tugas 42). */}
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
                                                    id="bulk-check-page"
                                                    checked={allPageChecked}
                                                    disabled={filtered}
                                                    onCheckedChange={togglePage}
                                                />
                                                <FieldLabel htmlFor="bulk-check-page" className="font-normal">
                                                    Pilih semua di halaman ini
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
                                        <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                                            <Field id="bulk-action" label="Aksi">
                                                <NativeSelect
                                                    id="bulk-action"
                                                    value={form.data.action}
                                                    onChange={(e) => form.setData('action', e.target.value)}
                                                >
                                                    <option value="">Pilih aksi</option>
                                                    {bulkActions.map((action) => (
                                                        <option key={action.value} value={action.value}>
                                                            {action.label}
                                                        </option>
                                                    ))}
                                                </NativeSelect>
                                            </Field>
                                            {(form.data.action === 'add_tags' ||
                                                form.data.action === 'remove_tags') && (
                                                <Field id="bulk-tag-input" label="Tag" className="md:col-span-2">
                                                    <ChipInput
                                                        id="bulk-tag-input"
                                                        tags={form.data.tags}
                                                        onTagsChange={(value) => form.setData('tags', value)}
                                                        draft={tagDraft}
                                                        onDraftChange={setTagDraft}
                                                        options={tags}
                                                    />
                                                </Field>
                                            )}
                                            {form.data.action === 'set_status' && (
                                                <Field id="bulk-status" label="Status baru" className="md:col-span-2">
                                                    <NativeSelect
                                                        id="bulk-status"
                                                        value={form.data.new_status}
                                                        onChange={(e) => form.setData('new_status', e.target.value)}
                                                    >
                                                        <option value="active">Aktif</option>
                                                        <option value="inactive">Nonaktif</option>
                                                    </NativeSelect>
                                                </Field>
                                            )}
                                            {form.data.action === 'set_unit' && (
                                                <Field
                                                    id="bulk-unit"
                                                    label="Satuan baru"
                                                    hint="Barang yang sudah dipakai di transaksi dilewati."
                                                    className="md:col-span-2"
                                                >
                                                    <NativeSelect
                                                        id="bulk-unit"
                                                        value={form.data.new_unit}
                                                        onChange={(e) => form.setData('new_unit', e.target.value)}
                                                    >
                                                        {units.map((unit) => (
                                                            <option key={unit} value={unit}>
                                                                {unit}
                                                            </option>
                                                        ))}
                                                    </NativeSelect>
                                                </Field>
                                            )}
                                        </div>
                                        <FieldRoot orientation="horizontal">
                                            <Button
                                                type="submit"
                                                disabled={
                                                    selectedCount === 0 || form.data.action === '' || form.processing
                                                }
                                            >
                                                Terapkan
                                            </Button>
                                        </FieldRoot>
                                    </FieldGroup>
                                </form>
                            </CardContent>
                        </Card>

                        <ResponsiveList
                            columns={COLUMNS}
                            header={
                                <>
                                    <span />
                                    <span>Nama</span>
                                    <span>Satuan</span>
                                    <span className="text-right">Harga jual</span>
                                    <span>Tag</span>
                                    <span>Status</span>
                                </>
                            }
                        >
                            {products.data.map((product) => (
                                <div
                                    key={product.id}
                                    className={listRowClass(COLUMNS, 'flex items-start gap-2')}
                                    data-product-row
                                >
                                    <Checkbox
                                        className="mt-1 xl:mt-0"
                                        checked={filtered || form.data.product_ids.includes(product.id)}
                                        disabled={filtered}
                                        onCheckedChange={() => toggleProduct(product.id)}
                                        aria-label={`Pilih ${product.name}`}
                                    />
                                    <Link
                                        href={`/products/${product.id}`}
                                        className="flex min-w-0 flex-1 items-start justify-between gap-2 xl:contents"
                                    >
                                        <div className="min-w-0 wrap-anywhere xl:contents">
                                            <div
                                                className="font-semibold xl:col-start-2 xl:row-start-1"
                                                data-product-name
                                            >
                                                {product.name}
                                            </div>
                                            <small className="text-muted-foreground xl:col-start-3 xl:row-start-1 xl:text-sm">
                                                {product.unit}
                                                {filters.sort === 'best_selling' && (
                                                    <> · Terjual {quantity(product.sold_quantity)}</>
                                                )}
                                            </small>
                                            <div
                                                className={cn(
                                                    'xl:col-start-5 xl:row-start-1',
                                                    product.tags.length > 0 ? 'mt-1 xl:mt-0' : 'hidden xl:block',
                                                )}
                                            >
                                                {product.tags.length > 0 && <TagList tags={product.tags} />}
                                            </div>
                                        </div>
                                        <div className="shrink-0 text-right xl:contents">
                                            <div className="xl:col-start-4 xl:row-start-1 xl:font-semibold">
                                                {product.sell_price === null ? '-' : rupiah(product.sell_price)}
                                            </div>
                                            <div className="xl:col-start-6 xl:row-start-1 xl:text-left">
                                                <ProductStatusBadge
                                                    status={product.status}
                                                    label={product.status_label}
                                                />
                                            </div>
                                        </div>
                                    </Link>
                                </div>
                            ))}
                        </ResponsiveList>
                        <Pagination
                            currentPage={products.current_page}
                            lastPage={products.last_page}
                            prevUrl={products.prev_page_url}
                            nextUrl={products.next_page_url}
                        />
                    </>
                )}
            </div>
        </AppLayout>
    );
}
