import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { useRef, useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Field } from '@/components/field';
import { RupiahInput } from '@/components/rupiah-input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { FieldGroup, FieldLabel, Field as FieldRoot } from '@/components/ui/field';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from '@/components/ui/item';
import { Combobox } from '@/components/combobox';
import { Switch } from '@/components/ui/switch';
import { rupiah } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { SharedProps } from '@/types';
import { DateTimePicker } from '@/components/date-time-picker';

type BulkPriceProduct = { id: number; name: string; unit: string; sell_price: number; filter_text: string };
type GroupData = { product_ids: number[]; direction: string; sell_amount: string; cost_amount: string };

const words = (text: string) => text.toLowerCase().split(/\s+/).filter(Boolean);
const emptyGroup = (): GroupData => ({ product_ids: [], direction: 'up', sell_amount: '', cost_amount: '' });

// Satu kelompok: kolom cari, daftar barang, arah, dan angka perubahan (tugas 77).
// Pencarian menyaring daftar di browser, jadi centang tidak hilang (tugas 31). "Pilih semua" hanya untuk barang yang tampil
// dan belum dipilih di kelompok lain.
function GroupCard({
    index,
    group,
    products,
    owner,
    initialSearch,
    errors,
    canRemove,
    onChange,
    onRemove,
}: {
    index: number;
    group: GroupData;
    products: BulkPriceProduct[];
    owner: Map<number, number>;
    initialSearch: string;
    errors: Record<string, string>;
    canRemove: boolean;
    onChange: (changes: Partial<GroupData>) => void;
    onRemove: () => void;
}) {
    const [search, setSearch] = useState(initialSearch);
    const [onlySelected, setOnlySelected] = useState(false);
    const number = index + 1;
    const id = (name: string) => `group-${number}-${name}`;
    const error = (name: string) => errors[`groups.${index}.${name}`];

    const selected = new Set(group.product_ids);
    const takenBy = (productId: number) => {
        const other = owner.get(productId);

        return other === undefined || other === index ? null : other + 1;
    };
    const terms = words(search);
    const visible = products.filter(
        (product) =>
            terms.every((term) => product.filter_text.includes(term)) && (!onlySelected || selected.has(product.id)),
    );
    const visibleIds = visible.map((product) => product.id);
    const selectableIds = visibleIds.filter((productId) => takenBy(productId) === null);
    const checkedVisible = selectableIds.filter((productId) => selected.has(productId)).length;
    const allVisibleChecked = selectableIds.length > 0 && checkedVisible === selectableIds.length;

    function toggle(productId: number) {
        onChange({
            product_ids: selected.has(productId)
                ? group.product_ids.filter((x) => x !== productId)
                : [...group.product_ids, productId],
        });
    }

    function toggleVisible() {
        const others = group.product_ids.filter((productId) => !selectableIds.includes(productId));
        onChange({ product_ids: allVisibleChecked ? others : [...others, ...selectableIds] });
    }

    return (
        <Card className="mb-3" data-group={number}>
            <CardContent>
                <div className="mb-3 flex items-center justify-between gap-2">
                    <h2 className="font-semibold">Kelompok {number}</h2>
                    {canRemove && (
                        <Button type="button" variant="destructive" size="sm" onClick={onRemove}>
                            Hapus kelompok
                        </Button>
                    )}
                </div>
                {error('product_ids') && (
                    <Alert variant="destructive" className="mb-3">
                        <AlertDescription>{error('product_ids')}</AlertDescription>
                    </Alert>
                )}

                {/* Tablet dan laptop: daftar barang di kiri, isian perubahan di kanan. */}
                <div className="md:grid md:grid-cols-[minmax(0,1fr)_16rem] md:items-start md:gap-x-4 xl:grid-cols-[minmax(0,1fr)_19rem] xl:gap-x-6">
                    <div className="mb-3">
                        <InputGroup className="mb-3">
                            <InputGroupInput
                                type="search"
                                placeholder="Cari nama atau kode"
                                aria-label="Cari"
                                autoComplete="off"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                // Enter di kolom cari tidak mengirim form pratinjau.
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') e.preventDefault();
                                }}
                            />
                            <InputGroupAddon>
                                <Search />
                            </InputGroupAddon>
                        </InputGroup>
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                            <FieldRoot orientation="horizontal" className="w-auto">
                                <Checkbox
                                    id={id('check-all')}
                                    checked={allVisibleChecked ? true : checkedVisible > 0 ? 'indeterminate' : false}
                                    onCheckedChange={toggleVisible}
                                />
                                <FieldLabel htmlFor={id('check-all')}>Pilih semua ({selectableIds.length})</FieldLabel>
                            </FieldRoot>
                            <Badge data-selected-count>{selected.size} barang dipilih</Badge>
                        </div>
                        <FieldRoot orientation="horizontal" className="mb-2">
                            <Switch id={id('only-selected')} checked={onlySelected} onCheckedChange={setOnlySelected} />
                            <FieldLabel htmlFor={id('only-selected')} className="font-normal">
                                Tampilkan hanya yang dipilih
                            </FieldLabel>
                        </FieldRoot>
                        {/* Sejak tugas 101: setiap barang satu Item resmi berupa label, agar mengetuk baris mencentang barang. */}
                        <ItemGroup className="max-h-[60vh] overflow-y-auto rounded-md border">
                            {products.map((product) => {
                                const other = takenBy(product.id);

                                return (
                                    <Item
                                        key={product.id}
                                        asChild
                                        size="sm"
                                        className={cn(
                                            'items-start',
                                            !visibleIds.includes(product.id) && 'hidden',
                                            other !== null && 'opacity-50',
                                        )}
                                    >
                                        <label>
                                            <ItemMedia>
                                                <Checkbox
                                                    name="product_ids[]"
                                                    value={product.id}
                                                    checked={selected.has(product.id)}
                                                    disabled={other !== null}
                                                    onCheckedChange={() => toggle(product.id)}
                                                />
                                            </ItemMedia>
                                            <ItemContent className="min-w-0">
                                                <ItemTitle className="wrap-anywhere">{product.name}</ItemTitle>
                                                <ItemDescription>
                                                    {product.unit}
                                                    {other !== null && (
                                                        <>
                                                            {' · '}
                                                            <span>Kelompok {other}</span>
                                                        </>
                                                    )}
                                                </ItemDescription>
                                            </ItemContent>
                                            <ItemActions className="text-sm whitespace-nowrap">
                                                {rupiah(product.sell_price)}
                                            </ItemActions>
                                        </label>
                                    </Item>
                                );
                            })}
                        </ItemGroup>
                        {visible.length === 0 && (
                            <p className="mt-2 text-muted-foreground">Tidak ada barang yang cocok.</p>
                        )}
                    </div>

                    <FieldGroup>
                        <Field id={id('direction')} label="Arah perubahan" error={error('direction')}>
                            <Combobox
                                id={id('direction')}
                                value={group.direction}
                                options={[
                                    { value: 'up', label: 'Naik' },
                                    { value: 'down', label: 'Turun' },
                                ]}
                                onChange={(value) => onChange({ direction: value })}
                            />
                        </Field>
                        <Field
                            id={id('sell_amount')}
                            label="Perubahan harga jual"
                            error={error('sell_amount')}
                            hint="Kosongkan jika harga jual tetap."
                        >
                            <RupiahInput
                                id={id('sell_amount')}
                                value={group.sell_amount}
                                onValueChange={(value) => onChange({ sell_amount: value })}
                                aria-invalid={!!error('sell_amount')}
                            />
                        </Field>
                        <Field
                            id={id('cost_amount')}
                            label="Perubahan harga modal"
                            error={error('cost_amount')}
                            hint="Kosongkan jika harga modal tetap."
                        >
                            <RupiahInput
                                id={id('cost_amount')}
                                value={group.cost_amount}
                                onValueChange={(value) => onChange({ cost_amount: value })}
                            />
                        </Field>
                    </FieldGroup>
                </div>
            </CardContent>
        </Card>
    );
}

