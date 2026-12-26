<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Grup pengguna. permissions berisi nilai App\Enums\Permission.
 * Grup Pemilik (is_owner) hanya satu, dibuat di migrasi, dan selalu punya semua akses.
 *
 * @property list<string> $permissions
 */
#[Fillable(['name', 'permissions'])]
class UserGroup extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_owner' => 'boolean',
            'permissions' => 'array',
        ];
    }

    /**
     * @return HasMany<User, $this>
     */
    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    public static function owner(): self
    {
        return self::query()->where('is_owner', true)->firstOrFail();
    }
}
