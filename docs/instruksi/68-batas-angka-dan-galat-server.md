# Tugas 68: Batas Angka dan Galat Server yang Tidak Menahan Antrean

> **Riwayat.** Tugas ini sudah selesai. Aturan yang berlaku sekarang ada di `00-aturan-umum.md` dan `00b-aturan-tampilan.md`. File aturan yang disebut di bawah (`00b-aturan-react-offline.md`, `00c` sampai `00g`) sudah digabung ke dua file itu. Bagian yang menyebut mode offline, sinkronisasi, database lokal, atau tugas 51 sampai 58, 60, dan 69 sampai 71 merujuk fitur yang sudah dihapus.

Baca dulu: `00-aturan-umum.md`, `00b-aturan-react-offline.md`, lalu `00c-aturan-tampilan-tiga-layar.md`
Prasyarat: tugas 01 sampai 67 selesai, dan tes pemeriksaan (daftar di bawah) sudah ada di proyek.

## Tes pemeriksaan yang harus sudah ada

Tugas 68 sampai 71 memperbaiki bug yang ditemukan saat pemeriksaan aplikasi. Bug itu sudah dicatat sebagai tes yang ditandai "memang gagal" (`it.fails` di Vitest, `test.fail()` di Playwright). Periksa dulu bahwa file ini ada:

- `tests/fixtures/parity.json`, `tests/Feature/ParityTest.php`, `tests/js/parity.test.ts`
- `tests/Feature/AccessAndLoginTest.php`, `tests/Feature/SyncToReportTest.php`
- `tests/js/offline-edit.test.ts`, `tests/e2e/ubah-sebelum-terkirim.spec.js`

Jika ada yang tidak ada, berhenti dan laporkan. Jangan menulisnya sendiri.

## Masalah

Barcode (misalnya `8991234567890`) yang terketik di kolom Jumlah membuat total melebihi kemampuan database. Server menjawab galat 500 untuk seluruh kiriman `/sync/push`, jadi nota itu dan **semua nota setelahnya** tertahan di HP dan tidak pernah terkirim.

## Tujuan

1. **Batas angka.** Jumlah paling banyak 999.999 per baris. Harga (jual, modal, satuan, pelanggan) paling banyak Rp999.999.999. Berlaku di form transaksi, input transaksi terlewat, form barang, harga baru, harga pelanggan, dan ubah harga massal, di perangkat dan di server, dengan pesan yang sama.
2. **Satu operasi yang galat tidak menahan yang lain.** Galat tak terduga saat memproses satu operasi menjadi jawaban `rejected` ("Server gagal memproses perubahan ini. Periksa isiannya, lalu simpan lagi.") dan masuk "Perlu ditinjau". Operasi lain tetap diproses.

## Cara kerja

| Bagian | Isi |
|---|---|
| `config/shop.php` | `max_quantity` dan `max_price`, dipakai semua validasi di server |
| `lib/limits.ts` | Angka dan pesan yang sama untuk perangkat. Kesamaannya diperiksa `parity.json` dari dua sisi |
| `Parse::rupiah()` | Angka yang tidak muat di integer menjadi `PHP_INT_MAX`, lalu ditolak batas harga. Sebelumnya galat 500 |
| `SyncService::apply()` | Menangkap semua galat, mencatatnya dengan `report()`, lalu menjawab `rejected` |
| `DeadlockException` | Pengecualian: database sedang terkunci adalah gangguan sesaat, bukan salah isian. Tetap dilempar (500), operasinya tidak dicatat, dan perangkat mengirim ulang di sinkron berikutnya |
| `SyncService::push()` | Perubahan data dan baris `sync_operations` disimpan dalam satu `DB::transaction`, agar operasi yang dikirim ulang tidak pernah diproses dua kali |

## Hubungan dengan tugas lama

| Sumber | Aturan lama | Aturan baru |
|---|---|---|
| 51, `SyncService::push` | Hanya `ValidationException` dan `InvalidArgumentException` yang menjadi `rejected` | Semua galat selain `DeadlockException` |
| 51, `sync_operations` | Dicatat setelah transaksi database operasi selesai | Dicatat di dalam transaksi database yang sama |
| 19, ubah harga massal | Ditolak seluruhnya jika ada harga di bawah Rp0 | Ditambah: atau di atas Rp999.999.999 |

