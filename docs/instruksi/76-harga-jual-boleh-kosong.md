# Tugas 76: Perubahan Harga Jual Boleh Kosong

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, `00c-aturan-tampilan-tiga-layar.md`, `00d-aturan-empat-tampilan.md`, lalu `00e-aturan-harga-massal-lanjutan.md`
Prasyarat: tugas 01 sampai 75 selesai.

## Tujuan

Kadang yang naik hanya harga modal dari pemasok, sedangkan harga jual belum diubah. Setelah tugas ini, kolom "Perubahan harga jual" di halaman ubah harga massal boleh dikosongkan.

| Isian | Hasil |
|---|---|
| Harga jual diisi, harga modal kosong | Sama seperti sekarang |
| Harga jual diisi, harga modal diisi | Sama seperti sekarang |
| Harga jual kosong, harga modal diisi | Harga jual tetap. Harga modal berubah. Harga pelanggan **tidak** ikut berubah walaupun "Ubah juga harga pelanggan" dicentang. Barang yang belum punya harga modal dilewati (tidak ada yang berubah) |
| Keduanya kosong | Galat di kolom harga jual: "Isi perubahan harga jual atau perubahan harga modal." |

Catatan riwayat harga untuk perubahan harga modal saja: `Perubahan harga massal modal +Rp500` (atau `-Rp500`).

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 19, isian | Perubahan harga jual wajib | Boleh kosong jika perubahan harga modal diisi |
| 19, barang terpilih | Semua barang yang punya harga masuk pratinjau | Barang yang harga jual dan modalnya tidak berubah dilewati |
| 19, pesan jika tidak ada barang | "Barang terpilih belum punya harga." | "Tidak ada harga barang terpilih yang berubah." |

### Tes lama yang diubah

Tidak ada. Semua tes di `BulkPriceTest.php` dan `BulkPricePageTest.php` tetap lulus tanpa diubah.

## Yang dibuat

- `tests/e2e/harga-massal-lanjutan.spec.js`

## Yang diubah

- `app/Services/BulkPriceService.php`
- `app/Http/Controllers/BulkPriceController.php`
- `resources/js/pages/products/bulk-price.tsx`
- `resources/js/pages/products/bulk-price-preview.tsx`
- `tests/Feature/BulkPriceTest.php` (hanya menambah tes)

## Langkah

### 1. Layanan

Ganti seluruh isi `app/Services/BulkPriceService.php` dengan:

```php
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
```

### 2. Controller

`app/Http/Controllers/BulkPriceController.php`:

Ganti (1 dari 5):

```php
        if ($rows === []) {
            throw ValidationException::withMessages(['product_ids' => 'Barang terpilih belum punya harga.']);
        }

        $this->bulk->assertValid($rows);
```

menjadi:

```php
        if ($rows === []) {
            throw ValidationException::withMessages(['product_ids' => 'Tidak ada harga barang terpilih yang berubah.']);
        }

        $this->bulk->assertValid($rows);
```

Ganti (2 dari 5):

```php
                'sell_amount' => (string) $request->input('sell_amount'),
```

menjadi:

```php
                'sell_amount' => (string) ($request->input('sell_amount') ?? ''),
```

Ganti (3 dari 5):

```php
        if ($count === 0) {
            throw ValidationException::withMessages(['product_ids' => 'Barang terpilih belum punya harga.']);
        }
```

menjadi:

```php
        if ($count === 0) {
            throw ValidationException::withMessages(['product_ids' => 'Tidak ada harga barang terpilih yang berubah.']);
        }
```

Ganti (4 dari 5):

```php
     * @return array{productIds: array<int>, sellChange: int, costChange: ?int, effectiveFrom: Carbon, includeCustomerPrices: bool}
```

menjadi:

```php
     * @return array{productIds: array<int>, sellChange: ?int, costChange: ?int, effectiveFrom: Carbon, includeCustomerPrices: bool}
```

Ganti (5 dari 5):

```php
            'sell_amount' => ['required', 'integer', 'min:1', 'max:'.config('shop.max_price')],
            'cost_amount' => ['nullable', 'integer', 'min:1', 'max:'.config('shop.max_price')],
            'effective_from' => ['required', 'date'],
            'include_customer_prices' => ['boolean'],
        ], [
            'product_ids.required' => 'Pilih minimal satu barang.',
        ], [
            'sell_amount' => 'perubahan harga jual',
            'cost_amount' => 'perubahan harga modal',
            'effective_from' => 'berlaku mulai',
        ]);

        $sign = $data['direction'] === 'down' ? -1 : 1;

        return [
            'productIds' => array_map('intval', $data['product_ids']),
            'sellChange' => $sign * (int) $data['sell_amount'],
```

