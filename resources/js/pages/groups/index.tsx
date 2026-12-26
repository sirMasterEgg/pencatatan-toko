import { Head, Link } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from '@/components/ui/item';

type GroupRow = { id: number; name: string; is_owner: boolean; permission_count: number; user_count: number };

// Daftar grup pengguna. Grup Pemilik selalu punya semua akses, jadi tidak bisa dibuka untuk diubah.
export default function GroupIndex({ groups, permissionTotal }: { groups: GroupRow[]; permissionTotal: number }) {
    return (
        <AppLayout>
            <Head title="Grup dan hak akses" />
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-2xl font-semibold">Grup dan hak akses</h1>
                <div className="flex flex-wrap gap-2">
                    <Button asChild variant="outline" size="sm">
                        <Link href="/users">Pengguna</Link>
                    </Button>
                    <Button asChild size="sm">
                        <Link href="/groups/create">Tambah grup</Link>
                    </Button>
                </div>
            </div>
            <ItemGroup className="gap-2 md:max-w-2xl">
                {groups.map((group) => {
                    const content = (
                        <ItemContent className="min-w-0">
                            <ItemTitle className="wrap-anywhere">{group.name}</ItemTitle>
                            <ItemDescription>
                                {group.user_count} orang ·{' '}
                                {group.is_owner
                                    ? 'Semua akses, tidak bisa diubah'
                                    : `${group.permission_count} dari ${permissionTotal} hak akses`}
                            </ItemDescription>
                        </ItemContent>
                    );

                    return group.is_owner ? (
                        <Item key={group.id} variant="outline" size="sm" data-group-row>
                            {content}
                        </Item>
                    ) : (
                        <Item key={group.id} asChild variant="outline" size="sm">
                            <Link href={`/groups/${group.id}`} data-group-row>
                                {content}
                                <ItemActions>
                                    <ChevronRight className="size-4" />
                                </ItemActions>
                            </Link>
                        </Item>
                    );
                })}
            </ItemGroup>
        </AppLayout>
    );
}
