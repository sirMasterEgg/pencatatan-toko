<?php

namespace App\Services;

use App\Models\BulkPriceChange;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Support\Format;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class BulkPriceService
{
    public function __construct(
        private ProductService $products,
        private CustomerPriceService $customerPrices,
    ) {}

    /**
     * Hitung harga lama dan baru untuk setiap kelompok, tanpa menyimpan apa pun (tugas 77).
     * Barang yang tidak aktif, belum punya harga, atau harganya tidak berubah dilewati.
     * sell_change null berarti harga jual tetap dan harga pelanggan tidak ikut berubah (tugas 76).
     *
     * @param  array<int, array{product_ids: array<int>, sell_change: ?int, cost_change: ?int}>  $groups
     * @return array<int, array{group: int, sell_change: ?int, cost_change: ?int, product: Product, old_sell: int, new_sell: int, old_cost: ?int, new_cost: ?int, customer_prices: array<int, array{old: int, new: int}>}>
     */
    public function preview(array $groups, CarbonInterface $effectiveFrom, bool $includeCustomerPrices): array
    {
        $this->assertDistinct($groups);
        $effectiveFrom = $this->notInPast($effectiveFrom);
        $rows = [];

        foreach (array_values($groups) as $index => $group) {
            $rows = [...$rows, ...$this->rowsFor($index + 1, $group, $effectiveFrom, $includeCustomerPrices)];
        }

        return $rows;
    }

    /**
     * Lempar ValidationException jika ada harga yang akan menjadi di bawah Rp0 atau melebihi batas harga (tugas 68).
     */
    public function assertValid(array $rows): void
    {
        $errors = [];
        $max = config('shop.max_price');
        $tooHigh = 'akan melebihi '.Format::rupiah($max).'.';

        foreach ($rows as $row) {
            $name = $row['product']->name;

            if ($row['new_sell'] < 0) {
                $errors[] = "Harga jual {$name} akan menjadi di bawah Rp0.";
            }
            if ($row['new_cost'] !== null && $row['new_cost'] < 0) {
                $errors[] = "Harga modal {$name} akan menjadi di bawah Rp0.";
            }
            if ($row['new_sell'] > $max) {
                $errors[] = "Harga jual {$name} {$tooHigh}";
            }
            if ($row['new_cost'] > $max) {
                $errors[] = "Harga modal {$name} {$tooHigh}";
            }
            foreach ($row['customer_prices'] as $price) {
                if ($price['new'] < 0) {
                    $errors[] = "Harga pelanggan {$name} akan menjadi di bawah Rp0.";
                    break;
                }
                if ($price['new'] > $max) {
                    $errors[] = "Harga pelanggan {$name} {$tooHigh}";
                    break;
                }
            }
        }

        if ($errors) {
            throw ValidationException::withMessages(['product_ids' => $errors]);
        }
    }

    /**
     * Simpan perubahan harga semua kelompok sekaligus dan catat lognya (tugas 78).
     *
     * @param  array<int, array{product_ids: array<int>, sell_change: ?int, cost_change: ?int}>  $groups
     */
    public function apply(array $groups, CarbonInterface $effectiveFrom, bool $includeCustomerPrices): BulkPriceChange
    {
        $effectiveFrom = $this->notInPast($effectiveFrom);
        $rows = $this->preview($groups, $effectiveFrom, $includeCustomerPrices);

        if ($rows === []) {
            throw ValidationException::withMessages(['product_ids' => 'Tidak ada harga barang terpilih yang berubah.']);
        }

        $this->assertValid($rows);

        return DB::transaction(function () use ($rows, $effectiveFrom, $includeCustomerPrices) {
            $log = BulkPriceChange::create([
                'effective_from' => $effectiveFrom,
                'include_customer_prices' => $includeCustomerPrices,
                'product_count' => count($rows),
            ]);

            foreach ($rows as $row) {
                $note = $this->note($row['sell_change'], $row['cost_change']);
                $price = $this->products->addPrice($row['product'], $row['new_sell'], $row['new_cost'], $note, null, $effectiveFrom);

                $customerPrices = [];
                foreach ($row['customer_prices'] as $customerId => $customerPrice) {
                    $created = $this->customerPrices->set($customerId, $row['product']->id, $customerPrice['new'], $note, null, $effectiveFrom);
                    $customerPrices[] = [
                        'customer_id' => $customerId,
                        'customer_price_id' => $created->id,
                        'old' => $customerPrice['old'],
                        'new' => $customerPrice['new'],
                    ];
                }

                $log->items()->create([
                    'product_id' => $row['product']->id,
                    'group_number' => $row['group'],
                    'sell_change' => $row['sell_change'],
                    'cost_change' => $row['cost_change'],
                    'old_sell' => $row['old_sell'],
                    'new_sell' => $row['new_sell'],
                    'old_cost' => $row['old_cost'],
                    'new_cost' => $row['new_cost'],
                    'product_price_id' => $price->id,
                    'customer_prices' => $customerPrices,
                ]);
            }

            return $log;
        });
    }

    /**
     * Baris pratinjau untuk satu kelompok, urut nama barang.
     *
     * @param  array{product_ids: array<int>, sell_change: ?int, cost_change: ?int}  $group
     * @return array<int, array{group: int, sell_change: ?int, cost_change: ?int, product: Product, old_sell: int, new_sell: int, old_cost: ?int, new_cost: ?int, customer_prices: array<int, array{old: int, new: int}>}>
     */
    private function rowsFor(int $number, array $group, CarbonInterface $effectiveFrom, bool $includeCustomerPrices): array
    {
        $sellChange = $group['sell_change'];
        $costChange = $group['cost_change'];
        $rows = [];

        $products = Product::selectable()->whereKey($group['product_ids'])->orderBy('name')->get();

        foreach ($products as $product) {
            $base = $this->priceAt($product, $effectiveFrom);

            if ($base === null) {
                continue;
            }

            $newSell = $sellChange === null ? $base->sell_price : $base->sell_price + $sellChange;
            $newCost = $base->cost_price === null || $costChange === null ? $base->cost_price : $base->cost_price + $costChange;

            if ($newSell === $base->sell_price && $newCost === $base->cost_price) {
                continue;
            }

            $customerPrices = [];
            if ($includeCustomerPrices && $sellChange !== null) {
                foreach ($this->customerPrices->activeForProduct($product->id, $effectiveFrom) as $customerId => $price) {
                    $customerPrices[$customerId] = ['old' => $price, 'new' => $price + $sellChange];
                }
            }

            $rows[] = [
                'group' => $number,
                'sell_change' => $sellChange,
                'cost_change' => $costChange,
                'product' => $product,
                'old_sell' => $base->sell_price,
                'new_sell' => $newSell,
                'old_cost' => $base->cost_price,
                'new_cost' => $newCost,
                'customer_prices' => $customerPrices,
            ];
        }

        return $rows;
    }

    /**
     * Satu barang hanya boleh ada di satu kelompok (tugas 77).
     *
     * @param  array<int, array{product_ids: array<int>, sell_change: ?int, cost_change: ?int}>  $groups
     */
    private function assertDistinct(array $groups): void
    {
        $ids = array_merge(...array_map(fn (array $group) => $group['product_ids'], array_values($groups)));
        $duplicates = array_keys(array_filter(array_count_values($ids), fn (int $count) => $count > 1));

        if ($duplicates === []) {
            return;
        }

        $names = Product::whereKey($duplicates)->orderBy('name')->pluck('name');

        throw ValidationException::withMessages([
            'product_ids' => $names->map(fn (string $name) => "{$name} dipilih di lebih dari satu kelompok.")->all(),
        ]);
    }

    /**
     * Catatan di riwayat harga: "Perubahan harga massal +Rp500", atau "Perubahan harga massal modal +Rp500"
     * jika harga jual tidak diubah (tugas 76).
     */
    private function note(?int $sellChange, ?int $costChange): string
    {
        $amount = fn (int $change) => ($change >= 0 ? '+' : '-').Format::rupiah(abs($change));

        return $sellChange !== null
            ? 'Perubahan harga massal '.$amount($sellChange)
            : 'Perubahan harga massal modal '.$amount((int) $costChange);
    }

    /**
     * Harga tidak boleh berlaku mundur. Waktu yang sudah lewat diganti dengan sekarang.
     */
    private function notInPast(CarbonInterface $effectiveFrom): CarbonInterface
    {
        return $effectiveFrom->isPast() ? now() : $effectiveFrom;
    }

    /**
     * Baris harga umum yang berlaku pada waktu tertentu.
     */
    private function priceAt(Product $product, CarbonInterface $at): ?ProductPrice
    {
        return $product->prices()
            ->where('effective_from', '<=', $at)
            ->orderByDesc('effective_from')
            ->orderByDesc('id')
            ->first();
    }
}
