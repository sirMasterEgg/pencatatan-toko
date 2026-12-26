import { Head, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Combobox } from '@/components/combobox';
import { askConfirm } from '@/components/confirm-dialog';
import { Field } from '@/components/field';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FieldGroup, Field as FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from '@/components/ui/item';
import { useUnsavedGuard } from '@/lib/back';
import { effectivePermissions, type Overrides } from '@/lib/permissions';
import type { PermissionOption } from '@/types';

type User = {
    id: number;
    name: string;
    username: string | null;
    email: string | null;
    user_group_id: number | null;
    overrides: Overrides;
    disabled: boolean;
};
type Group = { id: number; name: string; is_owner: boolean; permissions: string[] };

function PasswordCard({ user }: { user: User }) {
    const form = useForm({ password: '' });

    async function submit(event: FormEvent) {
        event.preventDefault();

        if (await askConfirm(`Ganti kata sandi ${user.name}?`)) {
            form.put(`/users/${user.id}/password`, { preserveScroll: true, onSuccess: () => form.reset() });
        }
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>
                    <h2>Atur ulang kata sandi</h2>
                </CardTitle>
                <CardDescription>
                    Beri tahu kata sandi barunya ke {user.name}. Perangkat yang masih masuk akan keluar.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={submit}>
                    <FieldGroup>
                        <Field
                            id="new_password"
                            label="Kata sandi baru"
                            error={form.errors.password}
                            hint="Minimal 8 huruf atau angka."
                        >
                            <Input
                                id="new_password"
                                autoComplete="off"
                                autoCapitalize="none"
                                value={form.data.password}
                                onChange={(e) => form.setData('password', e.target.value)}
                                aria-invalid={!!form.errors.password}
                                required
                            />
                        </Field>
                        <FieldRoot>
                            <Button type="submit" variant="outline" disabled={form.processing}>
                                Ganti kata sandi
                            </Button>
                        </FieldRoot>
                    </FieldGroup>
                </form>
            </CardContent>
        </Card>
    );
}

