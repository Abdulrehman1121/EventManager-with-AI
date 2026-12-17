const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');

function migrateDb(targetDbPath) {
  console.log(`\n=== Running V12 Migration on ${targetDbPath} ===`);
  const db = new DatabaseSync(targetDbPath);
  db.exec('PRAGMA busy_timeout = 5000;');
  db.exec('PRAGMA foreign_keys = OFF;');

  // 1. Check if users table needs migration for 'super_admin' role and 'status' column
  const tableSql = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'users'").get();
  const needsRoleMigration = !tableSql || !tableSql.sql.includes('super_admin');

  if (needsRoleMigration) {
    console.log('Migrating users table to support super_admin and account status...');
    db.exec(`
      CREATE TABLE users_v12 (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        phone TEXT,
        role TEXT NOT NULL CHECK(role IN ('customer', 'vendor', 'admin', 'super_admin')),
        city TEXT NOT NULL DEFAULT 'Karachi',
        vendorId TEXT,
        passwordHash TEXT,
        resetToken TEXT,
        resetTokenExpiry TEXT,
        vendorStatus TEXT DEFAULT 'none' CHECK(vendorStatus IN ('none', 'pending', 'approved', 'rejected')),
        status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'suspended')),
        createdAt TEXT NOT NULL
      );
    `);

    // Check if status column existed in old table
    const cols = db.prepare("PRAGMA table_info(users)").all().map(c => c.name);
    const hasStatus = cols.includes('status');

    if (hasStatus) {
      db.exec(`
        INSERT INTO users_v12 (id, name, email, phone, role, city, vendorId, passwordHash, resetToken, resetTokenExpiry, vendorStatus, status, createdAt)
        SELECT id, name, email, phone, role, city, vendorId, passwordHash, resetToken, resetTokenExpiry, vendorStatus, status, createdAt FROM users;
      `);
    } else {
      db.exec(`
        INSERT INTO users_v12 (id, name, email, phone, role, city, vendorId, passwordHash, resetToken, resetTokenExpiry, vendorStatus, status, createdAt)
        SELECT id, name, email, phone, role, city, vendorId, passwordHash, resetToken, resetTokenExpiry, vendorStatus, 'active', createdAt FROM users;
      `);
    }

    db.exec('DROP TABLE users;');
    db.exec('ALTER TABLE users_v12 RENAME TO users;');
    db.exec('CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);');
    console.log('users table successfully migrated!');
  } else {
    // Check if status column is missing
    const cols = db.prepare("PRAGMA table_info(users)").all().map(c => c.name);
    if (!cols.includes('status')) {
      db.exec("ALTER TABLE users ADD COLUMN status TEXT NOT NULL DEFAULT 'active';");
      console.log('Added status column to users table.');
    }
  }

  // 2. Set admin@mehfilo.com role to super_admin
  const adminRow = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@mehfilo.com');
  if (adminRow) {
    db.prepare('UPDATE users SET role = ?, status = ? WHERE email = ?').run('super_admin', 'active', 'admin@mehfilo.com');
    console.log('admin@mehfilo.com role set to super_admin');
  }

  // Also ensure admin@mehfilo.pk is super_admin
  const adminPkRow = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@mehfilo.pk');
  if (adminPkRow) {
    db.prepare('UPDATE users SET role = ?, status = ? WHERE email = ?').run('super_admin', 'active', 'admin@mehfilo.pk');
    console.log('admin@mehfilo.pk role set to super_admin');
  }

  // 3. Ensure listings table has status column
  const listingCols = db.prepare("PRAGMA table_info(listings)").all().map(c => c.name);
  if (!listingCols.includes('status')) {
    db.exec("ALTER TABLE listings ADD COLUMN status TEXT DEFAULT 'published';");
    console.log('Added status column to listings table.');
  }

  // 4. Create admin_permissions table
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_permissions (
      userId TEXT PRIMARY KEY,
      roleName TEXT NOT NULL DEFAULT 'Administrator',
      permissions TEXT NOT NULL, -- JSON array of strings
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `);

  // Grant super_admin all permissions
  const allPermissions = JSON.stringify([
    'all',
    'manage_users',
    'manage_vendors',
    'manage_listings',
    'manage_bookings',
    'manage_orders',
    'manage_rentals',
    'manage_quotes',
    'manage_finances',
    'manage_support',
    'manage_content',
    'manage_team',
    'view_audit_logs',
  ]);

  if (adminRow) {
    db.prepare(`
      INSERT OR REPLACE INTO admin_permissions (userId, roleName, permissions, createdAt, updatedAt)
      VALUES (?, 'Super Administrator', ?, ?, ?)
    `).run(adminRow.id, allPermissions, new Date().toISOString(), new Date().toISOString());
  }

  // 5. Create content_settings table
  db.exec(`
    CREATE TABLE IF NOT EXISTS content_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `);

  // Default content settings
  const defaultSettings = [
    { key: 'announcement_banner', value: 'Welcome to Mehfilo — Pakistan’s Verified Event Marketplace & AI Planner.' },
    { key: 'announcement_active', value: 'true' },
    { key: 'helpline_phone', value: '+92 312 9998877' },
    { key: 'helpline_whatsapp', value: '923129998877' },
    { key: 'support_email', value: 'support@mehfilo.com' },
    { key: 'platform_commission_rate', value: '5' },
    { key: 'hero_headline', value: 'Celebrate Life’s Grand Moments with Mehfilo' },
    { key: 'hero_subhead', value: 'Book vetted banquet marquees, master daigs, luxury couture, and cinematic videography across all major cities of Pakistan.' },
  ];

  for (const s of defaultSettings) {
    db.prepare(`
      INSERT OR IGNORE INTO content_settings (key, value, updatedAt)
      VALUES (?, ?, ?)
    `).run(s.key, s.value, new Date().toISOString());
  }

  // 6. Create reviews table
  db.exec(`
    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      targetType TEXT NOT NULL CHECK(targetType IN ('vendor', 'listing')),
      targetId TEXT NOT NULL,
      customerId TEXT NOT NULL,
      customerName TEXT NOT NULL,
      rating REAL NOT NULL,
      comment TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('published', 'hidden', 'flagged')),
      createdAt TEXT NOT NULL
    );
  `);

  // 7. Create refunds table
  db.exec(`
    CREATE TABLE IF NOT EXISTS refunds (
      id TEXT PRIMARY KEY,
      orderType TEXT NOT NULL,
      orderId TEXT NOT NULL,
      invoiceId TEXT,
      customerId TEXT NOT NULL,
      customerName TEXT NOT NULL,
      amount REAL NOT NULL,
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected', 'processed')),
      notes TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `);

  db.exec('PRAGMA foreign_keys = ON;');
  console.log(`Migration complete for ${targetDbPath}!`);
}

// Migrate production database
const prodDb = path.join(process.cwd(), 'data', 'mehfilo.db');
migrateDb(prodDb);

// If test db exists, migrate it too
const testDb = path.join(process.cwd(), 'data', 'test-mehfilo.db');
const fs = require('node:fs');
if (fs.existsSync(testDb)) {
  migrateDb(testDb);
}
