import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { LocalDatabase } from '@/lib/db';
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
    notaOperationData,
    removeRow,
    total,
    transactedAtFor,
    validateNota,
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
} from '@/lib/bulk-save';

// Tugas 56: input transaksi terlewat. Menggantikan tes Livewire BulkTransactionForm
// (BulkTransactionTest, BulkTransactionDraftTest, dan bagian bulk AutoRowTest).

const NOW = new Date('2026-12-05T09:30:00');
const filled = (values: Partial<BulkRow>): BulkRow =>
    newRow({ product_uuid: 'gula', name: 'GULA PASIR', unit: 'kg', unit_price: '18.000', ...values });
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
            customer_uuid: 'c1',
            customer_label: 'BU SARI',
            sale_type: 'wholesale',
            payment_status: 'unpaid',
        });
        const rows = ensureTrailingRow(state([header]));
        expect(rows).toHaveLength(2);
        expect(rows[1]).toMatchObject({
            nota: '1',
            date: '2026-12-01',
            customer_uuid: 'c1',
            sale_type: 'wholesale',
            payment_status: 'unpaid',
            product_uuid: null,
        });
        expect(isHeader(rows, 1)).toBe(false);
        expect(ensureTrailingRow(state(rows))).toHaveLength(2);
    });

    it('nota baru menggantikan baris kosong pengikut dan nomornya berlanjut', () => {
        const rows = ensureTrailingRow(state([filled({ nota: '1', date: '2026-12-01' })]));
        const next = addNota(state(rows));
        expect(next).toHaveLength(2);
        expect(next[1]).toMatchObject({ nota: '2', date: '2026-12-01', customer_uuid: null });
        expect(isHeader(next, 1)).toBe(true);
    });

    it('baris tidak pernah lebih dari batas', () => {
        const many = Array.from({ length: MAX_ROWS }, () => filled({}));
        expect(addNota(state(many))).toHaveLength(MAX_ROWS);
        expect(ensureTrailingRow(state(many))).toHaveLength(MAX_ROWS);
    });

    it('menghapus baris kepala mewariskan data kepala ke baris berikutnya; tabel tidak pernah kosong', () => {
        const rows = [
            filled({ key: 'a', nota: '1', date: '2026-12-01', customer_uuid: 'c1' }),
            filled({ key: 'b', nota: '1', date: '' }),
        ];
        const left = removeRow(state(rows), 0, NOW);
        expect(left[0]).toMatchObject({ key: 'b', date: '2026-12-01', customer_uuid: 'c1' });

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

describe('validasi dan isian operasi', () => {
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

    it('isian operasi memakai data kepala nota', () => {
        const rows = [
            filled({
                date: '2026-12-03',
                customer_uuid: 'c1',
                payment_status: 'unpaid',
                sale_type: 'wholesale',
                quantity: '1,5',
            }),
        ];
        expect(notaOperationData(rows, NOW)).toEqual({
            transacted_at: new Date('2026-12-03T12:00:00').toISOString(),
            sale_type: 'wholesale',
            payment_status: 'unpaid',
            paid_amount: null,
            note: null,
            customer: { uuid: 'c1' },
            items: [{ product_uuid: 'gula', quantity: '1.5', unit_price: 18000, discount: 0 }],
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

describe('database lokal', () => {
    let db: LocalDatabase;
    let counter = 0;

    beforeEach(async () => {
        db = new LocalDatabase(`tes-bulk-${++counter}`);
        await db.open();
        // Harga gula: 15.000 sejak 30 hari lalu, 18.000 sejak 2 hari lalu (sama dengan BulkTransactionTest).
        await db.productPrices.bulkPut([
            {
                key: 's:1',
                id: 1,
                product_uuid: 'gula',
                sell_price: 15000,
                cost_price: null,
                effective_from: '2026-11-05T09:30:00',
                note: null,
            },
            {
                key: 's:2',
                id: 2,
                product_uuid: 'gula',
                sell_price: 18000,
                cost_price: null,
                effective_from: '2026-12-03T09:30:00',
                note: null,
            },
        ]);
    });

    it('harga acuan pada tanggal nota, harga pelanggan lebih dulu', async () => {
        expect(await referencePrice(db, 'gula', newRow({ date: '2026-12-01' }), NOW)).toBe(15000);
        expect(await referencePrice(db, 'gula', newRow({ date: '2026-12-04' }), NOW)).toBe(18000);
        expect(await referencePrice(db, 'gula', newRow({ date: '2026-10-01' }), NOW)).toBe(15000);

        await db.customerPrices.put({
            key: 's:9',
            id: 9,
            customer_uuid: 'c1',
            product_uuid: 'gula',
            sell_price: 14000,
            effective_from: '2026-11-20T00:00:00',
            note: null,
        });
        expect(await referencePrice(db, 'gula', newRow({ date: '2026-12-01', customer_uuid: 'c1' }), NOW)).toBe(14000);
        expect(await referencePrice(db, 'gula', newRow({ date: '2026-11-10', customer_uuid: 'c1' }), NOW)).toBe(15000);
    });

    it('harga ketikan tidak berubah saat tanggal berubah; harga bawaan mengikuti', async () => {
        const auto = filled({ key: 'a', date: '2026-12-01', unit_price: '', reference_price: null });
        const [filledAuto] = await refreshPrices(db, [auto], NOW);
        expect(filledAuto).toMatchObject({ unit_price: '15.000', reference_price: 15000 });

        const [moved] = await refreshPrices(db, [{ ...filledAuto, date: '2026-12-04' }], NOW);
        expect(moved.unit_price).toBe('18.000');

        const [typed] = await refreshPrices(db, [{ ...filledAuto, unit_price: '16.000', date: '2026-12-04' }], NOW);
        expect(typed.unit_price).toBe('16.000');

        // Pengguna mengetik harga selama harga dihitung: ketikannya tidak ditimpa.
        expect(mergePrices([{ ...filledAuto, unit_price: '9.000' }], [moved])[0].unit_price).toBe('9.000');
    });

    it('draf disimpan, dimuat, dan dibuang di perangkat', async () => {
        const draftState = state([filled({ quantity: '3' })], 'unpaid');
        await saveDraft(db, draftState, NOW);
        expect(await loadDraft(db)).toEqual({ saved_at: NOW.toISOString(), state: draftState });

        await discardDraft(db);
        expect(await loadDraft(db)).toBeNull();
    });

    it('simpan semua: nota benar dikirim, nota salah tetap; offline menunggu', async () => {
        const good = filled({ key: 'g', nota: '1', date: '2026-12-04' });
        const bad = newRow({ key: 'b', nota: '2', date: '2026-12-04', product_search: 'tidak dipilih' });

        const offline = await submitBulk(
            db,
            { syncNow: async () => undefined },
            state([good, bad, newRow()]),
            ['kg'],
            false,
            NOW,
        );
        expect(offline).toMatchObject({
            saved: [],
            queued: 1,
            failedKeys: ['b'],
            errors: { b: { product_search: 'Pilih barang dari daftar.' } },
        });
        const [op] = await db.outbox.toArray();
        expect(op.payload).toMatchObject({ input_source: 'bulk', status: 'confirmed' });
        expect(await db.transactions.count()).toBe(1);
    });

    it('simpan semua online: nomor dari server, nota yang ditolak server tetap di layar', async () => {
        const first = filled({ key: 'a', nota: '1', date: '2026-12-04' });
        const second = filled({ key: 'b', nota: '2', date: '2026-12-04', quantity: '2' });
        const engine = {
            syncNow: async () => {
                const ops = await db.outbox.orderBy('seq').toArray();
                await db.outbox.clear();
                await db.transactions.update(ops[0].entity_uuid, { id: 11, number: 'TRX-20261204-001' });
                await db.problems.add({
                    op_id: ops[1].id,
                    type: 'transaction.create',
                    status: 'rejected',
                    message: 'Jumlah salah.',
                    errors: { 'items.0.quantity': ['Jumlah salah.'] },
                    payload: ops[1].payload,
                    created_at: new Date().toISOString(),
                });
            },
        };

        const result = await submitBulk(db, engine, state([first, second]), ['kg'], true, new Date());

        expect(result.saved).toEqual([{ id: 11, number: 'TRX-20261204-001' }]);
        expect(result.failedKeys).toEqual(['b']);
        expect(result.errors).toEqual({ b: { quantity: 'Jumlah salah.' } });
        expect(await db.transactions.count()).toBe(1);
        expect(await db.problems.count()).toBe(0);
    });
});
