import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Tombol "Kembali ke atas" untuk halaman gulir tanpa batas. Tampil setelah digulir lebih dari satu layar.
export function BackToTop() {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const update = () => setVisible(window.scrollY > window.innerHeight);

        update();
        window.addEventListener('scroll', update, { passive: true });

        return () => window.removeEventListener('scroll', update);
    }, []);

    if (!visible) {
        return null;
    }

    function scrollToTop() {
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: reduceMotion ? 'instant' : 'smooth' });
    }

    return (
        <Button
            type="button"
            size="icon"
            aria-label="Kembali ke atas"
            className="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-20 size-11 rounded-full shadow-lg"
            onClick={scrollToTop}
        >
            <ArrowUp />
        </Button>
    );
}
