import { createDb, seedDevKey } from '../src/db/connection';

const dbPath = process.argv[2];

const db = createDb(dbPath);
seedDevKey(db);
db.close();

console.log(`Seed concluído (db=${dbPath ?? 'default'}).`);
