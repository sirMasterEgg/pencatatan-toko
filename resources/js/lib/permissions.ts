import type { PermissionOption } from '@/types';

/** Hak akses khusus satu orang: true ditambah, false dicabut, tidak ada berarti ikut grup. */
export type Overrides = Record<string, boolean>;

/** Hak akses yang benar-benar berlaku. Aturannya sama dengan User::hasPermission() di server. */
export function effectivePermissions(
    options: PermissionOption[],
    groupPermissions: string[],
    overrides: Overrides = {},
): string[] {
    const granted = (value: string): boolean => {
        const required = options.find((option) => option.value === value)?.requires ?? null;

        return (overrides[value] ?? groupPermissions.includes(value)) && (required === null || granted(required));
    };

    return options.map((option) => option.value).filter(granted);
}

/** Centang atau hapus satu hak akses grup, beserta hak akses yang dibutuhkannya atau yang bergantung padanya. */
export function togglePermission(
    options: PermissionOption[],
    selected: string[],
    value: string,
    checked: boolean,
): string[] {
    if (!checked) {
        const dependents = options.filter((option) => option.requires === value).map((option) => option.value);

        return selected.filter((item) => item !== value && !dependents.includes(item));
    }

    const required = options.find((option) => option.value === value)?.requires;

    return [...new Set([...selected, ...(required ? [required] : []), value])];
}
