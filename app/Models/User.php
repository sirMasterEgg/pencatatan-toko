<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use App\Enums\Permission;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

/**
 * @property array<string, bool>|null $permission_overrides
 */
#[Fillable(['name', 'username', 'email', 'password', 'user_group_id', 'permission_overrides', 'disabled_at'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            // Hak akses khusus orang ini: [nilai Permission => true (ditambah) atau false (dicabut)].
            'permission_overrides' => 'array',
            'disabled_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<UserGroup, $this>
     */
    public function group(): BelongsTo
    {
        return $this->belongsTo(UserGroup::class, 'user_group_id');
    }

    public function isOwner(): bool
    {
        return (bool) $this->group?->is_owner;
    }

    public function isDisabled(): bool
    {
        return $this->disabled_at !== null;
    }

    /**
     * Hak akses khusus orang ini menang atas hak akses grupnya. Pemilik selalu punya semuanya.
     */
    public function hasPermission(Permission $permission): bool
    {
        if ($this->isOwner()) {
            return true;
        }

        $granted = $this->permission_overrides[$permission->value]
            ?? in_array($permission->value, $this->group->permissions ?? [], true);
        $required = $permission->requires();

        return $granted && ($required === null || $this->hasPermission($required));
    }

    /**
     * Semua hak akses yang berlaku untuk orang ini, untuk halaman React.
     *
     * @return list<string>
     */
    public function permissionValues(): array
    {
        $values = [];

        foreach (Permission::cases() as $permission) {
            if ($this->hasPermission($permission)) {
                $values[] = $permission->value;
            }
        }

        return $this->isOwner() ? [...$values, 'users.manage'] : $values;
    }
}
