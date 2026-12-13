@extends('layouts.app')

@section('title', 'Transaksi')

@section('content')
    <div class="d-flex justify-content-between align-items-center mb-3">
        <h1 class="h4 mb-0">Transaksi</h1>
        <div class="d-flex gap-2">
            <a href="{{ route('transactions.bulk') }}" class="btn btn-outline-primary btn-sm">Input terlewat</a>
            <a href="{{ route('transactions.create') }}" class="btn btn-primary btn-sm">Transaksi baru</a>
        </div>
    </div>

    <form method="GET" action="{{ route('transactions.index') }}" class="card card-body mb-3">
        <div class="row g-2">
            <div class="col-12">
                <input type="text" name="q" value="{{ request('q') }}" class="form-control" placeholder="Cari nomor atau nama pelanggan" aria-label="Cari">
            </div>
            <div class="col-6">
                <label for="from" class="form-label small mb-0">Dari</label>
                <input type="date" id="from" name="from" value="{{ request('from') }}" class="form-control">
            </div>
            <div class="col-6">
                <label for="to" class="form-label small mb-0">Sampai</label>
                <input type="date" id="to" name="to" value="{{ request('to') }}" class="form-control">
            </div>
            <div class="col-6">
                <select name="status" class="form-select" aria-label="Status">
                    <option value="">Semua status</option>
                    @foreach ($statuses as $status)
                        <option value="{{ $status->value }}" @selected(request('status') === $status->value)>{{ $status->label() }}</option>
                    @endforeach
                    <option value="archived" @selected(request('status') === 'archived')>Arsip</option>
                </select>
            </div>
            <div class="col-6">
                <select name="payment_status" class="form-select" aria-label="Status bayar">
                    <option value="">Semua status bayar</option>
                    @foreach ($paymentStatuses as $status)
                        <option value="{{ $status->value }}" @selected(request('payment_status') === $status->value)>{{ $status->label() }}</option>
                    @endforeach
                </select>
            </div>
            <div class="col-12 d-flex gap-2 align-items-center">
                <button type="submit" class="btn btn-outline-primary">Terapkan</button>
                <a href="{{ route('transactions.index') }}">Reset</a>
            </div>
        </div>
    </form>

    @if ($transactions->isEmpty())
        <p class="text-muted">Belum ada transaksi.</p>
    @else
        <div class="list-group mb-3">
            @foreach ($transactions as $transaction)
                @php($cancelled = $transaction->status === \App\Enums\TransactionStatus::Cancelled)
                <a href="{{ route('transactions.show', $transaction) }}" class="list-group-item list-group-item-action">
                    <div class="d-flex justify-content-between">
                        <span class="fw-semibold">{{ $transaction->number }}</span>
                        <span class="{{ $cancelled ? 'text-decoration-line-through' : '' }}">{{ \App\Support\Format::rupiah($transaction->total) }}</span>
                    </div>
                    <div class="d-flex flex-wrap gap-2 align-items-center small text-muted">
                        <span>{{ $transaction->transacted_at->format('d/m/Y H:i') }}</span>
                        <span>{{ $transaction->customer?->displayName() ?? 'Pembeli umum' }}</span>
                        @if ($transaction->isArchived())
                            <span class="badge text-bg-dark">Arsip</span>
                        @endif
                        @if ($cancelled)
                            <span class="badge text-bg-danger">{{ $transaction->status->label() }}</span>
                        @elseif ($transaction->status === \App\Enums\TransactionStatus::Draft)
                            <span class="badge text-bg-secondary">{{ $transaction->status->label() }}</span>
                        @endif
                        @if ($transaction->sale_type === \App\Enums\SaleType::Wholesale)
                            <span class="badge text-bg-info">{{ $transaction->sale_type->label() }}</span>
                        @endif
                        @include('transactions._payment_badge', ['status' => $transaction->payment_status])
                        @if ($transaction->payment_status === \App\Enums\PaymentStatus::Partial && ! $cancelled)
                            <span>Kurang {{ \App\Support\Format::rupiah($transaction->remainingAmount()) }}</span>
                        @endif
                    </div>
                </a>
            @endforeach
        </div>
        {{ $transactions->links() }}
    @endif
@endsection
