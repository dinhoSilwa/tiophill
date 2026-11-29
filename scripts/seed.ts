import '../src/env';
import { createDb, seedApiKey } from '../src/db/connection';

const dbPath = process.argv[2];

const db = createDb(dbPath);
seedApiKey(db);
const total = (db.prepare('SELECT COUNT(*) AS total FROM api_keys').get() as { total: number }).total;
db.close();

console.log(`Seed concluído (db=${dbPath ?? 'default'}); ${total} chave(s) no banco.`);
