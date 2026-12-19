import { useEffect, useState, type FormEvent } from 'react';
import { withDraft } from '@/components/chip-input';
import { CustomerFormFields, type CustomerFormData } from '@/components/customer-form-fields';
import { Field } from '@/components/field';
import { ProductFormFields, type ProductFormData } from '@/components/product-form-fields';
import { ProductStatusBadge } from '@/components/product-status-badge';
import { RupiahInput } from '@/components/rupiah-input';
import { TagList } from '@/components/tag-list';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { useLiveQuery } from '@/hooks/use-live-query';
import { addProductPrice, saveCustomer, saveProduct, setCustomerPrice, type FieldErrors } from '@/lib/catalog-save';
import { db } from '@/lib/db';
import { rupiah, thousands } from '@/lib/format';
import { customerDisplayName, customerPriceAt, priceAt, type Settings } from '@/lib/local-queries';
import { normalizePhone } from '@/lib/phone';
import { matchProducts } from '@/lib/search';
import type { LocalCustomer, LocalProduct, LocalProductPrice } from '@/types/local';
import { localDateLabel } from './local-transactions';
import type { OfflineNav } from './offline-nav';

const STATUS_LABELS = {
    active: 'Aktif',
    needs_review: 'Perlu dirapikan',
    merged: 'Digabung',
    inactive: 'Nonaktif',
} as const;
const SALE_TYPES = [
    { value: 'retail', label: 'Eceran' },
    { value: 'wholesale', label: 'Grosir' },
];

function usePending(): Set<string> {
    return useLiveQuery(
        async () => new Set((await db.outbox.toArray()).map((op) => op.entity_uuid)),
        [],
        new Set<string>(),
    );
}

// ------------------------------------------------------------------ barang

/** Daftar barang di perangkat, dengan cari tahan salah ketik (nama dan kode). */
export function LocalProductList({ nav }: { nav: OfflineNav }) {
    const [search, setSearch] = useState('');
    const products = useLiveQuery(
        () => db.products.where('status').notEqual('merged').toArray(),
        [],
        [] as LocalProduct[],
    );
    const prices = useLiveQuery(() => db.productPrices.toArray(), [], [] as LocalProductPrice[]);
    const pending = usePending();
    const shown =
        search.trim() === ''
            ? [...products].sort((a, b) => (a.name < b.name ? -1 : 1))
            : matchProducts(products, search, true);

    return (
        <>
            <div className="mb-3 flex items-center justify-between">
                <h2 className="text-xl font-semibold">Barang</h2>
                <Button type="button" size="sm" onClick={() => nav.go({ name: 'product-form', uuid: null })}>
                    Tambah barang
                </Button>
            </div>
            <Input
                className="mb-3"
                placeholder="Cari nama atau kode"
                aria-label="Cari"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
            />
            <div className="divide-y rounded-xl border bg-card">
                {shown.slice(0, 100).map((product) => {
                    const price = priceAt(prices.filter((row) => row.product_uuid === product.uuid));

                    return (
                        <button
                            key={product.uuid}
                            type="button"
                            className="flex w-full items-start justify-between gap-2 p-3 text-left hover:bg-accent"
                            onClick={() => nav.go({ name: 'product', uuid: product.uuid })}
                            data-local-product
                        >
                            <div>
                                <div className="font-semibold">{product.name}</div>
                                <small className="text-muted-foreground">{product.unit}</small>
                                {pending.has(product.uuid) && (
                                    <Badge variant="outline" className="ml-2">
                                        Menunggu dikirim
                                    </Badge>
                                )}
                            </div>
                            <div className="text-right">
                                <div>{price ? rupiah(price.sell_price) : '-'}</div>
                                <ProductStatusBadge status={product.status} label={STATUS_LABELS[product.status]} />
                            </div>
                        </button>
                    );
                })}
            </div>
        </>
    );
}