menjadi:

```php
            // Harga jual boleh kosong jika harga modal diisi (tugas 76).
            'sell_amount' => ['nullable', 'required_without:cost_amount', 'integer', 'min:1', 'max:'.config('shop.max_price')],
            'cost_amount' => ['nullable', 'integer', 'min:1', 'max:'.config('shop.max_price')],
            'effective_from' => ['required', 'date'],
            'include_customer_prices' => ['boolean'],
        ], [
            'product_ids.required' => 'Pilih minimal satu barang.',
            'sell_amount.required_without' => 'Isi perubahan harga jual atau perubahan harga modal.',
        ], [
            'sell_amount' => 'perubahan harga jual',
            'cost_amount' => 'perubahan harga modal',
            'effective_from' => 'berlaku mulai',
        ]);

        $sign = $data['direction'] === 'down' ? -1 : 1;

        return [
            'productIds' => array_map('intval', $data['product_ids']),
            'sellChange' => isset($data['sell_amount']) ? $sign * (int) $data['sell_amount'] : null,
```

Isi `preview()` yang lain tidak berubah: prop `sellChange` sekarang bisa `null`.

### 3. Halaman pilih barang

`resources/js/pages/products/bulk-price.tsx`:

Ganti:

```tsx
                                <Field id="sell_amount" label="Perubahan harga jual" error={form.errors.sell_amount}>
                                    <RupiahInput
                                        id="sell_amount"
                                        value={form.data.sell_amount}
                                        onValueChange={(value) => form.setData('sell_amount', value)}
                                        aria-invalid={!!form.errors.sell_amount}
                                        required
                                    />
                                </Field>
```

menjadi:

```tsx
                                <Field
                                    id="sell_amount"
                                    label="Perubahan harga jual"
                                    error={form.errors.sell_amount}
                                    hint="Kosongkan jika harga jual tetap."
                                >
                                    <RupiahInput
                                        id="sell_amount"
                                        value={form.data.sell_amount}
                                        onValueChange={(value) => form.setData('sell_amount', value)}
                                        aria-invalid={!!form.errors.sell_amount}
                                    />
                                </Field>
```

### 4. Halaman pratinjau

`resources/js/pages/products/bulk-price-preview.tsx`:

Ganti (1 dari 3):

```tsx
    sellChange: number;
    costChange: number | null;
    effectiveFrom: string;
}) {
```

menjadi:

```tsx
    sellChange: number | null;
    costChange: number | null;
    effectiveFrom: string;
}) {
```

Ganti (2 dari 3):

```tsx
            <Alert className="mb-3">
                Harga jual {change(sellChange)}.{' '}
                {costChange === null ? 'Harga modal tetap.' : `Harga modal ${change(costChange)}.`} Berlaku mulai{' '}
                {effectiveFrom}.
            </Alert>
```

menjadi:

```tsx
            <Alert className="mb-3">
                {sellChange === null ? 'Harga jual tetap.' : `Harga jual ${change(sellChange)}.`}{' '}
                {costChange === null ? 'Harga modal tetap.' : `Harga modal ${change(costChange)}.`} Berlaku mulai{' '}
                {effectiveFrom}.
            </Alert>
```

Ganti (3 dari 3):

```tsx
// Pratinjau ubah harga massal (tugas 19, React sejak tugas 47). Belum ada yang tersimpan sampai tombol Simpan ditekan.
```

menjadi:

```tsx
// Pratinjau ubah harga massal (tugas 19, React sejak tugas 47). Belum ada yang tersimpan sampai tombol Simpan ditekan.
// Harga jual boleh tidak diubah (tugas 76).
```

### 5. Tes PHPUnit

Tambahkan di `tests/Feature/BulkPriceTest.php`, tepat sebelum `}` penutup kelas:

```php

    // --- Harga jual boleh kosong (tugas 76)

    public function test_both_amounts_empty_is_rejected(): void
    {
        $gula = $this->product('GULA', 18000, 15000);

        $this->post('/products/bulk-price/preview', $this->form([$gula->id], ['sell_amount' => '', 'cost_amount' => '']))
            ->assertSessionHasErrors(['sell_amount' => 'Isi perubahan harga jual atau perubahan harga modal.']);
    }

    public function test_preview_with_only_cost_change(): void
    {
        $gula = $this->product('GULA', 18000, 15000);
        $kopi = $this->product('KOPI', 2000);

        $this->post('/products/bulk-price/preview', $this->form([$gula->id, $kopi->id], ['sell_amount' => '', 'cost_amount' => '1.000']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('sellChange', null)
                ->where('costChange', 1000)
                // KOPI belum punya harga modal, jadi tidak ada yang berubah dan dilewati.
                ->has('rows', 1)
                ->where('rows.0.name', 'GULA')
                ->where('rows.0.new_sell', 18000)
                ->where('rows.0.new_cost', 16000)
                ->where('input.sell_amount', ''));
    }

    public function test_store_with_only_cost_change_keeps_sell_and_customer_prices(): void
    {
        $gula = $this->product('GULA', 18000, 15000);
        $sari = Customer::factory()->create();
        $prices = app(CustomerPriceService::class);
        $prices->set($sari->id, $gula->id, 17000, effectiveFrom: now()->subDay());

        $this->post('/products/bulk-price', $this->form([$gula->id], ['sell_amount' => '', 'cost_amount' => '500']))
            ->assertSessionHas('success', 'Harga 1 barang berhasil diubah.');

        $price = $gula->fresh()->currentPrice;
        $this->assertSame(18000, $price->sell_price);
        $this->assertSame(15500, $price->cost_price);
        $this->assertSame('Perubahan harga massal modal +Rp500', $price->note);
        $this->assertSame(17000, $prices->priceAt($sari->id, $gula->id));
        $this->assertSame(1, CustomerPrice::count());
    }

    public function test_only_cost_change_without_cost_price_changes_nothing(): void
    {
        $kopi = $this->product('KOPI', 2000);

        $this->post('/products/bulk-price', $this->form([$kopi->id], ['sell_amount' => '', 'cost_amount' => '500']))
            ->assertSessionHasErrors(['product_ids' => 'Tidak ada harga barang terpilih yang berubah.']);

        $this->assertSame(1, ProductPrice::count());
    }
```

### 6. Tes e2e

Buat `tests/e2e/harga-massal-lanjutan.spec.js`:

```js
import { test, expect } from '@playwright/test';

// Tugas 76 sampai 79: ubah harga massal lanjutan.

async function newProduct(page, name, price, cost = '') {
    await page.goto('/products/create');
    await page.getByLabel('Nama').fill(name);
    await page.getByLabel('Satuan').selectOption('pcs');
    await page.getByLabel('Harga jual').fill(price);
    if (cost) {
        await page.getByLabel('Harga modal').fill(cost);
    }
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await page.waitForURL(/\/products$/);
}

test('harga massal: harga jual kosong, hanya harga modal yang berubah (tugas 76)', async ({ page }) => {
    const suffix = Date.now();
    await newProduct(page, `Modal Saja ${suffix}`, '10000', '8000');

    await page.goto(`/products/bulk-price?q=${suffix}`);
    await page.getByLabel(new RegExp(`Modal Saja ${suffix}`, 'i')).check();

    // Keduanya kosong: ditolak.
    await page.getByRole('button', { name: 'Lihat pratinjau' }).click();
    await expect(page.getByText('Isi perubahan harga jual atau perubahan harga modal.')).toBeVisible();

    await page.getByLabel('Perubahan harga modal').fill('500');
    await page.getByRole('button', { name: 'Lihat pratinjau' }).click();
    await expect(page.getByRole('heading', { name: 'Pratinjau perubahan harga' })).toBeVisible();
    await expect(page.getByText('Harga jual tetap. Harga modal naik Rp500.')).toBeVisible();
    await expect(page.getByText('Harga modal: Rp8.000 → Rp8.500')).toBeVisible();

    await page.getByRole('button', { name: 'Simpan perubahan harga (1 barang)' }).click();
    await page.waitForURL(/\/products$/);
    await expect(page.getByText('Harga 1 barang berhasil diubah.')).toBeVisible();
});
```

## Kriteria selesai

- [ ] Kolom "Perubahan harga jual" tidak wajib dan punya teks bantuan "Kosongkan jika harga jual tetap."
- [ ] Harga jual dan modal kosong ditolak dengan pesan "Isi perubahan harga jual atau perubahan harga modal."
- [ ] Hanya harga modal: harga jual tetap, harga pelanggan tidak berubah, catatan `Perubahan harga massal modal +Rp500`.
- [ ] Barang tanpa perubahan apa pun dilewati.
- [ ] Tes lama di `BulkPriceTest.php`, `BulkPricePageTest.php`, `harga-massal.spec.js`, dan `harga-massal-centang.spec.js` tidak diubah dan tetap lulus.
- [ ] `composer lint:check`, `composer types:check`, `npm run check`, `npm run typecheck`, `npm run test:unit`, `npm run build`, `php artisan test`, `npm run test:e2e` lulus.
