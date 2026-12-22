<?php

namespace Tests\Feature;

use App\Enums\ProductStatus;
use App\Models\Product;
use App\Models\ProductCompletion;
use App\Models\User;
use App\Services\ProductService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

// Halaman sementara "Lengkapi data barang": satu barang per layar, lewati, draf, simpan.
class ProductCompletionTest extends TestCase
{
    use RefreshDatabase;

    private ProductService $products;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());
        $this->products = app(ProductService::class);
    }

    private function assertNext(?Product $product): void
    {
        $this->get('/products/complete')->assertOk()->assertInertia(fn (Assert $page) => $product === null
            ? $page->component('products/complete')->where('product', null)
            : $page->component('products/complete')->where('product.product.id', $product->id));
    }

    public function test_only_incomplete_products_are_offered_in_name_order(): void
    {
        $this->products->create('Lengkap', 'pcs', 1000, tags: ['Sembako']);
        $this->products->create('Nonaktif', 'pcs', 1000, status: ProductStatus::Inactive);
        $review = $this->products->create('Beta', 'pcs', 1000, status: ProductStatus::NeedsReview, tags: ['Sembako']);
        $noTag = $this->products->create('Alfa', 'pcs', 1000);

        $this->get('/products/complete')->assertInertia(fn (Assert $page) => $page
            ->component('products/complete')
            ->where('product.product.id', $noTag->id)
            ->where('product.missing', ['Belum ada tag'])
            ->where('product.form.tags', [])
            ->where('counts', ['remaining' => 2, 'drafts' => 0, 'skipped' => 0])
            ->where('tagOptions', ['SEMBAKO']));

        $this->post("/products/complete/{$noTag->id}/skip")->assertRedirect('/products/complete');
        $this->assertNext($review);
    }

    public function test_skipped_and_draft_products_come_back_after_the_others(): void
    {
        $a = $this->products->create('A', 'pcs', 1000);
        $b = $this->products->create('B', 'pcs', 1000);
        $c = $this->products->create('C', 'pcs', 1000);

        $this->post("/products/complete/{$a->id}/skip");
        $this->travel(1)->seconds();
        $this->put("/products/complete/{$b->id}/draft", ['name' => 'B baru', 'unit' => 'kg', 'code' => 'X1', 'tags' => ['Ikan', 'ikan']])
            ->assertRedirect('/products/complete');

        // Draf tidak mengubah barang.
        $this->assertSame('B', $b->fresh()->name);
        $this->assertNext($c);

        $this->post("/products/complete/{$c->id}/skip");
        $this->travel(1)->seconds();

        // Semua sudah pernah disentuh: yang paling lama lebih dulu (A dilewati, lalu B draf, lalu C).
        $this->get('/products/complete')->assertInertia(fn (Assert $page) => $page
            ->where('product.product.id', $a->id)
            ->where('product.was_skipped', true)
            ->where('counts', ['remaining' => 3, 'drafts' => 1, 'skipped' => 2]));

        $this->post("/products/complete/{$a->id}/skip");
        $this->get('/products/complete')->assertInertia(fn (Assert $page) => $page
            ->where('product.product.id', $b->id)
            ->where('product.is_draft', true)
            ->where('product.form', ['name' => 'B baru', 'unit' => 'kg', 'code' => 'X1', 'tags' => ['IKAN'], 'cost_price' => '', 'include_handling_cost' => false, 'handling_cost_override' => '']));
    }

    public function test_save_applies_the_form_marks_reviewed_and_clears_the_draft(): void
    {
        $product = $this->products->create('gula', 'pcs', 1000, status: ProductStatus::NeedsReview);
        $this->put("/products/complete/{$product->id}/draft", ['name' => 'gula', 'unit' => 'pcs', 'tags' => ['Sembako']]);

        $this->put("/products/complete/{$product->id}", ['name' => 'gula pasir', 'unit' => 'kg', 'code' => 'G1', 'tags' => ['Sembako', 'Dapur']])
            ->assertRedirect('/products/complete')
            ->assertSessionHas('success');

        $product->refresh();
        $this->assertSame('GULA PASIR', $product->name);
        $this->assertSame('kg', $product->unit);
        $this->assertSame('G1', $product->code);
        $this->assertSame(ProductStatus::Active, $product->status);
        $this->assertSame(['DAPUR', 'SEMBAKO'], $product->tags->pluck('name')->all());
        $this->assertSame(0, ProductCompletion::count());
        $this->assertNext(null);
    }

    public function test_save_needs_at_least_one_tag_and_keeps_update_rules(): void
    {
        $product = $this->products->create('Teh', 'pcs', 1000);
        $this->products->create('Kopi', 'pcs', 1000, tags: ['Minuman']);

        $this->put("/products/complete/{$product->id}", ['name' => 'Teh', 'unit' => 'pcs', 'tags' => ['  ']])
            ->assertSessionHasErrors(['tags' => 'Isi minimal satu tag.']);

        $this->put("/products/complete/{$product->id}", ['name' => 'kopi', 'unit' => 'pcs', 'tags' => ['Minuman']])
            ->assertSessionHasErrors(['name' => 'Barang dengan nama dan satuan ini sudah ada.']);

        $this->assertSame([], $product->fresh()->tags->pluck('name')->all());
    }

    public function test_cost_price_adds_a_price_row_with_the_same_sell_price(): void
    {
        $product = $this->products->create('Pakan', 'kg', 10000, 8000);

        $this->get('/products/complete')->assertInertia(fn (Assert $page) => $page
            ->where('product.form.cost_price', '8.000'));

        // Draf menyimpan harga modal tanpa menambah riwayat harga.
        $this->put("/products/complete/{$product->id}/draft", ['name' => 'Pakan', 'unit' => 'kg', 'tags' => ['Pakan'], 'cost_price' => '8.500']);
        $this->assertSame(1, $product->prices()->count());
        $this->get('/products/complete')->assertInertia(fn (Assert $page) => $page
            ->where('product.form.cost_price', '8.500'));

        $this->travel(1)->minutes();
        $this->put("/products/complete/{$product->id}", ['name' => 'Pakan', 'unit' => 'kg', 'tags' => ['Pakan'], 'cost_price' => '8.500'])
            ->assertSessionHasNoErrors();

        $latest = $product->prices()->latest('id')->first();
        $this->assertSame(2, $product->prices()->count());
        $this->assertSame(10000, (int) $latest->sell_price);
        $this->assertSame(8500, (int) $latest->cost_price);
    }

    public function test_unchanged_cost_price_adds_no_price_row(): void
    {
        $product = $this->products->create('Jagung', 'kg', 5000, 4000);

        $this->put("/products/complete/{$product->id}", ['name' => 'Jagung', 'unit' => 'kg', 'tags' => ['Bahan'], 'cost_price' => '4.000'])
            ->assertSessionHasNoErrors();

        $this->assertSame(1, $product->prices()->count());
    }

    public function test_drafts_page_lists_drafts_and_opens_one_directly(): void
    {
        $first = $this->products->create('A', 'pcs', 1000);
        $draft = $this->products->create('B', 'pcs', 1000);
        $this->put("/products/complete/{$draft->id}/draft", ['name' => 'B baru', 'unit' => 'pcs', 'tags' => ['ikan'], 'cost_price' => '700']);

        $this->get('/products/complete/drafts')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('products/complete-drafts')
            ->has('drafts', 1)
            ->where('drafts.0.id', $draft->id)
            ->where('drafts.0.name', 'B')
            ->where('drafts.0.draft_name', 'B baru')
            ->where('drafts.0.tags', ['IKAN'])
            ->where('drafts.0.cost_price', '700'));

        // Tanpa ?product barang berikutnya di antrean (A), dengan ?product barang draf itu.
        $this->assertNext($first);
        $this->get("/products/complete?product={$draft->id}")->assertInertia(fn (Assert $page) => $page
            ->where('product.product.id', $draft->id)
            ->where('product.is_draft', true));

        // Barang yang sudah disimpan tidak ada lagi di daftar draf.
        $this->put("/products/complete/{$draft->id}", ['name' => 'B', 'unit' => 'pcs', 'tags' => ['ikan']]);
        $this->get('/products/complete/drafts')->assertInertia(fn (Assert $page) => $page->has('drafts', 0));
    }

    public function test_handling_cost_toggle_is_kept_in_draft_and_saved(): void
    {
        $product = $this->products->create('Semen', 'sak', 60000, 50000, status: ProductStatus::NeedsReview);

        $this->get('/products/complete')->assertInertia(fn (Assert $page) => $page
            ->where('product.form.include_handling_cost', false));

        $this->put("/products/complete/{$product->id}/draft", ['name' => 'Semen', 'unit' => 'sak', 'tags' => ['Bangunan'], 'include_handling_cost' => true, 'handling_cost_override' => '1.250']);
        $this->assertFalse($product->fresh()->include_handling_cost);

        $this->get("/products/complete?product={$product->id}")->assertInertia(fn (Assert $page) => $page
            ->where('product.form.include_handling_cost', true)
            ->where('product.form.handling_cost_override', '1.250'));

        $this->put("/products/complete/{$product->id}", ['name' => 'Semen', 'unit' => 'sak', 'tags' => ['Bangunan'], 'cost_price' => '50.000', 'include_handling_cost' => true, 'handling_cost_override' => '1.250'])
            ->assertRedirect('/products/complete');
        $this->assertTrue($product->fresh()->include_handling_cost);
        $this->assertSame(1250, $product->fresh()->handling_cost_override);
    }

    public function test_merged_products_are_rejected(): void
    {
        $product = $this->products->create('Lama', 'pcs', 1000);
        $product->update(['status' => ProductStatus::Merged]);

        $this->post("/products/complete/{$product->id}/skip")->assertNotFound();
        $this->assertSame(0, Product::query()->whereHas('completion')->count());
    }
}
