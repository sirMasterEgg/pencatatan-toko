<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\UserGroup;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

/** Halaman Pengguna, Grup, dan Akun saya. */
class UserManagementTest extends TestCase
{
    use RefreshDatabase;

    private User $owner;

    protected function setUp(): void
    {
        parent::setUp();
        $this->owner = User::factory()->create();
        $this->actingAs($this->owner);
    }

    private function groupId(string $name): int
    {
        return UserGroup::query()->where('name', $name)->firstOrFail()->id;
    }

    public function test_owner_adds_a_user_who_can_log_in_with_username(): void
    {
        $this->post('/users', [
            'name' => 'Budi', 'username' => ' Budi ', 'email' => '', 'password' => 'rahasia-1',
            'user_group_id' => $this->groupId('Kasir'), 'overrides' => ['reports.view' => true, 'ngawur' => true],
        ])->assertRedirect('/users');

        $budi = User::query()->where('username', 'budi')->firstOrFail();
        $this->assertNull($budi->email);
        $this->assertSame(['reports.view' => true], $budi->permission_overrides);

        $this->post('/logout');
        $this->post('/login', ['login' => 'BUDI', 'password' => 'rahasia-1'])->assertRedirect('/');
        $this->assertAuthenticatedAs($budi);
    }

    public function test_user_validation(): void
    {
        User::factory()->create(['username' => 'budi']);
        $data = ['name' => 'Ani', 'password' => 'rahasia-1', 'user_group_id' => $this->groupId('Kasir')];

        $this->post('/users', $data)->assertSessionHasErrors('username');
        $this->post('/users', [...$data, 'username' => 'budi'])->assertSessionHasErrors('username');
        $this->post('/users', [...$data, 'username' => 'a@b'])->assertSessionHasErrors('username');
        $this->post('/users', [...$data, 'username' => 'ani', 'password' => 'pendek'])->assertSessionHasErrors('password');
        $this->post('/users', [...$data, 'username' => 'ani', 'user_group_id' => 999])->assertSessionHasErrors('user_group_id');
        $this->assertSame(2, User::count());
    }

    public function test_last_owner_cannot_be_demoted_or_disable_self(): void
    {
        $data = ['name' => 'Bos', 'email' => $this->owner->email, 'user_group_id' => $this->groupId('Kasir')];

        $this->put("/users/{$this->owner->id}", $data)->assertSessionHasErrors('user_group_id');
        $this->post("/users/{$this->owner->id}/disable")->assertSessionHas('error');
        $this->assertTrue($this->owner->fresh()->isOwner());
        $this->assertFalse($this->owner->fresh()->isDisabled());

        User::factory()->create();
        $this->put("/users/{$this->owner->id}", $data)->assertSessionHasNoErrors();
        $this->assertFalse($this->owner->fresh()->isOwner());
    }

    public function test_disabled_user_is_logged_out_and_cannot_log_in(): void
    {
        $budi = User::factory()->inGroup('Kasir')->create(['username' => 'budi', 'password' => 'rahasia-1']);
        $this->post("/users/{$budi->id}/disable")->assertSessionHas('success');

        $this->actingAs($budi->fresh())->get('/')->assertRedirect('/login');
        $this->assertGuest();
        $this->post('/login', ['login' => 'budi', 'password' => 'rahasia-1'])->assertSessionHasErrors(['login' => 'Akun ini dinonaktifkan. Hubungi pemilik toko.']);
        $this->assertGuest();

        $this->actingAs($this->owner)->post("/users/{$budi->id}/enable");
        $this->post('/logout');
        $this->post('/login', ['login' => 'budi', 'password' => 'rahasia-1'])->assertRedirect('/');
    }

    public function test_password_reset_logs_out_existing_sessions(): void
    {
        $budi = User::factory()->inGroup('Kasir')->create(['username' => 'budi', 'password' => 'rahasia-1']);
        $this->post('/logout');
        $this->post('/login', ['login' => 'budi', 'password' => 'rahasia-1']);
        $this->get('/')->assertOk();

        // Pemilik mengganti kata sandi dari perangkat lain.
        $budi->fresh()->forceFill(['password' => 'rahasia-2'])->save();
        $this->app['auth']->forgetGuards();

        $this->get('/')->assertRedirect('/login');
    }

    public function test_owner_resets_password(): void
    {
        $budi = User::factory()->inGroup('Kasir')->create();

        $this->put("/users/{$budi->id}/password", ['password' => 'baru-12345'])->assertSessionHasNoErrors();
        $this->assertTrue(Hash::check('baru-12345', $budi->fresh()->password));
    }

    public function test_user_changes_own_password(): void
    {
        $budi = User::factory()->inGroup('Kasir')->create(['password' => 'rahasia-1']);
        $this->actingAs($budi);
        $new = ['password' => 'baru-12345', 'password_confirmation' => 'baru-12345'];

        $this->put('/account/password', ['current_password' => 'salah', ...$new])->assertSessionHasErrors('current_password');
        $this->put('/account/password', ['current_password' => 'rahasia-1', ...$new])->assertRedirect('/account');
        $this->assertTrue(Hash::check('baru-12345', $budi->fresh()->password));
        $this->get('/account')->assertOk();
    }

    public function test_user_changes_own_profile_but_not_own_access(): void
    {
        User::factory()->create(['username' => 'ani']);
        $budi = User::factory()->inGroup('Kasir')->create(['username' => 'budi', 'email' => null]);
        $this->actingAs($budi);

        $this->put('/account', ['name' => 'Budi', 'username' => 'ani'])->assertSessionHasErrors('username');
        $this->put('/account', ['name' => 'Budi'])->assertSessionHasErrors('username');
        $this->put('/account', [
            'name' => 'Budi Santoso', 'username' => ' Budi.S ', 'email' => 'budi@toko.test',
            'user_group_id' => UserGroup::owner()->id, 'permission_overrides' => ['reports.view' => true], 'disabled_at' => now(),
        ])->assertRedirect('/account')->assertSessionHasNoErrors();

        $budi->refresh();
        $this->assertSame(['Budi Santoso', 'budi.s', 'budi@toko.test'], [$budi->name, $budi->username, $budi->email]);
        $this->assertFalse($budi->isOwner());
        $this->assertNull($budi->permission_overrides);
        $this->assertFalse($budi->isDisabled());
    }

    public function test_groups_can_be_added_changed_and_deleted_when_empty(): void
    {
        $this->post('/groups', ['name' => 'Gudang', 'permissions' => ['products.view', 'products.manage']])->assertRedirect('/groups');
        $id = $this->groupId('Gudang');
        $member = User::factory()->create(['user_group_id' => $id]);

        $this->put("/groups/{$id}", ['name' => 'Gudang', 'permissions' => ['products.view']])->assertSessionHasNoErrors();
        $this->assertSame(['products.view'], $member->fresh()->permissionValues());

        $this->delete("/groups/{$id}")->assertSessionHas('error');
        $member->update(['user_group_id' => $this->groupId('Kasir')]);
        $this->delete("/groups/{$id}")->assertSessionHas('success');
        $this->assertDatabaseMissing('user_groups', ['id' => $id]);
        $this->post('/groups', ['name' => 'Kasir', 'permissions' => ['users.manage']])->assertSessionHasErrors(['name', 'permissions.0']);
    }

    public function test_owner_group_is_locked(): void
    {
        $id = UserGroup::owner()->id;

        $this->get("/groups/{$id}")->assertRedirect('/groups');
        $this->put("/groups/{$id}", ['name' => 'X', 'permissions' => []])->assertForbidden();
        $this->delete("/groups/{$id}")->assertForbidden();
    }
}