Tes lama yang diubah hanya tes BUG 6 di `tests/e2e/ubah-sebelum-terkirim.spec.js` (langkah 7). Tes lain tidak diubah.

## Yang dibuat

- `resources/js/lib/limits.ts`
- `tests/Feature/LimitsAndServerErrorTest.php`
- `tests/js/limits.test.ts`

## Yang diubah

- `config/shop.php`, `lang/id/validation.php`, `app/Support/Parse.php`
- `app/Http/Controllers/ProductController.php`, `ProductPriceController.php`, `CustomerPriceController.php`, `BulkPriceController.php`
- `app/Services/BulkPriceService.php`, `TransactionService.php`, `SyncService.php`
- `resources/js/lib/transaction-form.ts`, `bulk-form.ts`, `catalog-save.ts`
- `tests/fixtures/parity.json`, `tests/Feature/ParityTest.php`, `tests/js/parity.test.ts`, `tests/e2e/ubah-sebelum-terkirim.spec.js`

## Langkah

### 1. Angka batas dan pesan di server

Di `config/shop.php`, cari:

```php
    'decimal_units' => ['kg', 'gram', 'liter', 'meter'],

```

Ganti dengan:

```php
    'decimal_units' => ['kg', 'gram', 'liter', 'meter'],

    // Angka paling besar yang diterima (tugas 68), agar salah ketik seperti barcode di kolom Jumlah ditolak dengan pesan
    // yang jelas. Harus sama dengan resources/js/lib/limits.ts dan pesan di lang/id/validation.php.
    'max_quantity' => 999_999,
    'max_price' => 999_999_999,

```

Di `lang/id/validation.php`, cari:

```php
        'attribute-name' => [
            'rule-name' => 'custom-message',
        ],
```

Ganti dengan:

```php
        // Batas harga (tugas 68). Angkanya sama dengan config('shop.max_price').
        'sell_price' => ['max' => 'Kolom :attribute tidak boleh lebih dari Rp999.999.999.'],
        'cost_price' => ['max' => 'Kolom :attribute tidak boleh lebih dari Rp999.999.999.'],
        'sell_amount' => ['max' => 'Kolom :attribute tidak boleh lebih dari Rp999.999.999.'],
        'cost_amount' => ['max' => 'Kolom :attribute tidak boleh lebih dari Rp999.999.999.'],
```

Di `app/Support/Parse.php`, cari:

```php
     * "15.000" menjadi 15000, "15000" menjadi 15000, kosong menjadi null.
     * Isian yang bukan angka dikembalikan apa adanya agar ditolak validasi.
```

Ganti dengan:

```php
     * "15.000" menjadi 15000, "15000" menjadi 15000, kosong menjadi null.
     * Isian yang bukan angka dikembalikan apa adanya agar ditolak validasi.
     * Angka yang tidak muat di integer menjadi PHP_INT_MAX, agar ditolak batas harga (tugas 68).
```

Di `app/Support/Parse.php`, cari:

```php
        return ctype_digit($text) ? (int) $text : $value;
```

Ganti dengan:

```php
        if (! ctype_digit($text)) {
            return $value;
        }

        return strlen(ltrim($text, '0')) > 18 ? PHP_INT_MAX : (int) $text;
```

### 2. Validasi harga di controller

Di `app/Http/Controllers/ProductController.php`, cari:

```php
            'sell_price' => ['required', 'integer', 'min:0'],
            'cost_price' => ['nullable', 'integer', 'min:0'],
```

Ganti dengan:

```php
            'sell_price' => ['required', 'integer', 'min:0', 'max:'.config('shop.max_price')],
            'cost_price' => ['nullable', 'integer', 'min:0', 'max:'.config('shop.max_price')],
```

Di `app/Http/Controllers/ProductPriceController.php`, cari:

```php
            'sell_price' => ['required', 'integer', 'min:0'],
            'cost_price' => ['nullable', 'integer', 'min:0'],
```

Ganti dengan:

```php
            'sell_price' => ['required', 'integer', 'min:0', 'max:'.config('shop.max_price')],
            'cost_price' => ['nullable', 'integer', 'min:0', 'max:'.config('shop.max_price')],
```

Di `app/Http/Controllers/CustomerPriceController.php`, cari:

```php
            'sell_price' => ['required', 'integer', 'min:0'],
```

Ganti dengan:

```php
            'sell_price' => ['required', 'integer', 'min:0', 'max:'.config('shop.max_price')],
```

