import { Head, useForm, usePage } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Field } from '@/components/field';
import { RupiahInput } from '@/components/rupiah-input';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { rupiah } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { SharedProps } from '@/types';

type BulkPriceProduct = { id: number; name: string; unit: string; sell_price: number; filter_text: string };

const words = (text: string) => text.toLowerCase().split(/\s+/).filter(Boolean);

// Ubah harga massal: pilih barang (tugas 19 dan 31, React sejak tugas 47).
// Pencarian menyaring daftar di browser, jadi centang tidak hilang. "Pilih semua" hanya untuk barang yang tampil.
export default function BulkPrice({ products, q, now }: { products: BulkPriceProduct[]; q: string; now: string }) {
    const { errors } = usePage<SharedProps>().props;
    const [search, setSearch] = useState(q);
    const [onlySelected, setOnlySelected] = useState(false);
    const form = useForm({
        product_ids: [] as number[],
        direction: 'up',
        sell_amount: '',
        cost_amount: '',
        effective_from: now,
        include_customer_prices: true,
    });

    const selected = new Set(form.data.product_ids);
    const terms = words(search);
    const visible = products.filter(
        (product) =>
            terms.every((term) => product.filter_text.includes(term)) && (!onlySelected || selected.has(product.id)),
    );
    const visibleIds = visible.map((product) => product.id);
    const checkedVisible = visibleIds.filter((id) => selected.has(id)).length;
    const allVisibleChecked = visibleIds.length > 0 && checkedVisible === visibleIds.length;

    function toggle(id: number) {
        form.setData(
            'product_ids',
            selected.has(id) ? form.data.product_ids.filter((x) => x !== id) : [...form.data.product_ids, id],
        );
    }

    function toggleVisible() {
        const others = form.data.product_ids.filter((id) => !visibleIds.includes(id));
        form.setData('product_ids', allVisibleChecked ? others : [...others, ...visibleIds]);
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post('/products/bulk-price/preview');
    }

    const productErrors = Object.entries(errors)
        .filter(([key]) => key === 'product_ids' || key.startsWith('product_ids.'))
        .map(([, message]) => message);

    return (
        <AppLayout>
            <Head title="Ubah harga massal" />
            <h1 className="mb-3 text-2xl font-semibold">Ubah harga massal</h1>

            {productErrors.length > 0 && (
                <Alert variant="destructive" className="mb-3">
                    {productErrors.map((message) => (
                        <div key={message}>{message}</div>
                    ))}
                </Alert>
            )}

            {products.length === 0 ? (
                <p className="text-muted-foreground">Belum ada barang yang punya harga.</p>
            ) : (
                <>
                    {/* Di luar form: Enter di kolom cari tidak mengirim form pratinjau. */}
                    <Input
                        type="search"
                        className="mb-3 md:max-w-md"
                        placeholder="Cari nama atau kode"
                        aria-label="Cari"
                        autoComplete="off"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />

                    {/* Tablet dan laptop (tugas 64): daftar barang di kiri, isian perubahan menempel di kanan. */}
                    <form
                        onSubmit={submit}
                        className="md:grid md:grid-cols-[minmax(0,1fr)_18rem] md:items-start md:gap-x-4 xl:grid-cols-[minmax(0,1fr)_21rem] xl:gap-x-6"
                    >
                        <Card className="mb-3">
                            <CardContent>
                                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <Checkbox
                                            id="check-all"
                                            checked={allVisibleChecked}
                                            ref={(el) => {
                                                if (el) el.indeterminate = checkedVisible > 0 && !allVisibleChecked;
                                            }}
                                            onChange={toggleVisible}
                                        />
                                        <Label htmlFor="check-all" className="font-semibold">
                                            Pilih semua ({visible.length})
                                        </Label>
                                    </div>
                                    <Badge data-selected-count>{selected.size} barang dipilih</Badge>
                                </div>
                                <div className="mb-2 flex items-center gap-2">
                                    <Checkbox
                                        id="only-selected"
                                        role="switch"
                                        checked={onlySelected}
                                        onChange={(e) => setOnlySelected(e.target.checked)}
                                    />
                                    <Label htmlFor="only-selected">Tampilkan hanya yang dipilih</Label>
                                </div>
                                <div className="divide-y rounded-md border">
                                    {products.map((product) => (
                                        <label
                                            key={product.id}
                                            className={cn(
                                                'flex items-start gap-2 p-2',
                                                !visibleIds.includes(product.id) && 'hidden',
                                            )}
                                        >
                                            <Checkbox
                                                className="mt-1"
                                                name="product_ids[]"
                                                value={product.id}
                                                checked={selected.has(product.id)}
                                                onChange={() => toggle(product.id)}
                                            />
                                            <span className="flex-1">
                                                <span className="font-semibold">{product.name}</span>{' '}
                                                <small className="text-muted-foreground">({product.unit})</small>
                                            </span>
                                            <span>{rupiah(product.sell_price)}</span>
                                        </label>
                                    ))}
                                </div>
                                {visible.length === 0 && (
                                    <p className="mt-2 text-muted-foreground">Tidak ada barang yang cocok.</p>
                                )}
                            </CardContent>
                        </Card>

                        <Card className="mb-3 md:sticky md:top-16">
                            <CardContent className="grid gap-3">
                                <Field id="direction" label="Arah perubahan" error={form.errors.direction}>
                                    <NativeSelect
                                        id="direction"
                                        value={form.data.direction}
                                        onChange={(e) => form.setData('direction', e.target.value)}
                                    >
                                        <option value="up">Naik</option>
                                        <option value="down">Turun</option>
                                    </NativeSelect>
                                </Field>
                                <Field
                                    id="sell_amount"
                                    label="Perubahan harga jual"
                                    error={form.errors.sell_amount}
                                    hint="Kosongkan jika harga jual tetap."
                                >
                                    <RupiahInput
                                        id="sell_amount"
                                        value={form.data.sell_amount}
                                        onValueChange={(value) => form.setData('sell_amount', value)}
                                        aria-invalid={!!form.errors.sell_amount}
                                    />
                                </Field>
                                <Field
                                    id="cost_amount"
                                    label="Perubahan harga modal"
                                    error={form.errors.cost_amount}
                                    hint="Kosongkan jika harga modal tetap."
                                >
                                    <RupiahInput
                                        id="cost_amount"
                                        value={form.data.cost_amount}
                                        onValueChange={(value) => form.setData('cost_amount', value)}
                                    />
                                </Field>
                                <Field id="effective_from" label="Berlaku mulai" error={form.errors.effective_from}>
                                    <Input
                                        id="effective_from"
                                        type="datetime-local"
                                        value={form.data.effective_from}
                                        onChange={(e) => form.setData('effective_from', e.target.value)}
                                        required
                                    />
                                </Field>
                                <div className="flex items-center gap-2">
                                    <Checkbox
                                        id="include_customer_prices"
                                        checked={form.data.include_customer_prices}
                                        onChange={(e) => form.setData('include_customer_prices', e.target.checked)}
                                    />
                                    <Label htmlFor="include_customer_prices">Ubah juga harga pelanggan</Label>
                                </div>
                                <Button type="submit" disabled={form.processing}>
                                    Lihat pratinjau
                                </Button>
                            </CardContent>
                        </Card>
                    </form>
                </>
            )}
        </AppLayout>
    );
}
