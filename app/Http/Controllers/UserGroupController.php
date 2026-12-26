<?php

namespace App\Http\Controllers;

use App\Enums\Permission;
use App\Models\UserGroup;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Kelola grup dan hak aksesnya. Hanya untuk grup Pemilik. Grup Pemilik sendiri tidak bisa diubah atau dihapus.
 */
class UserGroupController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('groups/index', [
            'groups' => UserGroup::query()->withCount('users')->orderByDesc('is_owner')->orderBy('id')->get()->map(fn (UserGroup $group) => [
                'id' => $group->id,
                'name' => $group->name,
                'is_owner' => $group->is_owner,
                'permission_count' => count($group->permissions),
                'user_count' => (int) $group->getAttribute('users_count'),
            ])->all(),
            'permissionTotal' => count(Permission::cases()),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('groups/form', ['group' => null, 'permissions' => Permission::options()]);
    }

    public function show(UserGroup $group): Response|RedirectResponse
    {
        if ($group->is_owner) {
            return redirect()->route('groups.index')->with('error', 'Grup Pemilik selalu punya semua akses dan tidak bisa diubah.');
        }

        return Inertia::render('groups/form', [
            'group' => [
                'id' => $group->id,
                'name' => $group->name,
                'permissions' => $group->permissions,
                'user_count' => $group->users()->count(),
            ],
            'permissions' => Permission::options(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $group = UserGroup::create($this->validated($request));

        return redirect()->route('groups.index')->with('success', "Grup {$group->name} ditambahkan.");
    }

    public function update(Request $request, UserGroup $group): RedirectResponse
    {
        abort_if($group->is_owner, 403);
        $group->update($this->validated($request, $group));

        return redirect()->route('groups.index')->with('success', "Grup {$group->name} disimpan.");
    }

    public function destroy(UserGroup $group): RedirectResponse
    {
        abort_if($group->is_owner, 403);

        if ($group->users()->exists()) {
            return back()->with('error', "Grup {$group->name} masih punya anggota. Pindahkan anggotanya ke grup lain dulu.");
        }

        $group->delete();

        return redirect()->route('groups.index')->with('success', "Grup {$group->name} dihapus.");
    }

    /**
     * @return array{name: string, permissions: list<string>}
     */
    private function validated(Request $request, ?UserGroup $group = null): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:50', Rule::unique('user_groups', 'name')->ignore($group?->id)],
            'permissions' => ['present', 'array'],
            'permissions.*' => [Rule::enum(Permission::class)],
        ], [], ['name' => 'nama grup']);

        return ['name' => $data['name'], 'permissions' => array_values(array_unique($data['permissions']))];
    }
}
