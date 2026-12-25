import { useState } from 'react';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Command, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Item, ItemActions, ItemContent, ItemTitle } from '@/components/ui/item';
import { pickerLabel, pickerResults, type PickerProduct } from '@/lib/product-picker';
import { UnitName, UnitPrice } from '@/components/unit-badge';

function PickerProductLabel({ product }: { product: PickerProduct }) {
    return (
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <UnitName unit={product.unit}>{product.name}</UnitName>
            {product.sell_price !== null && product.sell_price !== undefined && (
                <span className="font-semibold">
                    <UnitPrice price={product.sell_price} unit={product.unit} />
                </span>
            )}
        </span>
    );
}

// Pilih satu barang dengan kolom cari, pengganti dropdown di form harga khusus (tugas 80).
// id dipasang di kolom cari, agar <Field id> dan getByLabel('Barang') tetap menemukannya.
// Sejak tugas 99: kolom cari memakai InputGroup resmi, barang terpilih memakai Item resmi.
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
            <Item variant="outline" size="sm" data-selected-product>
                <ItemContent>
                    <ItemTitle>
                        <PickerProductLabel product={selected} />
                    </ItemTitle>
                </ItemContent>
                <ItemActions>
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
                </ItemActions>
            </Item>
        );
    }

    const results = pickerResults(products, search);

    return (
        <div className="grid grid-cols-1 gap-2">
            <InputGroup>
                <InputGroupInput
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
                <InputGroupAddon>
                    <Search />
                </InputGroupAddon>
            </InputGroup>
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
                                        aria-label={pickerLabel(product)}
                                        data-product-option
                                    >
                                        <PickerProductLabel product={product} />
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        </CommandList>
                    </Command>
                ))}
        </div>
    );
}
