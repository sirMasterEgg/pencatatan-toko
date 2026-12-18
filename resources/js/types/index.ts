// Tipe data bersama halaman React (tugas 43).

export type SharedProps = {
    appName: string;
    auth: { user: { id: number; name: string } | null };
    flash: { success: string | null; error: string | null };
    errors: Record<string, string>;
};

/** Pilihan untuk <select>: nilai yang dikirim dan label di layar. */
export type Option = { value: string; label: string };

/** Hasil paginate() Laravel yang dikirim ke React. */
export type Paginated<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    total: number;
    prev_page_url: string | null;
    next_page_url: string | null;
};
