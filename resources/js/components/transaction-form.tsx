import { router, usePage } from '@inertiajs/react';
import { liveQuery } from 'dexie';
import { useEffect, useRef, useState, type ComponentProps, type FormEvent } from 'react';
import { Field } from '@/components/field';
import { RupiahInput } from '@/components/rupiah-input';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { db } from '@/lib/db';
import { rupiah, thousands } from '@/lib/format';
import { setLocalFlash } from '@/lib/local-flash';
import {
    currentCustomerPrice,
    currentPrice,
    customerDisplayName,
    searchCustomers,
    searchProducts,
    settings,
    type ProductOption,
    type Settings,
} from '@/lib/local-queries';
import { syncEngine } from '@/lib/sync-engine';
import { useSyncStatus } from '@/hooks/use-sync-status';
import {
    applyCustomerPrices,
    emptyForm,
    emptyRow,
    ensureTrailingRow,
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
} from '@/lib/transaction-form';
import { submitTransaction, successMessage, type SaveStatus } from '@/lib/transaction-save';
import type { SharedProps } from '@/types';
import type { LocalCustomer } from '@/types/local';

// Kolom Jumlah dan Diskon (tugas 21): saat pertama kali disentuh dan isinya masih bawaan, langsung kosong.
// Jika ditinggal kosong, nilai bawaan kembali.
export function ClearDefaultInput({
    value,
    defaultValue,
    onValueChange,
    rupiahFormat = false,
    ...props
}: Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'defaultValue'> & {
    value: string;
    defaultValue: string;
    onValueChange: (value: string) => void;
    rupiahFormat?: boolean;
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

    return rupiahFormat ? (
        <RupiahInput {...props} {...handlers} value={value} onValueChange={onValueChange} />
    ) : (
        <Input {...props} {...handlers} value={value} onChange={(event) => onValueChange(event.target.value)} />
    );
}

export function ProductResults({
    results,
    onPick,
}: {
    results: ProductOption[];
    onPick: (product: ProductOption) => void;
}) {
    let unit: string | null = null;

    return (
        <div className="mt-2 divide-y rounded-md border" data-product-results>
            {results.flatMap((product) => {
                const header =
                    product.unit !== unit ? (
                        <div
                            key={`unit-${product.unit}`}
                            className="bg-muted px-3 py-1 text-sm font-semibold"
                            data-result-line
                        >
                            {product.unit}
                        </div>
                    ) : null;
                unit = product.unit;

                return [
                    header,
                    <button
                        key={product.uuid}
                        type="button"
                        className="flex w-full justify-between px-3 py-2 text-left hover:bg-accent"
                        onClick={() => onPick(product)}
                        data-result-line
                    >
                        <span>{product.name}</span>
                        <small className="text-muted-foreground">{rupiah(product.price)}</small>
                    </button>,
                ];
            })}
        </div>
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
 * Form transaksi (tugas 07, 15-21, 23-29, 34, 38; React dan offline-first sejak tugas 55).
 * Semua data dibaca dari database lokal, dan simpan selalu ke database lokal dulu.
 */
export function TransactionForm({ initial }: { initial?: FormState }) {
    const [state, setState] = useState<FormState>(() => initial ?? emptyForm());
    const [errors, setErrors] = useState<FormErrors>({});
    const [alert, setAlert] = useState<{ variant: 'success' | 'destructive'; text: string } | null>(null);
    // Hasil cari per baris, beserta kata kunci yang dicari. Hasil dan tombol "+ Tambah" baru tampil
    // setelah pencarian untuk kata kunci terakhir selesai (sama seperti form Livewire dulu).
    const [results, setResults] = useState<Record<string, { term: string; items: ProductOption[] }>>({});
    const syncing = useSyncStatus().state === 'syncing';
    const [customerSearch, setCustomerSearch] = useState('');
    const [customerResults, setCustomerResults] = useState<LocalCustomer[]>([]);
    // Daftar satuan dari server jika online, atau dari salinan lokal (sinkron terakhir) jika halaman offline.
    const shop = usePage<SharedProps>().props.shop;
    const [config, setConfig] = useState<Settings>(shop ?? { units: [], decimal_units: [] });
    const [saving, setSaving] = useState(false);
    const [lastSaved, setLastSaved] = useState<{ uuid: string; id: number | null; number: string | null } | null>(null);

    const update = (patch: Partial<FormState>) => setState((current) => ({ ...current, ...patch }));
    const updateRow = (key: string, patch: Partial<FormRow>) =>
        setState((current) => ({
            ...current,
            items: current.items.map((row) => (row.key === key ? { ...row, ...patch } : row)),
        }));

    useEffect(() => {
        if (!shop) {
            void settings(db).then(setConfig);
        }
    }, [shop]);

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
    // liveQuery: hasil ikut diperbarui jika data lokal berubah (misalnya sinkron selesai setelah mengetik).
    const searchKey = state.items.map((row) => `${row.key}:${row.mode}:${row.search}`).join('|');
    useEffect(() => {
        const subscriptions: { unsubscribe(): void }[] = [];
        const timer = setTimeout(() => {
            state.items.forEach((row) => {
                if (row.mode === 'search') {
                    subscriptions.push(
                        liveQuery(() => searchProducts(db, row.search)).subscribe({
                            next: (found) =>
                                setResults((current) => ({
                                    ...current,
                                    [row.key]: { term: row.search, items: found },
                                })),
                        }),
                    );
                }
            });
        }, 300);

        return () => {
            clearTimeout(timer);
            subscriptions.forEach((subscription) => subscription.unsubscribe());
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchKey]);

    useEffect(() => {
        let subscription: { unsubscribe(): void } | null = null;
        const timer = setTimeout(() => {
            subscription = liveQuery(() => searchCustomers(db, customerSearch)).subscribe({ next: setCustomerResults });
        }, 300);

        return () => {
            clearTimeout(timer);
            subscription?.unsubscribe();
        };
    }, [customerSearch]);

    function typeSearch(row: FormRow, value: string) {
        setState((current) => {
            const items = current.items.map((r) => (r.key === row.key ? { ...r, search: value } : r));

            // Mengetik di baris mana pun memunculkan baris kosong baru di bawah (tugas 38).
            return { ...current, items: value.trim() === '' ? items : ensureTrailingRow(items) };
        });
    }

    async function pickProduct(row: FormRow, product: ProductOption) {
        const listPrice = (await currentPrice(db, product.uuid))?.sell_price ?? null;
        const customerPrice =
            state.customerMode === 'existing' && state.customerUuid
                ? await currentCustomerPrice(db, state.customerUuid, product.uuid)
                : null;

        setState((current) => ({
            ...current,
            items: ensureTrailingRow(
                current.items.map((r) =>
                    r.key === row.key
                        ? {
                              ...r,
                              mode: 'existing',
                              product_uuid: product.uuid,
                              name: product.name,
                              unit: product.unit,
                              list_price: listPrice,
                              customer_price: customerPrice,
                              unit_price: thousands(customerPrice ?? listPrice),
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
                              product_uuid: crypto.randomUUID(),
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

    async function changeCustomer(next: FormState) {
        const prices: Record<string, number | null> = {};

        for (const row of next.items) {
            if (row.mode === 'existing' && row.product_uuid) {
                prices[row.product_uuid] =
                    next.customerMode === 'existing' && next.customerUuid
                        ? await currentCustomerPrice(db, next.customerUuid, row.product_uuid)
                        : null;
            }
        }

        setState({ ...next, items: applyCustomerPrices(next, prices) });
    }

    function selectCustomer(customer: LocalCustomer) {
        const label = customer.phone
            ? `${customerDisplayName(customer)} (${customer.phone})`
            : customerDisplayName(customer);
        setCustomerSearch('');
        setCustomerResults([]);
        void changeCustomer({
            ...state,
            customerMode: 'existing',
            customerUuid: customer.uuid,
            customerLabel: label,
            saleType: customer.sale_type,
        });
    }

    function startNewCustomer() {
        const fields = newCustomerFromSearch(customerSearch);
        setCustomerSearch('');
        setCustomerResults([]);
        void changeCustomer({
            ...state,
            customerMode: 'new',
            customerUuid: crypto.randomUUID(),
            ...fields,
            customerAddress: '',
        });
    }

    function clearCustomer() {
        void changeCustomer({
            ...state,
            customerMode: 'none',
            customerUuid: null,
            customerLabel: '',
            customerName: '',
            customerPhone: '',
            customerAddress: '',
            saleType: 'retail',
        });
    }

    async function save(status: SaveStatus, startNew = false) {
        setAlert(null);
        const found = validateForm(state, config.decimal_units);

        if (Object.keys(found).length > 0) {
            setErrors(found);

            return;
        }

        setErrors({});
        setSaving(true);
        const result = await submitTransaction(db, syncEngine, state, status);
        setSaving(false);

        if (result.kind === 'rejected') {
            setErrors(result.errors);
            setAlert({ variant: 'destructive', text: result.message });

            return;
        }

        if (result.kind === 'conflict') {
            setAlert({ variant: 'destructive', text: result.message });

            return;
        }

        if (result.kind === 'saved' && !startNew) {
            setLocalFlash(successMessage(result.record, status, state.originalStatus));
            router.visit(`/transactions/${result.record.id}`);

            return;
        }

        // "Simpan & transaksi baru" dari halaman ubah draf: buka form transaksi baru (tugas 20).
        if (startNew && state.editing) {
            setLocalFlash(
                result.kind === 'saved'
                    ? successMessage(result.record, status, state.originalStatus)
                    : 'Tersimpan di HP. Nomor transaksi dibuat saat terhubung ke internet.',
            );
            router.visit('/transactions/create');

            return;
        }

        if (result.kind === 'saved') {
            setAlert({ variant: 'success', text: successMessage(result.record, status, state.originalStatus) });
            setLastSaved({ uuid: result.record.uuid, id: result.record.id, number: result.record.number });
        } else {
            setAlert({
                variant: 'success',
                text: 'Tersimpan di HP. Nomor transaksi dibuat saat terhubung ke internet.',
            });
            setLastSaved({ uuid: state.uuid, id: null, number: null });
        }

        if (startNew || !state.editing) {
            // Form kosong lagi dengan tanggal sekarang (tugas 20).
            setState(emptyForm());
            setResults({});
            window.scrollTo({ top: 0 });
        }
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        void save('confirmed');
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
                    <Alert variant={alert.variant} className="mb-3">
                        {alert.text}
                    </Alert>
                )}
                {lastSaved?.id && (
                    <p className="mb-3">
                        <a href={`/transactions/${lastSaved.id}`} className="underline">
                            Lihat {lastSaved.number}
                        </a>
                    </p>
                )}
                {errors.status && (
                    <Alert variant="destructive" className="mb-3">
                        {errors.status}
                    </Alert>
                )}
            </div>

            <div className="contents md:sticky md:top-16 md:col-start-2 md:row-start-2 md:block md:max-h-[calc(100svh-5rem)] md:overflow-y-auto">
                <Card className="order-2 mb-3 md:order-none">
                    <CardContent className="grid gap-3">
                        <h2 className="font-semibold">Data transaksi</h2>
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
                            <Input
                                id="transactedAt"
                                type="datetime-local"
                                value={state.transactedAt}
                                onChange={(e) => update({ transactedAt: e.target.value, autoTime: false })}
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
                        <div className="grid grid-cols-2 gap-2">
                            <Field id="saleType" label="Jenis penjualan" error={errors.sale_type}>
                                <NativeSelect
                                    id="saleType"
                                    value={state.saleType}
                                    onChange={(e) => update({ saleType: e.target.value as FormState['saleType'] })}
                                >
                                    {SALE_TYPES.map((option) => (
                                        <option key={option.value} value={option.value}>
                                            {option.label}
                                        </option>
                                    ))}
                                </NativeSelect>
                            </Field>
                            <Field id="paymentStatus" label="Status bayar">
                                <NativeSelect
                                    id="paymentStatus"
                                    value={state.paymentStatus}
                                    onChange={(e) =>
                                        update({ paymentStatus: e.target.value as FormState['paymentStatus'] })
                                    }
                                >
                                    {PAYMENT_STATUSES.map((option) => (
                                        <option key={option.value} value={option.value}>
                                            {option.label}
                                        </option>
                                    ))}
                                </NativeSelect>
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
                    <CardContent className="grid gap-2">
                        <h2 className="font-semibold">Catatan</h2>
                        <Textarea
                            rows={2}
                            aria-label="Catatan"
                            value={state.note}
                            onChange={(e) => update({ note: e.target.value })}
                        />
                    </CardContent>
                </Card>

                {/* Selama keyboard HP terbuka (tugas 67) panel diringkas menjadi satu baris: total dan "Simpan transaksi". */}
                <div className="sticky bottom-[var(--bottom-nav-h,0px)] z-10 order-5 -mx-3 border-t bg-background p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:static md:order-none md:mx-0 md:rounded-xl md:border md:shadow-sm max-md:keyboard:flex max-md:keyboard:items-center max-md:keyboard:gap-3 max-md:keyboard:py-2">
                    <div className="mb-2 flex items-center justify-between max-md:keyboard:mb-0 max-md:keyboard:flex-1 max-md:keyboard:gap-2">
                        <span>Total</span>
                        <strong data-form-total className="md:text-2xl">
                            {rupiah(total(state))}
                        </strong>
                    </div>
                    <div className="flex gap-2">
                        {editingConfirmed ? (
                            <Button type="submit" className="flex-1" disabled={saving}>
                                Simpan perubahan
                            </Button>
                        ) : (
                            <>
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="flex-1 max-md:keyboard:hidden"
                                    disabled={saving}
                                    onClick={() => void save('draft')}
                                >
                                    Simpan draf
                                </Button>
                                <Button type="submit" className="flex-1" disabled={saving}>
                                    Simpan transaksi
                                </Button>
                            </>
                        )}
                    </div>
                    {!editingConfirmed && (
                        <Button
                            type="button"
                            variant="outline"
                            className="mt-2 w-full max-md:keyboard:hidden"
                            disabled={saving}
                            onClick={() => void save('confirmed', true)}
                        >
                            Simpan &amp; transaksi baru
                        </Button>
                    )}
                </div>
            </div>

            <div className="order-3 md:order-none md:col-start-1 md:row-start-2">
                <Card className="mb-3">
                    <CardContent className="grid gap-2">
                        <h2 className="font-semibold">Pelanggan</h2>
                        {state.customerMode === 'none' && (
                            <>
                                <Input
                                    aria-label="Cari pelanggan"
                                    placeholder="Cari nama atau nomor HP (kosongkan untuk pembeli umum)"
                                    value={customerSearch}
                                    onChange={(e) => setCustomerSearch(e.target.value)}
                                />
                                {customerResults.length > 0 && (
                                    <div className="divide-y rounded-md border">
                                        {customerResults.map((customer) => (
                                            <button
                                                key={customer.uuid}
                                                type="button"
                                                className="block w-full px-3 py-2 text-left hover:bg-accent"
                                                onClick={() => selectCustomer(customer)}
                                            >
                                                {customerDisplayName(customer)}
                                                {customer.phone && (
                                                    <small className="text-muted-foreground"> ({customer.phone})</small>
                                                )}
                                            </button>
                                        ))}
                                    </div>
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
                                <span>{state.customerLabel}</span>
                                <Button type="button" variant="outline" size="sm" onClick={clearCustomer}>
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
                    // Data lokal sedang diperbarui atau pencarian belum selesai: tunggu sebelum menawarkan barang baru.
                    const searchReady = searched?.term === row.search && !syncing;

                    return (
                        <Card key={row.key} className="mb-3" data-item-row>
                            <CardContent className="grid gap-2">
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
                                                onPick={(product) => void pickProduct(row, product)}
                                            />
                                        )}
                                        {row.search.trim() !== '' && searchReady && (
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
                                                <div>
                                                    <div className="font-semibold">
                                                        {row.name}{' '}
                                                        <small className="font-normal text-muted-foreground">
                                                            ({row.unit})
                                                        </small>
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
                                                    onClick={() => resetRow(row)}
                                                >
                                                    Ganti barang
                                                </Button>
                                            </div>
                                        ) : (
                                            <>
                                                <div className="flex items-center justify-between">
                                                    <Badge variant="warning">Barang baru</Badge>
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
                                                <div className="grid grid-cols-2 gap-2">
                                                    <Field
                                                        id={`unit-${row.key}`}
                                                        label="Satuan"
                                                        error={error('new_product.unit')}
                                                    >
                                                        <NativeSelect
                                                            id={`unit-${row.key}`}
                                                            value={row.unit}
                                                            onChange={(e) =>
                                                                updateRow(row.key, { unit: e.target.value })
                                                            }
                                                        >
                                                            {config.units.map((unit) => (
                                                                <option key={unit} value={unit}>
                                                                    {unit}
                                                                </option>
                                                            ))}
                                                        </NativeSelect>
                                                    </Field>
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
                                                </div>
                                                {rowResults.length > 0 && (
                                                    <Alert variant="warning">
                                                        <strong>Barang yang mirip:</strong>
                                                        <ProductResults
                                                            results={rowResults}
                                                            onPick={(product) => void pickProduct(row, product)}
                                                        />
                                                    </Alert>
                                                )}
                                            </>
                                        )}
                                        {error('product_id') && (
                                            <p className="text-sm text-destructive">{error('product_id')}</p>
                                        )}

                                        <div className="grid grid-cols-3 gap-2">
                                            <Field
                                                id={`qty-${row.key}`}
                                                label="Jumlah"
                                                error={error('quantity')}
                                                hint={row.unit}
                                            >
                                                <ClearDefaultInput
                                                    id={`qty-${row.key}`}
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
                                                label={row.mode === 'new' ? 'Harga jual' : 'Harga satuan'}
                                                error={error('unit_price')}
                                            >
                                                <RupiahInput
                                                    id={`price-${row.key}`}
                                                    value={row.unit_price}
                                                    onValueChange={(value) => updateRow(row.key, { unit_price: value })}
                                                />
                                            </Field>
                                            <Field id={`disc-${row.key}`} label="Diskon" error={error('discount')}>
                                                <ClearDefaultInput
                                                    id={`disc-${row.key}`}
                                                    defaultValue="0"
                                                    rupiahFormat
                                                    value={row.discount}
                                                    onValueChange={(value) => updateRow(row.key, { discount: value })}
                                                />
                                            </Field>
                                        </div>

                                        {needsPriceChoice(row) && (
                                            <div className="grid gap-1">
                                                {(
                                                    [
                                                        ['this_only', 'Hanya nota ini'],
                                                        ['new_price', 'Jadikan harga baru'],
                                                        ...(state.customerMode !== 'none'
                                                            ? [['customer_price', 'Jadikan harga pelanggan']]
                                                            : []),
                                                    ] as [PriceMode, string][]
                                                ).map(([value, label]) => (
                                                    <div key={value} className="flex items-center gap-2">
                                                        <input
                                                            type="radio"
                                                            id={`pm-${value}-${row.key}`}
                                                            name={`pm-${row.key}`}
                                                            className="accent-primary"
                                                            checked={row.price_mode === value}
                                                            onChange={() => updateRow(row.key, { price_mode: value })}
                                                        />
                                                        <Label
                                                            htmlFor={`pm-${value}-${row.key}`}
                                                            className="font-normal"
                                                        >
                                                            {label}
                                                        </Label>
                                                    </div>
                                                ))}
                                                {error('price_mode') && (
                                                    <p className="text-sm text-destructive">{error('price_mode')}</p>
                                                )}
                                            </div>
                                        )}

                                        <div className="flex items-center justify-between">
                                            <span>
                                                Subtotal: <strong>{rupiah(rowSubtotal(row))}</strong>
                                            </span>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                className="text-destructive"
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
