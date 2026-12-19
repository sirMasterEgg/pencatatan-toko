<?php

namespace App\Services;

use App\Enums\PaymentStatus;
use App\Enums\ProductStatus;
use App\Enums\SaleType;
use App\Enums\TransactionStatus;
use App\Models\Customer;
use App\Models\CustomerPrice;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\SyncAlias;
use App\Models\SyncDeletion;
use App\Models\SyncOperation;
use App\Models\Transaction;
use App\Models\TransactionItem;
use App\Support\Parse;
use App\Support\Phone;
use Carbon\Carbon;
use Carbon\CarbonInterface;
use Illuminate\Database\DeadlockException;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use InvalidArgumentException;
use Throwable;

/**
 * Sinkronisasi antara server dan database lokal di perangkat (tugas 51).
 *
 * pull(): data yang berubah sejak cursor terakhir perangkat.
 * push(): operasi yang dicatat perangkat (bisa saat offline), diproses berurutan.
 *
 * Semua data dirujuk dengan uuid, bukan id, karena data baru dari perangkat belum punya id.
 * Penulisan data tetap lewat service yang sudah ada (TransactionService, ProductService,
 * CustomerService, CustomerPriceService), jadi aturan bisnis tidak ditulis dua kali.
 */
class SyncService
{
    /** Transaksi yang dikirim saat sinkron pertama: 90 hari terakhir, ditambah semua yang belum lunas dan semua draf. */
    public const RECENT_DAYS = 90;

    /** Paling banyak operasi dalam satu kiriman /sync/push. */
    public const MAX_OPERATIONS = 100;

    public const OPERATION_TYPES = [
        'transaction.create',
        'transaction.update',
        'transaction.delete_draft',
        'product.create',
        'product.update',
        'product.add_price',
        'customer.create',
        'customer.update',
        'customer_price.set',
        'customer_price.stop',
    ];

    public function __construct(
        private TransactionService $transactions,
        private ProductService $products,
        private CustomerService $customers,
        private CustomerPriceService $customerPrices,
    ) {}

    // ----------------------------------------------------------------- pull

    /**
     * Semua data yang berubah sejak $since (null = sinkron pertama, kirim semua).
     * Cursor berikutnya adalah waktu server saat permintaan ini mulai. Baris yang berubah
     * pada detik yang sama bisa terkirim dua kali; perangkat menimpanya (upsert), jadi aman.
     */
    public function pull(?CarbonInterface $since): array
    {
        $cursor = now()->format('Y-m-d H:i:s');
        $changed = fn (Builder $query, string $column = 'updated_at') => $since === null ? $query : $query->where($column, '>=', $since);

        $transactions = Transaction::query()->with('items.product', 'customer');
        if ($since === null) {
            $transactions->notArchived()->where(function (Builder $query) {
                $query->where('transacted_at', '>=', now()->subDays(self::RECENT_DAYS)->startOfDay())
                    ->orWhere('status', TransactionStatus::Draft)
                    ->orWhere(fn (Builder $q) => $q
                        ->where('status', TransactionStatus::Confirmed)
                        ->whereIn('payment_status', [PaymentStatus::Unpaid, PaymentStatus::Partial]));
            });
        } else {
            $changed($transactions);
        }

        return [
            'cursor' => $cursor,
            'full' => $since === null,
            'products' => $changed(Product::query()->with('tags'))->orderBy('id')->get()
                ->map(fn (Product $product) => self::productRecord($product))->all(),
            'product_prices' => $changed(ProductPrice::query()->with('product:id,uuid'), 'created_at')->orderBy('id')->get()
                ->map(fn (ProductPrice $price) => self::productPriceRecord($price))->all(),
            'customers' => $changed(Customer::query())->orderBy('id')->get()
                ->map(fn (Customer $customer) => self::customerRecord($customer))->all(),
            'customer_prices' => $changed(CustomerPrice::query()->with('customer:id,uuid', 'product:id,uuid'), 'created_at')->orderBy('id')->get()
                ->map(fn (CustomerPrice $price) => self::customerPriceRecord($price))->all(),
            'transactions' => $transactions->orderBy('id')->get()
                ->map(fn (Transaction $transaction) => self::transactionRecord($transaction))->all(),
            // Pengaturan toko untuk form offline (tugas 54).
            'settings' => [
                'units' => config('shop.units'),
                'decimal_units' => config('shop.decimal_units'),
            ],
            'deleted' => $since === null ? [] : SyncDeletion::query()->where('deleted_at', '>=', $since)->orderBy('id')->get()
                ->map(fn (SyncDeletion $row) => ['entity' => $row->entity, 'uuid' => $row->uuid])->all(),
        ];
    }

