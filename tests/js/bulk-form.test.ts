import { describe, expect, it } from 'vite-plus/test';
import {
    addNota,
    changeDefaultPaymentStatus,
    changeNota,
    draftRows,
    ensureTrailingRow,
    errorTarget,
    filledRowCount,
    freshState,
    headerIndexFor,
    isHeader,
    MAX_ROWS,
    newRow,
    notaCount,
    notaGroups,
    notaPayload,
    removeRow,
    total,
    transactedAtFor,
    validateNota,
    type BulkRow,
    type BulkState,
} from '@/lib/bulk-form';
import { applyResult, checkNotas, referencePrice, refreshPrices } from '@/lib/bulk-save';
import type { FormCatalog } from '@/types';

// Tugas 56: input transaksi terlewat. Sejak tugas 84 disimpan langsung ke server (lihat BulkTransactionStoreTest).

const NOW = new Date('2026-12-05T09:30:00');
const filled = (values: Partial<BulkRow>): BulkRow =>
    newRow({ product_id: 1, name: 'GULA PASIR', unit: 'kg', unit_price: '18.000', ...values });
const state = (rows: BulkRow[], defaultPaymentStatus: 'paid' | 'unpaid' = 'paid'): BulkState => ({
    defaultPaymentStatus,
    rows,
});

describe('tabel nota', () => {
    it('tabel baru: satu baris nota 1 bertanggal kemarin', () => {
        const fresh = freshState(NOW);
        expect(fresh.rows).toHaveLength(1);
        expect(fresh.rows[0]).toMatchObject({ nota: '1', date: '2026-12-04', payment_status: 'paid' });
    });

    it('baris kosong baru ikut nota terakhir dan menyalin data kepala', () => {
        const header = filled({
            nota: '1',
            date: '2026-12-01',
            customer_id: 7,
            customer_label: 'BU SARI',
            sale_type: 'wholesale',
            payment_status: 'unpaid',
        });
        const rows = ensureTrailingRow(state([header]));
        expect(rows).toHaveLength(2);
        expect(rows[1]).toMatchObject({
            nota: '1',
            date: '2026-12-01',
            customer_id: 7,
            sale_type: 'wholesale',
            payment_status: 'unpaid',
            product_id: null,
        });
        expect(isHeader(rows, 1)).toBe(false);
        expect(ensureTrailingRow(state(rows))).toHaveLength(2);
    });

    it('nota baru menggantikan baris kosong pengikut dan nomornya berlanjut', () => {
        const rows = ensureTrailingRow(state([filled({ nota: '1', date: '2026-12-01' })]));
        const next = addNota(state(rows));
        expect(next).toHaveLength(2);
        expect(next[1]).toMatchObject({ nota: '2', date: '2026-12-01', customer_id: null });
        expect(isHeader(next, 1)).toBe(true);
    });

    it('baris tidak pernah lebih dari batas', () => {
        const many = Array.from({ length: MAX_ROWS }, () => filled({}));
        expect(addNota(state(many))).toHaveLength(MAX_ROWS);
        expect(ensureTrailingRow(state(many))).toHaveLength(MAX_ROWS);
    });

    it('menghapus baris kepala mewariskan data kepala ke baris berikutnya; tabel tidak pernah kosong', () => {
        const rows = [
            filled({ key: 'a', nota: '1', date: '2026-12-01', customer_id: 7 }),
            filled({ key: 'b', nota: '1', date: '' }),
        ];
        const left = removeRow(state(rows), 0, NOW);
        expect(left[0]).toMatchObject({ key: 'b', date: '2026-12-01', customer_id: 7 });

        expect(removeRow(state([filled({})]), 0, NOW)).toHaveLength(1);
    });

    it('mengganti nomor nota kepala mewariskan datanya lebih dulu', () => {
        const rows = [filled({ key: 'a', nota: '1', date: '2026-12-01' }), filled({ key: 'b', nota: '1', date: '' })];
        const changed = changeNota(rows, 0, '2');
        expect(changed[1].date).toBe('2026-12-01');
        expect(headerIndexFor(changed, 1)).toBe(1);
    });

    it('status bayar bawaan mengubah nota yang belum diubah sendiri', () => {
        const rows = [
            filled({ key: 'a', payment_status: 'paid' }),
            filled({ key: 'b', nota: '2', payment_status: 'unpaid' }),
        ];
        const next = changeDefaultPaymentStatus(state(rows, 'paid'), 'unpaid');
        expect(next.defaultPaymentStatus).toBe('unpaid');
        expect(next.rows.map((r) => r.payment_status)).toEqual(['unpaid', 'unpaid']);
    });

    it('hitungan nota, baris, total, dan kelompok nota', () => {
        const rows = [
            filled({ nota: '1', quantity: '2' }),
            filled({ nota: '1', unit_price: '2.500' }),
            filled({ nota: '2' }),
            newRow({ nota: '2' }),
        ];
        expect(notaCount(rows)).toBe(2);
        expect(filledRowCount(rows)).toBe(3);
        expect(total(rows)).toBe(56500);
        expect(notaGroups(rows).map((group) => group.length)).toEqual([2, 1]);
        expect(draftRows(rows)).toHaveLength(3);
    });
});

