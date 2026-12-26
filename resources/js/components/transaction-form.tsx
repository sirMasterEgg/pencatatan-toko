import { router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState, type ComponentProps, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import { Field } from '@/components/field';
import { RupiahInput } from '@/components/rupiah-input';
import { StatusAlert } from '@/components/status-alert';
import { StatusBadge } from '@/components/status-badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Command, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import { FieldError, FieldLabel, FieldLegend, Field as FieldRoot, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/components/ui/input-group';
import { Combobox } from '@/components/combobox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import {
    customerDisplayName,
    customerPrice,
    productPrice,
    searchCustomers,
    searchProducts,
    type ProductOption,
} from '@/lib/catalog';
import { useUnsavedGuard } from '@/lib/back';
import { rupiah, thousands } from '@/lib/format';
import {
    applyCustomerPrices,
    emptyForm,
    emptyRow,
    ensureTrailingRow,
    formContent,
    formPayload,
    isBlankRow,
    localDateTime,
    needsPriceChoice,
    newCustomerFromSearch,
    remaining,
    rowSubtotal,
    total,
    validateForm,
    type FormErrors,
    type FormRow,
    type FormState,
    type PriceMode,
    type SaveStatus,
} from '@/lib/transaction-form';
import { useCan } from '@/hooks/use-can';
import type { CatalogCustomer, FormCatalog, SharedProps } from '@/types';
import { DateTimePicker } from '@/components/date-time-picker';
import { UnitBadge, UnitName, UnitPrice } from '@/components/unit-badge';

// Kolom Jumlah dan Diskon (tugas 21): saat pertama kali disentuh dan isinya masih bawaan, langsung kosong.
// Jika ditinggal kosong, nilai bawaan kembali.
export function ClearDefaultInput({
    value,
    defaultValue,
    onValueChange,
    rupiahFormat = false,
    suffix,
    ...props
}: Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'defaultValue'> & {
    value: string;
    defaultValue: string;
    onValueChange: (value: string) => void;
    rupiahFormat?: boolean;
    suffix?: string; // satuan yang menempel di ujung kolom Jumlah
}) {
    const touched = useRef(false);
    const handlers = {
        onFocus: () => {
            if (!touched.current) {
                touched.current = true;
                if (value === defaultValue) {
                    onValueChange('');
                }
            }
        },
        onBlur: () => {
            if (value.trim() === '') {
                onValueChange(defaultValue);
            }
        },
    };

    if (suffix !== undefined) {
        return (
            <InputGroup>
                <InputGroupInput
                    {...props}
                    {...handlers}
                    value={value}
                    onChange={(event) => onValueChange(event.target.value)}
                />
                {suffix !== '' && (
                    <InputGroupAddon align="inline-end" data-quantity-unit>
                        <InputGroupText className="font-bold text-foreground">{suffix}</InputGroupText>
                    </InputGroupAddon>
                )}
            </InputGroup>
        );
    }

    return rupiahFormat ? (
        <RupiahInput {...props} {...handlers} value={value} onValueChange={onValueChange} />
    ) : (
        <Input {...props} {...handlers} value={value} onChange={(event) => onValueChange(event.target.value)} />
    );
}

// Hasil cari barang (tugas 23), dikelompokkan per satuan. Command shadcn sejak tugas 91: tiap barang role="option".
// value="" dan onValueChange kosong: tidak ada barang yang tampak terpilih sebelum diketuk.
export function ProductResults({
    results,
    onPick,
}: {
    results: ProductOption[];
    onPick: (product: ProductOption) => void;
}) {
    const groups: { unit: string; products: ProductOption[] }[] = [];
    for (const product of results) {
        const last = groups[groups.length - 1];
        if (last && last.unit === product.unit) {
            last.products.push(product);
        } else {
            groups.push({ unit: product.unit, products: [product] });
        }
    }

    return (
        <Command shouldFilter={false} value="" onValueChange={() => {}} className="mt-2 border" data-product-results>
            <CommandList label="Hasil cari barang">
                {groups.map((group) => (
                    <CommandGroup key={group.unit} heading={<span data-result-line>{group.unit}</span>}>
                        {group.products.map((product) => (
                            <CommandItem
                                key={product.id}
                                value={String(product.id)}
                                onSelect={() => onPick(product)}
                                className="justify-between"
                                aria-label={`${product.name} (${product.unit}) - ${rupiah(product.price)}`}
                            >
                                <span className="flex min-w-0 items-center">
                                    <UnitName unit={product.unit}>
                                        <span data-result-line>{product.name}</span>
                                    </UnitName>
                                </span>
                                <span className="shrink-0 font-semibold">
                                    <UnitPrice price={product.price} unit={product.unit} />
                                </span>
                            </CommandItem>
                        ))}
                    </CommandGroup>
                ))}
            </CommandList>
        </Command>
    );
}