/** Detail barang: riwayat harga dan "Tambah harga baru". */
export function LocalProductDetail({ uuid, nav }: { uuid: string; nav: OfflineNav }) {
    const product = useLiveQuery(() => db.products.get(uuid), [uuid], undefined as LocalProduct | undefined);
    const prices = useLiveQuery(
        () => db.productPrices.where('product_uuid').equals(uuid).toArray(),
        [uuid],
        [] as LocalProductPrice[],
    );
    const current = priceAt(prices);
    const [form, setForm] = useState({ sell_price: '', cost_price: '', note: '' });
    const [errors, setErrors] = useState<FieldErrors>({});
    const [saved, setSaved] = useState(false);

    useEffect(() => setForm((f) => ({ ...f, cost_price: thousands(current?.cost_price) })), [current?.cost_price]);

    if (!product) {
        return <p className="text-muted-foreground">Barang tidak ada di HP ini.</p>;
    }

    async function submit(event: FormEvent) {
        event.preventDefault();
        const found = await addProductPrice(db, uuid, form);
        setErrors(found);

        if (Object.keys(found).length === 0) {
            setForm({ sell_price: '', cost_price: form.cost_price, note: '' });
            setSaved(true);
        }
    }

    const sorted = [...prices].sort((a, b) => Date.parse(b.effective_from) - Date.parse(a.effective_from));

    return (
        <>
            <div className="mb-3 flex items-start justify-between gap-2">
                <div>
                    <h2 className="text-xl font-semibold">{product.name}</h2>
                    <ProductStatusBadge status={product.status} label={STATUS_LABELS[product.status]} />
                </div>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => nav.go({ name: 'product-form', uuid })}
                >
                    Ubah
                </Button>
            </div>
            <Card className="mb-3">
                <CardContent>
                    <dl className="grid grid-cols-[2fr_3fr] gap-y-2">
                        <dt className="font-medium">Satuan</dt>
                        <dd>{product.unit}</dd>
                        <dt className="font-medium">Tag</dt>
                        <dd>{product.tags.length === 0 ? '-' : <TagList tags={product.tags} />}</dd>
                        <dt className="font-medium">Kode</dt>
                        <dd>{product.code || '-'}</dd>
                        <dt className="font-medium">Harga jual saat ini</dt>
                        <dd>{current ? rupiah(current.sell_price) : '-'}</dd>
                    </dl>
                </CardContent>
            </Card>
            <Card className="mb-3">
                <CardContent>
                    <h3 className="mb-2 font-semibold">Tambah harga baru</h3>
                    {saved && <p className="mb-2 text-sm">Harga baru tersimpan di HP.</p>}
                    <form onSubmit={submit} className="grid gap-3">
                        <Field id="sell_price" label="Harga jual" error={errors.sell_price}>
                            <RupiahInput
                                id="sell_price"
                                value={form.sell_price}
                                onValueChange={(v) => setForm({ ...form, sell_price: v })}
                                required
                            />
                        </Field>
                        <Field id="cost_price" label="Harga modal" error={errors.cost_price}>
                            <RupiahInput
                                id="cost_price"
                                value={form.cost_price}
                                onValueChange={(v) => setForm({ ...form, cost_price: v })}
                            />
                        </Field>
                        <Field id="note" label="Catatan">
                            <Input
                                id="note"
                                value={form.note}
                                onChange={(e) => setForm({ ...form, note: e.target.value })}
                            />
                        </Field>
                        <Button type="submit">Simpan harga</Button>
                    </form>
                </CardContent>
            </Card>
            <h3 className="mb-2 font-semibold">Riwayat harga</h3>
            <div className="overflow-x-auto rounded-xl border bg-card">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b text-left">
                            <th className="p-2">Berlaku sejak</th>
                            <th className="p-2">Harga jual</th>
                            <th className="p-2">Catatan</th>
                        </tr>
                    </thead>
                    <tbody>
                        {sorted.map((price) => (
                            <tr key={price.key} className="border-b last:border-0">
                                <td className="p-2">{localDateLabel(price.effective_from)}</td>
                                <td className="p-2">{rupiah(price.sell_price)}</td>
                                <td className="p-2">{price.note || '-'}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </>
    );
}

/** Tambah barang (uuid null) atau ubah barang. */
export function LocalProductForm({
    uuid,
    settings,
    nav,
}: {
    uuid: string | null;
    settings: Settings;
    nav: OfflineNav;
}) {
    const [current, setCurrent] = useState<LocalProduct | null | undefined>(uuid ? undefined : null);
    const tagOptions = useLiveQuery(
        async () => [...new Set((await db.products.toArray()).flatMap((p) => p.tags))].sort(),
        [],
        [] as string[],
    );
    const [data, setData] = useState<ProductFormData>({
        name: '',
        unit: '',
        tags: [],
        code: '',
        sell_price: '',
        cost_price: '',
        status: 'active',
    });
    const [tagDraft, setTagDraft] = useState('');
    const [errors, setErrors] = useState<FieldErrors>({});

    useEffect(() => {
        if (uuid) {
            void db.products.get(uuid).then((product) => {
                setCurrent(product ?? null);
                if (product) {
                    setData({
                        name: product.name,
                        unit: product.unit,
                        tags: product.tags,
                        code: product.code ?? '',
                        sell_price: '',
                        cost_price: '',
                        status: product.status === 'inactive' ? 'inactive' : 'active',
                    });
                }
            });
        }
    }, [uuid]);

    if (current === undefined) {
        return <p className="text-muted-foreground">Memuat...</p>;
    }

    async function submit(event: FormEvent) {
        event.preventDefault();
        const result = await saveProduct(
            db,
            { ...data, tags: withDraft(data.tags, tagDraft) },
            settings.units,
            current ?? null,
        );
        setErrors(result.errors);

        if (Object.keys(result.errors).length === 0) {
            nav.go({ name: 'product', uuid: result.uuid });
        }
    }

    return (
        <>
            <h2 className="mb-3 text-xl font-semibold">{current ? 'Ubah barang' : 'Tambah barang'}</h2>
            <Card>
                <CardContent>
                    <form onSubmit={submit} className="grid gap-4">
                        <ProductFormFields
                            data={data}
                            setData={(key, value) => setData((d) => ({ ...d, [key]: value }))}
                            errors={errors}
                            units={settings.units}
                            tagOptions={tagOptions}
                            tagDraft={tagDraft}
                            setTagDraft={setTagDraft}
                            mode={current ? 'edit' : 'create'}
                            showStatus={!!current && current.status !== 'needs_review'}
                        />
                        <Button type="submit">Simpan</Button>
                    </form>
                </CardContent>
            </Card>
        </>
    );
}

// --------------------------------------------------------------- pelanggan

/** Daftar pelanggan di perangkat: cari nama atau nomor HP. */
export function LocalCustomerList({ nav }: { nav: OfflineNav }) {
    const [search, setSearch] = useState('');
    const customers = useLiveQuery(() => db.customers.orderBy('name').toArray(), [], [] as LocalCustomer[]);
    const pending = usePending();
    const text = search.trim().toLowerCase();
    const phone = normalizePhone(search);
    const shown =
        text === ''
            ? customers
            : customers.filter(
                  (c) => c.name.toLowerCase().includes(text) || (phone !== null && (c.phone ?? '').includes(phone)),
              );

    return (
        <>
            <div className="mb-3 flex items-center justify-between">
                <h2 className="text-xl font-semibold">Pelanggan</h2>
                <Button type="button" size="sm" onClick={() => nav.go({ name: 'customer-form', uuid: null })}>
                    Tambah pelanggan
                </Button>
            </div>
            <Input
                className="mb-3"
                placeholder="Cari nama atau nomor HP"
                aria-label="Cari"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
            />
            <div className="divide-y rounded-xl border bg-card">
                {shown.slice(0, 100).map((customer) => (
                    <button
                        key={customer.uuid}
                        type="button"
                        className="block w-full p-3 text-left hover:bg-accent"
                        onClick={() => nav.go({ name: 'customer', uuid: customer.uuid })}
                        data-local-customer
                    >
                        <div className="font-semibold">{customerDisplayName(customer)}</div>
                        <small className="text-muted-foreground">{customer.phone || 'Tanpa nomor HP'}</small>
                        {pending.has(customer.uuid) && (
                            <Badge variant="outline" className="ml-2">
                                Menunggu dikirim
                            </Badge>
                        )}
                    </button>
                ))}
            </div>
        </>
    );
}

/** Detail pelanggan: harga khusus (tambah dan hentikan). */
export function LocalCustomerDetail({ uuid, nav }: { uuid: string; nav: OfflineNav }) {
    const customer = useLiveQuery(() => db.customers.get(uuid), [uuid], undefined as LocalCustomer | undefined);
    const prices = useLiveQuery(() => db.customerPrices.where('customer_uuid').equals(uuid).toArray(), [uuid], []);
    const products = useLiveQuery(
        () => db.products.where('status').anyOf('active', 'needs_review').sortBy('name'),
        [],
        [] as LocalProduct[],
    );
    const [form, setForm] = useState({ product_uuid: '', sell_price: '', note: '' });
    const [errors, setErrors] = useState<FieldErrors>({});

    if (!customer) {
        return <p className="text-muted-foreground">Pelanggan tidak ada di HP ini.</p>;
    }

    const special = products
        .map((product) => ({
            product,
            price: customerPriceAt(prices.filter((row) => row.product_uuid === product.uuid)),
        }))
        .filter((row) => row.price !== null);

    async function submit(event: FormEvent) {
        event.preventDefault();

        if (form.product_uuid === '') {
            setErrors({ product_uuid: 'Kolom barang wajib diisi.' });

            return;
        }

        const found = await setCustomerPrice(db, uuid, form.product_uuid, {
            sell_price: form.sell_price,
            note: form.note,
        });
        setErrors(found);

        if (Object.keys(found).length === 0) {
            setForm({ product_uuid: '', sell_price: '', note: '' });
        }
    }

    async function stop(productUuid: string) {
        if (window.confirm('Hentikan harga khusus barang ini?')) {
            await setCustomerPrice(db, uuid, productUuid, { sell_price: null, note: '' });
        }
    }

    return (
        <>
            <div className="mb-3 flex items-start justify-between gap-2">
                <h2 className="text-xl font-semibold">{customerDisplayName(customer)}</h2>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => nav.go({ name: 'customer-form', uuid })}
                >
                    Ubah
                </Button>
            </div>
            <Card className="mb-3">
                <CardContent>
                    <dl className="grid grid-cols-[2fr_3fr] gap-y-2">
                        <dt className="font-medium">Nomor HP</dt>
                        <dd>{customer.phone || '-'}</dd>
                        <dt className="font-medium">Jenis penjualan bawaan</dt>
                        <dd>{customer.sale_type === 'wholesale' ? 'Grosir' : 'Eceran'}</dd>
                        <dt className="font-medium">Catatan</dt>
                        <dd>{customer.note || '-'}</dd>
                    </dl>
                </CardContent>
            </Card>
            <Card>
                <CardContent className="grid gap-3">
                    <h3 className="font-semibold">Harga khusus</h3>
                    {special.length === 0 ? (
                        <p className="text-muted-foreground">Belum ada harga khusus.</p>
                    ) : (
                        <ul className="divide-y rounded-md border">
                            {special.map(({ product, price }) => (
                                <li
                                    key={product.uuid}
                                    className="flex items-center justify-between gap-2 p-2"
                                    data-special-price
                                >
                                    <span>
                                        {product.name} <small className="text-muted-foreground">({product.unit})</small>
                                    </span>
                                    <span className="text-right">
                                        <span className="block font-semibold">{rupiah(price)}</span>
                                        <Button
                                            type="button"
                                            variant="link"
                                            size="sm"
                                            className="h-auto p-0 text-destructive"
                                            onClick={() => void stop(product.uuid)}
                                        >
                                            Hentikan
                                        </Button>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                    <form onSubmit={submit} className="grid gap-3">
                        <Field id="product_uuid" label="Barang" error={errors.product_uuid}>
                            <NativeSelect
                                id="product_uuid"
                                value={form.product_uuid}
                                onChange={(e) => setForm({ ...form, product_uuid: e.target.value })}
                            >
                                <option value="">Pilih barang</option>
                                {products.map((product) => (
                                    <option key={product.uuid} value={product.uuid}>
                                        {product.name} ({product.unit})
                                    </option>
                                ))}
                            </NativeSelect>
                        </Field>
                        <Field id="special_sell_price" label="Harga pelanggan" error={errors.sell_price}>
                            <RupiahInput
                                id="special_sell_price"
                                value={form.sell_price}
                                onValueChange={(v) => setForm({ ...form, sell_price: v })}
                            />
                        </Field>
                        <Field id="special_note" label="Catatan">
                            <Input
                                id="special_note"
                                value={form.note}
                                onChange={(e) => setForm({ ...form, note: e.target.value })}
                            />
                        </Field>
                        <Button type="submit">Simpan harga khusus</Button>
                    </form>
                </CardContent>
            </Card>
        </>
    );
}

/** Tambah pelanggan (uuid null) atau ubah pelanggan. */
export function LocalCustomerForm({ uuid, nav }: { uuid: string | null; nav: OfflineNav }) {
    const [current, setCurrent] = useState<LocalCustomer | null | undefined>(uuid ? undefined : null);
    const [data, setData] = useState<CustomerFormData>({
        name: '',
        phone: '',
        address: '',
        sale_type: 'retail',
        note: '',
    });
    const [errors, setErrors] = useState<FieldErrors>({});

    useEffect(() => {
        if (uuid) {
            void db.customers.get(uuid).then((customer) => {
                setCurrent(customer ?? null);
                if (customer) {
                    setData({
                        name: customer.name,
                        phone: customer.phone ?? '',
                        address: customer.address ?? '',
                        sale_type: customer.sale_type,
                        note: customer.note ?? '',
                    });
                }
            });
        }
    }, [uuid]);

    if (current === undefined) {
        return <p className="text-muted-foreground">Memuat...</p>;
    }

    async function submit(event: FormEvent) {
        event.preventDefault();
        const result = await saveCustomer(db, data, current ?? null);
        setErrors(result.errors);

        if (Object.keys(result.errors).length === 0) {
            nav.go({ name: 'customer', uuid: result.uuid });
        }
    }

    return (
        <>
            <h2 className="mb-3 text-xl font-semibold">{current ? 'Ubah pelanggan' : 'Tambah pelanggan'}</h2>
            <Card>
                <CardContent>
                    <form onSubmit={submit} className="grid gap-4">
                        <CustomerFormFields
                            data={data}
                            setData={(key, value) => setData((d) => ({ ...d, [key]: value }))}
                            errors={errors}
                            saleTypes={SALE_TYPES}
                        />
                        <Button type="submit">Simpan</Button>
                    </form>
                </CardContent>
            </Card>
        </>
    );
}