Di `app/Http/Controllers/BulkPriceController.php`, cari:

```php
            'sell_amount' => ['required', 'integer', 'min:1'],
            'cost_amount' => ['nullable', 'integer', 'min:1'],
```

Ganti dengan:

```php
            'sell_amount' => ['required', 'integer', 'min:1', 'max:'.config('shop.max_price')],
            'cost_amount' => ['nullable', 'integer', 'min:1', 'max:'.config('shop.max_price')],
```

### 3. Ubah harga massal

Di `app/Services/BulkPriceService.php`, cari:

```php
     * Lempar ValidationException jika ada harga yang akan menjadi di bawah Rp0.
```

Ganti dengan:

```php
     * Lempar ValidationException jika ada harga yang akan menjadi di bawah Rp0 atau melebihi batas harga (tugas 68).
```

Di `app/Services/BulkPriceService.php`, cari:

```php
        $errors = [];
```

Ganti dengan:

```php
        $errors = [];
        $max = config('shop.max_price');
        $tooHigh = 'akan melebihi '.Format::rupiah($max).'.';
```

Di `app/Services/BulkPriceService.php`, cari:

```php
            foreach ($row['customer_prices'] as $price) {
                if ($price['new'] < 0) {
                    $errors[] = "Harga pelanggan {$name} akan menjadi di bawah Rp0.";
```

Ganti dengan:

```php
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
```

### 4. Transaksi

Di `app/Services/TransactionService.php`, cari:

```php
use App\Models\Transaction;
```

Ganti dengan:

```php
use App\Models\Transaction;
use App\Support\Format;
```

Di `app/Services/TransactionService.php`, cari:

```php
            'items.*.new_product.cost_price' => ['nullable', 'integer', 'min:0'],
            'items.*.quantity' => ['required', 'numeric', 'gt:0', 'decimal:0,3'],
            'items.*.unit_price' => ['required', 'integer', 'min:0'],
```

Ganti dengan:

```php
            'items.*.new_product.cost_price' => ['nullable', 'integer', 'min:0', 'max:'.config('shop.max_price')],
            'items.*.quantity' => ['required', 'numeric', 'gt:0', 'max:'.config('shop.max_quantity'), 'decimal:0,3'],
            'items.*.unit_price' => ['required', 'integer', 'min:0', 'max:'.config('shop.max_price')],
```

Di `app/Services/TransactionService.php`, cari:

```php
            'items.*.quantity.decimal' => 'Jumlah paling banyak 3 angka di belakang koma.',
```

Ganti dengan:

```php
            'items.*.quantity.decimal' => 'Jumlah paling banyak 3 angka di belakang koma.',
            'items.*.quantity.max' => 'Kolom jumlah tidak boleh lebih dari '.Format::quantity(config('shop.max_quantity')).'.',
            'items.*.unit_price.max' => 'Kolom harga satuan tidak boleh lebih dari '.Format::rupiah(config('shop.max_price')).'.',
            'items.*.new_product.cost_price.max' => 'Kolom harga modal tidak boleh lebih dari '.Format::rupiah(config('shop.max_price')).'.',
```

### 5. Sinkronisasi server

Di `app/Services/SyncService.php`, cari:

```php
use Carbon\CarbonInterface;
```

Ganti dengan:

```php
use Carbon\CarbonInterface;
use Illuminate\Database\DeadlockException;
```

Di `app/Services/SyncService.php`, cari:

```php
use InvalidArgumentException;
```

Ganti dengan:

```php
use InvalidArgumentException;
use Throwable;
```

Di `app/Services/SyncService.php`, cari:

```php
     * - rejected: isian tidak lolos validasi. 'errors' berisi pesan galatnya.
```

Ganti dengan:

```php
     * - rejected: isian tidak lolos validasi. 'errors' berisi pesan galatnya. Galat tak terduga juga menjadi rejected
     *   (tugas 68), agar satu operasi tidak menahan operasi lain di antrean perangkat.
```

Di `app/Services/SyncService.php`, cari:

```php
            $result = ['id' => $operation['id'], ...$this->apply($operation['type'], $operation['payload'] ?? [])];

            SyncOperation::create([
                'op_id' => $operation['id'],
                'type' => $operation['type'],
                'status' => $result['status'],
                'response' => $result,
            ]);

            $results[] = $result;
```

Ganti dengan:

```php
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
```

