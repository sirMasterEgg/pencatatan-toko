@extends('layouts.app')

@section('title', 'Barang')

@section('content')
    <div class="d-flex justify-content-between align-items-center mb-3">
        <h1 class="h4 mb-0">Barang</h1>
        <div class="d-flex gap-2">
            <a href="{{ route('products.bulk-price.create') }}" class="btn btn-outline-primary btn-sm">Ubah harga massal</a>
            <a href="{{ route('products.create') }}" class="btn btn-primary btn-sm">Tambah barang</a>
        </div>
    </div>

    <form method="GET" action="{{ route('products.index') }}" class="card card-body mb-3">
        <div class="row g-2">
            <div class="col-12">
                <input type="text" name="q" value="{{ request('q') }}" class="form-control" placeholder="Cari nama atau kode" aria-label="Cari">
            </div>
            <div class="col-6">
                <select name="status" class="form-select" aria-label="Status">
                    <option value="">Semua</option>
                    @foreach ($statuses as $status)
                        <option value="{{ $status->value }}" @selected(request('status') === $status->value)>{{ $status->label() }}</option>
                    @endforeach
                </select>
            </div>
            <div class="col-6">
                <select name="sort" class="form-select" aria-label="Urutkan">
                    @foreach ($sorts as $value => $label)
                        <option value="{{ $value }}" @selected($sort === $value)>{{ $label }}</option>
                    @endforeach
                </select>
            </div>
        </div>

        <div class="collapse {{ $filtersOpen ? 'show' : '' }}" id="productFilters">
            <div class="row g-2 mt-0">
                <div class="col-6">
                    <label for="filter-unit" class="form-label small mb-0">Satuan</label>
                    <select id="filter-unit" name="unit" class="form-select">
                        <option value="">Semua satuan</option>
                        @foreach (config('shop.units') as $unit)
                            <option value="{{ $unit }}" @selected(request('unit') === $unit)>{{ $unit }}</option>
                        @endforeach
                    </select>
                </div>
                <div class="col-12">
                    <div class="form-label small mb-1">Tag <span class="text-muted">(pilih satu atau lebih)</span></div>
                    <div class="d-flex flex-wrap gap-1">
                        @forelse ($tags as $tag)
                            <input type="checkbox" class="btn-check" name="tags[]" value="{{ $tag }}" id="filter-tag-{{ $loop->index }}" autocomplete="off" @checked(in_array($tag, $selectedTags, true))>
                            <label class="btn btn-sm btn-outline-secondary rounded-pill" for="filter-tag-{{ $loop->index }}">{{ $tag }}</label>
                        @empty
                            <span class="small text-muted">Belum ada tag.</span>
                        @endforelse
                    </div>
                </div>
                <div class="col-6">
                    <label for="filter-min-price" class="form-label small mb-0">Harga minimal</label>
                    <input type="text" id="filter-min-price" name="min_price" value="{{ \App\Support\Format::thousands(request('min_price')) }}" inputmode="numeric" autocomplete="off" data-rupiah class="form-control @error('min_price') is-invalid @enderror">
                    @error('min_price')<div class="invalid-feedback">{{ $message }}</div>@enderror
                </div>
                <div class="col-6">
                    <label for="filter-max-price" class="form-label small mb-0">Harga maksimal</label>
                    <input type="text" id="filter-max-price" name="max_price" value="{{ \App\Support\Format::thousands(request('max_price')) }}" inputmode="numeric" autocomplete="off" data-rupiah class="form-control @error('max_price') is-invalid @enderror">
                    @error('max_price')<div class="invalid-feedback">{{ $message }}</div>@enderror
                </div>
            </div>
        </div>

        <div class="d-flex gap-2 align-items-center mt-2">
            <button type="submit" class="btn btn-outline-primary">Cari</button>
            <button type="button" class="btn btn-link px-0" data-bs-toggle="collapse" data-bs-target="#productFilters" aria-expanded="{{ $filtersOpen ? 'true' : 'false' }}" aria-controls="productFilters">Filter lainnya</button>
            <a href="{{ route('products.index') }}" class="ms-auto">Reset</a>
        </div>
    </form>

    @if ($products->isEmpty())
        <p class="text-muted">Belum ada barang.</p>
    @else
        {{-- Aksi massal (tugas 42). Kotak centang barang ada di daftar di bawah dan ikut form ini lewat atribut form. --}}
        @php($bulkErrors = collect(['action', 'scope', 'product_ids', 'tags', 'tags.*', 'new_status', 'new_unit'])->map(fn ($key) => $errors->first($key))->filter())
        <form method="POST" action="{{ route('products.bulk-action') }}" id="product-bulk-form" class="card card-body mb-3" data-product-bulk data-total="{{ $products->total() }}">
            @csrf
            <input type="hidden" name="filter_query" value="{{ http_build_query(request()->except('page')) }}">
            <input type="hidden" name="scope" value="selected">
            <div class="d-flex justify-content-between align-items-center mb-2">
                <h2 class="h6 mb-0">Aksi massal</h2>
                <span class="small text-muted" data-bulk-count>0 barang dipilih</span>
            </div>
            @if ($bulkErrors->isNotEmpty())
                <div class="alert alert-danger py-2 small">{{ $bulkErrors->first() }}</div>
            @endif
            <div class="form-check">
                <input type="checkbox" class="form-check-input" id="bulk-check-page" data-check-all="[data-bulk-item]">
                <label class="form-check-label" for="bulk-check-page">Pilih semua di halaman ini</label>
            </div>
            <div class="form-check mb-2">
                <input type="checkbox" class="form-check-input" id="bulk-scope-filtered" name="scope" value="filtered" data-bulk-scope>
                <label class="form-check-label" for="bulk-scope-filtered">Pilih semua {{ $products->total() }} barang hasil filter</label>
            </div>
            <div class="row g-2">
                <div class="col-12 col-md-4">
                    <label for="bulk-action" class="form-label small mb-0">Aksi</label>
                    <select id="bulk-action" name="action" class="form-select">
                        <option value="">Pilih aksi</option>
                        @foreach (\App\Services\ProductBulkService::ACTIONS as $value => $label)
                            <option value="{{ $value }}" @selected(old('action') === $value)>{{ $label }}</option>
                        @endforeach
                    </select>
                </div>
                <div class="col-12 col-md-8 d-none" data-bulk-field="add_tags remove_tags">
                    <label for="bulk-tag-input" class="form-label small mb-0">Tag</label>
                    <div class="form-control d-flex flex-wrap gap-1 align-items-center chip-box" data-chip-input="tags[]">
                        <input type="text" id="bulk-tag-input" class="chip-text" list="bulk-tag-options" autocomplete="off" enterkeyhint="enter" placeholder="Ketik lalu Enter" data-chip-text>
                    </div>
                    <datalist id="bulk-tag-options">
                        @foreach ($tags as $option)
                            <option value="{{ $option }}"></option>
                        @endforeach
                    </datalist>
                </div>
                <div class="col-12 col-md-8 d-none" data-bulk-field="set_status">
                    <label for="bulk-status" class="form-label small mb-0">Status baru</label>
                    <select id="bulk-status" name="new_status" class="form-select">
                        <option value="{{ \App\Enums\ProductStatus::Active->value }}">{{ \App\Enums\ProductStatus::Active->label() }}</option>
                        <option value="{{ \App\Enums\ProductStatus::Inactive->value }}">{{ \App\Enums\ProductStatus::Inactive->label() }}</option>
                    </select>
                </div>
                <div class="col-12 col-md-8 d-none" data-bulk-field="set_unit">
                    <label for="bulk-unit" class="form-label small mb-0">Satuan baru</label>
                    <select id="bulk-unit" name="new_unit" class="form-select">
                        @foreach (config('shop.units') as $unit)
                            <option value="{{ $unit }}">{{ $unit }}</option>
                        @endforeach
                    </select>
                    <div class="form-text">Barang yang sudah dipakai di transaksi dilewati.</div>
                </div>
            </div>
            <button type="submit" class="btn btn-primary mt-2" data-bulk-submit>Terapkan</button>
        </form>

        <div class="list-group mb-3">
            @foreach ($products as $product)
                <div class="list-group-item d-flex gap-2 align-items-start">
                    <input type="checkbox" class="form-check-input mt-1 flex-shrink-0" name="product_ids[]" value="{{ $product->id }}" form="product-bulk-form" aria-label="Pilih {{ $product->name }}" data-bulk-item>
                    <a href="{{ route('products.show', $product) }}" class="flex-grow-1 text-reset text-decoration-none d-flex justify-content-between align-items-start">
                        <div>
                            <div class="fw-semibold">{{ $product->name }}</div>
                            <small class="text-muted">{{ $product->unit }}</small>
                            @if ($sort === 'best_selling')
                                <small class="text-muted">· Terjual {{ \App\Support\Format::quantity($product->sold_quantity) }}</small>
                            @endif
                            @if ($product->tags->isNotEmpty())
                                <div>@include('products._tags', ['tags' => $product->tags])</div>
                            @endif
                        </div>
                        <div class="text-end">
                            <div>{{ $product->currentPrice ? \App\Support\Format::rupiah($product->currentPrice->sell_price) : '-' }}</div>
                            @include('products._badge', ['status' => $product->status])
                        </div>
                    </a>
                </div>
            @endforeach
        </div>
        {{ $products->links() }}
    @endif
@endsection
