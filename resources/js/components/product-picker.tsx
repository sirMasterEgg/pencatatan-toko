import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Command, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import { Input } from '@/components/ui/input';
import { pickerLabel, pickerResults, type PickerProduct } from '@/lib/product-picker';

// Pilih satu barang dengan kolom cari, pengganti dropdown di form harga khusus (tugas 80).
// id dipasang di kolom cari, agar <Field id> dan getByLabel('Barang') tetap menemukannya.
export function ProductPicker({
    id,
    products,
    value,
    onChange,
    invalid = false,
}: {
    id: string;
    products: PickerProduct[];
    value: string;
    onChange: (key: string) => void;
    invalid?: boolean;
}) {
    const [search, setSearch] = useState('');
    const selected = value === '' ? null : (products.find((product) => product.key === value) ?? null);

    if (selected) {
        return (
            <div className="flex items-center justify-between gap-2 rounded-md border p-2" data-selected-product>
                <span className="min-w-0 break-words">{pickerLabel(selected)}</span>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                        setSearch('');
                        onChange('');
                    }}
                >
                    Ganti
                </Button>
            </div>
        );
    }

    const results = pickerResults(products, search);

    return (
        <div className="grid gap-2">
            <Input
                id={id}
                type="search"
                placeholder="Ketik nama atau kode barang"
                autoComplete="off"
                value={search}
                aria-invalid={invalid}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                    // Enter tidak mengirim form. Jika hasilnya tepat satu, Enter memilih barang itu.
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        if (results.length === 1) onChange(results[0].key);
                    }
                }}
            />
            {search.trim() !== '' &&
                (results.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Tidak ada barang yang cocok.</p>
                ) : (
                    <Command shouldFilter={false} value="" onValueChange={() => {}} className="border">
                        <CommandList label="Hasil cari barang" className="max-h-64">
                            <CommandGroup>
                                {results.map((product) => (
                                    <CommandItem
                                        key={product.key}
                                        value={product.key}
                                        onSelect={() => onChange(product.key)}
                                        className="block wrap-anywhere"
                                        data-product-option
                                    >
                                        {pickerLabel(product)}
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        </CommandList>
                    </Command>
                ))}
        </div>
    );
}
