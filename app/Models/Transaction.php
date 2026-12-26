<?php

namespace App\Models;

use App\Enums\Channel;
use App\Enums\PaymentStatus;
use App\Enums\SaleType;
use App\Enums\TransactionStatus;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

#[Fillable(['uuid', 'number', 'transacted_at', 'customer_id', 'channel', 'input_source', 'status', 'payment_status', 'total', 'paid_amount', 'note', 'cancelled_at', 'cancel_reason', 'sale_type', 'archived_at', 'created_by'])]
class Transaction extends Model
{
    /**
     * Transaksi bawaannya Eceran (tugas 34).
     */
    protected $attributes = [
        'sale_type' => 'retail',
    ];

    /**
     * uuid: dibuat browser untuk form transaksi, agar kiriman ulang tidak menyimpan transaksi ganda (tugas 81).
     * version: naik setiap perubahan, agar dua perangkat tidak saling menimpa (tugas 81).
     */
    protected static function booted(): void
    {
        static::creating(function (Transaction $transaction) {
            $transaction->setAttribute('uuid', $transaction->getAttribute('uuid') ?? (string) Str::uuid());
            $transaction->setAttribute('version', 1);
        });

        static::updating(function (Transaction $transaction) {
            $transaction->setAttribute('version', (int) $transaction->getOriginal('version') + 1);
        });
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'transacted_at' => 'datetime',
            'cancelled_at' => 'datetime',
            'archived_at' => 'datetime',
            'status' => TransactionStatus::class,
            'payment_status' => PaymentStatus::class,
            'channel' => Channel::class,
            'sale_type' => SaleType::class,
            'total' => 'integer',
            'paid_amount' => 'integer',
        ];
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    /**
     * Pengguna yang mencatat transaksi ini. Kosong untuk transaksi sebelum ada multi-user.
     *
     * @return BelongsTo<User, $this>
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function items(): HasMany
    {
        return $this->hasMany(TransactionItem::class);
    }

    /**
     * Isi transaksi boleh diubah jika masih draf, atau sudah dikonfirmasi tetapi belum dibayar sama sekali.
     */
    public function isEditable(): bool
    {
        return $this->status === TransactionStatus::Draft
            || ($this->status === TransactionStatus::Confirmed && $this->payment_status === PaymentStatus::Unpaid);
    }

    /**
     * Sisa yang belum dibayar.
     */
    public function remainingAmount(): int
    {
        return max(0, $this->total - $this->paid_amount);
    }

    /**
     * Transaksi dibatalkan yang dipindah ke arsip (tugas 35).
     */
    public function isArchived(): bool
    {
        return $this->archived_at !== null;
    }

    public function scopeNotArchived(Builder $query): void
    {
        $query->whereNull('archived_at');
    }

    public function scopeConfirmed(Builder $query): void
    {
        $query->where('status', TransactionStatus::Confirmed);
    }
}
