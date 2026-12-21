import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import GuestLayout from '@/layouts/guest-layout';
import { Field } from '@/components/field';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

// Halaman masuk (tugas 03, React sejak tugas 43).
export default function Login() {
    const form = useForm({ email: '', password: '', remember: false });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post('/login', { onFinish: () => form.reset('password') });
    }

    return (
        <GuestLayout>
            <Head title="Masuk" />
            <Card className="mx-auto mt-4 max-w-sm">
                <CardContent>
                    <h1 className="mb-4 text-xl font-semibold">Masuk</h1>
                    <form onSubmit={submit} className="grid gap-4">
                        <Field id="email" label="Email" error={form.errors.email}>
                            <Input
                                id="email"
                                type="email"
                                value={form.data.email}
                                onChange={(e) => form.setData('email', e.target.value)}
                                aria-invalid={!!form.errors.email}
                                required
                                autoFocus
                            />
                        </Field>
                        <Field id="password" label="Kata sandi" error={form.errors.password}>
                            <Input
                                id="password"
                                type="password"
                                value={form.data.password}
                                onChange={(e) => form.setData('password', e.target.value)}
                                aria-invalid={!!form.errors.password}
                                required
                            />
                        </Field>
                        <div className="flex items-center gap-2">
                            <Checkbox
                                id="remember"
                                checked={form.data.remember}
                                onCheckedChange={(checked) => form.setData('remember', checked === true)}
                            />
                            <Label htmlFor="remember">Ingat saya</Label>
                        </div>
                        <Button type="submit" className="w-full" disabled={form.processing}>
                            Masuk
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </GuestLayout>
    );
}
