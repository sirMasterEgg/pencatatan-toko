<?php

namespace App\Http\Controllers;

use App\Enums\TransactionStatus;
use App\Models\BulkTransactionDraft;
use App\Models\Customer;
use App\Models\Product;
use App\Models\Transaction;
use App\Services\FormCatalogService;
use App\Services\TransactionService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Input transaksi terlewat dan drafnya, disimpan langsung ke server (tugas 81 dan 84).
 */
class BulkTransactionController extends Controller
{
    /** Paling banyak baris di tabel. Sama dengan MAX_ROWS di resources/js/lib/bulk-form.ts. */
    public const MAX_ROWS = 100;

    /**
     * Halaman input transaksi terlewat. result: hasil store() jika ada nota yang belum tersimpan.
     */
    public function create(FormCatalogService $catalog): Response
    {
        return Inertia::render('transactions/bulk', [
            // Dengan riwayat harga: harga acuan mengikuti tanggal nota.
            'catalog' => $catalog->build(withHistory: true),
            'draft' => self::draft(),
            'result' => session('bulk_result'),
        ]);
    }

    /**
     * Setiap nota disimpan sendiri-sendiri (aturan bisnis 18): nota yang salah tidak membatalkan nota lain.
     * uuid setiap nota berasal dari browser, jadi kiriman ulang tidak membuat nota ganda.
     * complete true: tidak ada nota yang tertahan di browser, jadi draf boleh dihapus jika semuanya tersimpan.
     */
    public function store(Request $request, TransactionService $service): RedirectResponse
    {
        $input = $request->validate([
            'complete' => ['required', 'boolean'],
            'notas' => ['required', 'array', 'min:1', 'max:'.self::MAX_ROWS],
            'notas.*' => ['array'],
            'notas.*.uuid' => ['required', 'uuid', 'distinct'],
            'notas.*.items' => ['required', 'array', 'min:1'],
            'notas.*.items.*' => ['array'],
        ]);

        $saved = [];
        $failed = [];

        foreach (array_keys($input['notas']) as $index) {
            $nota = $request->input("notas.{$index}");

            try {
                $transaction = Transaction::query()->where('uuid', $nota['uuid'])->first()
                    ?? $service->create([
                        'uuid' => $nota['uuid'],
                        'transacted_at' => $nota['transacted_at'] ?? now()->format('Y-m-d H:i:s'),
                        'sale_type' => $nota['sale_type'] ?? null,
                        'payment_status' => $nota['payment_status'] ?? null,
                        'customer' => $nota['customer'] ?? null,
                        'items' => $nota['items'],
                    ], TransactionStatus::Confirmed, 'bulk', $request->user());

                $saved[] = ['uuid' => $nota['uuid'], 'id' => $transaction->id, 'number' => $transaction->number];
            } catch (ValidationException $e) {
                $failed[$nota['uuid']] = array_map(fn (array $messages) => $messages[0], $e->errors());
            }
        }

        if ($failed === [] && $request->boolean('complete')) {
            BulkTransactionDraft::discard();

            return redirect()->route('transactions.index')->with('success', count($saved).' transaksi terlewat berhasil disimpan.');
        }

        return redirect()->route('transactions.bulk')->with('bulk_result', ['saved' => $saved, 'failed' => $failed]);
    }

    /**
     * "Simpan draf": mengganti draf lama (hanya ada satu draf, tugas 39).
     */
    public function storeDraft(Request $request): RedirectResponse
    {
        $input = $request->validate([
            'default_payment_status' => ['required', Rule::in(['paid', 'unpaid'])],
            'rows' => ['required', 'array', 'min:1', 'max:'.self::MAX_ROWS],
            'rows.*' => ['array'],
        ]);

        BulkTransactionDraft::replaceWith(
            array_values(array_map(BulkTransactionDraft::cleanRow(...), $input['rows'])),
            $input['default_payment_status'],
        );

        return redirect()->route('transactions.bulk');
    }

    /**
     * Draf untuk form. Barang yang sudah tidak bisa dipilih dan pelanggan yang sudah dihapus dikosongkan.
     *
     * @return array{saved_at: string, state: array{defaultPaymentStatus: string, rows: list<array<string, mixed>>}}|null
     */
    private static function draft(): ?array
    {
        $draft = BulkTransactionDraft::current();
        $saved = $draft?->getAttribute('rows');

        if ($draft === null || ! is_array($saved) || $saved === []) {
            return null;
        }

        $rows = array_map(BulkTransactionDraft::cleanRow(...), $saved);
        $products = Product::selectable()->whereIn('id', array_filter(array_column($rows, 'product_id')))->pluck('id')->all();
        $customers = Customer::query()->whereIn('id', array_filter(array_column($rows, 'customer_id')))->pluck('id')->all();

        foreach ($rows as $i => $row) {
            if ($row['product_id'] !== null && ! in_array($row['product_id'], $products, true)) {
                $rows[$i] = [...$row, 'product_search' => $row['name'], 'product_id' => null, 'name' => '', 'unit' => '', 'unit_price' => '', 'reference_price' => null];
            }

            if ($row['customer_id'] !== null && ! in_array($row['customer_id'], $customers, true)) {
                $rows[$i] = [...$rows[$i], 'customer_id' => null, 'customer_label' => ''];
            }
        }

        return [
            'saved_at' => $draft->getAttribute('updated_at')->format('d/m/Y H:i'),
            'state' => ['defaultPaymentStatus' => $draft->default_payment_status, 'rows' => array_values($rows)],
        ];
    }

    /**
     * "Buang draf".
     */
    public function destroyDraft(): RedirectResponse
    {
        BulkTransactionDraft::discard();

        return redirect()->route('transactions.bulk');
    }
}
