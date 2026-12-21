import { useEffect, useState } from 'react';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';

type Request = { message: string; resolve: (answer: boolean) => void };

// Penghubung fungsi askConfirm() dengan dialog yang sedang terpasang.
let show: ((request: Request) => void) | null = null;

// Dialog konfirmasi (tugas 89), pengganti window.confirm().
// Pemakaian: if (!(await askConfirm('Hapus pelanggan ini?'))) return;
// Teks pertanyaan sama persis dengan teks window.confirm() yang lama. Tombolnya "Batal" dan "Ya, lanjutkan".
// Tanpa ConfirmDialog yang terpasang (misalnya di tes unit), jawabannya false.
export function askConfirm(message: string): Promise<boolean> {
    return new Promise((resolve) => {
        if (show) {
            show({ message, resolve });
        } else {
            resolve(false);
        }
    });
}

// Satu dialog untuk seluruh aplikasi, dipasang sekali di AppLayout.
export function ConfirmDialog() {
    // request tetap disimpan setelah dialog ditutup, agar teksnya tidak hilang selama animasi tutup.
    const [request, setRequest] = useState<Request | null>(null);
    const [open, setOpen] = useState(false);

    useEffect(() => {
        show = (next) => {
            setRequest(next);
            setOpen(true);
        };
        return () => {
            show = null;
        };
    }, []);

    // Dipanggil sekali per pertanyaan: jawaban kedua untuk Promise yang sama diabaikan.
    function answer(value: boolean) {
        request?.resolve(value);
        setOpen(false);
    }

    return (
        <AlertDialog open={open} onOpenChange={(next) => !next && answer(false)}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{request?.message}</AlertDialogTitle>
                    <AlertDialogDescription className="sr-only">Konfirmasi sebelum melanjutkan</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Batal</AlertDialogCancel>
                    <AlertDialogAction onClick={() => answer(true)}>Ya, lanjutkan</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
