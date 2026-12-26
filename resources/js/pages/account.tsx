import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Field } from '@/components/field';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FieldGroup, Field as FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

type Account = { name: string; username: string | null; email: string | null; group: string | null };

const PASSWORD_FIELDS = [
    { key: 'current_password', label: 'Kata sandi sekarang', autoComplete: 'current-password' },
    { key: 'password', label: 'Kata sandi baru', autoComplete: 'new-password', hint: 'Minimal 8 huruf atau angka.' },
    { key: 'password_confirmation', label: 'Ulangi kata sandi baru', autoComplete: 'new-password' },
] as const;

function ProfileCard({ account }: { account: Account }) {
    const form = useForm({
        name: account.name,
        username: account.username ?? '',
        email: account.email ?? '',
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.put('/account', { preserveScroll: true });
    }

    return (
        <Card className="mb-3 md:max-w-2xl">
            <CardHeader>
                <CardTitle>
                    <h2>Profil</h2>
                </CardTitle>
                <CardDescription>
                    Grup: {account.group ?? '-'}. Grup dan hak akses hanya bisa diubah Pemilik.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={submit}>
                    <FieldGroup>
                        <Field id="name" label="Nama" error={form.errors.name}>
                            <Input
                                id="name"
                                autoComplete="name"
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
                            hint="Dipakai untuk masuk. Huruf kecil dan angka, tanpa spasi."
                        >
                            <Input
                                id="username"
                                autoComplete="username"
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
                                autoComplete="email"
                                value={form.data.email}
                                onChange={(e) => form.setData('email', e.target.value)}
                                aria-invalid={!!form.errors.email}
                            />
                        </Field>
                        <FieldRoot>
                            <Button type="submit" disabled={form.processing}>
                                Simpan profil
                            </Button>
                        </FieldRoot>
                    </FieldGroup>
                </form>
            </CardContent>
        </Card>
    );
}

// Akun saya: ubah profil dan ganti kata sandi sendiri.
export default function AccountPage({ account }: { account: Account }) {
    const form = useForm({ current_password: '', password: '', password_confirmation: '' });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.put('/account/password', { onSuccess: () => form.reset() });
    }

    return (
        <AppLayout>
            <Head title="Akun saya" />
            <h1 className="mb-3 text-2xl font-semibold">Akun saya</h1>
            <ProfileCard account={account} />
            <Card className="md:max-w-2xl">
                <CardHeader>
                    <CardTitle>
                        <h2>Ganti kata sandi</h2>
                    </CardTitle>
                    <CardDescription>Perangkat lain yang masih masuk dengan akun ini akan keluar.</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={submit}>
                        <FieldGroup>
                            {PASSWORD_FIELDS.map((field) => (
                                <Field
                                    key={field.key}
                                    id={field.key}
                                    label={field.label}
                                    error={form.errors[field.key]}
                                    hint={'hint' in field ? field.hint : undefined}
                                >
                                    <Input
                                        id={field.key}
                                        type="password"
                                        autoComplete={field.autoComplete}
                                        value={form.data[field.key]}
                                        onChange={(e) => form.setData(field.key, e.target.value)}
                                        aria-invalid={!!form.errors[field.key]}
                                        required
                                    />
                                </Field>
                            ))}
                            <FieldRoot>
                                <Button type="submit" disabled={form.processing}>
                                    Ganti kata sandi
                                </Button>
                            </FieldRoot>
                        </FieldGroup>
                    </form>
                </CardContent>
            </Card>
        </AppLayout>
    );
}
