import { router, usePage } from '@inertiajs/react';
import { liveQuery } from 'dexie';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ClearDefaultInput, ProductResults } from '@/components/transaction-form';
import { RupiahInput } from '@/components/rupiah-input';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { useSyncStatus } from '@/hooks/use-sync-status';
import {
    addNota,
    changeDefaultPaymentStatus,
    changeNota,
    dateOnly,
    draftRows,
    draftTimeLabel,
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
import {
    discardDraft,
    loadDraft,
    mergePrices,
    referencePrice,
    refreshPrices,
    saveDraft,
    submitBulk,
    type StoredDraft,
} from '@/lib/bulk-save';
import { db } from '@/lib/db';
import { rupiah, thousands } from '@/lib/format';
import { setLocalFlash } from '@/lib/local-flash';
import {
    customerDisplayName,
    searchCustomers,
    searchProducts,
    settings,
    type ProductOption,
    type Settings,
} from '@/lib/local-queries';
import { syncEngine } from '@/lib/sync-engine';
import { cn } from '@/lib/utils';
import type { SharedProps } from '@/types';
import type { LocalCustomer } from '@/types/local';

const PAYMENT_STATUSES = [
    { value: 'paid', label: 'Lunas' },
    { value: 'unpaid', label: 'Belum bayar' },
] as const;

const SALE_TYPES = [
    { value: 'retail', label: 'Eceran' },
    { value: 'wholesale', label: 'Grosir' },
] as const;

/**
 * Tabel input transaksi terlewat (tugas 30, 38, 39; React dan offline-first sejak tugas 56).
 * Dipakai halaman /transactions/bulk dan mode offline (tugas 57).
 * legacyDraft: draf lama dari server (tabel bulk_transaction_drafts, tugas 39), dipakai sekali jika perangkat belum punya draf.
 */
export function BulkTransactionsForm({ legacyDraft }: { legacyDraft: StoredDraft | null }) {
    const shop = usePage<SharedProps>().props.shop;
    const syncing = useSyncStatus().state === 'syncing';
    const [config, setConfig] = useState<Settings>(shop ?? { units: [], decimal_units: [] });
    const [state, setState] = useState<BulkState>(() => freshState());
    const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
    const [errors, setErrors] = useState<BulkErrors>({});
    const [message, setMessage] = useState<{ variant: 'success' | 'destructive'; text: string } | null>(null);
    const [tableError, setTableError] = useState<string | null>(null);
    const [saved, setSaved] = useState<{ id: number; number: string }[]>([]);
    const [productResults, setProductResults] = useState<Record<string, { term: string; items: ProductOption[] }>>({});
    const [customerResults, setCustomerResults] = useState<Record<string, LocalCustomer[]>>({});
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!shop) {
            void settings(db).then(setConfig);
        }
    }, [shop]);

    // Draf di perangkat dimuat otomatis (tugas 39). Barang yang sudah tidak bisa dipilih dikosongkan.
    useEffect(() => {
        void (async () => {
            let draft = await loadDraft(db);

            if (!draft && legacyDraft && !(await db.meta.get('legacy_bulk_draft_imported'))) {
                draft = await saveDraft(db, legacyDraft.state, new Date(legacyDraft.saved_at));
                await db.meta.put({ key: 'legacy_bulk_draft_imported', value: '1' });
            }

            if (!draft) {
                return;
            }

            const rows = await Promise.all(
                draft.state.rows.map(async (row) => {
                    const product = row.product_uuid ? await db.products.get(row.product_uuid) : undefined;
                    const selectable = product && (product.status === 'active' || product.status === 'needs_review');

                    return row.product_uuid && !selectable
                        ? {
                              ...row,
                              product_search: row.name,
                              product_uuid: null,
                              name: '',
                              unit: '',
                              unit_price: '',
                              reference_price: null,
                          }
                        : row;
                }),
            );
            const loaded = { ...draft.state, rows: rows.length === 0 ? freshState().rows : rows };
            setState({ ...loaded, rows: ensureTrailingRow(loaded) });
            setDraftSavedAt(draft.saved_at);
        })();
    }, [legacyDraft]);

    // Cari barang dan pelanggan per baris (300 ms, sejak huruf pertama), dari database lokal.
    const searchKey = state.rows
        .map(
            (row) =>
                `${row.key}:${row.product_uuid ?? ''}:${row.product_search}:${row.customer_uuid ?? ''}:${row.customer_search}`,
        )
        .join('|');
    useEffect(() => {
        const subscriptions: { unsubscribe(): void }[] = [];
        const timer = setTimeout(() => {
            state.rows.forEach((row) => {
                if (row.product_uuid === null && row.product_search.trim() !== '') {
                    subscriptions.push(
                        liveQuery(() => searchProducts(db, row.product_search)).subscribe({
                            next: (items) =>
                                setProductResults((current) => ({
                                    ...current,
                                    [row.key]: { term: row.product_search, items },
                                })),
                        }),
                    );
                }
                if (row.customer_uuid === null) {
                    subscriptions.push(
                        liveQuery(() => searchCustomers(db, row.customer_search)).subscribe({
                            next: (items) => setCustomerResults((current) => ({ ...current, [row.key]: items })),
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

    // Keadaan terbaru untuk perubahan beruntun (harga acuan dihitung asinkron dari database lokal).
    const stateRef = useRef(state);
    stateRef.current = state;

    /**
     * Ubah baris berdasarkan keadaan terbaru, lalu (jika diminta) perbarui harga acuan:
     * setelah barang, tanggal, pelanggan, atau nota berubah.
     */
    function updateRows(change: (rows: BulkRow[]) => BulkRow[], withPrices = false) {
        const rows = change(stateRef.current.rows);
        stateRef.current = { ...stateRef.current, rows };
        setState(stateRef.current);

        if (withPrices) {
            void refreshPrices(db, rows).then((refreshed) => {
                stateRef.current = { ...stateRef.current, rows: mergePrices(stateRef.current.rows, refreshed) };
                setState(stateRef.current);
            });
        }
    }

    const setRow = (index: number, patch: Partial<BulkRow>, withPrices = false) =>
        updateRows((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)), withPrices);

    function typeProduct(index: number, value: string) {
        updateRows((current) => {
            const rows = current.map((row, i) => (i === index ? { ...row, product_search: value } : row));

            // Mengetik barang memunculkan baris kosong baru di bawah (tugas 38).
            return value.trim() === '' ? rows : ensureTrailingRow({ ...stateRef.current, rows });
        });
    }

    // Harga acuan dihitung dulu, lalu barang dan harganya tampil bersamaan, agar ketikan harga tidak tertimpa.
    async function pickProduct(index: number, product: ProductOption) {
        const rows = stateRef.current.rows;
        const reference = await referencePrice(db, product.uuid, rows[headerIndexFor(rows, index)]);

        updateRows((current) => {
            const next = current.map((row, i) =>
                i === index
                    ? {
                          ...row,
                          product_uuid: product.uuid,
                          name: product.name,
                          unit: product.unit,
                          unit_price: thousands(reference),
                          reference_price: reference,
                          product_search: '',
                      }
                    : row,
            );

            return ensureTrailingRow({ ...stateRef.current, rows: next });
        });
    }

    function pickCustomer(index: number, customer: LocalCustomer) {
        setRow(
            index,
            {
                customer_uuid: customer.uuid,
                customer_label: customerDisplayName(customer),
                customer_search: '',
                sale_type: customer.sale_type,
            },
            true,
        );
    }

    async function storeDraft() {
        setMessage(null);
        setTableError(null);

        if (filledRowCount(state.rows) === 0) {
            setTableError('Belum ada barang untuk disimpan sebagai draf.');

            return;
        }

        const draft = await saveDraft(db, { ...state, rows: draftRows(state.rows) });
        setDraftSavedAt(draft.saved_at);
    }

    async function throwDraft() {
        if (!window.confirm('Buang draf? Semua isian tabel akan dikosongkan.')) {
            return;
        }

        await discardDraft(db);
        setDraftSavedAt(null);
        setErrors({});
        setSaved([]);
        setTableError(null);
        setState(freshState());
    }

    async function submit(event: FormEvent) {
        event.preventDefault();
        setMessage(null);
        setTableError(null);
        setSaved([]);

        if (filledRowCount(state.rows) === 0) {
            setState(freshState(new Date(), state.defaultPaymentStatus));
            setTableError('Isi minimal satu barang.');

            return;
        }

        setSaving(true);
        const result = await submitBulk(db, syncEngine, state, config.decimal_units);
        setSaving(false);

        if (result.failedKeys.length === 0) {
            await discardDraft(db);

            if (result.queued === 0) {
                setLocalFlash(`${result.saved.length} transaksi terlewat berhasil disimpan.`);
                router.visit('/transactions');

                return;
            }

            setDraftSavedAt(null);
            setErrors({});
            setState(freshState(new Date(), state.defaultPaymentStatus));
            setMessage({
                variant: 'success',
                text: `${result.saved.length + result.queued} nota tersimpan di HP. Nomor transaksi dibuat saat terhubung ke internet.`,
            });

            return;
        }

        // Nota yang belum tersimpan tetap di layar, nota lain sudah tersimpan.
        const failed = state.rows.filter((row) => result.failedKeys.includes(row.key));
        const rows = ensureTrailingRow({ ...state, rows: failed });
        setState({ ...state, rows });
        setErrors(result.errors);
        setSaved(result.saved);
        setTableError('Nota yang ditandai merah belum tersimpan. Perbaiki lalu tekan "Simpan semua" lagi.');

        if (draftSavedAt !== null && (result.saved.length > 0 || result.queued > 0)) {
            setDraftSavedAt((await saveDraft(db, { ...state, rows: draftRows(rows) })).saved_at);
        }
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
                    <div className="grid max-w-xs gap-1">
                        <Label htmlFor="defaultPaymentStatus">Status bayar bawaan</Label>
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
                    </div>
                </CardContent>
            </Card>

            {draftSavedAt !== null && (
                <Alert className="mb-3 flex flex-wrap items-center justify-between gap-2" data-draft-info>
                    <span>
                        Draf tersimpan {draftTimeLabel(draftSavedAt)}. Buka halaman ini lagi kapan saja untuk
                        melanjutkan.
                    </span>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="text-destructive"
                        onClick={() => void throwDraft()}
                    >
                        Buang draf
                    </Button>
                </Alert>
            )}
            {message && (
                <Alert variant={message.variant} className="mb-3">
                    {message.text}
                </Alert>
            )}
            {saved.length > 0 && (
                <Alert variant="success" className="mb-3">
                    {saved.length} transaksi tersimpan:{' '}
                    {saved.map((t, i) => (
                        <span key={t.id}>
                            <a href={`/transactions/${t.id}`} className="underline">
                                {t.number}
                            </a>
                            {i < saved.length - 1 ? ', ' : ''}
                        </span>
                    ))}
                </Alert>
            )}
            {tableError && (
                <Alert variant="destructive" className="mb-3">
                    {tableError}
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
                const searchReady = searched?.term === row.product_search && !syncing;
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
                                onChange={(e) => updateRows((rows) => changeNota(rows, i, e.target.value))}
                                onBlur={() => updateRows((rows) => rows, true)}
                            />
                            {fieldError(row, 'nota') && (
                                <p className="text-xs text-destructive">{fieldError(row, 'nota')}</p>
                            )}
                            <Button
                                type="button"
                                variant="link"
                                size="sm"
                                className="h-auto px-0 text-destructive"
                                onClick={() => updateRows((rows) => removeRow({ ...stateRef.current, rows }, i), true)}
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
                                    {row.customer_uuid !== null ? (
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-sm">{row.customer_label}</span>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    setRow(
                                                        i,
                                                        {
                                                            customer_uuid: null,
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
                                                    <div className="mt-1 divide-y rounded-md border">
                                                        {customerResults[row.key].map((customer) => (
                                                            <button
                                                                key={customer.uuid}
                                                                type="button"
                                                                className="block w-full px-2 py-1 text-left text-sm hover:bg-accent"
                                                                onClick={() => pickCustomer(i, customer)}
                                                            >
                                                                {customerDisplayName(customer)}
                                                                {customer.phone && (
                                                                    <span className="text-muted-foreground">
                                                                        {' '}
                                                                        ({customer.phone})
                                                                    </span>
                                                                )}
                                                            </button>
                                                        ))}
                                                    </div>
                                                )}
                                        </>
                                    )}
                                    <div className="mt-1 grid grid-cols-2 gap-1">
                                        <NativeSelect
                                            aria-label={`Jenis penjualan baris ${n}`}
                                            className={cn('h-8 text-sm', invalid('sale_type'))}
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
                                            className={cn('h-8 text-sm', invalid('payment_status'))}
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
                            {row.product_uuid !== null ? (
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-sm font-semibold">
                                        {row.name}{' '}
                                        <span className="font-normal text-muted-foreground">({row.unit})</span>
                                    </span>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            setRow(i, {
                                                product_uuid: null,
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
                                    {fieldError(row, 'product_search') && (
                                        <p className="text-xs text-destructive">{fieldError(row, 'product_search')}</p>
                                    )}
                                    {row.product_search.trim() !== '' && searchReady && searched.items.length > 0 && (
                                        <ProductResults
                                            results={searched.items}
                                            onPick={(product) => void pickProduct(i, product)}
                                        />
                                    )}
                                </>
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
                    onClick={() => updateRows((rows) => addNota({ ...stateRef.current, rows }))}
                >
                    + Nota baru
                </Button>
            </div>
            {state.rows.length >= MAX_ROWS && (
                <p className="text-sm text-muted-foreground">Maksimal {MAX_ROWS} baris sekali simpan.</p>
            )}

            {/* Menempel di atas menu bawah HP (tugas 63). Di tablet dan laptop berbentuk kartu.
                Selama keyboard HP terbuka (tugas 67) diringkas menjadi satu baris tanpa "Simpan draf". */}
            <div className="sticky bottom-[var(--bottom-nav-h,0px)] z-10 -mx-3 border-t bg-background p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:mx-0 md:rounded-xl md:border md:shadow-sm max-md:keyboard:flex max-md:keyboard:items-center max-md:keyboard:gap-3 max-md:keyboard:py-2">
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
                        onClick={() => void storeDraft()}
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