describe('validasi dan kiriman', () => {
    it('hari ini memakai jam sekarang, tanggal lain jam 12:00', () => {
        expect(transactedAtFor('2026-12-05', NOW)).toBe(NOW);
        expect(transactedAtFor('2026-12-03', NOW)?.getHours()).toBe(12);
        expect(transactedAtFor('2026-02-30', NOW)).toBeNull();
        expect(transactedAtFor('', NOW)).toBeNull();
    });

    it('nota salah: nomor, tanggal, barang, harga, dan masa depan', () => {
        const header = filled({ key: 'h', nota: 'x', date: '' });
        const noProduct = newRow({ key: 'p', product_search: 'tidak dipilih' });
        const noPrice = filled({ key: 'q', unit_price: '' });
        expect(validateNota([header, noProduct, noPrice], ['kg'], NOW)).toEqual({
            h: { nota: 'Nomor nota harus angka 1 atau lebih.', date: 'Isi tanggal transaksi.' },
            p: { product_search: 'Pilih barang dari daftar.' },
            q: { unit_price: 'Kolom harga satuan wajib diisi.' },
        });
        expect(validateNota([filled({ key: 'f', date: '2026-12-06' })], ['kg'], NOW)).toEqual({
            f: { date: 'Tanggal transaksi tidak boleh di masa depan.' },
        });
        expect(
            validateNota([filled({ key: 'k', date: '2026-12-04', unit: 'pcs', quantity: '1,5' })], ['kg'], NOW),
        ).toEqual({
            k: { quantity: 'Jumlah untuk satuan pcs harus bilangan bulat.' },
        });
    });

    it('kiriman memakai data kepala nota; uuid-nya key baris kepala', () => {
        const rows = [
            filled({
                key: 'kepala',
                date: '2026-12-03',
                customer_id: 7,
                payment_status: 'unpaid',
                sale_type: 'wholesale',
                quantity: '1,5',
            }),
            filled({ key: 'kedua' }),
        ];
        expect(notaPayload(rows, NOW)).toEqual({
            uuid: 'kepala',
            transacted_at: '2026-12-03T12:00',
            sale_type: 'wholesale',
            payment_status: 'unpaid',
            customer: { id: 7 },
            items: [
                { product_id: 1, quantity: '1.5', unit_price: 18000, discount: 0 },
                { product_id: 1, quantity: '1', unit_price: 18000, discount: 0 },
            ],
        });
        // Nota hari ini: waktunya dari server. Pembeli umum: tanpa pelanggan.
        expect(notaPayload([filled({ date: '2026-12-05' })], NOW)).toMatchObject({
            transacted_at: null,
            customer: null,
        });
    });

    it('galat dari server diarahkan ke baris dan kolomnya', () => {
        const rows = [filled({ key: 'a' }), filled({ key: 'b' })];
        expect(errorTarget('items.1.quantity', rows)).toEqual(['b', 'quantity']);
        expect(errorTarget('items.0.product_id', rows)).toEqual(['a', 'product_search']);
        expect(errorTarget('items.0.discount', rows)).toEqual(['a', 'unit_price']);
        expect(errorTarget('transacted_at', rows)).toEqual(['a', 'date']);
        expect(errorTarget('customer.id', rows)).toEqual(['a', 'customer_search']);
        expect(errorTarget('lain', rows)).toEqual(['a', 'nota']);
    });
});