Di `app/Services/SyncService.php`, cari:

```php
            return ['status' => 'rejected', 'message' => $e->getMessage(), 'errors' => []];
```

Ganti dengan:

```php
            return ['status' => 'rejected', 'message' => $e->getMessage(), 'errors' => []];
        } catch (DeadlockException $e) {
            // Database sedang terkunci: gangguan sesaat, bukan salah isian. Perangkat mengirim ulang di sinkron berikutnya.
            throw $e;
        } catch (Throwable $e) {
            report($e);

            return ['status' => 'rejected', 'message' => 'Server gagal memproses perubahan ini. Periksa isiannya, lalu simpan lagi.', 'errors' => []];
```

Di `app/Services/SyncService.php`, cari:

```php
            ...self::productRules(),
            'sell_price' => ['required', 'integer', 'min:0'],
            'cost_price' => ['nullable', 'integer', 'min:0'],
```

Ganti dengan:

```php
            ...self::productRules(),
            'sell_price' => ['required', 'integer', 'min:0', 'max:'.config('shop.max_price')],
            'cost_price' => ['nullable', 'integer', 'min:0', 'max:'.config('shop.max_price')],
```

Di `app/Services/SyncService.php`, cari:

```php
            'sell_price' => ['required', 'integer', 'min:0'],
            'cost_price' => ['nullable', 'integer', 'min:0'],
```

Ganti dengan:

```php
            'sell_price' => ['required', 'integer', 'min:0', 'max:'.config('shop.max_price')],
            'cost_price' => ['nullable', 'integer', 'min:0', 'max:'.config('shop.max_price')],
```

Di `app/Services/SyncService.php`, cari:

```php
            'sell_price' => ['required', 'integer', 'min:0'],
```

Ganti dengan:

```php
            'sell_price' => ['required', 'integer', 'min:0', 'max:'.config('shop.max_price')],
```

### 6. Perangkat

Buat `resources/js/lib/limits.ts` dengan isi persis ini:

```ts
// Angka paling besar yang diterima form (tugas 68). Harus sama dengan config('shop.max_quantity') dan
// config('shop.max_price') di server; diperiksa tests/js/parity.test.ts dan tests/Feature/ParityTest.php.
import { quantity, rupiah } from '@/lib/format';

export const MAX_QUANTITY = 999_999;
export const MAX_PRICE = 999_999_999;

/** Pesan jika jumlah melebihi batas. Sama dengan TransactionService::validate. */
export const QUANTITY_TOO_HIGH = `Kolom jumlah tidak boleh lebih dari ${quantity(MAX_QUANTITY)}.`;

/** Pesan jika uang melebihi batas. Sama dengan lang/id/validation.php dan TransactionService::validate. */
export function priceTooHigh(label: string): string {
    return `Kolom ${label} tidak boleh lebih dari ${rupiah(MAX_PRICE)}.`;
}
```

Di `resources/js/lib/transaction-form.ts`, cari:

```ts
import { parseQuantity, parseRupiah, thousands } from '@/lib/format';
```

Ganti dengan:

```ts
import { parseQuantity, parseRupiah, thousands } from '@/lib/format';
import { MAX_PRICE, MAX_QUANTITY, priceTooHigh, QUANTITY_TOO_HIGH } from '@/lib/limits';
```

Di `resources/js/lib/transaction-form.ts`, cari:

```ts
            errors[`items.${i}.quantity`] = 'Kolom jumlah harus lebih dari 0.';
```

Ganti dengan:

```ts
            errors[`items.${i}.quantity`] = 'Kolom jumlah harus lebih dari 0.';
        } else if (quantity > MAX_QUANTITY) {
            errors[`items.${i}.quantity`] = QUANTITY_TOO_HIGH;
```

Di `resources/js/lib/transaction-form.ts`, cari:

```ts
            errors[`items.${i}.unit_price`] = 'Kolom harga satuan harus berupa bilangan bulat.';
```

Ganti dengan:

```ts
            errors[`items.${i}.unit_price`] = 'Kolom harga satuan harus berupa bilangan bulat.';
        } else if (unitPrice > MAX_PRICE) {
            errors[`items.${i}.unit_price`] = priceTooHigh('harga satuan');
        }

        if (row.mode === 'new' && (parseRupiah(row.cost_price) ?? 0) > MAX_PRICE) {
            errors[`items.${i}.new_product.cost_price`] = priceTooHigh('harga modal');
```