    public static function productRecord(Product $product): array
    {
        return [
            'id' => $product->id,
            'uuid' => $product->uuid,
            'name' => $product->name,
            'unit' => $product->unit,
            'code' => $product->code,
            'status' => $product->status->value,
            'tags' => $product->tags->pluck('name')->all(),
            'version' => $product->version,
            'created_at' => $product->created_at?->toIso8601String(),
        ];
    }

    public static function productPriceRecord(ProductPrice $price): array
    {
        return [
            'id' => $price->id,
            'product_uuid' => $price->product->uuid,
            'sell_price' => $price->sell_price,
            'cost_price' => $price->cost_price,
            'effective_from' => $price->effective_from->toIso8601String(),
            'note' => $price->note,
        ];
    }

    public static function customerRecord(Customer $customer): array
    {
        return [
            'id' => $customer->id,
            'uuid' => $customer->uuid,
            'name' => $customer->name,
            'phone' => $customer->phone,
            'address' => $customer->address,
            'note' => $customer->note,
            'sale_type' => $customer->sale_type->value,
            'version' => $customer->version,
        ];
    }

    public static function customerPriceRecord(CustomerPrice $price): array
    {
        return [
            'id' => $price->id,
            'customer_uuid' => $price->customer->uuid,
            'product_uuid' => $price->product->uuid,
            'sell_price' => $price->sell_price,
            'effective_from' => $price->effective_from->toIso8601String(),
            'note' => $price->note,
        ];
    }

    public static function transactionRecord(Transaction $transaction): array
    {
        return [
            'id' => $transaction->id,
            'uuid' => $transaction->uuid,
            'number' => $transaction->number,
            'transacted_at' => $transaction->transacted_at->toIso8601String(),
            'customer_uuid' => $transaction->customer?->uuid,
            'sale_type' => $transaction->sale_type->value,
            'status' => $transaction->status->value,
            'payment_status' => $transaction->payment_status->value,
            'total' => $transaction->total,
            'paid_amount' => $transaction->paid_amount,
            'note' => $transaction->note,
            'input_source' => $transaction->input_source,
            'archived' => $transaction->isArchived(),
            'version' => $transaction->version,
            'items' => $transaction->items->map(fn (TransactionItem $item) => [
                'product_uuid' => $item->product->uuid,
                'quantity' => (float) $item->quantity,
                'unit' => $item->unit,
                'unit_price' => $item->unit_price,
                'list_price' => $item->list_price,
                'customer_price' => $item->customer_price,
                'discount' => $item->discount,
                'subtotal' => $item->subtotal,
            ])->values()->all(),
        ];
    }

    // ----------------------------------------------------------------- push

