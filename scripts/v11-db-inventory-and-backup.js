import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';

const DB_PATH = path.resolve('data/mehfilo.db');
const BACKUP_DIR = path.resolve('data/backups');

if (!fs.existsSync(BACKUP_DIR)) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const BACKUP_PATH = path.join(BACKUP_DIR, `mehfilo_pre_v11_cleanup_${timestamp}.db`);

console.log('=== MEHFILO V11 DATABASE INVENTORY & BACKUP ===');
console.log('Source DB:', DB_PATH);
console.log('Backup destination:', BACKUP_PATH);

const db = new DatabaseSync(DB_PATH);

// 1. Force WAL checkpoint to flush all pending transactions into main db file
console.log('\n1. Checkpointing WAL...');
const ckpt = db.prepare('PRAGMA wal_checkpoint(TRUNCATE);').all();
console.log('WAL Checkpoint result:', ckpt);

// 2. Integrity checks
console.log('\n2. Running Integrity Checks...');
const integrity = db.prepare('PRAGMA integrity_check;').all();
console.log('Integrity check:', integrity);

const fkCheck = db.prepare('PRAGMA foreign_key_check;').all();
console.log('Foreign key check (empty array = 0 violations):', fkCheck);

// 3. Create file backup
console.log('\n3. Creating file backup...');
fs.copyFileSync(DB_PATH, BACKUP_PATH);
const srcStat = fs.statSync(DB_PATH);
const bakStat = fs.statSync(BACKUP_PATH);
console.log(`Backup created successfully: ${bakStat.size} bytes (matches source: ${srcStat.size === bakStat.size})`);

// 4. Record Inventory
console.log('\n4. Table Records Inventory:');
const tables = [
  'users',
  'vendors',
  'listings',
  'bookings',
  'purchases',
  'rentals',
  'invoices',
  'payments',
  'projects',
  'guests',
  'checklist',
  'support_inquiries',
  'audit_logs',
  'revoked_tokens'
];

const inventory = {};

for (const tbl of tables) {
  try {
    const countRow = db.prepare(`SELECT count(*) as count FROM ${tbl}`).get();
    const rows = db.prepare(`SELECT * FROM ${tbl}`).all();
    inventory[tbl] = {
      count: countRow.count,
      sample: rows
    };
    console.log(` - ${tbl.padEnd(20)}: ${countRow.count} records`);
  } catch (err) {
    console.log(` - ${tbl.padEnd(20)}: table not found or error (${err.message})`);
  }
}

// Write inventory report to JSON
const INVENTORY_FILE = path.join(BACKUP_DIR, `inventory_pre_v11_${timestamp}.json`);
fs.writeFileSync(INVENTORY_FILE, JSON.stringify(inventory, null, 2));
console.log('\nFull record inventory saved to:', INVENTORY_FILE);

db.close();
