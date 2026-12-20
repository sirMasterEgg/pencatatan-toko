<?php

namespace App\Models\Concerns;

use App\Models\SyncDeletion;
use Illuminate\Support\Str;

/**
 * Model yang ikut disinkronkan ke perangkat (tugas 51): Product, Customer, Transaction.
 * - Baris baru selalu punya uuid (dari perangkat, atau dibuat di sini).
 * - Setiap perubahan menaikkan version.
 * - Baris yang dihapus dicatat di sync_deletions.
 */
trait Syncable
{
    public static function bootSyncable(): void
    {
        static::creating(function ($model) {
            $model->uuid ??= (string) Str::uuid();
            $model->version ??= 1;
        });

        static::updating(function ($model) {
            $model->version = ($model->getOriginal('version') ?? 1) + 1;
        });

        static::deleted(function ($model) {
            SyncDeletion::create([
                'entity' => $model->getTable(),
                'uuid' => $model->uuid,
                'deleted_at' => now(),
            ]);
        });
    }

    /**
     * Tandai baris berubah walaupun kolomnya sendiri tidak berubah, misalnya saat tag barang
     * (tabel penghubung) diganti. Version naik dan updated_at diperbarui tanpa memicu event model.
     */
    public function markSyncChanged(): void
    {
        static::query()->whereKey($this->getKey())->increment('version', 1, ['updated_at' => now()]);

        $this->forceFill([
            'version' => static::query()->whereKey($this->getKey())->value('version'),
            'updated_at' => now(),
        ])->syncOriginal();
    }
}
