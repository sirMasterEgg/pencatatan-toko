<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * uuid perangkat yang menunjuk data yang sudah ada di server (tugas 51).
 * Contoh: barang baru "GULA kg" dibuat offline, padahal "GULA kg" sudah dibuat perangkat lain.
 */
#[Fillable(['entity', 'device_uuid', 'uuid'])]
class SyncAlias extends Model {}
