<?php

namespace App\Http\Controllers;

use App\Enums\PaymentStatus;
use App\Enums\TransactionStatus;
use App\Models\BulkTransactionDraft;
use App\Models\Customer;
use App\Models\Product;
use App\Models\Transaction;
use App\Services\CustomerPriceService;
use App\Services\FormCatalogService;
use App\Services\TransactionService;
use App\Support\Parse;
use App\Support\Props;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class TransactionController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Transaction::query()->with('customer');

        $q = trim((string) $request->query('q', ''));
        if ($q !== '') {
            $query->where(function ($query) use ($q) {
                $query->where('number', 'like', '%'.$q.'%')
                    ->orWhereHas('customer', fn ($c) => $c->where('name', 'like', '%'.$q.'%'));
            });
        }

        if ($from = $this->parseDate($request->query('from'))) {
            $query->where('transacted_at', '>=', $from->startOfDay());
        }

        if ($to = $this->parseDate($request->query('to'))) {
            $query->where('transacted_at', '<=', $to->endOfDay());
        }

        // Transaksi di arsip hanya tampil jika memilih status "Arsip" (tugas 35).
        if ($request->query('status') === 'archived') {
            $query->whereNotNull('archived_at');
        } else {
            $query->notArchived();

            if ($status = TransactionStatus::tryFrom((string) $request->query('status', ''))) {
                $query->where('status', $status);
            }
        }

        if ($paymentStatus = PaymentStatus::tryFrom((string) $request->query('payment_status', ''))) {
            $query->where('payment_status', $paymentStatus);
        }

        $statuses = collect(TransactionStatus::cases())
            ->map(fn (TransactionStatus $status) => ['value' => $status->value, 'label' => $status->label()])
            ->push(['value' => 'archived', 'label' => 'Arsip']);

        return Inertia::render('transactions/index', [
            'transactions' => Props::paginated(
                $query->orderByDesc('transacted_at')->orderByDesc('id')->paginate(20)->withQueryString(),
                fn (Transaction $transaction) => Props::transactionRow($transaction),
            ),
            'filters' => [
                'q' => $q,
                'from' => (string) $request->query('from', ''),
                'to' => (string) $request->query('to', ''),
                'status' => (string) $request->query('status', ''),
                'payment_status' => (string) $request->query('payment_status', ''),
            ],
            'statuses' => $statuses->all(),
            'paymentStatuses' => Props::paymentStatuses(),
        ]);
    }

    public function create(FormCatalogService $catalog): Response
    {
        return Inertia::render('transactions/create', [
            'catalog' => $catalog->build(),
            // Diisi setelah "Simpan & transaksi baru" (tugas 20): tautan ke transaksi yang baru disimpan.
            'savedTransaction' => session('saved_transaction'),
        ]);
    }

    /**
     * Simpan transaksi atau draf baru (tugas 81). uuid dibuat browser saat form dibuka: jika internet putus setelah server
     * menyimpan, kiriman ulang membuka transaksi yang sudah ada, bukan membuat yang kedua.
     */
    public function store(Request $request, TransactionService $service): RedirectResponse
    {
        $input = $request->validate([
            'uuid' => ['required', 'uuid'],
            ...self::formRules(),
        ]);

        $existing = Transaction::query()->where('uuid', $input['uuid'])->first();

        if ($existing) {
            return redirect()->route('transactions.show', $existing)
                ->with('success', "Transaksi {$existing->number} sudah tersimpan dari kiriman sebelumnya. Periksa isinya.");
        }

        $status = TransactionStatus::from($input['status']);
        $transaction = $service->create(['uuid' => $input['uuid'], ...self::formData($request)], $status);

        return self::afterSave($request, $transaction, $status === TransactionStatus::Draft
            ? "Draf {$transaction->number} berhasil disimpan."
            : "Transaksi {$transaction->number} berhasil disimpan.");
    }

    /**
     * Simpan ubahan transaksi atau draf (tugas 81). version: nomor versi saat form dibuka.
     */
    public function update(Request $request, Transaction $transaction, TransactionService $service): RedirectResponse
    {
        $input = $request->validate([
            'version' => ['required', 'integer'],
            ...self::formRules(),
        ]);

        $status = TransactionStatus::from($input['status']);
        $wasConfirmed = $transaction->getAttribute('status') === TransactionStatus::Confirmed;
        $transaction = $service->update($transaction, self::formData($request), $status, (int) $input['version']);

        return self::afterSave($request, $transaction, match (true) {
            $status === TransactionStatus::Draft => "Draf {$transaction->number} berhasil disimpan.",
            $wasConfirmed => "Transaksi {$transaction->number} berhasil diperbarui.",
            default => "Transaksi {$transaction->number} berhasil disimpan.",
        });
    }

    /**
     * Bentuk kiriman form. Isinya (jumlah, harga, pelanggan, barang) divalidasi TransactionService.
     *
     * @return array<string, array<int, mixed>>
     */
    private static function formRules(): array
    {
        return [
            'status' => ['required', Rule::in([TransactionStatus::Draft->value, TransactionStatus::Confirmed->value])],
            'start_new' => ['boolean'],
            'items' => ['required', 'array', 'min:1'],
            'items.*' => ['array'],
        ];
    }

    /**
     * Isian untuk TransactionService. transacted_at kosong berarti tanggal berjalan (aturan bisnis 17): dipakai waktu server.
     *
     * @return array<string, mixed>
     */
    private static function formData(Request $request): array
    {
        return [
            ...$request->only(['sale_type', 'payment_status', 'paid_amount', 'note', 'customer', 'items']),
            'transacted_at' => $request->input('transacted_at') ?? now()->format('Y-m-d H:i:s'),
        ];
    }

    /**
     * Setelah simpan: ke detail transaksi, atau ke form kosong untuk "Simpan & transaksi baru" (tugas 20).
     */
    private static function afterSave(Request $request, Transaction $transaction, string $message): RedirectResponse
    {
        if ($request->boolean('start_new')) {
            return redirect()->route('transactions.create')
                ->with('success', $message)
                ->with('saved_transaction', ['id' => $transaction->id, 'number' => $transaction->number]);
        }

        return redirect()->route('transactions.show', $transaction)->with('success', $message);
    }

    public function bulk(): Response
    {
        // Input transaksi terlewat React; draf disimpan di perangkat (tugas 56).
        return Inertia::render('transactions/bulk', ['legacyDraft' => self::legacyBulkDraft()]);
    }

    /**
     * Draf lama dari server (tabel bulk_transaction_drafts, tugas 39) dalam bentuk draf perangkat.
     * Perangkat memakainya sekali jika belum punya draf sendiri (tugas 56).
     */
    private static function legacyBulkDraft(): ?array
    {
        $draft = BulkTransactionDraft::current();

        if ($draft === null) {
            return null;
        }

        $products = Product::query()->whereIn('id', array_filter(array_column($draft->rows, 'product_id')))->pluck('uuid', 'id');
        $customers = Customer::query()->whereIn('id', array_filter(array_column($draft->rows, 'customer_id')))->pluck('uuid', 'id');

        return [
            'saved_at' => $draft->updated_at->toIso8601String(),
            'state' => [
                'defaultPaymentStatus' => $draft->default_payment_status === 'unpaid' ? 'unpaid' : 'paid',
                'rows' => array_map(fn (array $row) => [
                    'key' => (string) Str::uuid(),
                    'nota' => (string) ($row['nota'] ?? '1'),
                    'date' => (string) ($row['date'] ?? ''),
                    'customer_uuid' => $customers[$row['customer_id'] ?? 0] ?? null,
                    'customer_label' => isset($customers[$row['customer_id'] ?? 0]) ? (string) ($row['customer_label'] ?? '') : '',
                    'customer_search' => (string) ($row['customer_search'] ?? ''),
                    'sale_type' => ($row['sale_type'] ?? 'retail') === 'wholesale' ? 'wholesale' : 'retail',
                    'payment_status' => ($row['payment_status'] ?? 'paid') === 'unpaid' ? 'unpaid' : 'paid',
                    'product_search' => (string) ($row['product_search'] ?? ''),
                    'product_uuid' => $products[$row['product_id'] ?? 0] ?? null,
                    'name' => (string) ($row['name'] ?? ''),
                    'unit' => (string) ($row['unit'] ?? ''),
                    'quantity' => (string) ($row['quantity'] ?? '1'),
                    'unit_price' => (string) ($row['unit_price'] ?? ''),
                    'reference_price' => $row['reference_price'] ?? null,
                ], $draft->rows),
            ],
        ];
    }

    public function show(Transaction $transaction): Response
    {
        $transaction->load('items.product', 'customer');

        return Inertia::render('transactions/show', [
            'transaction' => Props::transactionDetail($transaction),
            'paymentStatuses' => Props::paymentStatuses(),
        ]);
    }

    public function edit(Transaction $transaction, FormCatalogService $catalog, CustomerPriceService $customerPrices): Response|RedirectResponse
    {
        if (! $transaction->isEditable()) {
            return redirect()->route('transactions.show', $transaction)
                ->with('error', 'Transaksi ini tidak bisa diubah karena sudah dibayar atau dibatalkan.');
        }

        return Inertia::render('transactions/edit', [
            'transaction' => Props::transactionForm(
                $transaction->load('items.product.currentPrice', 'customer'),
                $transaction->customer_id === null ? [] : $customerPrices->activeForCustomer($transaction->customer_id),
            ),
            'catalog' => $catalog->build(),
        ]);
    }

    public function destroy(Transaction $transaction, TransactionService $service): RedirectResponse
    {
        $service->deleteDraft($transaction);

        return redirect()->route('transactions.index')->with('success', 'Draf '.$transaction->number.' berhasil dihapus.');
    }

    public function cancel(Request $request, Transaction $transaction, TransactionService $service): RedirectResponse
    {
        $request->validate(['reason' => ['nullable', 'string', 'max:255']]);

        $service->cancel($transaction, $request->input('reason'));

        return redirect()->route('transactions.show', $transaction)->with('success', 'Transaksi dibatalkan.');
    }

    public function archive(Transaction $transaction, TransactionService $service): RedirectResponse
    {
        $service->archive($transaction);

        return redirect()->route('transactions.index')->with('success', 'Transaksi '.$transaction->number.' dipindah ke arsip.');
    }

    public function unarchive(Transaction $transaction, TransactionService $service): RedirectResponse
    {
        $service->unarchive($transaction);

        return redirect()->route('transactions.show', $transaction)->with('success', 'Transaksi dikeluarkan dari arsip.');
    }

    public function updatePaymentStatus(Request $request, Transaction $transaction, TransactionService $service): RedirectResponse
    {
        $request->merge(['paid_amount' => Parse::rupiah($request->input('paid_amount'))]);

        $data = $request->validate([
            'payment_status' => ['required', Rule::enum(PaymentStatus::class)],
            'paid_amount' => ['nullable', 'integer', 'min:0'],
        ], [], ['paid_amount' => 'nominal dibayar']);

        $service->updatePaymentStatus($transaction, PaymentStatus::from($data['payment_status']), $data['paid_amount'] ?? null);

        return redirect()->route('transactions.show', $transaction)->with('success', 'Status bayar diperbarui.');
    }

    private function parseDate(mixed $value): ?Carbon
    {
        if (! is_string($value) || ! preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) {
            return null;
        }

        try {
            return Carbon::parse($value);
        } catch (\Throwable) {
            return null;
        }
    }
}