// Ubah harga massal: pilih barang per kelompok (tugas 19, 31, 76, 77; React sejak tugas 47).
export default function BulkPrice({
    products,
    q,
    now,
    maxGroups,
}: {
    products: BulkPriceProduct[];
    q: string;
    now: string;
    maxGroups: number;
}) {
    const { errors } = usePage<SharedProps>().props;
    const form = useForm({
        groups: [emptyGroup()],
        effective_from: now,
        include_customer_prices: true,
    });
    // Kunci tetap per kartu, agar isi kolom cari tidak pindah ke kartu lain saat satu kelompok dihapus.
    const nextKey = useRef(2);
    const [keys, setKeys] = useState([1]);

    // Barang mana dipilih di kelompok mana (indeks mulai 0).
    const owner = new Map<number, number>();
    form.data.groups.forEach((group, index) => group.product_ids.forEach((productId) => owner.set(productId, index)));

    function updateGroup(index: number, changes: Partial<GroupData>) {
        form.setData(
            'groups',
            form.data.groups.map((group, i) => (i === index ? { ...group, ...changes } : group)),
        );
    }

    function addGroup() {
        form.setData('groups', [...form.data.groups, emptyGroup()]);
        setKeys([...keys, nextKey.current++]);
    }

    function removeGroup(index: number) {
        form.setData(
            'groups',
            form.data.groups.filter((_, i) => i !== index),
        );
        setKeys(keys.filter((_, i) => i !== index));
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post('/products/bulk-price/preview');
    }

    const pageErrors = Object.entries(errors)
        .filter(([key]) => key === 'groups' || key === 'product_ids' || key.startsWith('product_ids.'))
        .map(([, message]) => message);

    return (
        <AppLayout>
            <Head title="Ubah harga massal" />
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-2xl font-semibold">Ubah harga massal</h1>
                <Button asChild variant="outline" size="sm">
                    <Link href="/products/bulk-price/logs">Log ubah harga massal</Link>
                </Button>
            </div>

            {pageErrors.length > 0 && (
                <Alert variant="destructive" className="mb-3">
                    <AlertDescription>
                        {pageErrors.map((message) => (
                            <p key={message}>{message}</p>
                        ))}
                    </AlertDescription>
                </Alert>
            )}

            {products.length === 0 ? (
                <p className="text-muted-foreground">Belum ada barang yang punya harga.</p>
            ) : (
                <form onSubmit={submit}>
                    {form.data.groups.map((group, index) => (
                        <GroupCard
                            key={keys[index]}
                            index={index}
                            group={group}
                            products={products}
                            owner={owner}
                            initialSearch={keys[index] === 1 ? q : ''}
                            errors={errors}
                            canRemove={form.data.groups.length > 1}
                            onChange={(changes) => updateGroup(index, changes)}
                            onRemove={() => removeGroup(index)}
                        />
                    ))}

                    <Button
                        type="button"
                        variant="outline"
                        className="mb-3 w-full md:w-auto"
                        onClick={addGroup}
                        disabled={form.data.groups.length >= maxGroups}
                    >
                        + Tambah kelompok
                    </Button>

                    <Card className="mb-3">
                        <CardContent>
                            <FieldGroup>
                                <Field id="effective_from" label="Berlaku mulai" error={form.errors.effective_from}>
                                    <DateTimePicker
                                        id="effective_from"
                                        value={form.data.effective_from}
                                        aria-invalid={!!form.errors.effective_from}
                                        onChange={(value) => form.setData('effective_from', value)}
                                    />
                                </Field>
                                <FieldRoot orientation="horizontal">
                                    <Checkbox
                                        id="include_customer_prices"
                                        checked={form.data.include_customer_prices}
                                        onCheckedChange={(checked) =>
                                            form.setData('include_customer_prices', checked === true)
                                        }
                                    />
                                    <FieldLabel htmlFor="include_customer_prices" className="font-normal">
                                        Ubah juga harga pelanggan
                                    </FieldLabel>
                                </FieldRoot>
                                <FieldRoot>
                                    <Button type="submit" disabled={form.processing}>
                                        Lihat pratinjau
                                    </Button>
                                </FieldRoot>
                            </FieldGroup>
                        </CardContent>
                    </Card>
                </form>
            )}
        </AppLayout>
    );
}