Di `resources/js/lib/bulk-form.ts`, cari:

```ts
import { parseQuantity, parseRupiah } from '@/lib/format';
```

Ganti dengan:

```ts
import { parseQuantity, parseRupiah } from '@/lib/format';
import { MAX_PRICE, MAX_QUANTITY, priceTooHigh, QUANTITY_TOO_HIGH } from '@/lib/limits';
```

Di `resources/js/lib/bulk-form.ts`, cari:

```ts
            add(row, 'quantity', 'Kolom jumlah harus lebih dari 0.');
```

Ganti dengan:

```ts
            add(row, 'quantity', 'Kolom jumlah harus lebih dari 0.');
        } else if (quantity > MAX_QUANTITY) {
            add(row, 'quantity', QUANTITY_TOO_HIGH);
```

Di `resources/js/lib/bulk-form.ts`, cari:

```ts
            add(row, 'unit_price', 'Kolom harga satuan harus berupa bilangan bulat.');
```

Ganti dengan:

```ts
            add(row, 'unit_price', 'Kolom harga satuan harus berupa bilangan bulat.');
        } else if (price > MAX_PRICE) {
            add(row, 'unit_price', priceTooHigh('harga satuan'));
```

Di `resources/js/lib/catalog-save.ts`, cari:

```ts
import { parseRupiah } from '@/lib/format';
```

Ganti dengan:

```ts
import { parseRupiah } from '@/lib/format';
import { MAX_PRICE, priceTooHigh } from '@/lib/limits';
```

Di `resources/js/lib/catalog-save.ts`, cari:

```ts
            errors.sell_price = 'Kolom harga jual harus berupa bilangan bulat.';
```

Ganti dengan:

```ts
            errors.sell_price = 'Kolom harga jual harus berupa bilangan bulat.';
        } else if (sell > MAX_PRICE) {
            errors.sell_price = priceTooHigh('harga jual');
```

Di `resources/js/lib/catalog-save.ts`, cari:

```ts
            errors.cost_price = 'Kolom harga modal harus berupa bilangan bulat.';
```

Ganti dengan:

```ts
            errors.cost_price = 'Kolom harga modal harus berupa bilangan bulat.';
        } else if (cost !== null && cost > MAX_PRICE) {
            errors.cost_price = priceTooHigh('harga modal');
```

Di `resources/js/lib/catalog-save.ts`, cari:

```ts
    if (cost !== null && Number.isNaN(cost)) return { cost_price: 'Kolom harga modal harus berupa bilangan bulat.' };
```

Ganti dengan:

```ts
    if (sell > MAX_PRICE) return { sell_price: priceTooHigh('harga jual') };
    if (cost !== null && Number.isNaN(cost)) return { cost_price: 'Kolom harga modal harus berupa bilangan bulat.' };
    if (cost !== null && cost > MAX_PRICE) return { cost_price: priceTooHigh('harga modal') };
```

Di `resources/js/lib/catalog-save.ts`, cari:

```ts
    if (!stop && Number.isNaN(sell)) return { sell_price: 'Kolom harga pelanggan harus berupa bilangan bulat.' };
```

Ganti dengan:

```ts
    if (!stop && Number.isNaN(sell)) return { sell_price: 'Kolom harga pelanggan harus berupa bilangan bulat.' };
    if (sell !== null && sell > MAX_PRICE) return { sell_price: priceTooHigh('harga pelanggan') };
```

### 7. Tes yang diubah

Di `tests/fixtures/parity.json`, cari:

```json
{
    "rupiah": [[248000, "Rp248.000"], [0, "Rp0"], [null, "Rp0"], [999, "Rp999"], [1000, "Rp1.000"], [-5000, "Rp-5.000"], ["1500000", "Rp1.500.000"], [1234567890, "Rp1.234.567.890"]],
```

Ganti dengan:

```json
{
    "limits": {"quantity": 999999, "price": 999999999},
    "rupiah": [[248000, "Rp248.000"], [0, "Rp0"], [null, "Rp0"], [999, "Rp999"], [1000, "Rp1.000"], [-5000, "Rp-5.000"], ["1500000", "Rp1.500.000"], [1234567890, "Rp1.234.567.890"]],
```

Di `tests/Feature/ParityTest.php`, cari:

```php
    }

    public function test_subtotal(): void
```

Ganti dengan:

```php
    }

    public function test_limits(): void
    {
        $this->assertSame(self::cases('limits'), ['quantity' => config('shop.max_quantity'), 'price' => config('shop.max_price')]);
    }

    public function test_subtotal(): void
```

Di `tests/js/parity.test.ts`, cari:

```ts
import { formatRupiahTyping, parseQuantity, parseRupiah, quantity, quantityInput, rupiah, thousands } from '@/lib/format';
```

Ganti dengan:

```ts
import { formatRupiahTyping, parseQuantity, parseRupiah, quantity, quantityInput, rupiah, thousands } from '@/lib/format';
import { MAX_PRICE, MAX_QUANTITY } from '@/lib/limits';
```

Di `tests/js/parity.test.ts`, cari:

```ts
    });

    it('subtotal', () => {
```

Ganti dengan:

```ts
    });

    it('batas jumlah dan harga', () => {
        expect({ quantity: MAX_QUANTITY, price: MAX_PRICE }).toEqual(parity.limits);
    });

    it('subtotal', () => {
```

Di `tests/e2e/ubah-sebelum-terkirim.spec.js`, cari:

```js
test('BUG 6: satu transaksi yang membuat server galat 500 tidak menahan transaksi berikutnya', async ({ page }) => {
    test.fail();
```

Ganti dengan:

```js
// Tugas 68 (dulu BUG 6): barcode di kolom Jumlah membuat server galat 500 dan menahan semua transaksi berikutnya.
test('barcode di kolom Jumlah ditolak di form dan transaksi berikutnya tetap terkirim', async ({ page }) => {
```

Di `tests/e2e/ubah-sebelum-terkirim.spec.js`, cari:

```js
    await sell('8991234567890'); // barcode terketik di kolom Jumlah: total melebihi bilangan bulat 64-bit
    await expect(page.locator('form [role="alert"]').first()).toBeVisible();

    await page.goto('/transactions/create');
    await sell('1');
    await page.waitForURL(/\/transactions\/\d+$/, { timeout: 8000 });
```

Ganti dengan:

```js
    await sell('8991234567890');
    await expect(page.getByText('Kolom jumlah tidak boleh lebih dari 999.999.')).toBeVisible();

    await page.getByLabel('Jumlah').fill('1');
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await page.waitForURL(/\/transactions\/\d+$/);
```

## Tes yang wajib ada

Buat `tests/Feature/LimitsAndServerErrorTest.php` dengan isi persis ini:

