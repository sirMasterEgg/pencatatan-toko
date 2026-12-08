<div class="mb-3">
    <label for="name" class="form-label">Nama</label>
    <input type="text" id="name" name="name" value="{{ old('name', $customer->name ?? '') }}" class="form-control text-uppercase @error('name') is-invalid @enderror" autocapitalize="characters" required>
    @error('name')<div class="invalid-feedback">{{ $message }}</div>@enderror
</div>
<div class="mb-3">
    <label for="phone" class="form-label">Nomor HP</label>
    <input type="tel" inputmode="tel" id="phone" name="phone" value="{{ old('phone', $customer->phone ?? '') }}" class="form-control @error('phone') is-invalid @enderror">
    @error('phone')<div class="invalid-feedback">{{ $message }}</div>@enderror
    <div class="form-text">Contoh: 0812-3456-7890. Disimpan dalam format 62812...</div>
</div>
<div class="mb-3">
    <label for="address" class="form-label">Alamat</label>
    <input type="text" id="address" name="address" value="{{ old('address', $customer->address ?? '') }}" class="form-control text-uppercase @error('address') is-invalid @enderror" autocapitalize="characters">
    @error('address')<div class="invalid-feedback">{{ $message }}</div>@enderror
</div>
<div class="mb-3">
    <label for="sale_type" class="form-label">Jenis penjualan bawaan</label>
    <select id="sale_type" name="sale_type" class="form-select @error('sale_type') is-invalid @enderror">
        @foreach (\App\Enums\SaleType::cases() as $type)
            <option value="{{ $type->value }}" @selected(old('sale_type', isset($customer) ? $customer->sale_type->value : 'retail') === $type->value)>{{ $type->label() }}</option>
        @endforeach
    </select>
    @error('sale_type')<div class="invalid-feedback">{{ $message }}</div>@enderror
    <div class="form-text">Otomatis dipilih di form transaksi saat pelanggan ini dipilih. Tetap bisa diganti per nota.</div>
</div>
<div class="mb-3">
    <label for="note" class="form-label">Catatan</label>
    <input type="text" id="note" name="note" value="{{ old('note', $customer->note ?? '') }}" class="form-control @error('note') is-invalid @enderror">
    @error('note')<div class="invalid-feedback">{{ $message }}</div>@enderror
</div>
