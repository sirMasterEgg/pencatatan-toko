<?php

namespace App\Livewire;

use App\Enums\PaymentStatus;
use App\Enums\SaleType;
use App\Enums\TransactionStatus;
use App\Models\BulkTransactionDraft;
use App\Models\Customer;
use App\Models\Product;
use App\Services\CustomerPriceService;
use App\Services\ProductSearchService;
use App\Services\ProductService;
use App\Services\TransactionService;
use App\Support\Format;
use App\Support\Parse;
use App\Support\Phone;
use Carbon\Carbon;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Livewire\Component;

/**
 * Input transaksi terlewat: banyak baris barang, dikelompokkan per nomor nota, disimpan sekali tekan.
 *
 * Baris pertama dari setiap nomor nota adalah "baris kepala": tanggal, pelanggan, jenis penjualan, dan
 * status bayar nota diambil dari baris itu. Baris lain dengan nomor nota yang sama ikut nota tersebut.
 */
class BulkTransactionForm extends Component
{
    public const MAX_ROWS = 100;

    public string $defaultPaymentStatus = 'paid';

    public array $rows = [];

    /**
     * Transaksi yang sudah tersimpan pada simpan terakhir, ditampilkan saat masih ada nota yang gagal.
     *
     * @var list<array{id: int, number: string}>
     */
    public array $saved = [];

    /**
     * Waktu draf terakhir disimpan atau dimuat ("d/m/Y H:i"), atau null jika tidak ada draf (tugas 39).
     */
    public ?string $draftSavedAt = null;

    /**
     * Kolom baris yang disimpan di draf. Hasil cari dan key tidak disimpan.
     */
    private const DRAFT_FIELDS = [
        'nota', 'date', 'customer_id', 'customer_label', 'customer_search', 'sale_type', 'payment_status',
        'product_search', 'product_id', 'name', 'unit', 'quantity', 'unit_price', 'reference_price',
    ];

    public function mount(): void
    {
        $draft = BulkTransactionDraft::current();

        if ($draft === null) {
            $this->startFresh();

            return;
        }

        $this->loadDraft($draft);
    }

    /**
     * Tabel kosong: satu baris nota 1 bertanggal kemarin.
     */
    private function startFresh(): void
    {
        $this->rows = [$this->newRow(['nota' => '1', 'date' => now()->subDay()->format('Y-m-d')])];
    }

    /**
     * Muat isian dari draf. Barang yang sudah tidak bisa dipilih dan pelanggan yang sudah dihapus
     * dikosongkan, agar dipilih ulang.
     */
    private function loadDraft(BulkTransactionDraft $draft): void
    {
        $this->defaultPaymentStatus = in_array($draft->default_payment_status, [PaymentStatus::Paid->value, PaymentStatus::Unpaid->value], true)
            ? $draft->default_payment_status
            : PaymentStatus::Paid->value;

        $productIds = Product::selectable()->whereIn('id', array_filter(array_column($draft->rows, 'product_id')))->pluck('id')->all();
        $customerIds = Customer::query()->whereIn('id', array_filter(array_column($draft->rows, 'customer_id')))->pluck('id')->all();

        $this->rows = array_map(function (array $stored) use ($productIds, $customerIds) {
            $row = $this->newRow(array_intersect_key($stored, array_flip(self::DRAFT_FIELDS)));

            if ($row['product_id'] !== null && ! in_array($row['product_id'], $productIds, true)) {
                $row = array_merge($row, ['product_search' => $row['name'], 'product_id' => null, 'name' => '', 'unit' => '', 'unit_price' => '', 'reference_price' => null]);
            }

            if ($row['customer_id'] !== null && ! in_array($row['customer_id'], $customerIds, true)) {
                $row = array_merge($row, ['customer_id' => null, 'customer_label' => '']);
            }

            return $row;
        }, $draft->rows);

        if ($this->rows === []) {
            $this->startFresh();
        }

        $this->ensureTrailingRow();
        $this->draftSavedAt = $draft->updated_at->format('d/m/Y H:i');
    }

