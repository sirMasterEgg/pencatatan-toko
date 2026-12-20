import { describe, expect, it } from 'vite-plus/test';
import { LocalDatabase } from '@/lib/db';
import { recentTransactions } from '@/lib/local-queries';
import type { LocalTransaction } from '@/types/local';

// Tugas 71: urutan "Transaksi di HP".

describe('recentTransactions', () => {
    it('mengurutkan menurut waktu walaupun zona waktunya ditulis berbeda, dan membatasi jumlahnya', async () => {
        const db = new LocalDatabase('tes-urutan');
        const at = (uuid: string, transacted_at: string): LocalTransaction => ({
            uuid,
            id: null,
            number: null,
            transacted_at,
            customer_uuid: null,
            sale_type: 'retail',
            status: 'confirmed',
            payment_status: 'paid',
            total: 0,
            paid_amount: 0,
            note: null,
            input_source: 'form',
            archived: false,
            version: 1,
            items: [],
        });
        await db.transactions.bulkPut([
            at('server-10.00', '2026-12-19T10:00:00+07:00'),
            at('hp-10.05', '2026-12-19T03:05:00.000Z'),
            at('server-09.00', '2026-12-19T09:00:00+07:00'),
            at('hp-kemarin', '2026-12-18T16:00:00.000Z'),
        ]);

        expect((await recentTransactions(db)).map((row) => row.uuid)).toEqual([
            'hp-10.05',
            'server-10.00',
            'server-09.00',
            'hp-kemarin',
        ]);
        expect((await recentTransactions(db, 2)).map((row) => row.uuid)).toEqual(['hp-10.05', 'server-10.00']);
    });
});
