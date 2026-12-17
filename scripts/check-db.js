const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');

const dbPath = path.join(process.cwd(), 'data', 'mehfilo.db');
const db = new DatabaseSync(dbPath);

const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map(t => t.name);
console.log('Tables in mehfilo.db:', tables);

for (const table of tables) {
  const count = db.prepare(`SELECT count(*) as c FROM "${table}"`).get().c;
  console.log(`- ${table}: ${count} rows`);
}
