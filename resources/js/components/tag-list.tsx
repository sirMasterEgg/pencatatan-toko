import { Badge } from '@/components/ui/badge';

// Chip tag barang untuk dibaca saja (padanan products/_tags.blade.php). Sejak tugas 100: Badge resmi varian outline.
export function TagList({ tags }: { tags: string[] }) {
    return (
        <span className="flex flex-wrap gap-1">
            {tags.map((tag) => (
                <Badge key={tag} variant="outline" className="max-w-full">
                    <span className="truncate">{tag}</span>
                </Badge>
            ))}
        </span>
    );
}
