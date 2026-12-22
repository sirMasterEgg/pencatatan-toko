<?php

namespace Tests\Feature;

use App\Enums\ProductStatus;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\User;
use App\Services\ProductCsvService;
use App\Services\ProductService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

// Ekspor dan impor barang lewat CSV.
class ProductCsvTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    private function product(string $name, string $unit = 'kg', int $sellPrice = 18000, ?int $costPrice = 15000, array $tags = [], ?string $code = null, ProductStatus $status = ProductStatus::Active): Product
    {
        return app(ProductService::class)->create($name, $unit, $sellPrice, $costPrice, status: $status, tags: $tags, code: $code);
    }

    private function preview(string $csv, string $filename = 'barang.csv'): TestResponse
    {
        return $this->from('/products/import')->post('/products/import/preview', ['file' => UploadedFile::fake()->createWithContent($filename, $csv)]);
    }

    private function row(string $csv): array
    {
        return app(ProductCsvService::class)->plan($csv)['rows'][0];
    }

    public function test_export_downloads_filtered_products(): void
    {
        $this->product('Gula', tags: ['SEMBAKO', 'MANIS'], code: '0012');
        $this->product('Semen', 'sak', 60000, null);

        $response = $this->get('/products/export?unit=kg&sort=name_desc')->assertOk();

        $this->assertStringContainsString('text/csv', (string) $response->headers->get('Content-Type'));
        $this->assertStringContainsString('attachment; filename="barang-', (string) $response->headers->get('Content-Disposition'));
        $this->assertSame(
            "\u{FEFF}Nama,Satuan,Kode,\"Harga jual\",\"Harga modal\",Tag,Status,\"Tambahkan ongkos\",\"Ongkos khusus\"\r\n"
            ."GULA,kg,0012,18000,15000,\"MANIS, SEMBAKO\",Aktif,Tidak,\r\n",
            $response->getContent(),
        );
    }

    public function test_exported_file_can_be_imported_without_changing_anything(): void
    {
        $this->product('Gula "super", 1/2', tags: ['SEMBAKO', 'MANIS'], code: '0012');
        $this->product('=1+1', 'pcs', 500, null, status: ProductStatus::NeedsReview);
        $this->product('Lama\\', 'pcs', status: ProductStatus::Inactive);

        $csv = (string) $this->get('/products/export')->getContent();
        $this->assertStringContainsString("'=1+1", $csv);

        $this->preview($csv)->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('products/import-preview')
            ->where('counts', ['create' => 0, 'update' => 0, 'unchanged' => 3, 'error' => 0])
            ->where('rows', []));
    }

    public function test_preview_saves_nothing_and_store_creates_and_updates(): void
    {
        $gula = $this->product('Gula', tags: ['SEMBAKO'], code: 'G1');
        $csv = "Nama;Satuan;Harga jual;Harga modal;Tag;Warna\n"
            ."gula;KG;19.000;;\"Manis, sembako\";putih\n"
            ."Garam;pcs;Rp3.000;2.500;Dapur;\n"
            ."Kopi;ember;5000;;;\n";

        $csvProp = '';
        $this->preview($csv)->assertOk()->assertInertia(function (Assert $page) use (&$csvProp) {
            $page->where('counts', ['create' => 1, 'update' => 1, 'unchanged' => 0, 'error' => 1])
                ->where('ignored', ['Warna'])
                ->where('rows.0.changes', [
                    ['label' => 'Harga jual', 'from' => 'Rp18.000', 'to' => 'Rp19.000'],
                    ['label' => 'Tag', 'from' => 'SEMBAKO', 'to' => 'MANIS, SEMBAKO'],
                ])
                ->where('rows.2.line', 4)
                ->missing('rows.0.product')
                ->missing('rows.0.values');
            $csvProp = $page->toArray()['props']['csv'];
        });
        $this->assertSame(1, Product::query()->count());
        $this->assertSame(1, ProductPrice::query()->count());

        $this->post('/products/import', ['csv' => $csvProp])
            ->assertRedirect('/products')
            ->assertSessionHas('success', 'Impor selesai: 1 barang baru, 1 barang diperbarui. 1 baris dilewati.');

        $gula->refresh();
        $this->assertSame('G1', $gula->code);
        $this->assertSame(['MANIS', 'SEMBAKO'], $gula->tags->pluck('name')->all());
        // Riwayat harga bertambah, baris lama tetap, harga modal kosong tidak menghapus harga modal.
        $this->assertSame([18000, 19000], $gula->prices()->orderBy('id')->pluck('sell_price')->all());
        $this->assertSame(15000, $gula->currentPrice?->cost_price);
        $this->assertSame('Impor CSV', $gula->currentPrice->note);

        $garam = Product::query()->where('name', 'GARAM')->firstOrFail();
        $this->assertSame(ProductStatus::Active, $garam->status);
        $this->assertSame(3000, $garam->currentPrice?->sell_price);
        $this->assertSame(2500, $garam->currentPrice->cost_price);

        // Diimpor dua kali: tidak ada yang berubah lagi.
        $this->post('/products/import', ['csv' => $csvProp]);
        $this->assertSame(2, Product::query()->count());
        $this->assertSame(3, ProductPrice::query()->count());
    }

    public function test_details_are_updated_without_adding_a_price(): void
    {
        $product = $this->product('Gula', status: ProductStatus::NeedsReview);

        $this->post('/products/import', ['csv' => "Nama,Satuan,Kode,Status,Tambahkan ongkos,Ongkos khusus\nGULA,kg,G9,aktif,ya,0"])
            ->assertSessionHasNoErrors();

        $product->refresh();
        $this->assertSame('G9', $product->code);
        $this->assertSame(ProductStatus::Active, $product->status);
        $this->assertTrue($product->include_handling_cost);
        $this->assertSame(0, $product->handling_cost_override);
        $this->assertSame(1, $product->prices()->count());
    }

    #[DataProvider('invalidRows')]
    public function test_bad_rows_are_skipped_with_a_reason(string $csv, string $message): void
    {
        $this->product('Gula', code: 'G1');

        $row = $this->row($csv);

        $this->assertSame('error', $row['type']);
        $this->assertStringContainsString($message, implode(' ', $row['errors']));
    }

    public static function invalidRows(): array
    {
        return [
            'tanpa nama' => ["Nama,Satuan,Harga jual\n,kg,1000", 'Nama wajib diisi.'],
            'tanpa satuan' => ["Nama,Satuan,Harga jual\nKopi,,1000", 'Satuan wajib diisi.'],
            'satuan asing' => ["Nama,Satuan,Harga jual\nKopi,ember,1000", 'Satuan "ember" tidak dikenal.'],
            'baru tanpa harga' => ["Nama,Satuan\nKopi,kg", 'Harga jual wajib diisi'],
            'harga bukan angka' => ["Nama,Satuan,Harga jual\nKopi,kg,murah", 'Harga jual "murah" bukan angka'],
            'harga pecahan' => ["Nama,Satuan,Harga jual\nKopi,kg,1500.5", 'bukan angka rupiah'],
            'harga minus' => ["Nama,Satuan,Harga jual\nKopi,kg,-1500", 'bukan angka rupiah'],
            'harga terlalu besar' => ["Nama,Satuan,Harga jual\nKopi,kg,1000000000", 'tidak boleh lebih dari Rp999.999.999'],
            'kode barang lain' => ["Nama,Satuan,Harga jual,Kode\nKopi,kg,1000,g1", 'sudah dipakai barang lain'],
            'kode dibulatkan Excel' => ["Nama;Satuan;Harga jual;Kode\nKopi;kg;1000;8,99E+12", 'sudah diubah oleh Excel'],
            'status asing' => ["Nama,Satuan,Harga jual,Status\nKopi,kg,1000,Digabung", 'Status "Digabung" tidak dikenal.'],
            'ongkos bukan ya tidak' => ["Nama,Satuan,Harga jual,Tambahkan ongkos\nKopi,kg,1000,mungkin", 'Ya atau Tidak'],
            'tag terlalu banyak' => ["Nama,Satuan,Harga jual,Tag\nKopi,kg,1000,\"a,b,c,d,e,f,g,h,i,j,k\"", 'Tag paling banyak 10.'],
        ];
    }

    public function test_duplicate_rows_and_codes_in_the_file_are_skipped(): void
    {
        $rows = app(ProductCsvService::class)->plan("Nama,Satuan,Harga jual,Kode\nKopi,kg,1000,K1\n\nkopi,KG,2000,\nTeh,kg,1000,k1")['rows'];

        $this->assertSame(['create', 'error', 'error'], array_column($rows, 'type'));
        $this->assertSame(['Nama dan satuan sama dengan baris 2.'], $rows[1]['errors']);
        $this->assertSame(4, $rows[1]['line']);
        $this->assertSame(['Kode "k1" sama dengan baris 2.'], $rows[2]['errors']);
    }

    #[DataProvider('moneyFormats')]
    public function test_money_from_spreadsheets_is_read_correctly(string $text, int $expected): void
    {
        $this->assertSame($expected, $this->row("Nama\tSatuan\tHarga jual\nKopi\tkg\t{$text}")['values']['sell_price']);
    }

    public static function moneyFormats(): array
    {
        return [
            ['15000', 15000], ['15.000', 15000], ['15,000', 15000], ['Rp15.000', 15000], ['Rp 1.500.000', 1500000],
            ['15000.00', 15000], ['15.000,00', 15000], ['15,000.00', 15000], ['0', 0], ['100', 100], ['1500', 1500],
        ];
    }

    public function test_inactive_product_is_matched_but_active_one_wins(): void
    {
        $old = $this->product('Gula', status: ProductStatus::Inactive);
        $this->assertSame($old->id, $this->row("Nama,Satuan\nGula,kg")['product']?->id);

        $new = $this->product('Gula');
        $this->assertSame($new->id, $this->row("Nama,Satuan\nGula,kg")['product']?->id);
    }

    public function test_files_in_other_encodings_are_read(): void
    {
        $csv = "Nama,Satuan,Harga jual\nKopi Café,kg,1000\n";

        foreach (["\u{FEFF}".$csv, mb_convert_encoding($csv, 'Windows-1252', 'UTF-8'), "\xFF\xFE".mb_convert_encoding($csv, 'UTF-16LE', 'UTF-8')] as $content) {
            $this->preview($content)->assertOk()->assertInertia(fn (Assert $page) => $page->where('rows.0.name', 'KOPI CAFÉ'));
        }
    }

    public function test_unusable_files_are_rejected(): void
    {
        $this->post('/products/import/preview')->assertSessionHasErrors(['file' => 'Pilih file CSV.']);
        $this->preview('x', 'barang.xlsx')->assertRedirect('/products/import')->assertSessionHasErrors('file');
        $this->preview("Barang,Harga\nGula,1000")->assertSessionHasErrors(['file' => 'Kolom Nama dan Satuan tidak ditemukan di baris pertama file.']);
        $this->preview("Nama,Satuan\n,\n")->assertSessionHasErrors(['file' => 'File tidak berisi barang.']);
        $this->preview("Nama,Satuan\n".str_repeat("Gula,kg\n", ProductCsvService::MAX_ROWS + 1))->assertSessionHasErrors('file');

        $this->post('/products/import', ['csv' => 'rusak'])->assertRedirect('/products/import')->assertSessionHasErrors('file');
    }

    public function test_pages_open_and_require_login(): void
    {
        $this->get('/products/import')->assertOk()->assertInertia(fn (Assert $page) => $page->component('products/import'));
        $this->get('/products/import/preview')->assertRedirect('/products/import');

        auth()->logout();
        foreach (['/products/import', '/products/export'] as $url) {
            $this->get($url)->assertRedirect('/login');
        }
    }
}
