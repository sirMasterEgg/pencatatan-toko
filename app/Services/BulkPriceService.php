<?php

namespace App\Services;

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
     * Hitung harga lama dan baru untuk setiap barang terpilih, tanpa menyimpan apa pun.
     * Barang yang tidak aktif, belum punya harga, atau harganya tidak berubah dilewati.
     * $sellChange null berarti harga jual tetap dan harga pelanggan tidak ikut berubah (tugas 76).
     *
     * @param  array<int>  $productIds
     * @return array<int, array{product: Product, old_sell: int, new_sell: int, old_cost: ?int, new_cost: ?int, customer_prices: array<int, array{old: int, new: int}>}>
     */
    public function preview(array $productIds, ?int $sellChange, ?int $costChange, CarbonInterface $effectiveFrom, bool $includeCustomerPrices): array
    {
        $effectiveFrom = $this->notInPast($effectiveFrom);
        $rows = [];

        $products = Product::selectable()->whereKey($productIds)->orderBy('name')->get();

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
     * Simpan perubahan harga. Mengembalikan jumlah barang yang harganya diubah.
     */
    public function apply(array $productIds, ?int $sellChange, ?int $costChange, CarbonInterface $effectiveFrom, bool $includeCustomerPrices): int
    {
        $effectiveFrom = $this->notInPast($effectiveFrom);
        $rows = $this->preview($productIds, $sellChange, $costChange, $effectiveFrom, $includeCustomerPrices);
        $this->assertValid($rows);

        $note = $this->note($sellChange, $costChange);

        DB::transaction(function () use ($rows, $note, $effectiveFrom) {
            foreach ($rows as $row) {
                $this->products->addPrice($row['product'], $row['new_sell'], $row['new_cost'], $note, null, $effectiveFrom);

                foreach ($row['customer_prices'] as $customerId => $price) {
                    $this->customerPrices->set($customerId, $row['product']->id, $price['new'], $note, null, $effectiveFrom);
                }
            }
        });

        return count($rows);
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
