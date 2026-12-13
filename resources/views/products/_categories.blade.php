{{-- Chip kategori barang (tugas 33). $categories: koleksi Category. --}}
@foreach ($categories as $category)
    <span class="badge rounded-pill text-bg-light border fw-normal">{{ $category->name }}</span>
@endforeach