    /**
     * Isian yang disimpan di draf: semua baris kecuali baris kosong yang hanya ikut nota lain.
     */
    private function draftRows(): array
    {
        $rows = [];

        foreach ($this->rows as $i => $row) {
            if (! self::isBlankRow($row) || $this->isHeader($i)) {
                $rows[] = array_intersect_key($row, array_flip(self::DRAFT_FIELDS));
            }
        }

        return $rows;
    }

    public function saveDraft(): void
    {
        $this->resetErrorBag();

        if ($this->filledRowCount() === 0) {
            $this->addError('rows', 'Belum ada barang untuk disimpan sebagai draf.');

            return;
        }

        $draft = BulkTransactionDraft::replaceWith($this->draftRows(), $this->defaultPaymentStatus);
        $this->draftSavedAt = $draft->updated_at->format('d/m/Y H:i');
    }

    public function discardDraft(): void
    {
        BulkTransactionDraft::discard();
        $this->resetErrorBag();
        $this->saved = [];
        $this->draftSavedAt = null;
        $this->defaultPaymentStatus = PaymentStatus::Paid->value;
        $this->startFresh();
    }

    private function newRow(array $values = []): array
    {
        return array_merge([
            'key' => (string) Str::uuid(),
            'nota' => '1',
            'date' => '',
            'customer_id' => null,
            'customer_label' => '',
            'customer_search' => '',
            'customer_results' => [],
            'sale_type' => SaleType::Retail->value,
            'payment_status' => $this->defaultPaymentStatus,
            'product_search' => '',
            'product_results' => [],
            'product_id' => null,
            'name' => '',
            'unit' => '',
            'quantity' => '1',
            'unit_price' => '',
            'reference_price' => null,
        ], $values);
    }

    /**
     * Data kepala nota (tanggal, pelanggan, jenis penjualan, status bayar) dari satu baris.
     */
    private function headerValues(array $row): array
    {
        return [
            'date' => $row['date'],
            'customer_id' => $row['customer_id'],
            'customer_label' => $row['customer_label'],
            'sale_type' => $row['sale_type'],
            'payment_status' => $row['payment_status'],
        ];
    }

    /**
     * "1", " 01 " menjadi "1". Isian yang bukan angka bulat lebih dari 0 menjadi null.
     */
    private static function notaKey(mixed $value): ?string
    {
        $text = trim((string) $value);

        return ctype_digit($text) && (int) $text > 0 ? (string) (int) $text : null;
    }

    /**
     * [nomor nota => index baris kepala]. Baris dengan nomor nota tidak sah menjadi kepala bagi dirinya sendiri.
     */
    private function headerIndexes(): array
    {
        $headers = [];

        foreach ($this->rows as $i => $row) {
            $key = self::notaKey($row['nota']) ?? 'baris-'.$row['key'];
            $headers[$key] ??= $i;
        }

        return $headers;
    }

    private function headerIndexFor(int $index): int
    {
        $key = self::notaKey($this->rows[$index]['nota']) ?? 'baris-'.$this->rows[$index]['key'];

        return $this->headerIndexes()[$key];
    }

    private function isHeader(int $index): bool
    {
        return $this->headerIndexFor($index) === $index;
    }

    /**
     * Baris yang barangnya belum dipilih dan belum diketik.
     */
    private static function isBlankRow(array $row): bool
    {
        return $row['product_id'] === null && trim((string) $row['product_search']) === '';
    }

    /**
     * Pastikan baris terakhir adalah baris kosong yang ikut nota baris sebelumnya (tugas 38).
     * Tidak menambah baris jika sudah MAX_ROWS.
     */
    private function ensureTrailingRow(): void
    {
        if (! self::isBlankRow($this->rows[array_key_last($this->rows)])) {
            $this->addRow();
        }
    }

