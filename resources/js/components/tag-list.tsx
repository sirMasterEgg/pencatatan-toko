// Chip tag barang untuk dibaca saja (padanan products/_tags.blade.php).
export function TagList({ tags }: { tags: string[] }) {
    return (
        <span className="flex flex-wrap gap-1">
            {tags.map((tag) => (
                <span key={tag} className="rounded-full border bg-background px-2 py-0.5 text-xs">
                    {tag}
                </span>
            ))}
        </span>
    );
}