    /**
     * Proses operasi satu per satu, sesuai urutan. Setiap operasi berdiri sendiri:
     * yang gagal tidak membatalkan operasi lain.
     *
     * Jawaban per operasi:
     * - applied: berhasil. 'record' berisi data terbaru dari server.
     * - conflict: data di server sudah berubah sejak perangkat terakhir sinkron (version beda),
     *   atau transaksi sudah tidak bisa diubah. 'record' berisi data server saat ini.
     * - rejected: isian tidak lolos validasi. 'errors' berisi pesan galatnya. Galat tak terduga juga menjadi rejected
     *   (tugas 68), agar satu operasi tidak menahan operasi lain di antrean perangkat.
     * Operasi dengan id yang sudah pernah diproses tidak diproses lagi; jawaban lamanya dikembalikan.
     *
     * @param  array<int, array{id: string, type: string, payload: array}>  $operations
     */
    public function push(array $operations): array
    {
        $results = [];

        foreach ($operations as $operation) {
            $done = SyncOperation::where('op_id', $operation['id'])->first();

            if ($done) {
                $results[] = $done->response;

                continue;
            }

            // Perubahan data dan catatan operasinya disimpan bersama: tidak ada operasi yang tersimpan tanpa jawaban.
            $results[] = DB::transaction(function () use ($operation) {
                $result = ['id' => $operation['id'], ...$this->apply($operation['type'], $operation['payload'] ?? [])];

                SyncOperation::create([
                    'op_id' => $operation['id'],
                    'type' => $operation['type'],
                    'status' => $result['status'],
                    'response' => $result,
                ]);

                return $result;
            });
        }

        return $results;
    }

    private function apply(string $type, array $payload): array
    {
        try {
            return DB::transaction(fn () => match ($type) {
                'transaction.create' => $this->createTransaction($payload),
                'transaction.update' => $this->updateTransaction($payload),
                'transaction.delete_draft' => $this->deleteDraft($payload),
                'product.create' => $this->createProduct($payload),
                'product.update' => $this->updateProduct($payload),
                'product.add_price' => $this->addProductPrice($payload),
                'customer.create' => $this->createCustomer($payload),
                'customer.update' => $this->updateCustomer($payload),
                'customer_price.set' => $this->setCustomerPrice($payload),
                'customer_price.stop' => $this->stopCustomerPrice($payload),
                default => throw new InvalidArgumentException("Jenis operasi tidak dikenal: {$type}"),
            });
        } catch (ValidationException $e) {
            return ['status' => 'rejected', 'message' => collect($e->errors())->flatten()->first(), 'errors' => $e->errors()];
        } catch (InvalidArgumentException $e) {
            return ['status' => 'rejected', 'message' => $e->getMessage(), 'errors' => []];
        } catch (DeadlockException $e) {
            // Database sedang terkunci: gangguan sesaat, bukan salah isian. Perangkat mengirim ulang di sinkron berikutnya.
            throw $e;
        } catch (Throwable $e) {
            report($e);

            return ['status' => 'rejected', 'message' => 'Server gagal memproses perubahan ini. Periksa isiannya, lalu simpan lagi.', 'errors' => []];
        }
    }

    private static function applied(string $entity, array $record, array $aliases = []): array
    {
        return ['status' => 'applied', 'entity' => $entity, 'record' => $record, 'aliases' => $aliases];
    }

    private static function conflict(string $entity, array $record, string $message): array
    {
        return ['status' => 'conflict', 'entity' => $entity, 'record' => $record, 'message' => $message];
    }

    /**
     * uuid dari perangkat menjadi uuid di server: lewat sync_aliases jika data itu ternyata kembar.
     */
    private function resolveUuid(?string $uuid): ?string
    {
        if ($uuid === null || $uuid === '') {
            return null;
        }

        return SyncAlias::where('device_uuid', $uuid)->value('uuid') ?? $uuid;
    }

    private function findProduct(?string $uuid): ?Product
    {
        $uuid = $this->resolveUuid($uuid);

        return $uuid === null ? null : Product::where('uuid', $uuid)->first();
    }

    private function findCustomer(?string $uuid): ?Customer
    {
        $uuid = $this->resolveUuid($uuid);

        return $uuid === null ? null : Customer::where('uuid', $uuid)->first();
    }

    private function findTransaction(?string $uuid): ?Transaction
    {
        return $uuid === null ? null : Transaction::where('uuid', $uuid)->first();
    }

    private function alias(string $entity, string $deviceUuid, string $uuid): void
    {
        if ($deviceUuid !== $uuid) {
            SyncAlias::firstOrCreate(['device_uuid' => $deviceUuid], ['entity' => $entity, 'uuid' => $uuid]);
        }
    }

