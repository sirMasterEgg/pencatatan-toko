<?php

namespace App\Http\Controllers;

use App\Enums\Permission;
use App\Models\User;
use App\Models\UserGroup;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Kelola pengguna. Hanya untuk grup Pemilik. Pengguna tidak dihapus, hanya dinonaktifkan, agar nama pencatat di nota tetap ada.
 */
class UserController extends Controller
{
    private const USERNAME_RULES = ['string', 'min:3', 'max:30', 'regex:/^[a-z0-9._-]+$/D'];

    public const PROFILE_MESSAGES = [
        'username.required_without' => 'Isi username.',
        'username.regex' => 'Username hanya boleh huruf kecil, angka, titik, garis bawah, dan tanda hubung.',
    ];

    /**
     * Rapikan username dan email, lalu kembalikan aturan nama, username, dan email.
     * Dipakai di sini dan di halaman Akun saya.
     *
     * @return array<string, list<mixed>>
     */
    public static function profileRules(Request $request, ?User $user = null): array
    {
        $request->merge([
            'username' => mb_strtolower(trim((string) $request->input('username'))) ?: null,
            'email' => trim((string) $request->input('email')) ?: null,
        ]);

        return [
            'name' => ['required', 'string', 'max:255'],
            // Akun pemilik yang lama masuk dengan email dan boleh tetap tanpa username.
            'username' => ['required_without:email', 'nullable', ...self::USERNAME_RULES, Rule::unique('users', 'username')->ignore($user?->id)],
            'email' => ['nullable', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user?->id)],
        ];
    }

    public function index(): Response
    {
        return Inertia::render('users/index', [
            'users' => User::query()->with('group')->orderBy('name')->orderBy('id')->get()->map(fn (User $user) => [
                'id' => $user->id,
                'name' => $user->name,
                'login' => $user->username ?? $user->email,
                'group' => $user->group?->name,
                'has_overrides' => ! $user->isOwner() && ! empty($user->permission_overrides),
                'disabled' => $user->isDisabled(),
            ])->all(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('users/form', ['user' => null, ...self::formProps()]);
    }

    public function show(User $user): Response
    {
        return Inertia::render('users/form', [
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'username' => $user->username,
                'email' => $user->email,
                'user_group_id' => $user->user_group_id,
                'overrides' => (object) ($user->permission_overrides ?? []),
                'disabled' => $user->isDisabled(),
            ],
            ...self::formProps(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = User::create($this->validated($request));

        return redirect()->route('users.index')->with('success', "Pengguna {$user->name} ditambahkan.");
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        $data = $this->validated($request, $user);

        if ((int) $data['user_group_id'] !== UserGroup::owner()->id && self::isLastOwner($user)) {
            throw ValidationException::withMessages(['user_group_id' => 'Harus ada minimal satu Pemilik yang aktif.']);
        }

        $user->update($data);

        return redirect()->route('users.index')->with('success', "Pengguna {$user->name} disimpan.");
    }

    /**
     * Atur ulang kata sandi. Perangkat yang masih masuk dengan kata sandi lama otomatis keluar (middleware auth.session).
     */
    public function resetPassword(Request $request, User $user): RedirectResponse
    {
        $data = $request->validate(['password' => ['required', 'string', Password::min(8)]]);

        $user->forceFill(['password' => $data['password'], 'remember_token' => Str::random(60)])->save();

        return redirect()->route('users.show', $user)->with('success', "Kata sandi {$user->name} diganti.");
    }

    public function disable(Request $request, User $user): RedirectResponse
    {
        if ($user->is($request->user())) {
            return back()->with('error', 'Anda tidak bisa menonaktifkan akun sendiri.');
        }

        $user->update(['disabled_at' => now()]);

        return redirect()->route('users.show', $user)->with('success', "{$user->name} dinonaktifkan dan tidak bisa masuk lagi.");
    }

    public function enable(User $user): RedirectResponse
    {
        $user->update(['disabled_at' => null]);

        return redirect()->route('users.show', $user)->with('success', "{$user->name} diaktifkan lagi.");
    }

    /**
     * @return array<string, mixed>
     */
    private static function formProps(): array
    {
        return [
            'groups' => UserGroup::query()->orderByDesc('is_owner')->orderBy('id')->get()->map(fn (UserGroup $group) => [
                'id' => $group->id,
                'name' => $group->name,
                'is_owner' => $group->is_owner,
                'permissions' => $group->permissions,
            ])->all(),
            'permissions' => Permission::options(),
        ];
    }

    private static function isLastOwner(User $user): bool
    {
        return $user->isOwner() && ! $user->isDisabled()
            && UserGroup::owner()->users()->whereNull('disabled_at')->whereKeyNot($user->id)->doesntExist();
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, ?User $user = null): array
    {
        $data = $request->validate([
            ...self::profileRules($request, $user),
            'user_group_id' => ['required', 'integer', Rule::exists('user_groups', 'id')],
            'overrides' => ['nullable', 'array'],
            'overrides.*' => ['boolean'],
            ...($user === null ? ['password' => ['required', 'string', Password::min(8)]] : []),
        ], self::PROFILE_MESSAGES, ['user_group_id' => 'grup', 'username' => 'username']);

        // Pemilik selalu punya semua akses, jadi tidak ada hak akses khusus.
        $overrides = (int) $data['user_group_id'] === UserGroup::owner()->id ? [] : ($data['overrides'] ?? []);
        $known = array_column(Permission::cases(), 'value');
        unset($data['overrides']);
        $data['permission_overrides'] = array_map(boolval(...), array_intersect_key($overrides, array_flip($known))) ?: null;

        return $data;
    }
}
