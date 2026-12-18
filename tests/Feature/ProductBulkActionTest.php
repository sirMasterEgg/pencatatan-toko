<?php

namespace Tests\Feature;

use App\Enums\ProductStatus;
use App\Models\Product;
use App\Models\ProductPrice;
use App\Models\Tag;
use App\Models\User;
use App\Services\ProductService;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ProductBulkActionTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
    }

    private function product(string $name, string $unit = 'pcs', array $tags = [], ProductStatus $status = ProductStatus::Active, int $price = 1000): Product
    {
        $product = Product::factory()->create(['name' => $name, 'unit' => $unit, 'status' => $status]);
        ProductPrice::factory()->for($product)->create(['sell_price' => $price, 'effective_from' => now()->subDay()]);
        app(ProductService::class)->syncTags($product, $tags);

        return $product;
    }

    private function bulk(array $data)
    {
        return $this->from('/products')->post('/products/bulk-action', array_merge(['scope' => 'selected'], $data));
    }

    private function tagsOf(Product $product): array
    {
        return $product->fresh()->tags->pluck('name')->all();
    }

    public function test_list_shows_checkboxes_and_bulk_form(): void
    {
        $gula = $this->product('GULA');

        $this->get('/products')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('products.data.0.id', $gula->id)
                ->where('products.total', 1)
                ->where('bulkActions', [
                    ['value' => 'add_tags', 'label' => 'Tambah tag'],
                    ['value' => 'remove_tags', 'label' => 'Hapus tag'],
                    ['value' => 'set_status', 'label' => 'Ubah status'],
                    ['value' => 'mark_reviewed', 'label' => 'Tandai sudah diperiksa'],
                    ['value' => 'set_unit', 'label' => 'Ubah satuan'],
                ]));
    }

    public function test_add_tags_keeps_existing_tags_and_spelling(): void
    {
        Tag::create(['name' => 'Sembako']);
        $gula = $this->product('GULA', tags: ['Dapur']);
        $teh = $this->product('TEH', tags: ['Sembako']);
        $kopi = $this->product('KOPI');

        $this->bulk(['action' => 'add_tags', 'product_ids' => [$gula->id, $teh->id], 'tags' => ['SEMBAKO', ' Promo ']])
            ->assertRedirect('/products')
            ->assertSessionHas('success', '2 barang diubah.');

        $this->assertSame(['Dapur', 'Promo', 'Sembako'], $this->tagsOf($gula));
        $this->assertSame(['Promo', 'Sembako'], $this->tagsOf($teh));
        $this->assertSame([], $this->tagsOf($kopi));
        $this->assertSame(3, Tag::count());
    }

    public function test_add_tags_skips_product_that_would_have_more_than_ten_tags(): void
    {
        $full = $this->product('PENUH', tags: array_map(fn ($i) => 'T'.$i, range(1, 10)));
        $gula = $this->product('GULA');

        $this->bulk(['action' => 'add_tags', 'product_ids' => [$full->id, $gula->id], 'tags' => ['Baru']])
            ->assertSessionHas('success', '1 barang diubah. 1 barang dilewati: tag akan lebih dari 10 (1).');

        $this->assertCount(10, $this->tagsOf($full));
        $this->assertSame(['Baru'], $this->tagsOf($gula));
    }

    public function test_remove_tags_ignores_letter_case_and_keeps_other_tags(): void
    {
        $gula = $this->product('GULA', tags: ['Sembako', 'Promo']);
        $teh = $this->product('TEH', tags: ['Minuman']);

        $this->bulk(['action' => 'remove_tags', 'product_ids' => [$gula->id, $teh->id], 'tags' => ['promo']])
            ->assertSessionHas('success', '1 barang diubah.');

        $this->assertSame(['Sembako'], $this->tagsOf($gula));
        $this->assertSame(['Minuman'], $this->tagsOf($teh));
    }

    public function test_set_status_includes_needs_review_products(): void
    {
        $gula = $this->product('GULA');
        $teh = $this->product('TEH', status: ProductStatus::NeedsReview);
        $kopi = $this->product('KOPI', status: ProductStatus::Inactive);

        $this->bulk(['action' => 'set_status', 'new_status' => 'inactive', 'product_ids' => [$gula->id, $teh->id, $kopi->id]])
            ->assertSessionHas('success', '2 barang diubah.');

        $this->assertSame(ProductStatus::Inactive, $gula->fresh()->status);
        $this->assertSame(ProductStatus::Inactive, $teh->fresh()->status);
        $this->assertSame(ProductStatus::Inactive, $kopi->fresh()->status);
    }

    public function test_mark_reviewed_only_changes_needs_review_products(): void
    {
        $teh = $this->product('TEH', status: ProductStatus::NeedsReview);
        $kopi = $this->product('KOPI', status: ProductStatus::Inactive);

        $this->bulk(['action' => 'mark_reviewed', 'product_ids' => [$teh->id, $kopi->id]])
            ->assertSessionHas('success', '1 barang diubah.');

        $this->assertSame(ProductStatus::Active, $teh->fresh()->status);
        $this->assertSame(ProductStatus::Inactive, $kopi->fresh()->status);
    }

    public function test_set_unit_skips_used_products_and_duplicates(): void
    {
        $used = $this->product('BERAS', 'pcs');
        app(TransactionService::class)->create([
            'transacted_at' => now()->subHour()->format('Y-m-d H:i'),
            'payment_status' => 'paid',
            'customer' => null,
            'items' => [['product_id' => $used->id, 'quantity' => 1, 'unit_price' => 1000]],
        ]);
        $this->product('GULA', 'kg');
        $gulaPcs = $this->product('GULA', 'pcs');
        $teh = $this->product('TEH', 'pcs');
        $kopi = $this->product('KOPI', 'kg');

        $this->bulk(['action' => 'set_unit', 'new_unit' => 'kg', 'product_ids' => [$used->id, $gulaPcs->id, $teh->id, $kopi->id]])
            ->assertSessionHas('success', '1 barang diubah. 2 barang dilewati: sudah dipakai di transaksi (1), sudah ada barang dengan nama dan satuan itu (1).');

        $this->assertSame('pcs', $used->fresh()->unit);
        $this->assertSame('pcs', $gulaPcs->fresh()->unit);
        $this->assertSame('kg', $teh->fresh()->unit);
        $this->assertSame('kg', $kopi->fresh()->unit);
    }

    public function test_filtered_scope_changes_every_matching_product_on_all_pages(): void
    {
        foreach (range(1, 25) as $i) {
            $this->product('SABUN '.$i, tags: ['Kebersihan']);
        }
        $gula = $this->product('GULA', tags: ['Sembako']);

        $this->bulk([
            'action' => 'set_status',
            'new_status' => 'inactive',
            'scope' => 'filtered',
            'filter_query' => 'tags%5B0%5D=Kebersihan&sort=name_desc',
            'product_ids' => [$gula->id], // diabaikan jika semua hasil filter dipilih
        ])->assertRedirect('/products?tags%5B0%5D=Kebersihan&sort=name_desc')
            ->assertSessionHas('success', '25 barang diubah.');

        $this->assertSame(25, Product::where('status', ProductStatus::Inactive)->count());
        $this->assertSame(ProductStatus::Active, $gula->fresh()->status);
    }

    public function test_filtered_scope_uses_search_and_price_filters(): void
    {
        $murah = $this->product('SABUN MURAH', price: 3000);
        $mahal = $this->product('SABUN MAHAL', price: 30000);
        $gula = $this->product('GULA', price: 3000);

        $this->bulk([
            'action' => 'add_tags',
            'tags' => ['Promo'],
            'scope' => 'filtered',
            'filter_query' => 'q=sabun&max_price=10.000',
        ])->assertSessionHas('success', '1 barang diubah.');

        $this->assertSame(['Promo'], $this->tagsOf($murah));
        $this->assertSame([], $this->tagsOf($mahal));
        $this->assertSame([], $this->tagsOf($gula));
    }

    public function test_validation_messages(): void
    {
        $gula = $this->product('GULA');

        $this->bulk(['product_ids' => [$gula->id]])->assertSessionHasErrors(['action' => 'Pilih aksi.']);
        $this->bulk(['action' => 'mark_reviewed'])->assertSessionHasErrors(['product_ids' => 'Pilih minimal satu barang.']);
        $this->bulk(['action' => 'add_tags', 'product_ids' => [$gula->id]])->assertSessionHasErrors(['tags' => 'Isi minimal satu tag.']);
        $this->bulk(['action' => 'add_tags', 'product_ids' => [$gula->id], 'tags' => [' ']])->assertSessionHasErrors(['tags' => 'Isi minimal satu tag.']);
        $this->bulk(['action' => 'set_status', 'product_ids' => [$gula->id]])->assertSessionHasErrors(['new_status' => 'Pilih status.']);
        $this->bulk(['action' => 'set_status', 'new_status' => 'merged', 'product_ids' => [$gula->id]])->assertSessionHasErrors('new_status');
        $this->bulk(['action' => 'set_unit', 'product_ids' => [$gula->id]])->assertSessionHasErrors(['new_unit' => 'Pilih satuan.']);
        $this->bulk(['action' => 'add_tags', 'product_ids' => [$gula->id], 'tags' => [str_repeat('a', 51)]])
            ->assertSessionHasErrors(['tags.0' => 'Nama tag paling banyak 50 huruf.']);
    }

    public function test_list_shows_bulk_error(): void
    {
        $gula = $this->product('GULA');

        $this->bulk(['action' => 'set_unit', 'product_ids' => [$gula->id]]);

        $this->get('/products')->assertOk()->assertInertia(fn (Assert $page) => $page->where('errors.new_unit', 'Pilih satuan.'));
    }

    public function test_merged_or_unknown_products_are_not_changed(): void
    {
        $merged = $this->product('LAMA', status: ProductStatus::Merged);

        $this->bulk(['action' => 'set_status', 'new_status' => 'inactive', 'product_ids' => [$merged->id, 99999]])
            ->assertSessionHasErrors(['product_ids' => 'Pilih minimal satu barang.']);

        $this->bulk(['action' => 'set_status', 'new_status' => 'inactive', 'scope' => 'filtered', 'filter_query' => 'status=merged'])
            ->assertSessionHasErrors(['product_ids' => 'Pilih minimal satu barang.']);

        $this->assertSame(ProductStatus::Merged, $merged->fresh()->status);
    }

    public function test_nothing_changed_message(): void
    {
        $gula = $this->product('GULA');

        $this->bulk(['action' => 'mark_reviewed', 'product_ids' => [$gula->id]])
            ->assertSessionHas('success', 'Tidak ada barang yang berubah.');
    }
}