    private static function deviceTime(?string $value): Carbon
    {
        try {
            return $value ? Carbon::parse($value)->setTimezone(config('app.timezone')) : now();
        } catch (\Throwable) {
            throw ValidationException::withMessages(['effective_from' => 'Waktu dari perangkat tidak valid.']);
        }
    }

    /**
     * Waktu transaksi dari perangkat (tugas 55). Jam perangkat bisa sedikit lebih cepat dari jam server:
     * jika lebih maju paling banyak 10 menit, dipakai waktu server. Lebih dari itu tetap ditolak validasi.
     */
    private static function transactionTime(string $value): Carbon
    {
        $time = self::deviceTime($value);

        return $time->isFuture() && $time->lte(now()->addMinutes(10)) ? now() : $time;
    }

    private static function requireUuid(array $payload, string $key = 'uuid'): string
    {
        $uuid = $payload[$key] ?? null;

        if (! is_string($uuid) || ! preg_match('/^[0-9a-f-]{36}$/i', $uuid)) {
            throw ValidationException::withMessages([$key => 'uuid dari perangkat tidak valid.']);
        }

        return $uuid;
    }

    // ----------------------------------------------------------- transaksi

    /**
     * Isian transaksi dari perangkat diubah ke bentuk yang dipakai TransactionService::create/update.
     * Barang dan pelanggan dirujuk dengan uuid. Barang atau pelanggan baru membawa uuid dari perangkat.
     */
    private function transactionData(array $data, array &$aliases): array
    {
        $customer = $data['customer'] ?? null;

        if (is_array($customer) && ! empty($customer['uuid'])) {
            $existing = $this->findCustomer($customer['uuid']);

            if ($existing) {
                $customer = ['id' => $existing->id];
            } elseif (! empty($customer['name'])) {
                // Pelanggan baru dari perangkat. Jika nomor HP sudah dipakai, pelanggan lama yang dipakai.
                $phone = Phone::normalize($customer['phone'] ?? null);
                $samePhone = $phone === null ? null : Customer::where('phone', $phone)->first();

                if ($samePhone) {
                    $this->alias('customers', $customer['uuid'], $samePhone->uuid);
                    $aliases[$customer['uuid']] = $samePhone->uuid;
                    $customer = ['id' => $samePhone->id];
                }
            } else {
                throw ValidationException::withMessages(['customer' => 'Pelanggan tidak ditemukan.']);
            }
        } else {
            $customer = null;
        }

        $items = [];

        foreach ($data['items'] ?? [] as $index => $item) {
            $row = [
                'quantity' => $item['quantity'] ?? null,
                'unit_price' => $item['unit_price'] ?? null,
                'discount' => $item['discount'] ?? 0,
                'price_mode' => $item['price_mode'] ?? 'this_only',
            ];

            if (! empty($item['product_uuid'])) {
                $product = $this->findProduct($item['product_uuid']);

                if (! $product) {
                    throw ValidationException::withMessages(["items.{$index}.product_id" => 'Barang tidak ditemukan.']);
                }

                $row['product_id'] = $product->id;
            } elseif (! empty($item['new_product']['uuid'])) {
                $new = $item['new_product'];
                // Barang ini sudah dibuat operasi sebelumnya (tugas 69), atau barang dengan nama dan satuan yang sama
                // sudah dibuat perangkat lain.
                $same = $this->findProduct($new['uuid'])
                    ?? (isset($new['name'], $new['unit']) ? $this->products->findByNameAndUnit($new['name'], $new['unit']) : null);

                if ($same) {
                    if ($same->uuid !== $new['uuid']) {
                        $this->alias('products', $new['uuid'], $same->uuid);
                        $aliases[$new['uuid']] = $same->uuid;
                    }

                    $row['product_id'] = $same->id;
                } else {
                    $row['new_product'] = [
                        'uuid' => $new['uuid'],
                        'name' => $new['name'] ?? null,
                        'unit' => $new['unit'] ?? null,
                        'cost_price' => $new['cost_price'] ?? null,
                    ];
                }
            } else {
                throw ValidationException::withMessages(["items.{$index}.product_id" => 'Pilih barang.']);
            }

            $items[] = $row;
        }

        return [
            'transacted_at' => isset($data['transacted_at']) ? self::transactionTime($data['transacted_at'])->format('Y-m-d H:i:s') : null,
            'sale_type' => $data['sale_type'] ?? SaleType::Retail->value,
            'payment_status' => $data['payment_status'] ?? null,
            'paid_amount' => $data['paid_amount'] ?? null,
            'note' => $data['note'] ?? null,
            'customer' => $customer,
            'items' => $items,
        ];
    }