```php
<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\CustomerPrice;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\SyncOperation;
use App\Models\Transaction;
use App\Models\User;
use App\Services\ProductService;
use App\Services\TransactionService;
use Illuminate\Database\DeadlockException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Str;
use Tests\TestCase;

/** Tugas 68: batas jumlah dan harga, dan satu operasi yang galat tidak menahan operasi lain. */
class LimitsAndServerErrorTest extends TestCase
{
    use RefreshDatabase;

    private const PRICE_MESSAGE = 'Kolom harga jual tidak boleh lebih dari Rp999.999.999.';

    private Product $gula;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(now()->setTime(12, 0));
        $this->actingAs(User::factory()->create());
        $this->gula = app(ProductService::class)->create('GULA', 'kg', 18000, effectiveFrom: now()->subDay());
    }

    private function op(string $type, array $payload): array
    {
        return ['id' => (string) Str::uuid(), 'type' => $type, 'payload' => $payload];
    }

    private function push(array ...$operations): array
    {
        return $this->postJson('/sync/push', ['operations' => $operations])->assertOk()->json('results');
    }

    private function sale(array $item = [], ?string $uuid = null): array
    {
        return $this->op('transaction.create', [
            'uuid' => $uuid ?? (string) Str::uuid(),
            'data' => [
                'transacted_at' => now()->subHour()->toIso8601String(),
                'payment_status' => 'paid',
                'items' => [['product_uuid' => $this->gula->uuid, 'quantity' => '2', 'unit_price' => 18000, 'discount' => 0, ...$item]],
            ],
        ]);
    }

    public function test_barcode_in_quantity_is_rejected_and_next_sale_is_saved(): void
    {
        $results = $this->push($this->sale(['quantity' => '8991234567890', 'unit_price' => 9999999]), $this->sale());

        $this->assertSame(['rejected', 'applied'], array_column($results, 'status'));
        $this->assertSame('Kolom jumlah tidak boleh lebih dari 999.999.', $results[0]['message']);
        $this->assertSame(1, Transaction::count());
    }

    public function test_largest_allowed_sale_is_saved_exactly(): void
    {
        [$result] = $this->push($this->sale(['quantity' => '999999', 'unit_price' => 999999999]));

        $this->assertSame('applied', $result['status']);
        $this->assertSame(999999 * 999999999, $result['record']['total']);
    }

    public function test_price_limit_applies_everywhere(): void
    {
        $customer = Customer::factory()->create();
        $tooHigh = '1.000.000.000';

        $this->post('/products', ['name' => 'TEH', 'unit' => 'pcs', 'sell_price' => '99999999999999999999', 'cost_price' => $tooHigh])
            ->assertSessionHasErrors(['sell_price' => self::PRICE_MESSAGE, 'cost_price' => 'Kolom harga modal tidak boleh lebih dari Rp999.999.999.']);
        $this->post("/products/{$this->gula->id}/prices", ['sell_price' => $tooHigh])->assertSessionHasErrors(['sell_price' => self::PRICE_MESSAGE]);
        $this->post("/customers/{$customer->id}/prices", ['product_id' => $this->gula->id, 'sell_price' => $tooHigh])
            ->assertSessionHasErrors(['sell_price' => 'Kolom harga pelanggan tidak boleh lebih dari Rp999.999.999.']);

        $results = $this->push(
            $this->op('product.create', ['uuid' => (string) Str::uuid(), 'name' => 'TEH', 'unit' => 'pcs', 'sell_price' => $tooHigh]),
            $this->op('product.add_price', ['product_uuid' => $this->gula->uuid, 'sell_price' => $tooHigh]),
            $this->op('customer_price.set', ['customer_uuid' => $customer->uuid, 'product_uuid' => $this->gula->uuid, 'sell_price' => $tooHigh]),
            $this->sale(['unit_price' => 1000000000]),
        );
        $this->assertSame([
            self::PRICE_MESSAGE,
            self::PRICE_MESSAGE,
            'Kolom harga pelanggan tidak boleh lebih dari Rp999.999.999.',
            'Kolom harga satuan tidak boleh lebih dari Rp999.999.999.',
        ], array_column($results, 'message'));

        $this->assertSame(1, Product::count());
        $this->assertSame(1, ProductPrice::count());
        $this->assertSame(0, CustomerPrice::count());
    }

    public function test_bulk_price_change_cannot_pass_the_limit(): void
    {
        $this->post('/products/bulk-price', [
            'product_ids' => [$this->gula->id],
            'direction' => 'up',
            'sell_amount' => '999.999.999',
            'effective_from' => now()->format('Y-m-d\TH:i'),
        ])->assertSessionHasErrors(['product_ids' => 'Harga jual GULA akan melebihi Rp999.999.999.']);

        $this->assertSame(1, ProductPrice::count());
    }

    public function test_unexpected_error_rejects_only_that_operation(): void
    {
        Exceptions::fake();
        $uuid = (string) Str::uuid();

        // Operasi kedua memakai uuid transaksi yang sudah ada: melanggar kolom unik di database.
        $results = $this->push($this->sale(uuid: $uuid), $this->sale(uuid: $uuid), $this->sale());

        $this->assertSame(['applied', 'rejected', 'applied'], array_column($results, 'status'));
        $this->assertSame('Server gagal memproses perubahan ini. Periksa isiannya, lalu simpan lagi.', $results[1]['message']);
        $this->assertSame(2, Transaction::count());
        $this->assertSame(3, SyncOperation::count());
        Exceptions::assertReportedCount(1);
    }

    public function test_locked_database_is_not_a_rejection(): void
    {
        $this->mock(TransactionService::class)->shouldReceive('create')->andThrow(new DeadlockException('database is locked'));

        $this->postJson('/sync/push', ['operations' => [$this->sale()]])->assertStatus(500);

        // Tidak dicatat, jadi perangkat mengirim ulang operasi yang sama di sinkron berikutnya.
        $this->assertSame(0, SyncOperation::count());
    }
}
```

Buat `tests/js/limits.test.ts` dengan isi persis ini:

