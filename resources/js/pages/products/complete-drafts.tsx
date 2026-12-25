import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { TagList } from '@/components/tag-list';
import { Button } from '@/components/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from '@/components/ui/item';
import { UnitName } from '@/components/unit-badge';

/** Hasil ProductCompletionService::drafts(). */
type Draft = {
    id: number;
    name: string;
    unit: string;
    draft_name: string;
    tags: string[];
    cost_price: string;
    saved_at: string;
};

function details(draft: Draft): string {
    return [
        draft.draft_name !== '' && draft.draft_name.toUpperCase() !== draft.name
            ? `Nama di draf: ${draft.draft_name.toUpperCase()}`
            : '',
        draft.cost_price !== '' ? `Modal Rp${draft.cost_price}` : '',
    ]
        .filter((text) => text !== '')
        .join(' · ');
}

// Daftar draf dari halaman "Lengkapi data barang". Mengetuk satu draf membuka barang itu di halaman lengkapi data
// dengan isian drafnya, tanpa menunggu gilirannya di antrean.
export default function ProductCompleteDrafts({ drafts }: { drafts: Draft[] }) {
    return (
        <AppLayout>
            <Head title="Draf Lengkapi Data" />
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                <div className="min-w-0">
                    <h1 className="text-2xl font-semibold">Draf lengkapi data</h1>
                    <p className="text-sm text-muted-foreground">{drafts.length} draf</p>
                </div>
                <Button asChild variant="outline" size="sm">
                    <Link href="/products/complete">Lanjut lengkapi data</Link>
                </Button>
            </div>

            {drafts.length === 0 ? (
                <Empty className="border md:max-w-2xl">
                    <EmptyHeader>
                        <EmptyTitle>Belum ada draf.</EmptyTitle>
                        <EmptyDescription>
                            Tekan "Simpan draf" di halaman lengkapi data barang untuk menyimpan isian yang belum
                            selesai.
                        </EmptyDescription>
                    </EmptyHeader>
                    <EmptyContent>
                        <Button asChild variant="outline">
                            <Link href="/products/complete">Buka lengkapi data barang</Link>
                        </Button>
                    </EmptyContent>
                </Empty>
            ) : (
                <ItemGroup className="gap-2 md:max-w-2xl">
                    {drafts.map((draft) => (
                        <Item
                            key={draft.id}
                            variant="outline"
                            size="sm"
                            className="relative items-start"
                            data-draft-row
                        >
                            <ItemContent className="min-w-0">
                                <ItemTitle>
                                    <UnitName unit={draft.unit}>
                                        {/* Seluruh kartu bisa diketuk: tautan dibentangkan menutupi kartu. */}
                                        <Link
                                            href={`/products/complete?product=${draft.id}`}
                                            className="after:absolute after:inset-0 after:rounded-md"
                                        >
                                            {draft.name}
                                        </Link>
                                    </UnitName>
                                </ItemTitle>
                                {details(draft) !== '' && <ItemDescription>{details(draft)}</ItemDescription>}
                                {draft.tags.length > 0 && <TagList tags={draft.tags} />}
                            </ItemContent>
                            <ItemActions>
                                <span className="text-xs whitespace-nowrap text-muted-foreground">
                                    {draft.saved_at}
                                </span>
                            </ItemActions>
                        </Item>
                    ))}
                </ItemGroup>
            )}
        </AppLayout>
    );
}
