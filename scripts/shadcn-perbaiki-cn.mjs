// Jalankan setelah setiap `npx shadcn@4.24.1 add ...` (sejak tugas 95): node scripts/shadcn-perbaiki-cn.mjs
//
// Registry resmi shadcn (gaya new-york-v4) saat ini menulis `import { cn } from "cn"` di setiap komponen
// dan memasang paket npm asing bernama "cn". Proyek ini memakai cn() dari @/lib/utils.
// Skrip ini hanya mengganti baris import itu. Isi komponen tidak diubah.
// Paket "cn" dicopot terpisah: npm uninstall cn
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const folders = ['resources/js/components/ui', 'resources/js/hooks'];
const pattern = /from\s+["']cn["']/g;
let changed = 0;

function visit(path) {
    if (statSync(path).isDirectory()) {
        readdirSync(path).forEach((name) => visit(join(path, name)));

        return;
    }

    if (!/\.(ts|tsx)$/.test(path)) {
        return;
    }

    const text = readFileSync(path, 'utf8');

    if (text.match(pattern)) {
        writeFileSync(path, text.replaceAll(pattern, 'from "@/lib/utils"'));
        console.log(`diperbaiki: ${path}`);
        changed++;
    }
}

folders.filter((folder) => existsSync(folder)).forEach(visit);
console.log(changed === 0 ? 'Tidak ada import "cn" yang perlu diperbaiki.' : `${changed} file diperbaiki.`);