describe('harga acuan', () => {
    // Harga gula: 15.000 sejak 30 hari lalu, 18.000 sejak 2 hari lalu (sama dengan BulkTransactionTest).
    const catalog: FormCatalog = {
        products: [
            {
                id: 1,
                name: 'GULA PASIR',
                unit: 'kg',
                prices: [
                    { sell_price: 18000, effective_from: '2026-12-03T09:30:00' },
                    { sell_price: 15000, effective_from: '2026-11-05T09:30:00' },
                ],
            },
        ],
        customers: [],
        customer_prices: [{ customer_id: 7, product_id: 1, sell_price: 14000, effective_from: '2026-11-20T00:00:00' }],
    };

    it('harga pada tanggal nota, harga pelanggan lebih dulu', () => {
        expect(referencePrice(catalog, 1, newRow({ date: '2026-12-01' }), NOW)).toBe(15000);
        expect(referencePrice(catalog, 1, newRow({ date: '2026-12-04' }), NOW)).toBe(18000);
        expect(referencePrice(catalog, 1, newRow({ date: '2026-10-01' }), NOW)).toBe(15000);
        expect(referencePrice(catalog, 1, newRow({ date: '' }), NOW)).toBe(18000);

        expect(referencePrice(catalog, 1, newRow({ date: '2026-12-01', customer_id: 7 }), NOW)).toBe(14000);
        expect(referencePrice(catalog, 1, newRow({ date: '2026-11-10', customer_id: 7 }), NOW)).toBe(15000);
    });

    it('nota hari ini memakai harga terbaru walaupun jam HP lebih lambat dari server', () => {
        const slow = new Date('2026-12-03T09:00:00');
        expect(referencePrice(catalog, 1, newRow({ date: '2026-12-03' }), slow)).toBe(18000);
    });

    it('harga ketikan tidak berubah saat tanggal berubah; harga bawaan mengikuti', () => {
        const auto = filled({ key: 'a', date: '2026-12-01', unit_price: '', reference_price: null });
        const [filledAuto] = refreshPrices(catalog, [auto], NOW);
        expect(filledAuto).toMatchObject({ unit_price: '15.000', reference_price: 15000 });

        const [moved] = refreshPrices(catalog, [{ ...filledAuto, date: '2026-12-04' }], NOW);
        expect(moved.unit_price).toBe('18.000');

        const [typed] = refreshPrices(catalog, [{ ...filledAuto, unit_price: '16.000', date: '2026-12-04' }], NOW);
        expect(typed).toMatchObject({ unit_price: '16.000', reference_price: 18000 });
    });
});

describe('simpan semua', () => {
    const good = filled({ key: 'g', nota: '1', date: '2026-12-04' });
    const bad = newRow({ key: 'b', nota: '2', date: '2026-12-04', product_search: 'tidak dipilih' });

    it('nota yang salah tidak dikirim', () => {
        const { notas, errors } = checkNotas([good, bad, newRow()], ['kg'], NOW);
        expect(notas.map((nota) => nota.uuid)).toEqual(['g']);
        expect(errors).toEqual({ b: { product_search: 'Pilih barang dari daftar.' } });
    });

    it('setelah server menjawab: nota tersimpan hilang, nota salah dan galatnya tetap', () => {
        const refused = filled({ key: 's', nota: '3', date: '2026-12-04' });
        const follower = filled({ key: 's2', nota: '3' });
        const left = applyResult(
            [good, bad, refused, follower, newRow()],
            {
                saved: [{ uuid: 'g', id: 11, number: 'TRX-20261204-001' }],
                failed: { s: { 'items.1.product_id': 'Barang ini sudah tidak aktif.' } },
            },
            { b: { product_search: 'Pilih barang dari daftar.' } },
        );

        expect(left.rows.map((row) => row.key)).toEqual(['b', 's', 's2']);
        expect(left.errors).toEqual({
            b: { product_search: 'Pilih barang dari daftar.' },
            s2: { product_search: 'Barang ini sudah tidak aktif.' },
        });
    });
});