    private static function savableStatus(array $payload): TransactionStatus
    {
        return ($payload['status'] ?? 'confirmed') === 'draft' ? TransactionStatus::Draft : TransactionStatus::Confirmed;
    }

    private function createTransaction(array $payload): array
    {
        $uuid = self::requireUuid($payload);
        $aliases = [];
        $data = $this->transactionData($payload['data'] ?? [], $aliases);
        $data['uuid'] = $uuid;
        $inputSource = ($payload['input_source'] ?? 'form') === 'bulk' ? 'bulk' : 'form';

        $transaction = $this->transactions->create($data, self::savableStatus($payload), $inputSource);

        return self::applied('transactions', self::transactionRecord($transaction->fresh(['items.product', 'customer'])), $aliases);
    }

    private function updateTransaction(array $payload): array
    {
        $transaction = $this->findTransaction(self::requireUuid($payload));

        if (! $transaction) {
            throw ValidationException::withMessages(['uuid' => 'Transaksi tidak ditemukan di server.']);
        }

        $record = fn () => self::transactionRecord($transaction->fresh(['items.product', 'customer']));

        if ((int) ($payload['base_version'] ?? 0) !== $transaction->version) {
            return self::conflict('transactions', $record(), 'Transaksi ini sudah diubah dari perangkat lain.');
        }

        if (! $transaction->isEditable()) {
            return self::conflict('transactions', $record(), 'Transaksi ini tidak bisa diubah karena sudah dibayar atau dibatalkan.');
        }

        $aliases = [];
        $data = $this->transactionData($payload['data'] ?? [], $aliases);
        $this->transactions->update($transaction, $data, self::savableStatus($payload));

        return self::applied('transactions', $record(), $aliases);
    }

    private function deleteDraft(array $payload): array
    {
        $uuid = self::requireUuid($payload);
        $transaction = $this->findTransaction($uuid);

        if (! $transaction) {
            // Sudah dihapus (misalnya dari perangkat lain): anggap berhasil.
            return ['status' => 'applied', 'entity' => 'transactions', 'record' => null, 'deleted' => $uuid, 'aliases' => []];
        }

        if ((int) ($payload['base_version'] ?? 0) !== $transaction->version || $transaction->status !== TransactionStatus::Draft) {
            return self::conflict('transactions', self::transactionRecord($transaction->load('items.product', 'customer')), 'Draf ini sudah diubah dari perangkat lain.');
        }

        $this->transactions->deleteDraft($transaction);

        return ['status' => 'applied', 'entity' => 'transactions', 'record' => null, 'deleted' => $uuid, 'aliases' => []];
    }

    // --------------------------------------------------------------- barang

