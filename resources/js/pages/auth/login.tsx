import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import GuestLayout from '@/layouts/guest-layout';
import { Field } from '@/components/field';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { FieldGroup, FieldLabel, Field as FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

// Halaman masuk (tugas 03, React sejak tugas 43).
// Sejak tugas 99 mengikuti pola form login resmi shadcn: Card (CardHeader, CardContent) dan FieldGroup.
export default function Login() {
    const form = useForm({ login: '', password: '', remember: false });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post('/login', { onFinish: () => form.reset('password') });
    }

    return (
        <GuestLayout>
            <Head title="Masuk" />
            <Card className="mx-auto mt-4 w-full max-w-sm">
                <CardHeader>
                    <CardTitle>
                        <h1 className="text-xl">Masuk</h1>
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <form onSubmit={submit}>
                        <FieldGroup>
                            <Field id="login" label="Username atau email" error={form.errors.login}>
                                <Input
                                    id="login"
                                    autoCapitalize="none"
                                    autoCorrect="off"
                                    autoComplete="username"
                                    value={form.data.login}
                                    onChange={(e) => form.setData('login', e.target.value)}
                                    aria-invalid={!!form.errors.login}
                                    required
                                    autoFocus
                                />
                            </Field>
                            <Field id="password" label="Kata sandi" error={form.errors.password}>
                                <Input
                                    id="password"
                                    type="password"
                                    autoComplete="current-password"
                                    value={form.data.password}
                                    onChange={(e) => form.setData('password', e.target.value)}
                                    aria-invalid={!!form.errors.password}
                                    required
                                />
                            </Field>
                            <FieldRoot orientation="horizontal">
                                <Checkbox
                                    id="remember"
                                    checked={form.data.remember}
                                    onCheckedChange={(checked) => form.setData('remember', checked === true)}
                                />
                                <FieldLabel htmlFor="remember" className="font-normal">
                                    Ingat saya
                                </FieldLabel>
                            </FieldRoot>
                            <FieldRoot>
                                <Button type="submit" disabled={form.processing}>
                                    Masuk
                                </Button>
                            </FieldRoot>
                        </FieldGroup>
                    </form>
                </CardContent>
            </Card>
        </GuestLayout>
    );
}
