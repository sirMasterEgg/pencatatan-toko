{{-- Peringatan transaksi belum lunas dari semua tanggal (tugas 36). $outstanding dari DailyReportService::outstanding(). --}}
@if ($outstanding['count'] > 0)
    <div class="alert alert-warning" role="alert" data-outstanding>
        <div class="fw-semibold">{{ $outstanding['count'] }} transaksi belum lunas</div>
        <div class="small">Total piutang semua tanggal: <strong>{{ \App\Support\Format::rupiah($outstanding['total']) }}</strong></div>
        <ul class="list-unstyled small mb-0 mt-2">
            @foreach ($outstanding['transactions'] as $transaction)
                <li class="d-flex justify-content-between align-items-start gap-2 border-top border-warning-subtle py-1">
                    <a href="{{ route('transactions.show', $transaction) }}" class="link-dark">
                        {{ $transaction->transacted_at->format('d/m/Y') }} · {{ $transaction->number }}
                        <span class="d-block text-muted">{{ $transaction->customer?->displayName() ?? 'Pembeli umum' }}</span>
                    </a>
                    <span class="text-end text-nowrap">
                        @include('transactions._payment_badge', ['status' => $transaction->payment_status])
                        <span class="d-block fw-semibold">Kurang {{ \App\Support\Format::rupiah($transaction->remainingAmount()) }}</span>
                    </span>
                </li>
            @endforeach
        </ul>
        @if ($outstanding['count'] > $outstanding['transactions']->count())
            <div class="small border-top border-warning-subtle pt-1">
                Menampilkan {{ $outstanding['transactions']->count() }} terlama. Lihat semua:
                <a href="{{ route('transactions.index', ['status' => 'confirmed', 'payment_status' => 'unpaid']) }}">Belum bayar</a>
                ·
                <a href="{{ route('transactions.index', ['status' => 'confirmed', 'payment_status' => 'partial']) }}">Sebagian</a>
            </div>
        @endif
    </div>
@endif