    private static function productRules(?Product $product = null): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'unit' => ['required', Rule::in(config('shop.units'))],
            'tags' => ['nullable', 'array', 'max:10'],
            'tags.*' => ['nullable', 'string', 'max:50'],
            'code' => ['nullable', 'string', 'max:255', Rule::unique('products', 'code')->ignore($product?->id)],
        ];
    }

    private const TAG_MESSAGES = [
        'tags.max' => 'Tag paling banyak 10.',
        'tags.*.max' => 'Nama tag paling banyak 50 huruf.',
    ];

    private function createProduct(array $payload): array
    {
        $uuid = self::requireUuid($payload);
        $payload['sell_price'] = Parse::rupiah($payload['sell_price'] ?? null);
        $payload['cost_price'] = Parse::rupiah($payload['cost_price'] ?? null);

        $data = Validator::make($payload, [
            ...self::productRules(),
            'sell_price' => ['required', 'integer', 'min:0', 'max:'.config('shop.max_price')],
            'cost_price' => ['nullable', 'integer', 'min:0', 'max:'.config('shop.max_price')],
        ], self::TAG_MESSAGES)->validate();

        $same = $this->products->findByNameAndUnit($data['name'], $data['unit']);

        if ($same) {
            // Barang ini sudah dibuat perangkat lain: pakai yang lama, harga dan tagnya tidak diubah.
            $this->alias('products', $uuid, $same->uuid);

            return self::applied('products', self::productRecord($same->load('tags')), [$uuid => $same->uuid]);
        }

        $product = $this->products->create(
            name: $data['name'],
            unit: $data['unit'],
            sellPrice: (int) $data['sell_price'],
            costPrice: isset($data['cost_price']) ? (int) $data['cost_price'] : null,
            status: ProductStatus::Active,
            tags: $data['tags'] ?? [],
            code: $data['code'] ?? null,
            uuid: $uuid,
            effectiveFrom: self::deviceTime($payload['effective_from'] ?? null),
        );

        return self::applied('products', self::productRecord($product->fresh('tags')));
    }

    private function updateProduct(array $payload): array
    {
        $product = $this->findProduct(self::requireUuid($payload));

        if (! $product) {
            throw ValidationException::withMessages(['uuid' => 'Barang tidak ditemukan di server.']);
        }

        if ((int) ($payload['base_version'] ?? 0) !== $product->version) {
            return self::conflict('products', self::productRecord($product->load('tags')), 'Barang ini sudah diubah dari perangkat lain.');
        }

        $data = Validator::make($payload, [
            ...self::productRules($product),
            'status' => ['nullable', Rule::in([ProductStatus::Active->value, ProductStatus::Inactive->value])],
        ], self::TAG_MESSAGES)->validate();

        // Aturan yang sama dengan ProductController::update.
        $unitChanged = $data['unit'] !== $product->unit;

        if ($unitChanged && $product->items()->exists()) {
            throw ValidationException::withMessages(['unit' => 'Satuan tidak bisa diubah karena barang sudah dipakai di transaksi.']);
        }

        $existing = $this->products->findByNameAndUnit($data['name'], $data['unit']);
        if ($existing && $existing->id !== $product->id) {
            throw ValidationException::withMessages(['name' => 'Barang dengan nama dan satuan ini sudah ada.']);
        }

        $product->fill([
            'name' => ProductService::normalizeName($data['name']),
            'unit' => $data['unit'],
            'code' => $data['code'] ?? null,
        ]);

        if ($product->status !== ProductStatus::NeedsReview && ! empty($data['status'])) {
            $product->status = ProductStatus::from($data['status']);
        }

        $product->save();
        $this->products->syncTags($product, $data['tags'] ?? []);

        return self::applied('products', self::productRecord($product->fresh('tags')));
    }

    private function addProductPrice(array $payload): array
    {
        $product = $this->findProduct(self::requireUuid($payload, 'product_uuid'));

        if (! $product) {
            throw ValidationException::withMessages(['product_uuid' => 'Barang tidak ditemukan di server.']);
        }

        $payload['sell_price'] = Parse::rupiah($payload['sell_price'] ?? null);
        $payload['cost_price'] = Parse::rupiah($payload['cost_price'] ?? null);

        $data = Validator::make($payload, [
            'sell_price' => ['required', 'integer', 'min:0', 'max:'.config('shop.max_price')],
            'cost_price' => ['nullable', 'integer', 'min:0', 'max:'.config('shop.max_price')],
            'note' => ['nullable', 'string', 'max:255'],
        ])->validate();

        // Harga berlaku sejak waktu dicatat di perangkat, walaupun sudah lewat saat sinkron.
        $price = $this->products->addPrice(
            $product,
            (int) $data['sell_price'],
            isset($data['cost_price']) ? (int) $data['cost_price'] : null,
            $data['note'] ?? null,
            null,
            self::deviceTime($payload['effective_from'] ?? null),
        );

        return self::applied('product_prices', self::productPriceRecord($price->load('product')));
    }

    // ------------------------------------------------------------ pelanggan

    private static function customerData(array $payload, ?Customer $customer = null): array
    {
        $payload['phone'] = Phone::normalize($payload['phone'] ?? null);

        $data = Validator::make($payload, [
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:20', Rule::unique('customers', 'phone')->ignore($customer?->id)],
            'address' => ['nullable', 'string', 'max:255'],
            'note' => ['nullable', 'string', 'max:255'],
            'sale_type' => ['nullable', Rule::enum(SaleType::class)],
        ], [
            'phone.unique' => 'Nomor HP ini sudah dipakai pelanggan lain.',
        ])->validate();

        return [
            'name' => CustomerService::normalizeText($data['name']),
            'phone' => $data['phone'] ?? null,
            'address' => CustomerService::normalizeText($data['address'] ?? null),
            'note' => $data['note'] ?? null,
            'sale_type' => $data['sale_type'] ?? SaleType::Retail->value,
        ];
    }

    private function createCustomer(array $payload): array
    {
        $uuid = self::requireUuid($payload);
        $phone = Phone::normalize($payload['phone'] ?? null);
        $samePhone = $phone === null ? null : Customer::where('phone', $phone)->first();

        if ($samePhone) {
            // Nomor HP sudah dipakai pelanggan lain (dibuat perangkat lain): pakai yang lama.
            $this->alias('customers', $uuid, $samePhone->uuid);

            return self::applied('customers', self::customerRecord($samePhone), [$uuid => $samePhone->uuid]);
        }

        $customer = Customer::create(['uuid' => $uuid, ...self::customerData($payload)]);

        return self::applied('customers', self::customerRecord($customer->fresh()));
    }

    private function updateCustomer(array $payload): array
    {
        $customer = $this->findCustomer(self::requireUuid($payload));

        if (! $customer) {
            throw ValidationException::withMessages(['uuid' => 'Pelanggan tidak ditemukan di server.']);
        }

        if ((int) ($payload['base_version'] ?? 0) !== $customer->version) {
            return self::conflict('customers', self::customerRecord($customer), 'Pelanggan ini sudah diubah dari perangkat lain.');
        }

        $customer->update(self::customerData($payload, $customer));

        return self::applied('customers', self::customerRecord($customer->fresh()));
    }

    private function customerAndProduct(array $payload): array
    {
        $customer = $this->findCustomer(self::requireUuid($payload, 'customer_uuid'));
        $product = $this->findProduct(self::requireUuid($payload, 'product_uuid'));

        if (! $customer) {
            throw ValidationException::withMessages(['customer_uuid' => 'Pelanggan tidak ditemukan di server.']);
        }

        if (! $product) {
            throw ValidationException::withMessages(['product_uuid' => 'Barang tidak ditemukan di server.']);
        }

        return [$customer, $product];
    }

    private function setCustomerPrice(array $payload): array
    {
        [$customer, $product] = $this->customerAndProduct($payload);
        $payload['sell_price'] = Parse::rupiah($payload['sell_price'] ?? null);

        $data = Validator::make($payload, [
            'sell_price' => ['required', 'integer', 'min:0', 'max:'.config('shop.max_price')],
            'note' => ['nullable', 'string', 'max:255'],
        ], [], ['sell_price' => 'harga pelanggan'])->validate();

        $price = $this->customerPrices->set(
            $customer->id,
            $product->id,
            (int) $data['sell_price'],
            $data['note'] ?? null,
            null,
            self::deviceTime($payload['effective_from'] ?? null),
        );

        return self::applied('customer_prices', self::customerPriceRecord($price->load('customer', 'product')));
    }

    private function stopCustomerPrice(array $payload): array
    {
        [$customer, $product] = $this->customerAndProduct($payload);
        $price = $this->customerPrices->stop($customer->id, $product->id, self::deviceTime($payload['effective_from'] ?? null));

        return self::applied('customer_prices', self::customerPriceRecord($price->load('customer', 'product')));
    }
}
