import { router, usePage } from '@inertiajs/react';
import { useEffect, useState, type FormEvent } from 'react';
import { ClearDefaultInput, ProductResults } from '@/components/transaction-form';
import { askConfirm } from '@/components/confirm-dialog';
import { RupiahInput } from '@/components/rupiah-input';
import { Field } from '@/components/field';
import { StatusAlert } from '@/components/status-alert';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Command, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import {
    addNota,
    changeDefaultPaymentStatus,
    changeNota,
    dateOnly,
    draftRows,
    ensureTrailingRow,
    filledRowCount,
    freshState,
    headerIndexes,
    headerIndexFor,
    MAX_ROWS,
    notaCount,
    removeRow,
    rowSubtotal,
    total,
    type BulkErrors,
    type BulkPaymentStatus,
    type BulkRow,
    type BulkState,
} from '@/lib/bulk-form';
import { applyResult, checkNotas, referencePrice, refreshPrices, type BulkResult } from '@/lib/bulk-save';
import { customerDisplayName, searchCustomers, searchProducts, type ProductOption } from '@/lib/catalog';
import { rupiah, thousands } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { CatalogCustomer, FormCatalog, SharedProps } from '@/types';

/** Draf dari server (tugas 39 dan 84). saved_at sudah berupa teks "dd/mm/yyyy hh:mm". */
export type BulkDraft = { saved_at: string; state: BulkState };

const PAYMENT_STATUSES = [
    { value: 'paid', label: 'Lunas' },
    { value: 'unpaid', label: 'Belum bayar' },
] as const;

const SALE_TYPES = [
    { value: 'retail', label: 'Eceran' },
    { value: 'wholesale', label: 'Grosir' },
] as const;

/**
 * Tabel input transaksi terlewat (tugas 30, 38, 39; React sejak tugas 56, disimpan langsung ke server sejak tugas 84).
 * Barang, harga, dan pelanggan dicari di browser dari catalog yang dimuat bersama halaman.
 */