    /**
     * Tidak punya tombol lagi sejak tugas 38 (baris baru muncul sendiri). Tetap ada untuk tes lama.
     */
    public function addRow(): void
    {
        if (count($this->rows) >= self::MAX_ROWS) {
            return;
        }

        $last = $this->rows[array_key_last($this->rows)];
        $header = $this->rows[$this->headerIndexFor(array_key_last($this->rows))];

        $this->rows[] = $this->newRow(array_merge($this->headerValues($header), ['nota' => $last['nota']]));
        $this->refreshPrices();
    }

    public function addNota(): void
    {
        if (count($this->rows) >= self::MAX_ROWS) {
            return;
        }

        // Baris kosong di paling bawah yang hanya ikut nota sebelumnya diganti oleh baris nota baru.
        $lastIndex = array_key_last($this->rows);
        if (count($this->rows) > 1 && self::isBlankRow($this->rows[$lastIndex]) && ! $this->isHeader($lastIndex)) {
            unset($this->rows[$lastIndex]);
            $this->rows = array_values($this->rows);
        }

        $numbers = array_filter(array_map(fn (array $row) => self::notaKey($row['nota']), $this->rows));
        $next = $numbers === [] ? 1 : max(array_map('intval', $numbers)) + 1;
        $header = $this->rows[$this->headerIndexFor(array_key_last($this->rows))];

        $this->rows[] = $this->newRow(['nota' => (string) $next, 'date' => $header['date']]);
    }

    public function removeRow(int $index): void
    {
        if (! isset($this->rows[$index])) {
            return;
        }

        $this->handOverHeader($index);
        unset($this->rows[$index]);
        $this->rows = array_values($this->rows);

        if ($this->rows === []) {
            $this->startFresh();
        }

        $this->ensureTrailingRow();
        $this->refreshPrices();
    }

    /**
     * Jika baris ini kepala nota, data kepalanya diberikan ke baris berikutnya dengan nomor nota yang sama.
     */
    private function handOverHeader(int $index): void
    {
        if (! $this->isHeader($index)) {
            return;
        }

        $key = self::notaKey($this->rows[$index]['nota']);

        foreach ($this->rows as $i => $row) {
            if ($i > $index && $key !== null && self::notaKey($row['nota']) === $key) {
                $this->rows[$i] = array_merge($row, $this->headerValues($this->rows[$index]));

                return;
            }
        }
    }

    /**
     * Bawaan status bayar ikut mengubah nota yang masih memakai bawaan lama.
     */
    public function updatingDefaultPaymentStatus($value): void
    {
        foreach ($this->rows as $i => $row) {
            if ($row['payment_status'] === $this->defaultPaymentStatus) {
                $this->rows[$i]['payment_status'] = $value;
            }
        }
    }

    public function updating($property, $value): void
    {
        if (preg_match('/^rows\.(\d+)\.nota$/', $property, $m) && isset($this->rows[(int) $m[1]])) {
            $this->handOverHeader((int) $m[1]);
        }
    }

    public function updated($property, $value): void
    {
        if (! preg_match('/^rows\.(\d+)\.(\w+)$/', $property, $m) || ! isset($this->rows[(int) $m[1]])) {
            return;
        }

        $index = (int) $m[1];
        $term = trim((string) $value);

        if ($m[2] === 'product_search' && $term !== '') {
            // Mengetik barang memunculkan baris kosong baru di bawah (tugas 38).
            $this->ensureTrailingRow();
        }

        match ($m[2]) {
            'product_search' => $this->rows[$index]['product_results'] = $term === '' ? [] : $this->searchProducts($term),
            'customer_search' => $this->rows[$index]['customer_results'] = $term === '' ? [] : $this->searchCustomers($term),
            'date', 'nota' => $this->refreshPrices(),
            default => null,
        };
    }

