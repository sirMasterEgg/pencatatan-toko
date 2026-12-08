<div>
    <form wire:submit="save">
        <div class="card mb-3">
            <div class="card-body">
                <p class="small text-muted mb-2">Satu baris untuk satu barang. Baris dengan nomor nota yang sama menjadi satu transaksi. Tanggal, pelanggan, jenis penjualan, dan status bayar diisi di baris pertama nota.</p>
                <div class="row g-2">
                    <div class="col-6 col-lg-3">
                        <label for="defaultPaymentStatus" class="form-label small mb-0">Status bayar bawaan</label>
                        <select id="defaultPaymentStatus" class="form-select form-select-sm" wire:model.live="defaultPaymentStatus">
                            @foreach ($paymentStatuses as $option)
                                <option value="{{ $option->value }}">{{ $option->label() }}</option>
                            @endforeach
                        </select>
                    </div>
                </div>
            </div>
        </div>

        @if ($draftSavedAt !== null)
            <div class="alert alert-info d-flex flex-wrap justify-content-between align-items-center gap-2" data-draft-info>
                <span>Draf tersimpan {{ $draftSavedAt }}. Buka halaman ini lagi kapan saja untuk melanjutkan.</span>
                <button type="button" class="btn btn-outline-danger btn-sm" wire:click="discardDraft" wire:confirm="Buang draf? Semua isian tabel akan dikosongkan.">Buang draf</button>
            </div>
        @endif

        @if (count($saved) > 0)
            <div class="alert alert-success">
                {{ count($saved) }} transaksi tersimpan:
                @foreach ($saved as $t)
                    <a href="{{ route('transactions.show', $t['id']) }}" wire:key="saved-{{ $t['id'] }}">{{ $t['number'] }}</a>@if (! $loop->last), @endif
                @endforeach
            </div>
        @endif
        @error('rows') <div class="alert alert-danger">{{ $message }}</div> @enderror

        <div class="row g-2 d-none d-lg-flex small fw-semibold text-muted px-2 mb-1">
            <div class="col-lg-1">Nota</div>
            <div class="col-lg-2">Tanggal</div>
            <div class="col-lg-3">Pelanggan</div>
            <div class="col-lg-3">Barang</div>
            <div class="col-lg-1">Jumlah</div>
            <div class="col-lg-2">Harga satuan</div>
        </div>

        @foreach ($rows as $i => $row)
            @php($n = $i + 1)
            <div class="border rounded bg-white p-2 mb-2" wire:key="bulk-row-{{ $i }}-{{ $row['key'] }}">
                <div class="row g-2 align-items-start">
                    <div class="col-4 col-lg-1">
                        <label class="form-label small mb-0 d-lg-none">Nota</label>
                        <input type="text" class="form-control @error("rows.$i.nota") is-invalid @enderror" aria-label="Nota baris {{ $n }}" inputmode="numeric" autocomplete="off" wire:model.live.blur="rows.{{ $i }}.nota">
                        @error("rows.$i.nota") <div class="invalid-feedback">{{ $message }}</div> @enderror
                        <button type="button" class="btn btn-link btn-sm text-danger px-0" wire:click="removeRow({{ $i }})">Hapus</button>
                    </div>

                    @if (isset($headers[$i]))
                        <div class="col-8 col-lg-2">
                            <label class="form-label small mb-0 d-lg-none">Tanggal</label>
                            <input type="date" class="form-control @error("rows.$i.date") is-invalid @enderror" aria-label="Tanggal baris {{ $n }}" max="{{ now()->format('Y-m-d') }}" wire:model.live="rows.{{ $i }}.date">
                            @error("rows.$i.date") <div class="invalid-feedback">{{ $message }}</div> @enderror
                        </div>
                        <div class="col-12 col-lg-3">
                            <label class="form-label small mb-0 d-lg-none">Pelanggan</label>
                            @if ($row['customer_id'] !== null)
                                <div class="d-flex justify-content-between align-items-center gap-2">
                                    <span class="small">{{ $row['customer_label'] }}</span>
                                    <button type="button" class="btn btn-outline-secondary btn-sm" wire:click="clearCustomer({{ $i }})">Ganti</button>
                                </div>
                            @else
                                <input type="text" class="form-control @error("rows.$i.customer_search") is-invalid @enderror" aria-label="Pelanggan baris {{ $n }}" placeholder="Pembeli umum" autocomplete="off" wire:model.live.debounce.300ms="rows.{{ $i }}.customer_search">
                                @error("rows.$i.customer_search") <div class="invalid-feedback">{{ $message }}</div> @enderror
                                @if (count($row['customer_results']) > 0)
                                    <div class="list-group mt-1">
                                        @foreach ($row['customer_results'] as $c)
                                            <button type="button" class="list-group-item list-group-item-action small" wire:key="bulk-cust-{{ $row['key'] }}-{{ $c['id'] }}" wire:click="selectCustomer({{ $i }}, {{ $c['id'] }})">
                                                {{ $c['label'] }}@if ($c['phone']) <span class="text-muted">({{ $c['phone'] }})</span>@endif
                                            </button>
                                        @endforeach
                                    </div>
                                @endif
                            @endif
                            <div class="row g-1 mt-1">
                                <div class="col-6">
                                    <select class="form-select form-select-sm @error("rows.$i.sale_type") is-invalid @enderror" aria-label="Jenis penjualan baris {{ $n }}" wire:model="rows.{{ $i }}.sale_type">
                                        @foreach ($saleTypes as $option)
                                            <option value="{{ $option->value }}">{{ $option->label() }}</option>
                                        @endforeach
                                    </select>
                                </div>
                                <div class="col-6">
                                    <select class="form-select form-select-sm @error("rows.$i.payment_status") is-invalid @enderror" aria-label="Status bayar baris {{ $n }}" wire:model="rows.{{ $i }}.payment_status">
                                        @foreach ($paymentStatuses as $option)
                                            <option value="{{ $option->value }}">{{ $option->label() }}</option>
                                        @endforeach
                                    </select>
                                </div>
                            </div>
                        </div>
                    @else
                        <div class="col-8 col-lg-5">
                            <div class="form-control-plaintext small text-muted">Ikut nota {{ $row['nota'] }}</div>
                        </div>
                    @endif

                    <div class="col-12 col-lg-3">
                        <label class="form-label small mb-0 d-lg-none">Barang</label>
                        @if ($row['product_id'] !== null)
                            <div class="d-flex justify-content-between align-items-center gap-2">
                                <span class="small fw-semibold">{{ $row['name'] }} <span class="text-muted fw-normal">({{ $row['unit'] }})</span></span>
                                <button type="button" class="btn btn-outline-secondary btn-sm" wire:click="clearProduct({{ $i }})">Ganti</button>
                            </div>
                        @else
                            <input type="text" class="form-control @error("rows.$i.product_search") is-invalid @enderror" aria-label="Barang baris {{ $n }}" placeholder="Ketik nama barang" autocomplete="off" wire:model.live.debounce.300ms="rows.{{ $i }}.product_search">
                            @error("rows.$i.product_search") <div class="invalid-feedback">{{ $message }}</div> @enderror
                            @if (count($row['product_results']) > 0)
                                @include('livewire._product-results', ['results' => $row['product_results'], 'i' => $i, 'keyPrefix' => 'bulk-res-'.$row['key']])
                            @endif
                        @endif
                    </div>

                    <div class="col-4 col-lg-1">
                        <label class="form-label small mb-0 d-lg-none">Jumlah</label>
                        <input type="text" class="form-control @error("rows.$i.quantity") is-invalid @enderror" aria-label="Jumlah baris {{ $n }}"
                               inputmode="{{ in_array($row['unit'], $decimalUnits, true) ? 'decimal' : 'numeric' }}" autocomplete="off" data-clear-default="1" wire:model.live.blur="rows.{{ $i }}.quantity">
                        @error("rows.$i.quantity") <div class="invalid-feedback">{{ $message }}</div> @enderror
                    </div>

                    <div class="col-8 col-lg-2">
                        <label class="form-label small mb-0 d-lg-none">Harga satuan</label>
                        <input type="text" class="form-control @error("rows.$i.unit_price") is-invalid @enderror" aria-label="Harga baris {{ $n }}" inputmode="numeric" autocomplete="off" data-rupiah wire:model.live.blur="rows.{{ $i }}.unit_price">
                        @error("rows.$i.unit_price") <div class="invalid-feedback">{{ $message }}</div> @enderror
                        <div class="form-text">Subtotal: {{ \App\Support\Format::rupiah($this->rowSubtotal($row)) }}</div>
                    </div>
                </div>
            </div>
        @endforeach

        <div class="d-flex flex-wrap gap-2 mb-3">
            <button type="button" class="btn btn-outline-primary" wire:click="addNota" @disabled(count($rows) >= \App\Livewire\BulkTransactionForm::MAX_ROWS)>+ Nota baru</button>
        </div>
        @if (count($rows) >= \App\Livewire\BulkTransactionForm::MAX_ROWS)
            <p class="small text-muted">Maksimal {{ \App\Livewire\BulkTransactionForm::MAX_ROWS }} baris sekali simpan.</p>
        @endif

        <div class="sticky-actions bg-white border-top p-3">
            <div class="d-flex justify-content-between align-items-center mb-2">
                <span>{{ $this->notaCount() }} nota, {{ $this->filledRowCount() }} baris</span>
                <strong>{{ \App\Support\Format::rupiah($this->total()) }}</strong>
            </div>
            <div class="d-flex gap-2">
                <button type="button" class="btn btn-outline-secondary flex-fill" wire:click="saveDraft" wire:loading.attr="disabled">Simpan draf</button>
                <button type="submit" class="btn btn-primary flex-fill" wire:loading.attr="disabled">Simpan semua</button>
            </div>
        </div>
    </form>
</div>
