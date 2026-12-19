<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Services\ProductSearchService;
use App\Services\ProductService;
use App\Services\TransactionService;
use App\Support\Format;
use App\Support\Parse;
use App\Support\Phone;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/**
 * Aturan di server dan di perangkat harus sama persis (00b). Kasusnya satu file, tests/fixtures/parity.json,
 * dan diperiksa di dua sisi: di sini (PHP) dan di tests/js/parity.test.ts (TypeScript).
 */
class ParityTest extends TestCase
{
    use RefreshDatabase;

    private static function cases(string $group): array
    {
        return json_decode(file_get_contents(__DIR__.'/../fixtures/parity.json'), true, flags: JSON_THROW_ON_ERROR)[$group];
    }

    public static function simpleGroups(): array
    {
        return [
            'rupiah' => ['rupiah', Format::rupiah(...)],
            'thousands' => ['thousands', Format::thousands(...)],
            'quantity' => ['quantity', Format::quantity(...)],
            'quantityInput' => ['quantityInput', Format::quantityInput(...)],
            'phone' => ['phone', Phone::normalize(...)],
            'tags' => ['tags', ProductService::normalizeTags(...)],
        ];
    }

    #[DataProvider('simpleGroups')]
    public function test_format_phone_and_tags(string $group, \Closure $function): void
    {
        foreach (self::cases($group) as [$input, $expected]) {
            $this->assertSame($expected, $function($input), $group.': '.json_encode($input));
        }
    }

    public function test_parse(): void
    {
        foreach (['parseRupiah' => Parse::rupiah(...), 'parseQuantity' => Parse::quantity(...)] as $group => $function) {
            foreach (self::cases($group) as [$input, $expected]) {
                $result = $function($input);
                $label = $group.': '.json_encode($input);

                if ($expected === 'invalid') {
                    // Isian salah dikembalikan apa adanya agar ditolak validasi (di perangkat: NaN).
                    $this->assertSame($input, $result, $label);
                } elseif ($expected === null) {
                    $this->assertNull($result, $label);
                } else {
                    $this->assertEquals($expected, $result, $label);
                }
            }
        }
    }

    public function test_limits(): void
    {
        $this->assertSame(self::cases('limits'), ['quantity' => config('shop.max_quantity'), 'price' => config('shop.max_price')]);
    }

    public function test_subtotal(): void
    {
        foreach (self::cases('subtotal') as [$quantity, $price, $discount, $expected]) {
            $this->assertSame($expected, TransactionService::calculateSubtotal($quantity, $price, $discount), "{$quantity} x {$price} - {$discount}");
        }
    }

    public function test_search(): void
    {
        foreach (self::cases('search') as $case) {
            Product::query()->delete();
            foreach ($case['names'] as $name) {
                Product::factory()->create(['name' => $name, 'unit' => 'pcs']);
            }

            $ids = app(ProductSearchService::class)->matchingIds(Product::selectable(), $case['term']);

            $this->assertSame($case['result'], array_map(fn (int $id) => Product::find($id)->name, $ids), $case['term']);
        }
    }
}