```ts
import { beforeEach, describe, expect, it } from 'vitest';
import { newRow, validateNota } from '@/lib/bulk-form';
import { addProductPrice, saveProduct, setCustomerPrice } from '@/lib/catalog-save';
import { LocalDatabase } from '@/lib/db';
import { emptyForm, emptyRow, validateForm, type FormRow } from '@/lib/transaction-form';

// Tugas 68: batas jumlah dan harga di perangkat. Pesannya sama dengan server (LimitsAndServerErrorTest).

const QUANTITY = 'Kolom jumlah tidak boleh lebih dari 999.999.';
const price = (label: string) => `Kolom ${label} tidak boleh lebih dari Rp999.999.999.`;

let db: LocalDatabase;
let counter = 0;

beforeEach(async () => {
    db = new LocalDatabase(`tes-batas-${++counter}`);
    await db.open();
});

describe('batas jumlah dan harga', () => {
    const errors = (patch: Partial<FormRow>) =>
        validateForm({ ...emptyForm(), items: [{ ...emptyRow(), mode: 'existing', product_uuid: 'p', name: 'GULA', unit: 'kg', unit_price: '1.000', ...patch }] }, ['kg']);

    it('form transaksi: tepat di batas diterima, di atasnya ditolak', () => {
        expect(errors({ quantity: '999999', unit_price: '999.999.999' })).toEqual({});
        expect(errors({ quantity: '8991234567890' })).toEqual({ 'items.0.quantity': QUANTITY });
        expect(errors({ quantity: '999999,001' })).toEqual({ 'items.0.quantity': QUANTITY });
        expect(errors({ unit_price: '1.000.000.000' })).toEqual({ 'items.0.unit_price': price('harga satuan') });
        expect(errors({ mode: 'new', cost_price: '1.000.000.000' })).toEqual({ 'items.0.new_product.cost_price': price('harga modal') });
    });

    it('input transaksi terlewat', () => {
        const row = newRow({ date: '2026-12-01', product_uuid: 'p', unit: 'pcs', quantity: '8991234567890', unit_price: '1.000.000.000' });
        expect(validateNota([row], [])[row.key]).toEqual({ quantity: QUANTITY, unit_price: price('harga satuan') });
    });

    it('barang baru, harga baru, dan harga pelanggan', async () => {
        const high = '1.000.000.000';
        const input = { name: 'teh', unit: 'pcs', tags: [], code: '', sell_price: high, cost_price: high, status: 'active' };
        expect((await saveProduct(db, input, ['pcs'], null)).errors).toEqual({ sell_price: price('harga jual'), cost_price: price('harga modal') });
        expect(await addProductPrice(db, 'p', { sell_price: high, cost_price: '', note: '' })).toEqual({ sell_price: price('harga jual') });
        expect(await addProductPrice(db, 'p', { sell_price: '1', cost_price: high, note: '' })).toEqual({ cost_price: price('harga modal') });
        expect(await setCustomerPrice(db, 'c', 'p', { sell_price: high, note: '' })).toEqual({ sell_price: price('harga pelanggan') });
        expect(await db.outbox.count()).toBe(0);
    });
});
```

## Pemeriksaan manual

1. Form transaksi baru: pilih barang, isi Jumlah `8991234567890`, tekan "Simpan transaksi". Muncul "Kolom jumlah tidak boleh lebih dari 999.999." di bawah kolom Jumlah.
2. Perbaiki jumlahnya menjadi 1 dan simpan. Nota tersimpan dan mendapat nomor.

Tulis hasilnya di laporan apa adanya, atau "tidak diperiksa".

## Kriteria selesai

- [ ] `npm run typecheck` berhasil.
- [ ] `npm run test:unit`: 102 lulus dan 8 "expected fail" (110 tes).
- [ ] `npm run build` berhasil.
- [ ] `php artisan test` lulus semua: 375 tes (bertambah 7).
- [ ] `npm run test:e2e` lulus semua: 83 tes. Tes BUG 1, BUG 3, dan BUG 7 masih bertanda ✘ di daftar, tetapi dihitung lulus karena memang ditandai gagal sampai tugas 69 sampai 71.

## Jangan lakukan

- Jangan menangkap galat di `SyncController` atau di luar perulangan operasi. Yang ditolak hanya operasi yang galat.
- Jangan mengubah `DeadlockException` menjadi `rejected`.
- Jangan membatasi jumlah atau harga dengan memotong isian. Isian yang terlalu besar ditolak, bukan diubah.
- Jangan menghapus tanda `it.fails` atau `test.fail()` yang lain di tugas ini.