export function BulkTransactionsForm({ catalog, draft }: { catalog: FormCatalog; draft: BulkDraft | null }) {
    const config = usePage<SharedProps>().props.shop;
    // Draf dimuat otomatis saat halaman dibuka (tugas 39).
    const [state, setState] = useState<BulkState>(() => {
        const initial = draft?.state ?? freshState();

        return { ...initial, rows: ensureTrailingRow(initial) };
    });
    const [errors, setErrors] = useState<BulkErrors>({});
    const [tableError, setTableError] = useState<string | null>(null);
    const [saved, setSaved] = useState<BulkResult['saved']>([]);
    const [productResults, setProductResults] = useState<Record<string, { term: string; items: ProductOption[] }>>({});
    const [customerResults, setCustomerResults] = useState<Record<string, CatalogCustomer[]>>({});
    const [saving, setSaving] = useState(false);

    // Cari barang dan pelanggan per baris (300 ms, sejak huruf pertama).
    const searchKey = state.rows
        .map(
            (row) =>
                `${row.key}:${row.product_id ?? ''}:${row.product_search}:${row.customer_id ?? ''}:${row.customer_search}`,
        )
        .join('|');
    useEffect(() => {
        const timer = setTimeout(() => {
            const products: typeof productResults = {};
            const customers: typeof customerResults = {};

            state.rows.forEach((row) => {
                if (row.product_id === null && row.product_search.trim() !== '') {
                    products[row.key] = {
                        term: row.product_search,
                        items: searchProducts(catalog, row.product_search, config.units),
                    };
                }
                if (row.customer_id === null) {
                    customers[row.key] = searchCustomers(catalog, row.customer_search);
                }
            });
            setProductResults(products);
            setCustomerResults(customers);
        }, 300);

        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchKey, catalog]);

    /**
     * Ubah baris, lalu (jika diminta) perbarui harga acuan: setelah barang, tanggal, pelanggan, atau nota berubah.
     */
    function updateRows(change: (state: BulkState) => BulkRow[], withPrices = false) {
        setState((current) => {
            const rows = change(current);

            return { ...current, rows: withPrices ? refreshPrices(catalog, rows) : rows };
        });
    }

    const setRow = (index: number, patch: Partial<BulkRow>, withPrices = false) =>
        updateRows(({ rows }) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)), withPrices);

    function typeProduct(index: number, value: string) {
        updateRows((current) => {
            const rows = current.rows.map((row, i) => (i === index ? { ...row, product_search: value } : row));

            // Mengetik barang memunculkan baris kosong baru di bawah (tugas 38).
            return value.trim() === '' ? rows : ensureTrailingRow({ ...current, rows });
        });
    }

    function pickProduct(index: number, product: ProductOption) {
        updateRows((current) => {
            const reference = referencePrice(catalog, product.id, current.rows[headerIndexFor(current.rows, index)]);
            const rows = current.rows.map((row, i) =>
                i === index
                    ? {
                          ...row,
                          product_id: product.id,
                          name: product.name,
                          unit: product.unit,
                          unit_price: thousands(reference),
                          reference_price: reference,
                          product_search: '',
                      }
                    : row,
            );

            return ensureTrailingRow({ ...current, rows });
        });
    }

    function pickCustomer(index: number, customer: CatalogCustomer) {
        setRow(
            index,
            {
                customer_id: customer.id,
                customer_label: customerDisplayName(customer),
                customer_search: '',
                sale_type: customer.sale_type,
            },
            true,
        );
    }

    function sendDraft(rows: BulkRow[]) {
        router.put(
            '/transactions/bulk/draft',
            { default_payment_status: state.defaultPaymentStatus, rows: draftRows(rows) },
            {
                preserveScroll: true,
                onError: (received) => setTableError(Object.values(received)[0]),
                onFinish: () => setSaving(false),
            },
        );
        setSaving(true);
    }

    function storeDraft() {
        setTableError(null);

        if (filledRowCount(state.rows) === 0) {
            setTableError('Belum ada barang untuk disimpan sebagai draf.');

            return;
        }

        sendDraft(state.rows);
    }

    async function throwDraft() {
        if (!(await askConfirm('Buang draf? Semua isian tabel akan dikosongkan.'))) {
            return;
        }

        router.delete('/transactions/bulk/draft', {
            onSuccess: () => {
                setErrors({});
                setSaved([]);
                setTableError(null);
                setState(freshState());
            },
        });
    }

    // Nota yang belum tersimpan tetap di layar, nota lain sudah tersimpan.
    function showResult(result: BulkResult, localErrors: BulkErrors) {
        const left = applyResult(state.rows, result, localErrors);
        const rows = ensureTrailingRow({ ...state, rows: left.rows });
        setState({ ...state, rows });
        setErrors(left.errors);
        setSaved(result.saved);
        setTableError('Nota yang ditandai merah belum tersimpan. Perbaiki lalu tekan "Simpan semua" lagi.');

        if (draft !== null && result.saved.length > 0) {
            sendDraft(rows);
        }
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        setTableError(null);
        setSaved([]);

        if (filledRowCount(state.rows) === 0) {
            setState(freshState(new Date(), state.defaultPaymentStatus));
            setTableError('Isi minimal satu barang.');

            return;
        }

        const { notas, errors: localErrors } = checkNotas(state.rows, config.decimal_units);

        if (notas.length === 0) {
            showResult({ saved: [], failed: {} }, localErrors);

            return;
        }

        // Jika semua nota tersimpan, server membuka daftar transaksi. Jika tidak, hasilnya ada di prop result.
        router.post(
            '/transactions/bulk',
            { complete: Object.keys(localErrors).length === 0, notas },
            {
                onSuccess: (page) => {
                    const { result } = page.props as { result?: BulkResult | null };

                    if (result) {
                        showResult(result, localErrors);
                    }
                },
                onError: (received) => setTableError(Object.values(received)[0]),
                onFinish: () => setSaving(false),
            },
        );
        setSaving(true);
    }

    const headers = new Set(headerIndexes(state.rows).values());
    const today = dateOnly(new Date());
    const fieldError = (row: BulkRow, field: string) => errors[row.key]?.[field];

    return (
        <form onSubmit={submit}>
            <Card className="mb-3">
                <CardContent className="grid gap-2">
                    <p className="text-sm text-muted-foreground">
                        Satu baris untuk satu barang. Baris dengan nomor nota yang sama menjadi satu transaksi. Tanggal,
                        pelanggan, jenis penjualan, dan status bayar diisi di baris pertama nota.
                    </p>
                    <Field id="defaultPaymentStatus" label="Status bayar bawaan" className="max-w-xs">
                        <NativeSelect
                            id="defaultPaymentStatus"
                            value={state.defaultPaymentStatus}
                            onChange={(e) =>
                                setState(changeDefaultPaymentStatus(state, e.target.value as BulkPaymentStatus))
                            }
                        >
                            {PAYMENT_STATUSES.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </NativeSelect>
                    </Field>
                </CardContent>
            </Card>

            {draft !== null && (
                <Alert className="mb-3" data-draft-info>
                    <AlertDescription>
                        <p>Draf tersimpan {draft.saved_at}. Buka halaman ini lagi kapan saja untuk melanjutkan.</p>
                        <Button type="button" variant="outline" size="sm" onClick={throwDraft}>
                            Buang draf
                        </Button>
                    </AlertDescription>
                </Alert>
            )}
            {saved.length > 0 && (
                <StatusAlert variant="success" className="mb-3">
                    <AlertDescription>
                        <p>
                            {saved.length} transaksi tersimpan:{' '}
                            {saved.map((t, i) => (
                                <span key={t.id}>
                                    <a href={`/transactions/${t.id}`} className="underline">
                                        {t.number}
                                    </a>
                                    {i < saved.length - 1 ? ', ' : ''}
                                </span>
                            ))}
                        </p>
                    </AlertDescription>
                </StatusAlert>
            )}
            {tableError && (
                <Alert variant="destructive" className="mb-3">
                    <AlertDescription>{tableError}</AlertDescription>
                </Alert>
            )}

            <div className="mb-1 hidden grid-cols-12 gap-2 px-2 text-sm font-semibold text-muted-foreground lg:grid">
                <div className="col-span-1">Nota</div>
                <div className="col-span-2">Tanggal</div>
                <div className="col-span-3">Pelanggan</div>
                <div className="col-span-3">Barang</div>
                <div className="col-span-1">Jumlah</div>
                <div className="col-span-2">Harga satuan</div>
            </div>

            {state.rows.map((row, i) => {
                const n = i + 1;
                const header = headers.has(i);
                const searched = productResults[row.key];
                const searchReady = searched?.term === row.product_search;
                const invalid = (field: string) => (fieldError(row, field) ? 'border-destructive' : '');

                return (
                    <div
                        key={row.key}
                        className="mb-2 grid grid-cols-12 items-start gap-2 rounded-md border bg-card p-2"
                        data-bulk-row
                    >
                        <div className="col-span-4 lg:col-span-1">
                            <span className="text-xs text-muted-foreground lg:hidden">Nota</span>
                            <Input
                                aria-label={`Nota baris ${n}`}
                                inputMode="numeric"
                                autoComplete="off"
                                className={invalid('nota')}
                                value={row.nota}
                                onChange={(e) => updateRows(({ rows }) => changeNota(rows, i, e.target.value))}
                                onBlur={() => updateRows(({ rows }) => rows, true)}
                            />
                            {fieldError(row, 'nota') && (
                                <p className="text-xs text-destructive">{fieldError(row, 'nota')}</p>
                            )}
                            <Button
                                type="button"
                                variant="link"
                                size="sm"
                                className="h-auto px-0"
                                onClick={() => updateRows((current) => removeRow(current, i), true)}
                            >
                                Hapus
                            </Button>
                        </div>

                        {header ? (
                            <>
                                <div className="col-span-8 lg:col-span-2">
                                    <span className="text-xs text-muted-foreground lg:hidden">Tanggal</span>
                                    <Input
                                        type="date"
                                        aria-label={`Tanggal baris ${n}`}
                                        max={today}
                                        className={invalid('date')}
                                        value={row.date}
                                        onChange={(e) => setRow(i, { date: e.target.value }, true)}
                                    />
                                    {fieldError(row, 'date') && (
                                        <p className="text-xs text-destructive">{fieldError(row, 'date')}</p>
                                    )}
                                </div>
                                <div className="col-span-12 lg:col-span-3">
                                    <span className="text-xs text-muted-foreground lg:hidden">Pelanggan</span>
                                    {row.customer_id !== null ? (
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="min-w-0 text-sm wrap-anywhere">{row.customer_label}</span>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                className="shrink-0"
                                                onClick={() =>
                                                    setRow(
                                                        i,
                                                        {
                                                            customer_id: null,
                                                            customer_label: '',
                                                            customer_search: '',
                                                            sale_type: 'retail',
                                                        },
                                                        true,
                                                    )
                                                }
                                            >
                                                Ganti
                                            </Button>
                                        </div>
                                    ) : (
                                        <>
                                            <Input
                                                aria-label={`Pelanggan baris ${n}`}
                                                placeholder="Pembeli umum"
                                                autoComplete="off"
                                                className={invalid('customer_search')}
                                                value={row.customer_search}
                                                onChange={(e) => setRow(i, { customer_search: e.target.value })}
                                            />
                                            {fieldError(row, 'customer_search') && (
                                                <p className="text-xs text-destructive">
                                                    {fieldError(row, 'customer_search')}
                                                </p>
                                            )}
                                            {row.customer_search.trim() !== '' &&
                                                (customerResults[row.key] ?? []).length > 0 && (
                                                    <Command
                                                        shouldFilter={false}
                                                        value=""
                                                        onValueChange={() => {}}
                                                        className="mt-1 border"
                                                    >
                                                        <CommandList label="Hasil cari pelanggan">
                                                            <CommandGroup>
                                                                {customerResults[row.key].map((customer) => (
                                                                    <CommandItem
                                                                        key={customer.id}
                                                                        value={String(customer.id)}
                                                                        onSelect={() => pickCustomer(i, customer)}
                                                                        className="block wrap-anywhere"
                                                                    >
                                                                        {customerDisplayName(customer)}
                                                                        {customer.phone && (
                                                                            <span className="text-muted-foreground">
                                                                                {' '}
                                                                                ({customer.phone})
                                                                            </span>
                                                                        )}
                                                                    </CommandItem>
                                                                ))}
                                                            </CommandGroup>
                                                        </CommandList>
                                                    </Command>
                                                )}
                                        </>
                                    )}
                                    <div className="mt-1 grid grid-cols-2 gap-1">
                                        <NativeSelect
                                            aria-label={`Jenis penjualan baris ${n}`}
                                            size="sm"
                                            aria-invalid={!!fieldError(row, 'sale_type')}
                                            value={row.sale_type}
                                            onChange={(e) =>
                                                setRow(i, { sale_type: e.target.value as BulkRow['sale_type'] })
                                            }
                                        >
                                            {SALE_TYPES.map((option) => (
                                                <option key={option.value} value={option.value}>
                                                    {option.label}
                                                </option>
                                            ))}
                                        </NativeSelect>
                                        <NativeSelect
                                            aria-label={`Status bayar baris ${n}`}
                                            size="sm"
                                            aria-invalid={!!fieldError(row, 'payment_status')}
                                            value={row.payment_status}
                                            onChange={(e) =>
                                                setRow(i, { payment_status: e.target.value as BulkPaymentStatus })
                                            }
                                        >
                                            {PAYMENT_STATUSES.map((option) => (
                                                <option key={option.value} value={option.value}>
                                                    {option.label}
                                                </option>
                                            ))}
                                        </NativeSelect>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className="col-span-8 py-2 text-sm text-muted-foreground lg:col-span-5">
                                Ikut nota {row.nota}
                            </div>
                        )}

                        <div className="col-span-12 lg:col-span-3">
                            <span className="text-xs text-muted-foreground lg:hidden">Barang</span>
                            {row.product_id !== null ? (
                                <div className="flex items-center justify-between gap-2">
                                    <span className="min-w-0 text-sm font-semibold wrap-anywhere">
                                        {row.name}{' '}
                                        <span className="font-normal text-muted-foreground">({row.unit})</span>
                                    </span>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="shrink-0"
                                        onClick={() =>
                                            setRow(i, {
                                                product_id: null,
                                                name: '',
                                                unit: '',
                                                unit_price: '',
                                                reference_price: null,
                                            })
                                        }
                                    >
                                        Ganti
                                    </Button>
                                </div>
                            ) : (
                                <>
                                    <Input
                                        aria-label={`Barang baris ${n}`}
                                        placeholder="Ketik nama barang"
                                        autoComplete="off"
                                        className={invalid('product_search')}
                                        value={row.product_search}
                                        onChange={(e) => typeProduct(i, e.target.value)}
                                    />
                                    {row.product_search.trim() !== '' && searchReady && searched.items.length > 0 && (
                                        <ProductResults
                                            results={searched.items}
                                            onPick={(product) => pickProduct(i, product)}
                                        />
                                    )}
                                </>
                            )}
                            {/* Juga untuk barang yang sudah dipilih: server bisa menolaknya, misalnya karena baru dinonaktifkan. */}
                            {fieldError(row, 'product_search') && (
                                <p className="text-xs text-destructive">{fieldError(row, 'product_search')}</p>
                            )}
                        </div>

                        <div className="col-span-4 lg:col-span-1">
                            <span className="text-xs text-muted-foreground lg:hidden">Jumlah</span>
                            <ClearDefaultInput
                                aria-label={`Jumlah baris ${n}`}
                                defaultValue="1"
                                inputMode={config.decimal_units.includes(row.unit) ? 'decimal' : 'numeric'}
                                autoComplete="off"
                                className={invalid('quantity')}
                                value={row.quantity}
                                onValueChange={(value) => setRow(i, { quantity: value })}
                            />
                            {fieldError(row, 'quantity') && (
                                <p className="text-xs text-destructive">{fieldError(row, 'quantity')}</p>
                            )}
                        </div>

                        <div className="col-span-8 lg:col-span-2">
                            <span className="text-xs text-muted-foreground lg:hidden">Harga satuan</span>
                            <RupiahInput
                                aria-label={`Harga baris ${n}`}
                                className={invalid('unit_price')}
                                value={row.unit_price}
                                onValueChange={(value) => setRow(i, { unit_price: value })}
                            />
                            {fieldError(row, 'unit_price') && (
                                <p className="text-xs text-destructive">{fieldError(row, 'unit_price')}</p>
                            )}
                            <p className="text-xs text-muted-foreground">Subtotal: {rupiah(rowSubtotal(row))}</p>
                        </div>
                    </div>
                );
            })}

            <div className="mb-3 flex flex-wrap gap-2">
                <Button
                    type="button"
                    variant="outline"
                    disabled={state.rows.length >= MAX_ROWS}
                    onClick={() => updateRows(addNota)}
                >
                    + Nota baru
                </Button>
            </div>
            {state.rows.length >= MAX_ROWS && (
                <p className="text-sm text-muted-foreground">Maksimal {MAX_ROWS} baris sekali simpan.</p>
            )}

            {/* Menempel di atas menu bawah HP (tugas 63). Di tablet dan laptop berbentuk kartu.
                Selama keyboard HP terbuka (tugas 67) diringkas menjadi satu baris tanpa "Simpan draf". */}
            <div className="sticky bottom-0 z-10 -mx-4 border-t bg-background p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:mx-0 md:rounded-xl md:border md:shadow-sm max-md:keyboard:flex max-md:keyboard:items-center max-md:keyboard:gap-3 max-md:keyboard:py-2">
                <div className="mb-2 flex items-center justify-between max-md:keyboard:mb-0 max-md:keyboard:flex-1 max-md:keyboard:gap-2">
                    <span>
                        {notaCount(state.rows)} nota, {filledRowCount(state.rows)} baris
                    </span>
                    <strong>{rupiah(total(state.rows))}</strong>
                </div>
                <div className="flex gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        className="flex-1 max-md:keyboard:hidden"
                        disabled={saving}
                        onClick={storeDraft}
                    >
                        Simpan draf
                    </Button>
                    <Button type="submit" className="flex-1" disabled={saving}>
                        Simpan semua
                    </Button>
                </div>
            </div>
        </form>
    );
}
