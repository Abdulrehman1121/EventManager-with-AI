/** Run: MEHFILO_DB_PATH=/absolute/persistent/mehfilo.db node --experimental-strip-types scripts/v152-migrate.js */
import { DatabaseSync, backup } from 'node:sqlite';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';

const target=process.env.MEHFILO_DB_PATH;
if(!target || !target.startsWith('/') || !existsSync(target)) {
 console.error('Set MEHFILO_DB_PATH to the absolute path of an existing database');process.exit(1);
}
const file=resolve(target);const snapshot=`${file}.${new Date().toISOString().replace(/[:.]/g,'-')}.${randomUUID().slice(0,6)}.backup`;
const source=new DatabaseSync(file,{readOnly:true});
try {
 const integrity=source.prepare('PRAGMA integrity_check').get();
 if(integrity?.integrity_check!=='ok') throw new Error('Source SQLite integrity check failed');
 await backup(source,snapshot);
 const restored=new DatabaseSync(snapshot,{readOnly:true});
 try {if(restored.prepare('PRAGMA integrity_check').get()?.integrity_check!=='ok') throw new Error('Backup failed integrity validation');}
 finally{restored.close();}
}finally{source.close();}
console.log('Verified WAL-safe backup:',snapshot);
const { ensureCommerceSchema }=await import('../src/lib/commerce.ts');
const { ensureLedgerSchema }=await import('../src/lib/reconciliation.ts');
const { ensurePublicationSchema }=await import('../src/lib/publication.ts');
ensureCommerceSchema();ensureLedgerSchema();ensurePublicationSchema();
console.log('Idempotent V15.2 schema additions applied to',file);
