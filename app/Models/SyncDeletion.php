<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * Baris yang dihapus di server, dikirim ke perangkat lewat /sync/pull (tugas 51).
 */
#[Fillable(['entity', 'uuid', 'deleted_at'])]
class SyncDeletion extends Model
{
    public $timestamps = false;

    protected function casts(): array
    {
        return ['deleted_at' => 'datetime'];
    }
}
