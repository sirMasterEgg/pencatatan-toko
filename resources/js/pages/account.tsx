import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Field } from '@/components/field';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FieldGroup, Field as FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

type Account = { name: string; login: string | null; group: string | null };

const PASSWORD_FIELDS = [
    { key: 'current_password', label: 'Kata sandi sekarang', autoComplete: 'current-password' },
    { key: 'password', label: 'Kata sandi baru', autoComplete: 'new-password', hint: 'Minimal 8 huruf atau angka.' },
    { key: 'password_confirmation', label: 'Ulangi kata sandi baru', autoComplete: 'new-password' },
] as const;

// Akun saya: siapa yang sedang masuk, dan ganti kata sandi sendiri.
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
            <Card className="mb-3 md:max-w-2xl">
                <CardContent>
                    <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-3 gap-y-2 text-sm [&>dd]:wrap-anywhere">
                        <dt className="font-medium">Nama</dt>
                        <dd>{account.name}</dd>
                        <dt className="font-medium">Masuk dengan</dt>
                        <dd>{account.login ?? '-'}</dd>
                        <dt className="font-medium">Grup</dt>
                        <dd>{account.group ?? '-'}</dd>
                    </dl>
                </CardContent>
            </Card>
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
