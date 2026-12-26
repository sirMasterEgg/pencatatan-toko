<?php

namespace App\Services;

use App\Enums\Channel;
use App\Enums\PaymentStatus;
use App\Enums\Permission;
use App\Enums\ProductStatus;
use App\Enums\SaleType;
use App\Enums\TransactionStatus;
use App\Models\Product;
use App\Models\Transaction;
use App\Models\TransactionItem;
use App\Models\Unit;
use App\Models\User;
use App\Support\Format;
use App\Support\Parse;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class TransactionService
{
    public function __construct(
        private ProductService $products,
        private CustomerService $customers,
        private CustomerPriceService $customerPrices,
    ) {}

    public static function calculateSubtotal(float|int|string $quantity, int $unitPrice, int $discount = 0): int
    {
        return (int) round((float) $quantity * $unitPrice) - $discount;
    }

    /**
     * $inputSource 'form' (form transaksi) atau 'bulk' (input transaksi terlewat, sejak tugas 30).
     * Untuk 'bulk', harga acuan item diambil pada tanggal transaksi dan riwayat harga tidak pernah bertambah.
     * $actor: pengguna yang mencatat. Hak aksesnya membatasi harga dan barang baru di nota. null: tanpa batasan.
     */
    public function create(array $data, TransactionStatus $status = TransactionStatus::Confirmed, string $inputSource = 'form', ?User $actor = null): Transaction
    {
        $this->assertSavableStatus($status);
        $data = $this->normalize($data);
        $this->validate($data);

        return DB::transaction(function () use ($data, $status, $inputSource, $actor) {
            $transactedAt = Carbon::parse($data['transacted_at']);

            $saleType = SaleType::from($data['sale_type'] ?? SaleType::Retail->value);

            $transaction = Transaction::create([
                'uuid' => $data['uuid'] ?? null,
                'number' => $this->generateNumber($transactedAt),
                'transacted_at' => $transactedAt,
                'customer_id' => $this->resolveCustomerId($data['customer'] ?? null, $saleType),
                'sale_type' => $saleType,
                'channel' => Channel::Store,
                'input_source' => $inputSource,
                'status' => $status,
                'payment_status' => $data['payment_status'],
                'total' => 0,
                'note' => $data['note'] ?? null,
                'created_by' => $actor?->id,
            ]);

            $total = $this->createItems($transaction, $data['items'], atTransactionTime: $inputSource === 'bulk', actor: $actor);
            $transaction->update([
                'total' => $total,
                'paid_amount' => $this->paidAmountFor($data['payment_status'], $total, $data['paid_amount'] ?? null),
            ]);

            return $transaction->load('items.product', 'customer');
        });
    }

    /**
     * $version: nomor versi transaksi saat form dibuka (tugas 81). Jika sudah berbeda, transaksi ini disimpan dari tempat lain
     * sesudahnya dan perubahan ini ditolak. null: tanpa pemeriksaan versi.
     */
    public function update(Transaction $transaction, array $data, TransactionStatus $status, ?int $version = null, ?User $actor = null): Transaction
    {
        if ($version !== null && $version !== (int) $transaction->getAttribute('version')) {
            throw ValidationException::withMessages(['status' => 'Transaksi ini sudah diubah di perangkat lain atau sudah tersimpan sebelumnya. Muat ulang halaman untuk melihat isi terbaru.']);
        }

        if (! $transaction->isEditable()) {
            throw ValidationException::withMessages(['status' => 'Transaksi ini tidak bisa diubah karena sudah dibayar atau dibatalkan.']);
        }

        $this->assertSavableStatus($status);

        if ($transaction->status === TransactionStatus::Confirmed && $status === TransactionStatus::Draft) {
            throw ValidationException::withMessages(['status' => 'Transaksi yang sudah dikonfirmasi tidak bisa dijadikan draf.']);
        }

        $data = $this->normalize($data);
        $this->validate($data);

        return DB::transaction(function () use ($transaction, $data, $status, $actor) {
            // Barang yang lahir dari transaksi ini tetap ditandai "Barang baru" (list_price null).
            $newProductIds = $transaction->items()->whereNull('list_price')->pluck('product_id')->all();

            // Harga dan diskon yang sudah ada di nota boleh dipertahankan oleh pengguna tanpa hak harga khusus.
            $keptPrices = [];
            foreach (TransactionItem::query()->where('transaction_id', $transaction->id)->get() as $item) {
                $keptPrices[] = self::priceKey($item->product_id, $item->unit_price, $item->discount);
            }

            $transaction->items()->delete();
            // Versi selalu naik, juga jika yang berubah hanya barangnya (tugas 81).
            $transaction->setAttribute('version', (int) $transaction->getAttribute('version') + 1);
            $saleType = isset($data['sale_type']) ? SaleType::from($data['sale_type']) : $transaction->sale_type;

            $transaction->update([
                'transacted_at' => Carbon::parse($data['transacted_at']),
                'customer_id' => $this->resolveCustomerId($data['customer'] ?? null, $saleType),
                'sale_type' => $saleType,
                'status' => $status,
                'payment_status' => $data['payment_status'],
                'note' => $data['note'] ?? null,
            ]);

            $total = $this->createItems($transaction, $data['items'], actor: $actor, keptPrices: $keptPrices);

            $transaction->items()->whereIn('product_id', $newProductIds)->update(['list_price' => null]);
            $transaction->update([
                'total' => $total,
                'paid_amount' => $this->paidAmountFor($data['payment_status'], $total, $data['paid_amount'] ?? null),
            ]);

            return $transaction->load('items.product', 'customer');
        });
    }

    public function deleteDraft(Transaction $transaction): void
    {
        if ($transaction->status !== TransactionStatus::Draft) {
            throw ValidationException::withMessages(['status' => 'Hanya draf yang bisa dihapus.']);
        }

        DB::transaction(function () use ($transaction) {
            $transaction->items()->delete();
            $transaction->delete();
        });
    }

    /**
     * Membuat semua item untuk transaksi dan mengembalikan totalnya.
     *
     * $atTransactionTime true (input transaksi terlewat): list_price dan customer_price disalin
     * dari harga yang berlaku pada tanggal transaksi, price_mode diabaikan, dan riwayat harga tidak bertambah.
     *
     * @param  list<string>  $keptPrices  priceKey() item yang sudah ada di nota ini
     */
    private function createItems(Transaction $transaction, array $items, bool $atTransactionTime = false, ?User $actor = null, array $keptPrices = []): int
    {
        $total = 0;

        foreach ($items as $index => $item) {
            $unitPrice = (int) $item['unit_price'];
            $discount = (int) ($item['discount'] ?? 0);
            $priceMode = $item['price_mode'] ?? 'this_only';
            $this->assertMayUsePriceMode($actor, $priceMode, $index);

            if (! empty($item['product_id']) && $atTransactionTime) {
                $product = Product::findOrFail($item['product_id']);
                $this->assertSelectable($product, $index);
                $listPrice = $this->products->priceAt($product->id, $transaction->transacted_at);
                $customerPrice = $transaction->customer_id === null
                    ? null
                    : $this->customerPrices->priceAt($transaction->customer_id, $product->id, $transaction->transacted_at);
            } elseif (! empty($item['product_id'])) {
                $product = Product::with('currentPrice')->findOrFail($item['product_id']);
                $this->assertSelectable($product, $index);
                $customerPrice = $this->customerPriceFor($transaction, $product);
                $listPrice = $this->applyExistingProduct($product, $unitPrice, $priceMode, $transaction, $customerPrice);
            } else {
                $new = $item['new_product'];

                if ($actor && ! $actor->hasPermission(Permission::CustomNotePrices)) {
                    throw ValidationException::withMessages(["items.{$index}.new_product.name" => 'Anda tidak punya akses untuk membuat barang baru.']);
                }

                $product = $this->products->findByNameAndUnit($new['name'], $new['unit']);

                if ($product) {
                    $product->load('currentPrice');
                    $customerPrice = $this->customerPriceFor($transaction, $product);
                    $listPrice = $this->applyExistingProduct($product, $unitPrice, 'this_only', $transaction, $customerPrice);
                } else {
                    $product = $this->products->create(
                        name: $new['name'],
                        unit: $new['unit'],
                        sellPrice: $unitPrice,
                        costPrice: isset($new['cost_price']) && $new['cost_price'] !== '' && ($actor === null || $actor->hasPermission(Permission::ViewCost)) ? (int) $new['cost_price'] : null,
                        status: ProductStatus::NeedsReview,
                        sourceTransactionId: $transaction->id,
                    );
                    $listPrice = null;
                    $customerPrice = null;
                }
            }

            if (! in_array(self::priceKey((int) ($item['product_id'] ?? 0), $unitPrice, $discount), $keptPrices, true)) {
                $this->assertMayUsePrice($actor, $unitPrice, $customerPrice ?? $listPrice, $discount, $index);
            }

            $subtotal = self::calculateSubtotal($item['quantity'], $unitPrice, $discount);

            if ($subtotal < 0) {
                throw ValidationException::withMessages(["items.{$index}.discount" => 'Diskon melebihi nilai baris.']);
            }

            $transaction->items()->create([
                'product_id' => $product->id,
                'quantity' => $item['quantity'],
                'unit' => $product->unit,
                'unit_price' => $unitPrice,
                'list_price' => $listPrice,
                'customer_price' => $customerPrice,
                'discount' => $discount,
                'subtotal' => $subtotal,
            ]);

            $total += $subtotal;
        }

        return $total;
    }

    private static function priceKey(int $productId, int $unitPrice, int $discount): string
    {
        return "{$productId}:{$unitPrice}:{$discount}";
    }

    /**
     * Mengubah harga umum atau harga pelanggan dari nota butuh hak akses yang sama dengan mengubahnya di halamannya.
     */
    private function assertMayUsePriceMode(?User $actor, string $priceMode, int|string $index): void
    {
        $required = match ($priceMode) {
            'new_price' => Permission::ManageProducts,
            'customer_price' => Permission::ManageCustomerPrices,
            default => null,
        };

        if ($actor && $required && ! $actor->hasPermission($required)) {
            throw ValidationException::withMessages(["items.{$index}.price_mode" => 'Anda hanya bisa memakai harga ini untuk nota ini saja.']);
        }
    }

    /**
     * Tanpa hak harga khusus, nota hanya boleh memakai harga yang berlaku dan tanpa diskon.
     */
    private function assertMayUsePrice(?User $actor, int $unitPrice, ?int $currentPrice, int $discount, int|string $index): void
    {
        if ($actor === null || $actor->hasPermission(Permission::CustomNotePrices)) {
            return;
        }

        if ($unitPrice !== $currentPrice) {
            throw ValidationException::withMessages(["items.{$index}.unit_price" => $currentPrice === null
                ? 'Barang ini belum punya harga. Minta pemilik mengisinya dulu.'
                : 'Harga harus '.Format::rupiah($currentPrice).'. Anda tidak punya akses untuk mengubah harga.']);
        }

        if ($discount > 0) {
            throw ValidationException::withMessages(["items.{$index}.discount" => 'Anda tidak punya akses untuk memberi diskon.']);
        }
    }

    private function assertSavableStatus(TransactionStatus $status): void
    {
        if (! in_array($status, [TransactionStatus::Draft, TransactionStatus::Confirmed], true)) {
            throw ValidationException::withMessages(['status' => 'Status simpan harus draf atau dikonfirmasi.']);
        }
    }

    public function cancel(Transaction $transaction, ?string $reason = null): Transaction
    {
        if ($transaction->status !== TransactionStatus::Confirmed) {
            throw ValidationException::withMessages(['status' => 'Hanya transaksi yang dikonfirmasi yang bisa dibatalkan.']);
        }

        $transaction->update([
            'status' => TransactionStatus::Cancelled,
            'cancelled_at' => now(),
            'cancel_reason' => $reason,
        ]);

        return $transaction;
    }

    /**
     * Pindahkan transaksi dibatalkan ke arsip. Hanya transaksi dibatalkan yang belum diarsipkan (tugas 35).
     */
    public function archive(Transaction $transaction): Transaction
    {
        if ($transaction->status !== TransactionStatus::Cancelled) {
            throw ValidationException::withMessages(['status' => 'Hanya transaksi yang dibatalkan yang bisa diarsipkan.']);
        }

        if ($transaction->isArchived()) {
            throw ValidationException::withMessages(['status' => 'Transaksi ini sudah ada di arsip.']);
        }

        $transaction->update(['archived_at' => now()]);

        return $transaction;
    }

    public function unarchive(Transaction $transaction): Transaction
    {
        if (! $transaction->isArchived()) {
            throw ValidationException::withMessages(['status' => 'Transaksi ini tidak ada di arsip.']);
        }

        $transaction->update(['archived_at' => null]);

        return $transaction;
    }

    public function updatePaymentStatus(Transaction $transaction, PaymentStatus $status, ?int $paidAmount = null): Transaction
    {
        if ($transaction->status !== TransactionStatus::Confirmed) {
            throw ValidationException::withMessages(['payment_status' => 'Status bayar hanya bisa diubah pada transaksi yang dikonfirmasi.']);
        }

        $transaction->update([
            'payment_status' => $status,
            'paid_amount' => $this->paidAmountFor($status, $transaction->total, $paidAmount),
        ]);

        return $transaction;
    }

    /**
     * Nominal dibayar yang disimpan: Lunas = total, Belum bayar = 0,
     * Sebagian = isian pemilik, wajib lebih dari 0 dan kurang dari total.
     */
    private function paidAmountFor(PaymentStatus|string $status, int $total, mixed $paidAmount): int
    {
        $status = $status instanceof PaymentStatus ? $status : PaymentStatus::from($status);

        if ($status === PaymentStatus::Paid) {
            return $total;
        }

        if ($status === PaymentStatus::Unpaid) {
            return 0;
        }

        if (! is_int($paidAmount) || $paidAmount < 1) {
            throw ValidationException::withMessages(['paid_amount' => 'Isi nominal yang sudah dibayar.']);
        }

        if ($paidAmount >= $total) {
            throw ValidationException::withMessages(['paid_amount' => 'Nominal dibayar harus kurang dari total. Pilih "Lunas" jika sudah dibayar penuh.']);
        }

        return $paidAmount;
    }

    /**
     * Returns the list price in effect just before this transaction (null if none).
     */
    private function applyExistingProduct(Product $product, int $unitPrice, string $priceMode, Transaction $transaction, ?int $customerPrice = null): ?int
    {
        $current = $product->currentPrice;
        $listPrice = $current?->sell_price;

        if ($listPrice === null) {
            $this->products->addPrice($product, $unitPrice, null, null, $transaction->id);
        } elseif ($priceMode === 'new_price' && $unitPrice !== $listPrice) {
            $this->products->addPrice($product, $unitPrice, $current->cost_price, null, $transaction->id);
        } elseif ($priceMode === 'customer_price' && $transaction->customer_id !== null && $unitPrice !== $customerPrice) {
            $this->customerPrices->set($transaction->customer_id, $product->id, $unitPrice, null, $transaction->id);
        }

        return $listPrice;
    }

    /**
     * Harga pelanggan yang berlaku untuk barang ini sebelum transaksi disimpan, atau null.
     */
    private function customerPriceFor(Transaction $transaction, Product $product): ?int
    {
        if ($transaction->customer_id === null) {
            return null;
        }

        return $this->customerPrices->priceAt($transaction->customer_id, $product->id);
    }

    private function assertSelectable(Product $product, int|string $index): void
    {
        if (! in_array($product->status, [ProductStatus::Active, ProductStatus::NeedsReview], true)) {
            throw ValidationException::withMessages(["items.{$index}.product_id" => 'Barang ini sudah tidak aktif.']);
        }
    }

    private function resolveCustomerId(?array $customer, SaleType $saleType = SaleType::Retail): ?int
    {
        if (empty($customer)) {
            return null;
        }

        if (! empty($customer['id'])) {
            return (int) $customer['id'];
        }

        return $this->customers->findOrCreate(
            $customer['name'],
            $customer['phone'] ?? null,
            $customer['address'] ?? null,
            $saleType,
        )->id;
    }

    private function generateNumber(Carbon $transactedAt): string
    {
        $prefix = 'TRX-'.$transactedAt->format('Ymd').'-';

        $last = Transaction::where('number', 'like', $prefix.'%')->orderByDesc('id')->value('number');

        $sequence = $last ? ((int) substr($last, strrpos($last, '-') + 1)) + 1 : 1;

        return $prefix.str_pad((string) $sequence, 3, '0', STR_PAD_LEFT);
    }

    private function normalize(array $data): array
    {
        if (array_key_exists('paid_amount', $data)) {
            $data['paid_amount'] = Parse::rupiah($data['paid_amount']);
        }

        foreach ($data['items'] ?? [] as $index => $item) {
            if (is_array($item) && array_key_exists('quantity', $item)) {
                $data['items'][$index]['quantity'] = Parse::quantity($item['quantity']);
            }
        }

        return $data;
    }

    private function validate(array $data): void
    {
        $rules = [
            'transacted_at' => ['required', 'date', 'before_or_equal:now'],
            'payment_status' => ['required', Rule::enum(PaymentStatus::class)],
            'sale_type' => ['nullable', Rule::enum(SaleType::class)],
            'paid_amount' => ['nullable', 'integer', 'min:0'],
            'note' => ['nullable', 'string', 'max:1000'],
            'customer' => ['nullable', 'array'],
            'customer.id' => ['nullable', 'integer', 'exists:customers,id'],
            'customer.name' => [
                Rule::requiredIf(fn () => is_array($data['customer'] ?? null) && empty($data['customer']['id'])),
                'nullable', 'string', 'max:255',
            ],
            'customer.phone' => ['nullable', 'string', 'max:30'],
            'customer.address' => ['nullable', 'string', 'max:255'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['nullable', 'integer', 'exists:products,id'],
            'items.*.new_product' => ['nullable', 'array'],
            'items.*.new_product.name' => ['required_without:items.*.product_id', 'nullable', 'string', 'max:255'],
            'items.*.new_product.unit' => ['required_without:items.*.product_id', 'nullable', Rule::in(Unit::names())],
            'items.*.new_product.cost_price' => ['nullable', 'integer', 'min:0', 'max:'.config('shop.max_price')],
            'items.*.quantity' => ['required', 'numeric', 'gt:0', 'max:'.config('shop.max_quantity'), 'decimal:0,3'],
            'items.*.unit_price' => ['required', 'integer', 'min:0', 'max:'.config('shop.max_price')],
            'items.*.discount' => ['nullable', 'integer', 'min:0'],
            'items.*.price_mode' => ['nullable', Rule::in(['this_only', 'new_price', 'customer_price'])],
        ];

        $messages = [
            'items.required' => 'Transaksi harus punya minimal satu barang.',
            'items.min' => 'Transaksi harus punya minimal satu barang.',
            'transacted_at.before_or_equal' => 'Tanggal transaksi tidak boleh di masa depan.',
            'items.*.quantity.decimal' => 'Jumlah paling banyak 3 angka di belakang koma.',
            'items.*.quantity.max' => 'Kolom jumlah tidak boleh lebih dari '.Format::quantity(config('shop.max_quantity')).'.',
            'items.*.unit_price.max' => 'Kolom harga satuan tidak boleh lebih dari '.Format::rupiah(config('shop.max_price')).'.',
            'items.*.new_product.cost_price.max' => 'Kolom harga modal tidak boleh lebih dari '.Format::rupiah(config('shop.max_price')).'.',
        ];

        $attributes = [
            'items.*.quantity' => 'jumlah',
            'items.*.unit_price' => 'harga satuan',
            'items.*.discount' => 'diskon',
            'items.*.new_product.name' => 'nama barang',
            'items.*.new_product.unit' => 'satuan',
            'customer.name' => 'nama pelanggan',
            'paid_amount' => 'nominal dibayar',
        ];

        Validator::make($data, $rules, $messages, $attributes)->validate();

        $errors = [];
        $decimalUnits = Unit::decimalNames();

        foreach ($data['items'] as $index => $item) {
            $unit = $item['new_product']['unit'] ?? null;

            if (! empty($item['product_id'])) {
                $product = Product::find($item['product_id']);
                $unit = $product?->unit;
                if ($product && ! in_array($product->status, [ProductStatus::Active, ProductStatus::NeedsReview], true)) {
                    $errors["items.{$index}.product_id"] = 'Barang ini sudah tidak aktif.';
                }
            }

            if (($item['price_mode'] ?? null) === 'customer_price' && empty($data['customer'])) {
                $errors["items.{$index}.price_mode"] = 'Pilih pelanggan dulu untuk menyimpan harga pelanggan.';
            }

            $quantity = (float) $item['quantity'];
            if ($unit !== null && ! in_array($unit, $decimalUnits, true) && floor($quantity) !== $quantity) {
                $errors["items.{$index}.quantity"] = "Jumlah untuk satuan {$unit} harus bilangan bulat.";
            }

            $subtotal = self::calculateSubtotal($item['quantity'], (int) $item['unit_price'], (int) ($item['discount'] ?? 0));
            if ($subtotal < 0) {
                $errors["items.{$index}.discount"] = 'Diskon melebihi nilai baris.';
            }
        }

        if ($errors) {
            throw ValidationException::withMessages($errors);
        }
    }
}
