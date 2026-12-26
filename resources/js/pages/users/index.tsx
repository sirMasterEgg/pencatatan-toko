import { Head, Link } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from '@/components/ui/item';

type UserRow = {
    id: number;
    name: string;
    login: string | null;
    group: string | null;
    has_overrides: boolean;
    disabled: boolean;
};

// Daftar pengguna. Hanya untuk grup Pemilik.
export default function UserIndex({ users }: { users: UserRow[] }) {
    return (
        <AppLayout>
            <Head title="Pengguna" />
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-2xl font-semibold">Pengguna</h1>
                <div className="flex flex-wrap gap-2">
                    <Button asChild variant="outline" size="sm">
                        <Link href="/groups">Grup dan hak akses</Link>
                    </Button>
                    <Button asChild size="sm">
                        <Link href="/users/create">Tambah pengguna</Link>
                    </Button>
                </div>
            </div>
            <ItemGroup className="gap-2 md:grid md:grid-cols-2 xl:grid-cols-1">
                {users.map((user) => (
                    <Item key={user.id} asChild variant="outline" size="sm">
                        <Link href={`/users/${user.id}`} data-user-row>
                            <ItemContent className="min-w-0">
                                <ItemTitle className="wrap-anywhere">{user.name}</ItemTitle>
                                <ItemDescription className="wrap-anywhere">{user.login ?? '-'}</ItemDescription>
                                <div className="flex flex-wrap gap-1">
                                    <Badge variant="secondary">{user.group ?? 'Tanpa grup'}</Badge>
                                    {user.has_overrides && <Badge variant="outline">Akses khusus</Badge>}
                                    {user.disabled && <Badge variant="destructive">Nonaktif</Badge>}
                                </div>
                            </ItemContent>
                            <ItemActions>
                                <ChevronRight className="size-4" />
                            </ItemActions>
                        </Link>
                    </Item>
                ))}
            </ItemGroup>
        </AppLayout>
    );
}