    /**
     * Sama seperti form transaksi: maksimal 20 barang menurut ProductSearchService,
     * dikelompokkan per satuan lalu urut nama.
     */
    private function searchProducts(string $term): array
    {
        $unitOrder = array_flip(config('shop.units'));
        $ids = array_slice(app(ProductSearchService::class)->matchingIds(Product::selectable(), $term), 0, 20);

        return Product::query()
            ->with('currentPrice')
            ->whereIn('id', $ids)
            ->get()
            ->sortBy([
                fn (Product $a, Product $b) => ($unitOrder[$a->unit] ?? PHP_INT_MAX) <=> ($unitOrder[$b->unit] ?? PHP_INT_MAX),
                fn (Product $a, Product $b) => strcmp($a->name, $b->name),
            ])
            ->values()
            ->map(fn (Product $p) => [
                'id' => $p->id,
                'name' => $p->name,
                'unit' => $p->unit,
                'price' => $p->currentPrice?->sell_price,
            ])
            ->all();
    }

    private function searchCustomers(string $term): array
    {
        $normalized = Phone::normalize($term);

        return Customer::query()
            ->where(function ($query) use ($term, $normalized) {
                $query->where('name', 'like', '%'.$term.'%');
                if ($normalized !== null) {
                    $query->orWhere('phone', 'like', '%'.$normalized.'%');
                }
            })
            ->orderBy('name')
            ->limit(8)
            ->get()
            ->map(fn (Customer $c) => ['id' => $c->id, 'label' => $c->displayName(), 'phone' => $c->phone])
            ->all();
    }

    public function selectProduct(int $index, int $productId): void
    {
        $product = Product::selectable()->find($productId);

        if (! $product || ! isset($this->rows[$index])) {
            return;
        }

        $this->rows[$index] = array_merge($this->rows[$index], [
            'product_id' => $product->id,
            'name' => $product->name,
            'unit' => $product->unit,
            'unit_price' => '',
            'reference_price' => null,
            'product_search' => '',
            'product_results' => [],
        ]);

        $this->ensureTrailingRow();
        $this->refreshPrices();
    }

    public function clearProduct(int $index): void
    {
        if (! isset($this->rows[$index])) {
            return;
        }

        $this->rows[$index] = array_merge($this->rows[$index], [
            'product_id' => null,
            'name' => '',
            'unit' => '',
            'unit_price' => '',
            'reference_price' => null,
        ]);
    }

    public function selectCustomer(int $index, int $customerId): void
    {
        $customer = Customer::find($customerId);

        if (! $customer || ! isset($this->rows[$index])) {
            return;
        }

        $this->rows[$index] = array_merge($this->rows[$index], [
            'customer_id' => $customer->id,
            'customer_label' => $customer->displayName(),
            'customer_search' => '',
            'customer_results' => [],
            'sale_type' => $customer->sale_type->value,
        ]);

        $this->refreshPrices();
    }

    public function clearCustomer(int $index): void
    {
        if (! isset($this->rows[$index])) {
            return;
        }

        $this->rows[$index] = array_merge($this->rows[$index], [
            'customer_id' => null,
            'customer_label' => '',
            'customer_search' => '',
            'customer_results' => [],
            'sale_type' => SaleType::Retail->value,
        ]);

        $this->refreshPrices();
    }

