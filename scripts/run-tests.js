import { spawnSync } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';

const testDbPath = path.resolve(process.cwd(), 'data', 'test-mehfilo.db');

// Ensure clean test DB
for (const ext of ['', '-wal', '-shm']) {
  const file = testDbPath + ext;
  if (fs.existsSync(file)) {
    try {
      fs.unlinkSync(file);
    } catch {}
  }
}

// Seed test DB first
process.env.MEHFILO_DB_PATH = testDbPath;
process.env.SEED_FIXTURES = 'true';

console.log('--- Initializing Isolated Test Database ---');
await import('../src/lib/db.ts');
console.log('✅ Isolated test database ready at:', testDbPath);

console.log('\n--- Running Mehfilo Test Suite ---');
const testFiles = [
  'tests/marketplace-audit.test.ts',
  'tests/booking-lifecycle.test.ts',
  'tests/ai-recommendations.test.ts',
  'tests/calculator.test.ts',
  'tests/qa-security-and-edgecases.test.ts',
  'tests/v8-auth-dashboards-orders.test.ts',
  'tests/v13-data-acquisition.test.ts',
  'tests/v13-1-live-acquisition.test.ts'
];

const result = spawnSync(
  process.execPath,
  ['--experimental-strip-types', '--test', ...testFiles],
  {
    stdio: 'inherit',
    env: {
      ...process.env,
      MEHFILO_DB_PATH: testDbPath,
      SEED_FIXTURES: 'true'
    }
  }
);

process.exit(result.status ?? 1);