// Tambah dan ubah pengguna. Setiap orang masuk satu grup, lalu hak aksesnya bisa ditambah atau dicabut khusus orang itu.
export default function UserForm({
    user,
    groups,
    permissions,
}: {
    user: User | null;
    groups: Group[];
    permissions: PermissionOption[];
}) {
    const form = useForm({
        name: user?.name ?? '',
        username: user?.username ?? '',
        email: user?.email ?? '',
        password: '',
        user_group_id: user?.user_group_id ? String(user.user_group_id) : '',
        overrides: { ...user?.overrides } as Overrides,
    });
    useUnsavedGuard(form.isDirty);
    const group = groups.find((item) => String(item.id) === form.data.user_group_id);
    const effective = effectivePermissions(permissions, group?.permissions ?? [], form.data.overrides);
    const title = user ? 'Ubah pengguna' : 'Tambah pengguna';

    function setOverride(value: string, choice: string) {
        const { [value]: _removed, ...rest } = form.data.overrides;
        form.setData('overrides', choice === '' ? rest : { ...rest, [value]: choice === 'allow' });
    }

    function submit(event: FormEvent) {
        event.preventDefault();

        if (user) {
            form.put(`/users/${user.id}`);
        } else {
            form.post('/users');
        }
    }

    async function toggleDisabled() {
        if (!user) return;

        if (user.disabled) {
            router.post(`/users/${user.id}/enable`);
        } else if (await askConfirm(`Nonaktifkan ${user.name}? Orang ini langsung keluar dan tidak bisa masuk lagi.`)) {
            router.post(`/users/${user.id}/disable`);
        }
    }

    return (
        <AppLayout>
            <Head title={title} />
            <h1 className="mb-3 text-2xl font-semibold">{title}</h1>
            <div className="flex flex-col gap-3 md:max-w-2xl">
                {user?.disabled && (
                    <Alert variant="destructive">
                        <AlertDescription>Akun ini nonaktif dan tidak bisa dipakai masuk.</AlertDescription>
                    </Alert>
                )}
                <form onSubmit={submit} className="flex flex-col gap-3">
                    <Card>
                        <CardContent>
                            <FieldGroup>
                                <Field id="name" label="Nama" error={form.errors.name}>
                                    <Input
                                        id="name"
                                        autoComplete="off"
                                        value={form.data.name}
                                        onChange={(e) => form.setData('name', e.target.value)}
                                        aria-invalid={!!form.errors.name}
                                        required
                                    />
                                </Field>
                                <Field
                                    id="username"
                                    label="Username"
                                    error={form.errors.username}
                                    hint="Dipakai untuk masuk, contoh: budi. Huruf kecil dan angka, tanpa spasi."
                                >
                                    <Input
                                        id="username"
                                        autoComplete="off"
                                        autoCapitalize="none"
                                        maxLength={30}
                                        value={form.data.username}
                                        onChange={(e) => form.setData('username', e.target.value)}
                                        aria-invalid={!!form.errors.username}
                                    />
                                </Field>
                                <Field
                                    id="email"
                                    label="Email (opsional)"
                                    error={form.errors.email}
                                    hint="Jika diisi, bisa juga dipakai untuk masuk."
                                >
                                    <Input
                                        id="email"
                                        type="email"
                                        autoComplete="off"
                                        value={form.data.email}
                                        onChange={(e) => form.setData('email', e.target.value)}
                                        aria-invalid={!!form.errors.email}
                                    />
                                </Field>
                                {!user && (
                                    <Field
                                        id="password"
                                        label="Kata sandi awal"
                                        error={form.errors.password}
                                        hint="Minimal 8 huruf atau angka. Orangnya bisa menggantinya sendiri di Akun saya."
                                    >
                                        <Input
                                            id="password"
                                            autoComplete="off"
                                            autoCapitalize="none"
                                            value={form.data.password}
                                            onChange={(e) => form.setData('password', e.target.value)}
                                            aria-invalid={!!form.errors.password}
                                            required
                                        />
                                    </Field>
                                )}
                                <Field id="user_group_id" label="Grup" error={form.errors.user_group_id}>
                                    <Combobox
                                        id="user_group_id"
                                        value={form.data.user_group_id}
                                        options={groups.map((item) => ({ value: String(item.id), label: item.name }))}
                                        placeholder="Pilih grup"
                                        onChange={(value) => form.setData('user_group_id', value)}
                                        aria-invalid={!!form.errors.user_group_id}
                                    />
                                </Field>
                            </FieldGroup>
                        </CardContent>
                    </Card>

                    {group && (
                        <Card>
                            <CardHeader>
                                <CardTitle>
                                    <h2>Hak akses</h2>
                                </CardTitle>
                                <CardDescription>
                                    {group.is_owner
                                        ? 'Pemilik selalu punya semua akses, termasuk mengelola pengguna.'
                                        : `Mengikuti grup ${group.name}. Ubah di sini jika orang ini perlu akses yang berbeda.`}
                                </CardDescription>
                            </CardHeader>
                            {!group.is_owner && (
                                <CardContent>
                                    <ItemGroup className="gap-2">
                                        {permissions.map((permission) => {
                                            const override = form.data.overrides[permission.value];
                                            const active = effective.includes(permission.value);
                                            const required = permissions.find((p) => p.value === permission.requires);
                                            const blocked =
                                                !active &&
                                                required !== undefined &&
                                                !effective.includes(required.value) &&
                                                (override ?? group.permissions.includes(permission.value));

                                            return (
                                                <Item
                                                    key={permission.value}
                                                    variant="outline"
                                                    size="sm"
                                                    data-permission={permission.value}
                                                    data-active={active}
                                                >
                                                    <ItemContent className="min-w-0 basis-48">
                                                        <ItemTitle className="wrap-anywhere">
                                                            {permission.label}
                                                        </ItemTitle>
                                                        <ItemDescription>
                                                            {blocked
                                                                ? `Tidak berlaku tanpa "${required.label}".`
                                                                : active
                                                                  ? 'Boleh'
                                                                  : 'Tidak boleh'}
                                                        </ItemDescription>
                                                    </ItemContent>
                                                    <ItemActions className="w-full md:w-48">
                                                        <Combobox
                                                            aria-label={permission.label}
                                                            value={
                                                                override === undefined
                                                                    ? ''
                                                                    : override
                                                                      ? 'allow'
                                                                      : 'deny'
                                                            }
                                                            options={[
                                                                {
                                                                    value: '',
                                                                    label: `Ikut grup (${group.permissions.includes(permission.value) ? 'boleh' : 'tidak'})`,
                                                                },
                                                                { value: 'allow', label: 'Selalu boleh' },
                                                                { value: 'deny', label: 'Tidak boleh' },
                                                            ]}
                                                            onChange={(value) => setOverride(permission.value, value)}
                                                        />
                                                    </ItemActions>
                                                </Item>
                                            );
                                        })}
                                    </ItemGroup>
                                </CardContent>
                            )}
                        </Card>
                    )}

                    <Button type="submit" disabled={form.processing}>
                        Simpan
                    </Button>
                </form>

                {user && (
                    <>
                        <PasswordCard user={user} />
                        <Button
                            type="button"
                            variant={user.disabled ? 'outline' : 'destructive'}
                            onClick={toggleDisabled}
                        >
                            {user.disabled ? 'Aktifkan lagi' : 'Nonaktifkan pengguna'}
                        </Button>
                    </>
                )}
            </div>
        </AppLayout>
    );
}
