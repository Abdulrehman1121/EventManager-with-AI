import path from 'node:path';
import fs from 'node:fs';

const testDbPath = path.resolve(process.cwd(), 'data', 'test-mehfilo.db');

// Clean previous test db files
for (const ext of ['', '-wal', '-shm']) {
  const file = testDbPath + ext;
  if (fs.existsSync(file)) {
    try {
      fs.unlinkSync(file);
    } catch (e) {
      console.warn(`Could not delete ${file}:`, e.message);
    }
  }
}

// Set environment variables for test DB initialization
process.env.MEHFILO_DB_PATH = testDbPath;
process.env.SEED_FIXTURES = 'true';

// Dynamically import db to trigger table creation and fixture seeding
console.log('Initializing and seeding test database at:', testDbPath);
await import('../src/lib/db.ts');
console.log('✅ Test database successfully initialized and seeded with test fixtures.');
