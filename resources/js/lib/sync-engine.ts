import { db } from '@/lib/db';
import { SyncEngine } from '@/lib/sync';

// Satu mesin sinkron untuk seluruh aplikasi (tugas 53). Dimulai oleh AppLayout setelah pemilik masuk.
export const syncEngine = new SyncEngine(db);
