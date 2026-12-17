{{-- Chip tag barang (tugas 33, bernama "tag" sejak tugas 41). $tags: koleksi Tag. --}}
@foreach ($tags as $tag)
    <span class="badge rounded-pill text-bg-light border fw-normal">{{ $tag->name }}</span>
@endforeach
