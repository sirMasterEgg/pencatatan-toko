<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * Operasi dari perangkat yang sudah diproses /sync/push, beserta jawabannya (tugas 51).
 * Jika perangkat mengirim ulang operasi yang sama (op_id sama), jawaban lama dikembalikan.
 */
#[Fillable(['op_id', 'type', 'status', 'response'])]
class SyncOperation extends Model
{
    protected function casts(): array
    {
        return ['response' => 'array'];
    }
}