const PAYMENT_STATUSES = [
    { value: 'paid', label: 'Lunas' },
    { value: 'partial', label: 'Sebagian' },
    { value: 'unpaid', label: 'Belum bayar' },
] as const;

const SALE_TYPES = [
    { value: 'retail', label: 'Eceran' },
    { value: 'wholesale', label: 'Grosir' },
] as const;

/**
 * Form transaksi (tugas 07, 15-21, 23-29, 34, 38; React sejak tugas 55, disimpan langsung ke server sejak tugas 83).
 * Barang, harga, dan pelanggan dicari di browser dari catalog yang dimuat bersama halaman.
 */
export function TransactionForm({ catalog, initial }: { catalog: FormCatalog; initial?: FormState }) {
    const [state, setState] = useState<FormState>(() => initial ?? emptyForm());
    const [errors, setErrors] = useState<FormErrors>({});
    const [alert, setAlert] = useState<string | null>(null);
    // Hasil cari per baris, beserta kata kunci yang dicari. Hasil dan tombol "+ Tambah" baru tampil
    // setelah pencarian untuk kata kunci terakhir selesai.
    const [results, setResults] = useState<Record<string, { term: string; items: ProductOption[] }>>({});
    const [customerSearch, setCustomerSearch] = useState('');
    const [customerResults, setCustomerResults] = useState<CatalogCustomer[]>([]);
    const config = usePage<SharedProps>().props.shop;
    const [saving, setSaving] = useState(false);
    const can = useCan();
    // Tanpa hak ini nota hanya memakai harga yang berlaku: tanpa barang baru, harga khusus, atau diskon.
    const canSetPrices = can('transactions.prices');
    const [savedContent] = useState(() => formContent(state));
    useUnsavedGuard(formContent(state) !== savedContent || customerSearch.trim() !== '');

    const update = (patch: Partial<FormState>) => setState((current) => ({ ...current, ...patch }));
    const updateRow = (key: string, patch: Partial<FormRow>) =>
        setState((current) => ({
            ...current,
            items: current.items.map((row) => (row.key === key ? { ...row, ...patch } : row)),
        }));

    // Tanggal berjalan sendiri selama otomatis (tugas 25). Tidak diubah saat kolomnya sedang difokus.
    useEffect(() => {
        if (!state.autoTime) {
            return;
        }

        const timer = setInterval(() => {
            if (document.activeElement?.id !== 'transactedAt') {
                setState((current) => (current.autoTime ? { ...current, transactedAt: localDateTime() } : current));
            }
        }, 1000);

        return () => clearInterval(timer);
    }, [state.autoTime]);

    // Cari barang per baris, 300 ms setelah berhenti mengetik, sejak huruf pertama (tugas 27).
    const searchKey = state.items.map((row) => `${row.key}:${row.mode}:${row.search}`).join('|');
    useEffect(() => {
        const timer = setTimeout(() => {
            setResults(
                Object.fromEntries(
                    state.items.map((row) => [
                        row.key,
                        { term: row.search, items: searchProducts(catalog, row.search, config.units) },
                    ]),
                ),
            );
        }, 300);

        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchKey, catalog]);

    useEffect(() => {
        const timer = setTimeout(() => setCustomerResults(searchCustomers(catalog, customerSearch)), 300);

        return () => clearTimeout(timer);
    }, [catalog, customerSearch]);

    function typeSearch(row: FormRow, value: string) {
        setState((current) => {
            const items = current.items.map((r) => (r.key === row.key ? { ...r, search: value } : r));

            // Mengetik di baris mana pun memunculkan baris kosong baru di bawah (tugas 38).
            return { ...current, items: value.trim() === '' ? items : ensureTrailingRow(items) };
        });
    }

    function pickProduct(row: FormRow, product: ProductOption) {
        const listPrice = productPrice(catalog, product.id);
        const special = state.customerMode === 'existing' ? customerPrice(catalog, state.customerId, product.id) : null;

        setState((current) => ({
            ...current,
            items: ensureTrailingRow(
                current.items.map((r) =>
                    r.key === row.key
                        ? {
                              ...r,
                              mode: 'existing',
                              product_id: product.id,
                              name: product.name,
                              unit: product.unit,
                              list_price: listPrice,
                              customer_price: special,
                              unit_price: thousands(special ?? listPrice),
                              price_mode: 'this_only',
                              search: '',
                          }
                        : r,
                ),
            ),
        }));
    }

    function startNewProduct(row: FormRow) {
        setState((current) => ({
            ...current,
            items: ensureTrailingRow(
                current.items.map((r) =>
                    r.key === row.key
                        ? {
                              ...r,
                              mode: 'new',
                              name: r.search.trim(),
                              unit: config.units[0] ?? '',
                              product_id: null,
                              list_price: null,
                              unit_price: '',
                              cost_price: '',
                          }
                        : r,
                ),
            ),
        }));
    }

    function resetRow(row: FormRow) {
        setState((current) => ({ ...current, items: current.items.map((r) => (r.key === row.key ? emptyRow() : r)) }));
    }

    function removeRow(row: FormRow) {
        setState((current) => ({
            ...current,
            items: ensureTrailingRow(current.items.filter((r) => r.key !== row.key)),
        }));
    }

    // Harga baris yang belum diubah mengikuti harga pelanggan yang baru dipilih (tugas 18).
    function changeCustomer(next: FormState) {
        const customerId = next.customerMode === 'existing' ? next.customerId : null;

        setState({
            ...next,
            items: applyCustomerPrices(next, (productId) => customerPrice(catalog, customerId, productId)),
        });
    }

    function selectCustomer(customer: CatalogCustomer) {
        const label = customer.phone
            ? `${customerDisplayName(customer)} (${customer.phone})`
            : customerDisplayName(customer);
        setCustomerSearch('');
        setCustomerResults([]);
        changeCustomer({
            ...state,
            customerMode: 'existing',
            customerId: customer.id,
            customerLabel: label,
            saleType: customer.sale_type,
        });
    }

    function startNewCustomer() {
        const fields = newCustomerFromSearch(customerSearch);
        setCustomerSearch('');
        setCustomerResults([]);
        changeCustomer({
            ...state,
            customerMode: 'new',
            customerId: null,
            ...fields,
            customerAddress: '',
        });
    }

    function clearCustomer() {
        changeCustomer({
            ...state,
            customerMode: 'none',
            customerId: null,
            customerLabel: '',
            customerName: '',
            customerPhone: '',
            customerAddress: '',
            saleType: 'retail',
        });
    }

    function save(status: SaveStatus, startNew = false) {
        setAlert(null);
        const found = validateForm(state, config.decimal_units);
        setErrors(found);

        if (Object.keys(found).length > 0) {
            return;
        }

        const payload = formPayload(state, status, startNew);
        const options = {
            // Jika server menolak atau internet putus, isian tetap di layar. Setelah tersimpan, server membuka
            // detail transaksi atau form kosong (tugas 20).
            preserveState: 'errors' as const,
            onError: (received: FormErrors) => {
                setErrors(received);
                setAlert(Object.values(received)[0]);
            },
            onFinish: () => setSaving(false),
        };

        setSaving(true);

        if (state.transactionId === null) {
            router.post('/transactions', payload, options);
        } else {
            router.put(`/transactions/${state.transactionId}`, payload, options);
        }
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        save('confirmed');
    }

    const editingConfirmed = state.originalStatus === 'confirmed';
    let filledIndex = -1;

    // Tiga tampilan (tugas 63). HP: satu kolom, urutan diatur dengan order; total menempel di atas menu bawah.
    // Tablet dan laptop: barang di kiri, kolom kanan (data transaksi, catatan, total, tombol simpan) menempel saat digulir.
    // Kolom kanan memakai kelas contents di HP, jadi isinya ikut diurutkan bersama kolom kiri.
    return (
        <form
            onSubmit={submit}
            className="flex flex-col md:grid md:grid-cols-[minmax(0,1fr)_18rem] md:items-start md:gap-x-4 xl:grid-cols-[minmax(0,1fr)_21rem] xl:gap-x-6"
        >
            <div className="order-1 md:order-none md:col-span-2">
                {alert && (
                    <Alert variant="destructive" className="mb-3">
                        <AlertDescription>{alert}</AlertDescription>
                    </Alert>
                )}
            </div>

            <div className="contents md:sticky md:top-16 md:col-start-2 md:row-start-2 md:block md:max-h-[calc(100svh-5rem)] md:overflow-y-auto">
                <Card className="order-2 mb-3 md:order-none">
                    <CardHeader>
                        <CardTitle>
                            <h2>Data transaksi</h2>
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-6">
                        <Field
                            id="transactedAt"
                            label="Tanggal"
                            error={errors.transacted_at}
                            hint={
                                state.autoTime
                                    ? 'Mengikuti waktu sekarang. Ubah jika transaksi terjadi di waktu lain.'
                                    : undefined
                            }
                        >
                            <DateTimePicker
                                id="transactedAt"
                                value={state.transactedAt}
                                aria-invalid={!!errors.transacted_at}
                                onChange={(value) => update({ transactedAt: value, autoTime: false })}
                            />
                        </Field>
                        {!state.autoTime && (
                            <Button
                                type="button"
                                variant="link"
                                size="sm"
                                className="w-fit px-0"
                                onClick={() => update({ autoTime: true, transactedAt: localDateTime() })}
                            >
                                Pakai waktu sekarang
                            </Button>
                        )}
                        <div className="grid grid-cols-2 items-start gap-3">
                            <Field id="saleType" label="Jenis penjualan" error={errors.sale_type}>
                                <Combobox
                                    id="saleType"
                                    value={state.saleType}
                                    options={SALE_TYPES}
                                    onChange={(value) => update({ saleType: value as FormState['saleType'] })}
                                />
                            </Field>
                            <Field id="paymentStatus" label="Status bayar">
                                <Combobox
                                    id="paymentStatus"
                                    value={state.paymentStatus}
                                    options={PAYMENT_STATUSES}
                                    onChange={(value) => update({ paymentStatus: value as FormState['paymentStatus'] })}
                                />
                            </Field>
                        </div>
                        {state.paymentStatus === 'partial' && (
                            <Field
                                id="paidAmount"
                                label="Nominal dibayar"
                                error={errors.paid_amount}
                                hint={
                                    <>
                                        Kurang: <strong>{rupiah(remaining(state))}</strong>
                                    </>
                                }
                            >
                                <RupiahInput
                                    id="paidAmount"
                                    value={state.paidAmount}
                                    onValueChange={(value) => update({ paidAmount: value })}
                                />
                            </Field>
                        )}
                    </CardContent>
                </Card>

                <Card className="order-4 mb-3 md:order-none">
                    <CardHeader>
                        <CardTitle>
                            <h2>Catatan</h2>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Textarea
                            rows={2}
                            aria-label="Catatan"
                            value={state.note}
                            onChange={(e) => update({ note: e.target.value })}
                        />
                    </CardContent>
                </Card>

                {/* Tugas 92: di HP panel yang menempel di bawah berisi total dan "Simpan transaksi" dalam satu baris,
                    lalu "Simpan & transaksi baru" selebar panel di bawahnya. "Simpan draf" ada di atas panel (order-5).
                    Selama keyboard terbuka (tugas 67) "Simpan & transaksi baru" dan "Simpan draf" disembunyikan, jadi panel
                    tinggal satu baris. Tablet dan laptop: semuanya di kolom kanan. */}
                <div className="sticky bottom-0 z-10 order-6 -mx-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-t bg-background p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:static md:order-none md:mx-0 md:block md:rounded-xl md:border max-md:keyboard:py-2">
                    <div className="min-w-0 md:mb-2 md:flex md:items-center md:justify-between md:gap-2">
                        <span className="block text-xs text-muted-foreground md:text-base md:text-foreground">
                            Total
                        </span>
                        <strong data-form-total className="block wrap-anywhere md:text-2xl">
                            {rupiah(total(state))}
                        </strong>
                    </div>
                    <Button type="submit" className="md:w-full" disabled={saving}>
                        {editingConfirmed ? 'Simpan perubahan' : 'Simpan transaksi'}
                    </Button>
                    {!editingConfirmed && (
                        <Button
                            type="button"
                            variant="outline"
                            className="col-span-2 md:mt-2 md:w-full max-md:keyboard:hidden"
                            disabled={saving}
                            onClick={() => save('confirmed', true)}
                        >
                            Simpan &amp; transaksi baru
                        </Button>
                    )}
                </div>
                {!editingConfirmed && (
                    <Button
                        type="button"
                        variant="outline"
                        className="order-5 mb-3 w-full md:order-none md:mt-2 md:mb-0 max-md:keyboard:hidden"
                        disabled={saving}
                        onClick={() => save('draft')}
                    >
                        Simpan draf
                    </Button>
                )}
            </div>

            <div className="order-3 md:order-none md:col-start-1 md:row-start-2">
                <Card className="mb-3">
                    <CardHeader>
                        <CardTitle>
                            <h2>Pelanggan</h2>
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-3">
                        {state.customerMode === 'none' && (
                            <>
                                <InputGroup>
                                    <InputGroupInput
                                        aria-label="Cari pelanggan"
                                        placeholder="Cari nama atau nomor HP (kosongkan untuk pembeli umum)"
                                        value={customerSearch}
                                        onChange={(e) => setCustomerSearch(e.target.value)}
                                    />
                                    <InputGroupAddon>
                                        <Search />
                                    </InputGroupAddon>
                                </InputGroup>
                                {customerResults.length > 0 && (
                                    <Command shouldFilter={false} value="" onValueChange={() => {}} className="border">
                                        <CommandList label="Hasil cari pelanggan">
                                            <CommandGroup>
                                                {customerResults.map((customer) => (
                                                    <CommandItem
                                                        key={customer.id}
                                                        value={String(customer.id)}
                                                        onSelect={() => selectCustomer(customer)}
                                                        className="block wrap-anywhere"
                                                    >
                                                        {customerDisplayName(customer)}
                                                        {customer.phone && (
                                                            <small className="text-muted-foreground">
                                                                {' '}
                                                                ({customer.phone})
                                                            </small>
                                                        )}
                                                    </CommandItem>
                                                ))}
                                            </CommandGroup>
                                        </CommandList>
                                    </Command>
                                )}
                                {customerSearch.trim() !== '' && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="w-fit"
                                        onClick={startNewCustomer}
                                    >
                                        + Pelanggan baru
                                    </Button>
                                )}
                            </>
                        )}
                        {state.customerMode === 'existing' && (
                            <div className="flex items-center justify-between gap-2">
                                <span className="min-w-0 wrap-anywhere">{state.customerLabel}</span>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="shrink-0"
                                    onClick={clearCustomer}
                                >
                                    Ganti
                                </Button>
                            </div>
                        )}
                        {state.customerMode === 'new' && (
                            <>
                                <Field id="customerName" label="Nama" error={errors['customer.name']}>
                                    <Input
                                        id="customerName"
                                        className="uppercase"
                                        autoCapitalize="characters"
                                        value={state.customerName}
                                        onChange={(e) => update({ customerName: e.target.value })}
                                    />
                                </Field>
                                <Field id="customerPhone" label="Nomor HP">
                                    <Input
                                        id="customerPhone"
                                        type="tel"
                                        value={state.customerPhone}
                                        onChange={(e) => update({ customerPhone: e.target.value })}
                                    />
                                </Field>
                                <Field
                                    id="customerAddress"
                                    label={
                                        <>
                                            Alamat <span className="font-normal text-muted-foreground">(opsional)</span>
                                        </>
                                    }
                                    error={errors['customer.address']}
                                >
                                    <Input
                                        id="customerAddress"
                                        className="uppercase"
                                        autoCapitalize="characters"
                                        value={state.customerAddress}
                                        onChange={(e) => update({ customerAddress: e.target.value })}
                                    />
                                </Field>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="w-fit"
                                    onClick={clearCustomer}
                                >
                                    Batal
                                </Button>
                            </>
                        )}
                    </CardContent>
                </Card>

                <h2 className="mb-2 font-semibold">Barang</h2>
                {state.items.map((row) => {
                    if (!isBlankRow(row)) {
                        filledIndex++;
                    }
                    const i = filledIndex;
                    const error = (field: string) => (isBlankRow(row) ? undefined : errors[`items.${i}.${field}`]);
                    const searched = results[row.key];
                    const rowResults = searched?.items ?? [];
                    // Pencarian belum selesai: tunggu sebelum menawarkan barang baru.
                    const searchReady = searched?.term === row.search;

                    return (
                        <Card key={row.key} className="mb-3" data-item-row>
                            <CardContent className="grid grid-cols-1 gap-2">
                                {row.mode === 'search' ? (
                                    <>
                                        <Input
                                            aria-label="Cari barang"
                                            placeholder="Ketik nama barang"
                                            value={row.search}
                                            onChange={(e) => typeSearch(row, e.target.value)}
                                            aria-invalid={!!error('search')}
                                        />
                                        {error('search') && (
                                            <p className="text-sm text-destructive">{error('search')}</p>
                                        )}
                                        {row.search.trim() !== '' && !searchReady && (
                                            <p className="text-sm text-muted-foreground">Mencari...</p>
                                        )}
                                        {row.search.trim() !== '' && searchReady && rowResults.length > 0 && (
                                            <ProductResults
                                                results={rowResults}
                                                onPick={(product) => pickProduct(row, product)}
                                            />
                                        )}
                                        {!canSetPrices &&
                                            row.search.trim() !== '' &&
                                            searchReady &&
                                            rowResults.length === 0 && (
                                                <p className="text-sm text-muted-foreground">Barang tidak ditemukan.</p>
                                            )}
                                        {canSetPrices && row.search.trim() !== '' && searchReady && (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                className="w-fit text-left whitespace-normal"
                                                onClick={() => startNewProduct(row)}
                                            >
                                                + Tambah "{row.search}" sebagai barang baru
                                            </Button>
                                        )}
                                    </>
                                ) : (
                                    <>
                                        {row.mode === 'existing' ? (
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0 wrap-anywhere">
                                                    <div className="font-semibold">
                                                        <UnitBadge unit={row.unit} /> {row.name}
                                                    </div>
                                                    <small className="text-muted-foreground">
                                                        Harga daftar:{' '}
                                                        {row.list_price === null ? '-' : rupiah(row.list_price)}
                                                    </small>
                                                    {row.customer_price !== null && (
                                                        <small className="block text-muted-foreground">
                                                            Harga pelanggan: {rupiah(row.customer_price)}
                                                        </small>
                                                    )}
                                                </div>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    className="shrink-0"
                                                    onClick={() => resetRow(row)}
                                                >
                                                    Ganti barang
                                                </Button>
                                            </div>
                                        ) : (
                                            <>
                                                <div className="flex items-center justify-between">
                                                    <StatusBadge variant="warning">Barang baru</StatusBadge>
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => resetRow(row)}
                                                    >
                                                        Batal
                                                    </Button>
                                                </div>
                                                <Field
                                                    id={`name-${row.key}`}
                                                    label="Nama"
                                                    error={error('new_product.name')}
                                                >
                                                    <Input
                                                        id={`name-${row.key}`}
                                                        className="uppercase"
                                                        autoCapitalize="characters"
                                                        value={row.name}
                                                        onChange={(e) => updateRow(row.key, { name: e.target.value })}
                                                    />
                                                </Field>
                                                <div className="grid grid-cols-2 items-start gap-2">
                                                    <Field
                                                        id={`unit-${row.key}`}
                                                        label="Satuan"
                                                        error={error('new_product.unit')}
                                                    >
                                                        <Combobox
                                                            id={`unit-${row.key}`}
                                                            value={row.unit}
                                                            options={config.units.map((unit) => ({
                                                                value: unit,
                                                                label: unit,
                                                            }))}
                                                            onChange={(value) => updateRow(row.key, { unit: value })}
                                                        />
                                                    </Field>
                                                    {can('products.cost') && (
                                                        <Field
                                                            id={`cost-${row.key}`}
                                                            label="Harga modal"
                                                            error={error('new_product.cost_price')}
                                                        >
                                                            <RupiahInput
                                                                id={`cost-${row.key}`}
                                                                value={row.cost_price}
                                                                onValueChange={(value) =>
                                                                    updateRow(row.key, { cost_price: value })
                                                                }
                                                            />
                                                        </Field>
                                                    )}
                                                </div>
                                                {rowResults.length > 0 && (
                                                    <StatusAlert variant="warning">
                                                        <AlertTitle>Barang yang mirip:</AlertTitle>
                                                        <AlertDescription>
                                                            <ProductResults
                                                                results={rowResults}
                                                                onPick={(product) => pickProduct(row, product)}
                                                            />
                                                        </AlertDescription>
                                                    </StatusAlert>
                                                )}
                                            </>
                                        )}
                                        {error('product_id') && (
                                            <p className="text-sm text-destructive">{error('product_id')}</p>
                                        )}

                                        {/* HP: Jumlah dan Harga sejajar, Diskon di bawahnya (tugas 92). Tablet ke atas: tiga kolom.
                                            Sejak tugas 96 kolom Harga lebih lebar (2:3), karena isi Card resmi berjarak 24px. */}
                                        <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start gap-2 md:grid-cols-3">
                                            <Field id={`qty-${row.key}`} label="Jumlah" error={error('quantity')}>
                                                <ClearDefaultInput
                                                    id={`qty-${row.key}`}
                                                    suffix={row.unit}
                                                    defaultValue="1"
                                                    value={row.quantity}
                                                    onValueChange={(value) => updateRow(row.key, { quantity: value })}
                                                    inputMode={
                                                        config.decimal_units.includes(row.unit) ? 'decimal' : 'numeric'
                                                    }
                                                    autoComplete="off"
                                                />
                                            </Field>
                                            <Field
                                                id={`price-${row.key}`}
                                                label={row.mode === 'new' ? 'Harga jual' : `Harga per ${row.unit}`}
                                                error={error('unit_price')}
                                            >
                                                <RupiahInput
                                                    id={`price-${row.key}`}
                                                    readOnly={!canSetPrices}
                                                    value={row.unit_price}
                                                    onValueChange={(value) => updateRow(row.key, { unit_price: value })}
                                                />
                                            </Field>
                                            {(canSetPrices || row.discount !== '0') && (
                                                <Field id={`disc-${row.key}`} label="Diskon" error={error('discount')}>
                                                    <ClearDefaultInput
                                                        readOnly={!canSetPrices}
                                                        id={`disc-${row.key}`}
                                                        defaultValue="0"
                                                        rupiahFormat
                                                        value={row.discount}
                                                        onValueChange={(value) =>
                                                            updateRow(row.key, { discount: value })
                                                        }
                                                    />
                                                </Field>
                                            )}
                                        </div>

                                        {canSetPrices && needsPriceChoice(row) && (
                                            <FieldSet>
                                                <FieldLegend variant="label" className="sr-only">
                                                    Harga untuk
                                                </FieldLegend>
                                                <RadioGroup
                                                    value={row.price_mode}
                                                    onValueChange={(value) =>
                                                        updateRow(row.key, { price_mode: value as PriceMode })
                                                    }
                                                >
                                                    {(
                                                        [
                                                            ['this_only', 'Hanya nota ini'],
                                                            ...(can('products.manage')
                                                                ? [['new_price', 'Jadikan harga baru']]
                                                                : []),
                                                            ...(can('customers.prices') && state.customerMode !== 'none'
                                                                ? [['customer_price', 'Jadikan harga pelanggan']]
                                                                : []),
                                                        ] as [PriceMode, string][]
                                                    ).map(([value, label]) => (
                                                        <FieldRoot key={value} orientation="horizontal">
                                                            <RadioGroupItem
                                                                value={value}
                                                                id={`pm-${value}-${row.key}`}
                                                            />
                                                            <FieldLabel
                                                                htmlFor={`pm-${value}-${row.key}`}
                                                                className="font-normal"
                                                            >
                                                                {label}
                                                            </FieldLabel>
                                                        </FieldRoot>
                                                    ))}
                                                </RadioGroup>
                                                {error('price_mode') && <FieldError>{error('price_mode')}</FieldError>}
                                            </FieldSet>
                                        )}

                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="min-w-0 wrap-anywhere">
                                                Subtotal: <strong>{rupiah(rowSubtotal(row))}</strong>
                                            </span>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() => removeRow(row)}
                                            >
                                                Hapus baris
                                            </Button>
                                        </div>
                                    </>
                                )}
                            </CardContent>
                        </Card>
                    );
                })}

                <p className="mb-2 text-sm text-muted-foreground">
                    Baris barang baru muncul sendiri di bawah setelah Anda mengetik.
                </p>
                {errors.items && <p className="mb-2 text-sm text-destructive">{errors.items}</p>}
            </div>
        </form>
    );
}
