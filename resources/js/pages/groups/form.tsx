import { Head, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { askConfirm } from '@/components/confirm-dialog';
import { Field } from '@/components/field';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FieldContent, FieldDescription, FieldGroup, FieldLabel, Field as FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { useUnsavedGuard } from '@/lib/back';
import { togglePermission } from '@/lib/permissions';
import type { PermissionOption } from '@/types';

type Group = { id: number; name: string; permissions: string[]; user_count: number };

// Tambah dan ubah grup beserta hak aksesnya. Perubahan langsung berlaku untuk semua anggotanya.
export default function GroupForm({ group, permissions }: { group: Group | null; permissions: PermissionOption[] }) {
    const form = useForm({ name: group?.name ?? '', permissions: group?.permissions ?? [] });
    useUnsavedGuard(form.isDirty);
    const title = group ? 'Ubah grup' : 'Tambah grup';

    function submit(event: FormEvent) {
        event.preventDefault();

        if (group) {
            form.put(`/groups/${group.id}`);
        } else {
            form.post('/groups');
        }
    }

    async function destroy() {
        if (group && (await askConfirm(`Hapus grup ${group.name}?`))) {
            router.delete(`/groups/${group.id}`);
        }
    }

    return (
        <AppLayout>
            <Head title={title} />
            <h1 className="mb-3 text-2xl font-semibold">{title}</h1>
            <form onSubmit={submit} className="flex flex-col gap-3 md:max-w-2xl">
                <Card>
                    <CardContent>
                        <Field id="name" label="Nama grup" error={form.errors.name}>
                            <Input
                                id="name"
                                autoComplete="off"
                                maxLength={50}
                                value={form.data.name}
                                onChange={(e) => form.setData('name', e.target.value)}
                                aria-invalid={!!form.errors.name}
                                required
                            />
                        </Field>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>
                            <h2>Hak akses</h2>
                        </CardTitle>
                        <CardDescription>
                            {group && group.user_count > 0
                                ? `Langsung berlaku untuk ${group.user_count} orang di grup ini.`
                                : 'Berlaku untuk semua orang di grup ini.'}
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <FieldGroup>
                            {permissions.map((permission) => (
                                <FieldRoot
                                    key={permission.value}
                                    orientation="horizontal"
                                    className={permission.requires ? 'pl-6' : undefined}
                                >
                                    <Switch
                                        id={permission.value}
                                        checked={form.data.permissions.includes(permission.value)}
                                        onCheckedChange={(checked) =>
                                            form.setData(
                                                'permissions',
                                                togglePermission(
                                                    permissions,
                                                    form.data.permissions,
                                                    permission.value,
                                                    checked,
                                                ),
                                            )
                                        }
                                    />
                                    <FieldContent>
                                        <FieldLabel htmlFor={permission.value}>{permission.label}</FieldLabel>
                                        {permission.description && (
                                            <FieldDescription>{permission.description}</FieldDescription>
                                        )}
                                    </FieldContent>
                                </FieldRoot>
                            ))}
                        </FieldGroup>
                    </CardContent>
                </Card>
                <Button type="submit" disabled={form.processing}>
                    Simpan
                </Button>
                {group && (
                    <Button type="button" variant="destructive" onClick={destroy}>
                        Hapus grup
                    </Button>
                )}
            </form>
        </AppLayout>
    );
}