    /**
     * Tanggal "Y-m-d" menjadi waktu transaksi: hari ini memakai jam sekarang, tanggal lain jam 12:00.
     * Null jika tanggal kosong atau tidak sah.
     */
    private static function transactedAtFor(string $date): ?Carbon
    {
        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) !== 1) {
            return null;
        }

        try {
            $day = Carbon::createFromFormat('!Y-m-d', $date);
        } catch (\Throwable) {
            return null;
        }

        if ($day->format('Y-m-d') !== $date) {
            return null;
        }

        return $day->isToday() ? now() : $day->setTime(12, 0);
    }

    /**
     * Harga acuan barang untuk satu baris: harga pelanggan pada tanggal nota, atau harga umum pada tanggal nota.
     */
    private function referencePrice(int $productId, array $header): ?int
    {
        $at = self::transactedAtFor($header['date']) ?? now();

        if ($header['customer_id'] !== null) {
            $customerPrice = app(CustomerPriceService::class)->priceAt($header['customer_id'], $productId, $at);

            if ($customerPrice !== null) {
                return $customerPrice;
            }
        }

        return app(ProductService::class)->priceAt($productId, $at);
    }

    /**
     * Baris yang harganya kosong atau belum diubah mengikuti harga acuan terbaru.
     * Dipanggil setiap kali barang, tanggal, pelanggan, atau nomor nota berubah.
     */
    private function refreshPrices(): void
    {
        foreach ($this->rows as $i => $row) {
            if ($row['product_id'] === null) {
                continue;
            }

            $reference = $this->referencePrice($row['product_id'], $this->rows[$this->headerIndexFor($i)]);

            if (trim((string) $row['unit_price']) === '' || Parse::rupiah($row['unit_price']) === $row['reference_price']) {
                $this->rows[$i]['unit_price'] = Format::thousands($reference);
            }

            $this->rows[$i]['reference_price'] = $reference;
        }
    }

    public function rowSubtotal(array $row): int
    {
        $quantity = Parse::quantity($row['quantity'] ?? null);
        $unitPrice = Parse::rupiah($row['unit_price'] ?? null);

        if (! is_numeric($quantity) || ! is_int($unitPrice)) {
            return 0;
        }

        return TransactionService::calculateSubtotal($quantity, $unitPrice);
    }

    public function total(): int
    {
        return array_sum(array_map(fn (array $row) => $this->rowSubtotal($row), $this->rows));
    }

    /**
     * Jumlah nota yang punya minimal satu barang. Baris kosong di bawah tidak dihitung.
     */
    public function notaCount(): int
    {
        $keys = [];

        foreach ($this->rows as $row) {
            if (! self::isBlankRow($row)) {
                $keys[self::notaKey($row['nota']) ?? 'baris-'.$row['key']] = true;
            }
        }

        return count($keys);
    }

    /**
     * Jumlah baris yang sudah berisi barang (tugas 38).
     */
    public function filledRowCount(): int
    {
        return count(array_filter($this->rows, fn (array $row) => ! self::isBlankRow($row)));
    }

    public function save(TransactionService $service)
    {
        $this->resetErrorBag();
        $this->saved = [];

        $this->rows = array_values(array_filter($this->rows, fn (array $row) => ! self::isBlankRow($row)));

        if ($this->rows === []) {
            $this->startFresh();
            $this->addError('rows', 'Isi minimal satu barang.');

            return;
        }

        $groups = [];
        foreach ($this->rows as $i => $row) {
            $key = self::notaKey($row['nota']) ?? 'baris-'.$row['key'];
            $groups[$key][] = $i;
        }

        $errors = [];
        $failedKeys = [];

        foreach ($groups as $indexes) {
            $groupErrors = $this->saveNota($service, $indexes);

            if ($groupErrors !== []) {
                $errors += $groupErrors;
                foreach ($indexes as $i) {
                    $failedKeys[] = $this->rows[$i]['key'];
                }
            }
        }

        if ($failedKeys === []) {
            BulkTransactionDraft::discard();
            session()->flash('success', count($this->saved).' transaksi terlewat berhasil disimpan.');

            return $this->redirect(route('transactions.index'));
        }

        $this->rows = array_values(array_filter($this->rows, fn (array $row) => in_array($row['key'], $failedKeys, true)));

        foreach ($this->rows as $i => $row) {
            foreach ($errors[$row['key']] ?? [] as $field => $message) {
                $this->addError("rows.$i.$field", $message);
            }
        }

        $this->ensureTrailingRow();

        // Draf diperbarui berisi nota yang belum tersimpan saja, agar nota yang sudah tersimpan tidak tersimpan dua kali.
        if ($this->draftSavedAt !== null && $this->saved !== []) {
            $this->draftSavedAt = BulkTransactionDraft::replaceWith($this->draftRows(), $this->defaultPaymentStatus)->updated_at->format('d/m/Y H:i');
        }

        $this->addError('rows', 'Nota yang ditandai merah belum tersimpan. Perbaiki lalu tekan "Simpan semua" lagi.');
    }

    /**
     * Simpan satu nota lewat TransactionService. Mengembalikan galat [key baris => [kolom => pesan]],
     * atau array kosong jika berhasil.
     */
    private function saveNota(TransactionService $service, array $indexes): array
    {
        $header = $this->rows[$indexes[0]];
        $headerKey = $header['key'];
        $errors = [];

        if (self::notaKey($header['nota']) === null) {
            $errors[$headerKey]['nota'] = 'Nomor nota harus angka 1 atau lebih.';
        }

        $transactedAt = self::transactedAtFor($header['date']);
        if ($transactedAt === null) {
            $errors[$headerKey]['date'] = 'Isi tanggal transaksi.';
        }

        foreach ($indexes as $i) {
            if ($this->rows[$i]['product_id'] === null) {
                $errors[$this->rows[$i]['key']]['product_search'] = 'Pilih barang dari daftar.';
            }
        }

        if ($errors !== []) {
            return $errors;
        }

        $data = [
            'transacted_at' => $transactedAt->format('Y-m-d H:i:s'),
            'sale_type' => $header['sale_type'],
            'payment_status' => $header['payment_status'],
            'paid_amount' => null,
            'note' => null,
            'customer' => $header['customer_id'] !== null ? ['id' => $header['customer_id']] : null,
            'items' => array_map(fn (int $i) => [
                'product_id' => $this->rows[$i]['product_id'],
                'quantity' => $this->rows[$i]['quantity'],
                'unit_price' => Parse::rupiah($this->rows[$i]['unit_price']),
                'discount' => 0,
            ], $indexes),
        ];

        try {
            $transaction = $service->create($data, TransactionStatus::Confirmed, 'bulk');
        } catch (ValidationException $e) {
            foreach ($e->errors() as $field => $messages) {
                [$rowKey, $column] = $this->errorTarget($field, $indexes);
                $errors[$rowKey][$column] ??= $messages[0];
            }

            return $errors;
        }

        $this->saved[] = ['id' => $transaction->id, 'number' => $transaction->number];

        return [];
    }

    /**
     * Galat dari TransactionService ("items.0.quantity", "transacted_at", ...) menjadi [key baris, kolom].
     */
    private function errorTarget(string $field, array $indexes): array
    {
        $headerKey = $this->rows[$indexes[0]]['key'];

        if (preg_match('/^items\.(\d+)\.(\w+)/', $field, $m) && isset($indexes[(int) $m[1]])) {
            $column = match ($m[2]) {
                'quantity' => 'quantity',
                'product_id' => 'product_search',
                default => 'unit_price',
            };

            return [$this->rows[$indexes[(int) $m[1]]]['key'], $column];
        }

        return match (true) {
            $field === 'transacted_at' => [$headerKey, 'date'],
            str_starts_with($field, 'customer') => [$headerKey, 'customer_search'],
            $field === 'payment_status' => [$headerKey, 'payment_status'],
            $field === 'sale_type' => [$headerKey, 'sale_type'],
            default => [$headerKey, 'nota'],
        };
    }

    public function render()
    {
        return view('livewire.bulk-transaction-form', [
            'headers' => array_flip($this->headerIndexes()),
            'decimalUnits' => config('shop.decimal_units'),
            'paymentStatuses' => [PaymentStatus::Paid, PaymentStatus::Unpaid],
            'saleTypes' => SaleType::cases(),
        ]);
    }
}
