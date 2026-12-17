import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import { MARKETPLACE_ITEMS, SAMPLE_VENDORS } from './data.ts';
import { hashPassword } from './auth.ts';

// Ensure data directory exists
const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Support isolated test DB path via env (tests use data/test-mehfilo.db)
const dbPath = process.env.MEHFILO_DB_PATH || path.join(dataDir, 'mehfilo.db');
const db = new DatabaseSync(dbPath);

// Set busy_timeout first so concurrent connections wait rather than throwing locked error
db.exec('PRAGMA busy_timeout = 5000;');
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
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

  CREATE TABLE IF NOT EXISTS vendors (
    id TEXT PRIMARY KEY,
    userId TEXT,
    businessName TEXT NOT NULL,
    category TEXT NOT NULL,
    city TEXT NOT NULL,
    area TEXT NOT NULL,
    phone TEXT NOT NULL,
    whatsapp TEXT NOT NULL,
    rating REAL DEFAULT 5.0,
    reviewCount INTEGER DEFAULT 0,
    verified INTEGER DEFAULT 1,
    avatar TEXT,
    coverImage TEXT,
    bio TEXT,
    badge TEXT,
    responseRate TEXT,
    joinedYear INTEGER,
    cnicNumber TEXT,
    ntnNumber TEXT,
    bankTitle TEXT,
    bankName TEXT,
    iban TEXT,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS listings (
    id TEXT PRIMARY KEY,
    vendorId TEXT NOT NULL,
    vendorName TEXT NOT NULL,
    vendorRating REAL DEFAULT 4.9,
    vendorWhatsapp TEXT NOT NULL,
    vendorVerified INTEGER DEFAULT 1,
    isDemo INTEGER DEFAULT 0,
    title TEXT NOT NULL,
    titleUrdu TEXT,
    category TEXT NOT NULL,
    eventCategories TEXT NOT NULL, -- JSON array
    city TEXT NOT NULL,
    area TEXT NOT NULL,
    price REAL NOT NULL,
    originalPrice REAL,
    priceUnit TEXT NOT NULL,
    pricingType TEXT NOT NULL CHECK(pricingType IN ('book', 'rent', 'buy', 'quote')),
    rating REAL DEFAULT 5.0,
    reviewCount INTEGER DEFAULT 0,
    images TEXT NOT NULL, -- JSON array
    description TEXT NOT NULL,
    descriptionUrdu TEXT,
    features TEXT NOT NULL, -- JSON array
    capacity INTEGER,
    minimumOrder TEXT,
    deliveryAvailable INTEGER DEFAULT 0,
    isPopular INTEGER DEFAULT 0,
    badge TEXT,
    tags TEXT NOT NULL, -- JSON array
    status TEXT DEFAULT 'published' CHECK(status IN ('published', 'draft', 'pending', 'paused', 'rejected', 'archived')),
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS bookings (
    id TEXT PRIMARY KEY,
    customerId TEXT NOT NULL,
    vendorId TEXT NOT NULL,
    itemId TEXT NOT NULL,
    itemTitle TEXT NOT NULL,
    category TEXT NOT NULL,
    customerName TEXT NOT NULL,
    customerPhone TEXT NOT NULL,
    customerEmail TEXT,
    eventDate TEXT NOT NULL,
    guestsCount INTEGER DEFAULT 100,
    venueLocation TEXT,
    totalAmount REAL NOT NULL,
    advanceRequired REAL DEFAULT 0,
    paidAmount REAL DEFAULT 0,
    status TEXT NOT NULL CHECK(status IN (
      'inquiry_submitted',
      'vendor_responded',
      'customer_accepted',
      'confirmed',
      'completed',
      'declined',
      'cancelled',
      'expired'
    )),
    type TEXT NOT NULL CHECK(type IN ('book', 'rent', 'buy', 'quote')),
    quotationAmount REAL,
    quotationNotes TEXT,
    paymentMethod TEXT DEFAULT 'JazzCash',
    paymentStatus TEXT DEFAULT 'unpaid' CHECK(paymentStatus IN ('unpaid', 'partial', 'paid')),
    notes TEXT,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS purchases (
    id TEXT PRIMARY KEY,
    orderNumber TEXT UNIQUE NOT NULL,
    customerId TEXT NOT NULL,
    customerName TEXT NOT NULL,
    customerEmail TEXT,
    customerPhone TEXT NOT NULL,
    vendorId TEXT NOT NULL,
    vendorName TEXT NOT NULL,
    itemId TEXT NOT NULL,
    itemTitle TEXT NOT NULL,
    itemImage TEXT,
    category TEXT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    unitPrice REAL NOT NULL,
    totalPrice REAL NOT NULL,
    deliveryAddress TEXT NOT NULL,
    city TEXT NOT NULL,
    orderStatus TEXT NOT NULL DEFAULT 'processing' CHECK(orderStatus IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
    paymentMethod TEXT DEFAULT 'JazzCash',
    paymentStatus TEXT DEFAULT 'paid' CHECK(paymentStatus IN ('unpaid', 'paid', 'refunded')),
    trackingNumber TEXT,
    invoiceId TEXT,
    notes TEXT,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS rentals (
    id TEXT PRIMARY KEY,
    rentalNumber TEXT UNIQUE NOT NULL,
    customerId TEXT NOT NULL,
    customerName TEXT NOT NULL,
    customerEmail TEXT,
    customerPhone TEXT NOT NULL,
    vendorId TEXT NOT NULL,
    vendorName TEXT NOT NULL,
    itemId TEXT NOT NULL,
    itemTitle TEXT NOT NULL,
    itemImage TEXT,
    category TEXT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    dailyRate REAL NOT NULL,
    durationDays INTEGER NOT NULL DEFAULT 1,
    startDate TEXT NOT NULL,
    endDate TEXT NOT NULL,
    totalAmount REAL NOT NULL,
    securityDeposit REAL NOT NULL DEFAULT 0,
    deliveryAddress TEXT NOT NULL,
    city TEXT NOT NULL,
    rentalStatus TEXT NOT NULL DEFAULT 'active' CHECK(rentalStatus IN ('pending', 'confirmed', 'active', 'returned', 'overdue', 'cancelled')),
    paymentStatus TEXT DEFAULT 'paid' CHECK(paymentStatus IN ('unpaid', 'deposit_paid', 'paid', 'refunded')),
    returnDeadline TEXT NOT NULL,
    damageNotes TEXT,
    invoiceId TEXT,
    notes TEXT,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS invoices (
    id TEXT PRIMARY KEY,
    invoiceNumber TEXT UNIQUE NOT NULL,
    orderType TEXT NOT NULL CHECK(orderType IN ('booking', 'purchase', 'rental', 'quotation')),
    orderId TEXT NOT NULL,
    orderReference TEXT NOT NULL,
    customerId TEXT NOT NULL,
    customerName TEXT NOT NULL,
    customerEmail TEXT,
    customerPhone TEXT NOT NULL,
    customerAddress TEXT,
    vendorId TEXT NOT NULL,
    vendorName TEXT NOT NULL,
    vendorPhone TEXT,
    vendorAddress TEXT,
    issueDate TEXT NOT NULL,
    dueDate TEXT NOT NULL,
    itemsJson TEXT NOT NULL, -- JSON array of itemized details
    subtotal REAL NOT NULL,
    deliveryCharges REAL DEFAULT 0,
    taxes REAL DEFAULT 0,
    platformFee REAL DEFAULT 0,
    discount REAL DEFAULT 0,
    securityDeposit REAL DEFAULT 0,
    totalAmount REAL NOT NULL,
    paidAmount REAL DEFAULT 0,
    balanceDue REAL NOT NULL,
    paymentStatus TEXT NOT NULL DEFAULT 'unpaid' CHECK(paymentStatus IN ('unpaid', 'partial', 'paid', 'refunded')),
    paymentMethod TEXT DEFAULT 'Bank Transfer (Raast)',
    terms TEXT,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    userId TEXT NOT NULL,
    userName TEXT NOT NULL,
    action TEXT NOT NULL,
    targetType TEXT NOT NULL,
    targetId TEXT,
    details TEXT,
    ipAddress TEXT,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    customerId TEXT NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    city TEXT NOT NULL,
    eventDate TEXT NOT NULL,
    totalBudget REAL NOT NULL,
    spentBudget REAL DEFAULT 0,
    guestCount INTEGER NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('planning', 'booked', 'in_progress', 'completed')),
    planData TEXT,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS guests (
    id TEXT PRIMARY KEY,
    projectId TEXT NOT NULL,
    customerId TEXT NOT NULL,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    relation TEXT NOT NULL,
    side TEXT DEFAULT 'family',
    rsvpStatus TEXT DEFAULT 'pending' CHECK(rsvpStatus IN ('pending', 'confirmed', 'declined')),
    totalPax INTEGER DEFAULT 1,
    tableOrSeat TEXT,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS checklist (
    id TEXT PRIMARY KEY,
    projectId TEXT NOT NULL,
    customerId TEXT NOT NULL,
    task TEXT NOT NULL,
    taskUrdu TEXT,
    category TEXT NOT NULL,
    dueDate TEXT NOT NULL,
    completed INTEGER DEFAULT 0,
    priority TEXT DEFAULT 'medium' CHECK(priority IN ('high', 'medium', 'low')),
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS support_inquiries (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    inquiryType TEXT NOT NULL DEFAULT 'customer_support',
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new', 'in_progress', 'resolved', 'closed')),
    referenceNumber TEXT UNIQUE NOT NULL,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS payments (
    id TEXT PRIMARY KEY,
    orderType TEXT NOT NULL CHECK(orderType IN ('booking', 'purchase', 'rental')),
    orderId TEXT NOT NULL,
    invoiceId TEXT,
    amount REAL NOT NULL,
    paymentMethod TEXT NOT NULL,
    transactionReference TEXT UNIQUE NOT NULL,
    isDemo INTEGER DEFAULT 1,
    status TEXT NOT NULL CHECK(status IN ('pending', 'verified', 'rejected', 'refunded')),
    recordedBy TEXT NOT NULL,
    verifiedBy TEXT,
    verifiedAt TEXT,
    notes TEXT,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS revoked_tokens (
    tokenHash TEXT PRIMARY KEY,
    userId TEXT,
    revokedAt TEXT NOT NULL,
    expiresAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin_permissions (
    userId TEXT PRIMARY KEY,
    roleName TEXT NOT NULL DEFAULT 'Administrator',
    permissions TEXT NOT NULL, -- JSON array of string permission keys
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS content_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );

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

  CREATE TABLE IF NOT EXISTS data_sources (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    domain TEXT NOT NULL UNIQUE,
    sourceType TEXT NOT NULL CHECK(sourceType IN ('vendor_website', 'supplier_feed', 'supplier_api', 'public_catalog', 'partner_feed', 'vendor_submitted')),
    permissionBasis TEXT NOT NULL,
    allowedPaths TEXT NOT NULL DEFAULT '["/"]',
    crawlFrequency TEXT NOT NULL DEFAULT 'weekly' CHECK(crawlFrequency IN ('daily', 'weekly', 'monthly', 'on_demand')),
    rateLimit REAL DEFAULT 1.0,
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'paused', 'disabled')),
    robotsCheckedAt TEXT,
    robotsAllowed INTEGER DEFAULT 1,
    lastCrawlAt TEXT,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS crawl_jobs (
    id TEXT PRIMARY KEY,
    sourceId TEXT NOT NULL,
    sourceName TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'queued' CHECK(status IN ('queued', 'running', 'completed', 'paused', 'failed', 'cancelled')),
    progress INTEGER DEFAULT 0,
    totalDiscovered INTEGER DEFAULT 0,
    totalImported INTEGER DEFAULT 0,
    totalErrors INTEGER DEFAULT 0,
    startedAt TEXT,
    completedAt TEXT,
    cancelledAt TEXT,
    errorLog TEXT,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS crawl_logs (
    id TEXT PRIMARY KEY,
    jobId TEXT NOT NULL,
    level TEXT NOT NULL DEFAULT 'info' CHECK(level IN ('info', 'warn', 'error', 'debug')),
    message TEXT NOT NULL,
    details TEXT,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS discovered_businesses (
    id TEXT PRIMARY KEY,
    sourceId TEXT NOT NULL,
    originalBusinessName TEXT NOT NULL,
    publicWebsite TEXT,
    sourceUrl TEXT NOT NULL,
    category TEXT NOT NULL,
    subcategory TEXT,
    contactPhone TEXT,
    contactEmail TEXT,
    city TEXT NOT NULL DEFAULT 'Karachi',
    area TEXT NOT NULL DEFAULT 'Central',
    address TEXT,
    serviceRegions TEXT,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'DISCOVERED' CHECK(status IN ('DISCOVERED', 'SOURCE_REVIEWED', 'VENDOR_CONFIRMED', 'REJECTED')),
    matchedVendorId TEXT,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS discovered_products (
    id TEXT PRIMARY KEY,
    businessId TEXT NOT NULL,
    sourceId TEXT NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    subcategory TEXT,
    productType TEXT NOT NULL DEFAULT 'book' CHECK(productType IN ('book', 'rent', 'buy', 'quote')),
    description TEXT,
    specificationsJson TEXT,
    brand TEXT,
    material TEXT,
    color TEXT,
    size TEXT,
    dimensions TEXT,
    capacity INTEGER,
    moq TEXT,
    packageInclusions TEXT,
    deliveryArea TEXT,
    rentalConditions TEXT,
    bookingDuration TEXT,
    listedPrice REAL,
    originalCurrency TEXT DEFAULT 'PKR',
    normalizedPricePkr REAL,
    pricingUnit TEXT DEFAULT 'fixed package',
    discount REAL DEFAULT 0,
    rentalRate REAL,
    perHeadCost REAL,
    packagePrice REAL,
    refundableDeposit REAL DEFAULT 0,
    priceOnRequest INTEGER DEFAULT 0,
    availabilityStatus TEXT DEFAULT 'published_indication',
    sourceUrl TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'DISCOVERED' CHECK(status IN ('DISCOVERED', 'SOURCE_REVIEWED', 'VENDOR_CONFIRMED', 'REJECTED')),
    marketplaceListingId TEXT,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS source_prices (
    id TEXT PRIMARY KEY,
    productId TEXT NOT NULL,
    sourceUrl TEXT NOT NULL,
    listedPrice REAL,
    currency TEXT DEFAULT 'PKR',
    normalizedPkr REAL,
    pricingUnit TEXT,
    priceType TEXT,
    verifiedAt TEXT NOT NULL,
    isStale INTEGER DEFAULT 0,
    notes TEXT
  );

  CREATE TABLE IF NOT EXISTS source_images (
    id TEXT PRIMARY KEY,
    productId TEXT,
    businessId TEXT,
    originalUrl TEXT NOT NULL,
    localPath TEXT,
    attribution TEXT NOT NULL,
    licenseType TEXT NOT NULL DEFAULT 'supplier_authorized',
    isPermitted INTEGER DEFAULT 1,
    mimeType TEXT,
    fileSize INTEGER,
    width INTEGER,
    height INTEGER,
    imageHash TEXT,
    isDuplicate INTEGER DEFAULT 0,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS import_review_queue (
    id TEXT PRIMARY KEY,
    targetType TEXT NOT NULL CHECK(targetType IN ('business', 'product')),
    targetId TEXT NOT NULL,
    suggestedCategory TEXT NOT NULL,
    suggestedSubcategory TEXT,
    confidenceScore REAL NOT NULL DEFAULT 1.0,
    classificationExplanation TEXT,
    duplicateCandidateId TEXT,
    matchedVendorId TEXT,
    reviewStatus TEXT NOT NULL DEFAULT 'pending' CHECK(reviewStatus IN ('pending', 'approved', 'rejected', 'needs_vendor_verification')),
    adminNotes TEXT,
    reviewedBy TEXT,
    reviewedAt TEXT,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS duplicate_candidates (
    id TEXT PRIMARY KEY,
    primaryId TEXT NOT NULL,
    candidateId TEXT NOT NULL,
    targetType TEXT NOT NULL CHECK(targetType IN ('business', 'product')),
    confidenceScore REAL NOT NULL,
    matchReasonsJson TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'unresolved' CHECK(status IN ('unresolved', 'merged', 'dismissed')),
    resolvedBy TEXT,
    resolvedAt TEXT,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS import_provenance (
    id TEXT PRIMARY KEY,
    targetType TEXT NOT NULL CHECK(targetType IN ('business', 'product')),
    targetId TEXT NOT NULL,
    sourceId TEXT NOT NULL,
    sourceUrl TEXT NOT NULL,
    sourceDomain TEXT NOT NULL,
    collectedAt TEXT NOT NULL,
    verifiedAt TEXT,
    licenseStatus TEXT NOT NULL,
    dataConfidence REAL DEFAULT 1.0,
    reviewer TEXT,
    jobId TEXT
  );

  CREATE TABLE IF NOT EXISTS data_refresh_history (
    id TEXT PRIMARY KEY,
    targetType TEXT NOT NULL CHECK(targetType IN ('business', 'product')),
    targetId TEXT NOT NULL,
    changeType TEXT NOT NULL CHECK(changeType IN ('price_change', 'removal', 'description_update', 'stock_change', 'outage')),
    oldPrice REAL,
    newPrice REAL,
    oldStatus TEXT,
    newStatus TEXT,
    detectedAt TEXT NOT NULL,
    appliedAutomatically INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS vendor_claims (
    id TEXT PRIMARY KEY,
    businessId TEXT NOT NULL,
    claimedByUserId TEXT,
    businessName TEXT NOT NULL,
    contactPhone TEXT NOT NULL,
    cnicOrNtn TEXT,
    proofDocument TEXT,
    claimStatus TEXT NOT NULL DEFAULT 'pending' CHECK(claimStatus IN ('pending', 'verified', 'rejected')),
    adminNotes TEXT,
    reviewedAt TEXT,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS category_taxonomies (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    nameUrdu TEXT NOT NULL,
    description TEXT,
    parentId TEXT,
    icon TEXT NOT NULL,
    attributesSchemaJson TEXT,
    displayOrder INTEGER DEFAULT 0,
    active INTEGER DEFAULT 1
  );

  CREATE INDEX IF NOT EXISTS idx_support_reference ON support_inquiries(referenceNumber);
  CREATE INDEX IF NOT EXISTS idx_bookings_vendorId ON bookings(vendorId);
  CREATE INDEX IF NOT EXISTS idx_bookings_customerId ON bookings(customerId);
  CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
  CREATE INDEX IF NOT EXISTS idx_purchases_customerId ON purchases(customerId);
  CREATE INDEX IF NOT EXISTS idx_purchases_vendorId ON purchases(vendorId);
  CREATE INDEX IF NOT EXISTS idx_rentals_customerId ON rentals(customerId);
  CREATE INDEX IF NOT EXISTS idx_rentals_vendorId ON rentals(vendorId);
  CREATE INDEX IF NOT EXISTS idx_invoices_customerId ON invoices(customerId);
  CREATE INDEX IF NOT EXISTS idx_invoices_vendorId ON invoices(vendorId);
  CREATE INDEX IF NOT EXISTS idx_listings_vendorId ON listings(vendorId);
  CREATE INDEX IF NOT EXISTS idx_listings_category ON listings(category);
  CREATE INDEX IF NOT EXISTS idx_listings_city ON listings(city);
  CREATE INDEX IF NOT EXISTS idx_projects_customerId ON projects(customerId);
  CREATE INDEX IF NOT EXISTS idx_payments_orderId ON payments(orderId);
  CREATE INDEX IF NOT EXISTS idx_payments_invoiceId ON payments(invoiceId);
  CREATE INDEX IF NOT EXISTS idx_revoked_tokens_expires ON revoked_tokens(expiresAt);
  CREATE INDEX IF NOT EXISTS idx_discovered_biz_status ON discovered_businesses(status);
  CREATE INDEX IF NOT EXISTS idx_discovered_prod_status ON discovered_products(status);
  CREATE INDEX IF NOT EXISTS idx_discovered_prod_biz ON discovered_products(businessId);
  CREATE INDEX IF NOT EXISTS idx_review_queue_status ON import_review_queue(reviewStatus);
  CREATE INDEX IF NOT EXISTS idx_category_taxonomies_code ON category_taxonomies(code);
  CREATE INDEX IF NOT EXISTS idx_crawl_jobs_sourceId ON crawl_jobs(sourceId);
`);

// Safe column migrations for existing databases
function runMigrations() {
  try {
    const userCols = db.prepare('PRAGMA table_info(users)').all() as { name: string }[];
    const userColNames = new Set(userCols.map((c) => c.name));
    if (!userColNames.has('passwordHash')) db.exec('ALTER TABLE users ADD COLUMN passwordHash TEXT;');
    if (!userColNames.has('resetToken')) db.exec('ALTER TABLE users ADD COLUMN resetToken TEXT;');
    if (!userColNames.has('resetTokenExpiry')) db.exec('ALTER TABLE users ADD COLUMN resetTokenExpiry TEXT;');
    if (!userColNames.has('vendorStatus')) db.exec("ALTER TABLE users ADD COLUMN vendorStatus TEXT DEFAULT 'none';");

    const vendorCols = db.prepare('PRAGMA table_info(vendors)').all() as { name: string }[];
    const vendorColNames = new Set(vendorCols.map((c) => c.name));
    if (!vendorColNames.has('cnicNumber')) db.exec('ALTER TABLE vendors ADD COLUMN cnicNumber TEXT;');
    if (!vendorColNames.has('ntnNumber')) db.exec('ALTER TABLE vendors ADD COLUMN ntnNumber TEXT;');
    if (!vendorColNames.has('bankTitle')) db.exec('ALTER TABLE vendors ADD COLUMN bankTitle TEXT;');
    if (!vendorColNames.has('bankName')) db.exec('ALTER TABLE vendors ADD COLUMN bankName TEXT;');
    if (!vendorColNames.has('iban')) db.exec('ALTER TABLE vendors ADD COLUMN iban TEXT;');
  } catch (err) {
    // Migration columns already present or table fresh
  }
}

runMigrations();

// Seed Default Users & Initial Data
function seedDatabase() {
  const defaultAdminPass = hashPassword('admin123');

  // ALWAYS: Ensure the platform administrator account exists (admin@mehfilo.com)
  const existingDevAdmin = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@mehfilo.com');
  if (!existingDevAdmin) {
    db.prepare(`
      INSERT INTO users (id, name, email, phone, role, city, vendorId, passwordHash, vendorStatus, status, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'usr-admin-dev',
      'Mehfilo Platform Administrator',
      'admin@mehfilo.com',
      '+92 312 9998877',
      'super_admin',
      'Islamabad',
      null,
      defaultAdminPass,
      'approved',
      'active',
      '2026-10-01'
    );
  } else {
    // Ensure password hash stays current with scrypt algorithm and role is super_admin
    db.prepare('UPDATE users SET passwordHash = ?, role = ?, status = ? WHERE email = ?').run(
      defaultAdminPass,
      'super_admin',
      'active',
      'admin@mehfilo.com'
    );
  }

  // Ensure super_admin has full permissions in admin_permissions table
  const adminUser = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@mehfilo.com') as { id: string } | undefined;
  if (adminUser) {
    const fullPermissions = JSON.stringify([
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
    db.prepare(`
      INSERT OR REPLACE INTO admin_permissions (userId, roleName, permissions, createdAt, updatedAt)
      VALUES (?, 'Super Administrator', ?, ?, ?)
    `).run(adminUser.id, fullPermissions, new Date().toISOString(), new Date().toISOString());
  }

  // Seed default content_settings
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

  // FIXTURE SEEDING: Only runs when SEED_FIXTURES=true (for automated tests or local dev demo mode)
  // NEVER runs in production. This prevents demo data from re-appearing after cleanup.
  if (process.env.SEED_FIXTURES !== 'true') {
    return;
  }

  const defaultCustomerPass = hashPassword('customer123');
  const defaultVendorPass = hashPassword('vendor123');

  // Ensure default customer has password
  const existingCustomer = db.prepare('SELECT id, passwordHash FROM users WHERE email = ?').get('customer@mehfilo.pk') as { id: string; passwordHash?: string } | undefined;
  if (!existingCustomer) {
    db.prepare(`
      INSERT INTO users (id, name, email, phone, role, city, vendorId, passwordHash, vendorStatus, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'usr-customer-1',
      'Muhammad Salman Ahmed',
      'customer@mehfilo.pk',
      '+92 300 1234567',
      'customer',
      'Karachi',
      null,
      defaultCustomerPass,
      'none',
      '2026-10-01'
    );
  } else if (!existingCustomer.passwordHash) {
    db.prepare('UPDATE users SET passwordHash = ? WHERE email = ?').run(defaultCustomerPass, 'customer@mehfilo.pk');
  }

  // Ensure vendors have passwords
  const existingVendor1 = db.prepare('SELECT id, passwordHash FROM users WHERE email = ?').get('vendor.palace@mehfilo.pk') as { id: string; passwordHash?: string } | undefined;
  if (!existingVendor1) {
    db.prepare(`
      INSERT INTO users (id, name, email, phone, role, city, vendorId, passwordHash, vendorStatus, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'usr-vendor-1',
      'Tariq Mehmood',
      'vendor.palace@mehfilo.pk',
      '+92 300 4521890',
      'vendor',
      'Lahore',
      'v1',
      defaultVendorPass,
      'approved',
      '2026-10-01'
    );
  } else if (!existingVendor1.passwordHash) {
    db.prepare('UPDATE users SET passwordHash = ? WHERE email = ?').run(defaultVendorPass, 'vendor.palace@mehfilo.pk');
  }

  const existingVendor2 = db.prepare('SELECT id, passwordHash FROM users WHERE email = ?').get('vendor.catering@mehfilo.pk') as { id: string; passwordHash?: string } | undefined;
  if (!existingVendor2) {
    db.prepare(`
      INSERT INTO users (id, name, email, phone, role, city, vendorId, passwordHash, vendorStatus, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'usr-vendor-2',
      'Haji Muhammad Rizwan',
      'vendor.catering@mehfilo.pk',
      '+92 321 8234190',
      'vendor',
      'Karachi',
      'v2',
      defaultVendorPass,
      'approved',
      '2026-10-01'
    );
  } else if (!existingVendor2.passwordHash) {
    db.prepare('UPDATE users SET passwordHash = ? WHERE email = ?').run(defaultVendorPass, 'vendor.catering@mehfilo.pk');
  }

  // Seed / Sync Vendors
  const vendorCount = (db.prepare('SELECT count(*) as count FROM vendors').get() as { count: number }).count;
  if (vendorCount < SAMPLE_VENDORS.length) {
    const insertVendor = db.prepare(`
      INSERT OR REPLACE INTO vendors (
        id, userId, businessName, category, city, area, phone, whatsapp,
        rating, reviewCount, verified, avatar, coverImage, bio, badge, responseRate, joinedYear,
        cnicNumber, ntnNumber, bankTitle, bankName, iban, createdAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const v of SAMPLE_VENDORS) {
      insertVendor.run(
        v.id,
        v.id === 'v1' ? 'usr-vendor-1' : v.id === 'v2' ? 'usr-vendor-2' : null,
        v.businessName,
        v.category,
        v.city,
        v.area,
        v.phone,
        v.whatsapp,
        v.rating,
        v.reviewCount,
        v.verified ? 1 : 0,
        v.avatar,
        v.coverImage,
        v.bio,
        v.badge || 'Verified Vendor',
        v.responseRate,
        v.joinedYear,
        '35202-1234567-1',
        'NTN-9843210',
        v.businessName,
        'Meezan Bank Ltd',
        'PK36MEZN0001234567890123',
        '2026-10-01'
      );
    }
  }

  // Seed / Sync Listings
  const listingCount = (db.prepare('SELECT count(*) as count FROM listings').get() as { count: number }).count;
  if (listingCount < MARKETPLACE_ITEMS.length) {
    const insertListing = db.prepare(`
      INSERT OR REPLACE INTO listings (
        id, vendorId, vendorName, vendorRating, vendorWhatsapp, vendorVerified, isDemo,
        title, titleUrdu, category, eventCategories, city, area, price, originalPrice,
        priceUnit, pricingType, rating, reviewCount, images, description, descriptionUrdu,
        features, capacity, minimumOrder, deliveryAvailable, isPopular, badge, tags, createdAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const item of MARKETPLACE_ITEMS) {
      insertListing.run(
        item.id,
        item.vendorId,
        item.vendorName,
        item.vendorRating,
        item.vendorWhatsapp,
        item.vendorVerified ? 1 : 0,
        item.isDemo ? 1 : 0,
        item.title,
        item.titleUrdu || '',
        item.category,
        JSON.stringify(item.eventCategories),
        item.city,
        item.area,
        item.price,
        item.originalPrice || null,
        item.priceUnit,
        item.pricingType,
        item.rating,
        item.reviewCount,
        JSON.stringify(item.images),
        item.description,
        item.descriptionUrdu || '',
        JSON.stringify(item.features),
        item.capacity || null,
        item.minimumOrder || null,
        item.deliveryAvailable ? 1 : 0,
        item.isPopular ? 1 : 0,
        item.badge || null,
        JSON.stringify(item.tags),
        '2026-10-01'
      );
    }
  }

  // Seed Initial Project & Bookings
  const projCount = db.prepare('SELECT count(*) as count FROM projects').get() as { count: number };
  if (projCount.count === 0) {
    db.prepare(`
      INSERT INTO projects (id, customerId, title, category, city, eventDate, totalBudget, spentBudget, guestCount, status, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'proj-1',
      'usr-customer-1',
      'Ali & Sarah’s Grand Shadi',
      'wedding',
      'Lahore',
      '2026-11-20',
      2500000,
      1450000,
      450,
      'in_progress',
      '2026-10-01'
    );
  }

  const bookingCount = db.prepare('SELECT count(*) as count FROM bookings').get() as { count: number };
  if (bookingCount.count === 0) {
    const insertBooking = db.prepare(`
      INSERT INTO bookings (
        id, customerId, vendorId, itemId, itemTitle, category,
        customerName, customerPhone, customerEmail, eventDate, guestsCount,
        totalAmount, advanceRequired, paidAmount, status, type, quotationAmount, quotationNotes,
        paymentMethod, paymentStatus, notes, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertBooking.run(
      'bk-101',
      'usr-customer-1',
      'v1',
      'item-v1',
      'The Grand Imperial Marquee & Royal Banquet',
      'venue',
      'Muhammad Salman Ahmed',
      '+92 300 1234567',
      'customer@mehfilo.pk',
      '2026-11-20',
      450,
      250000,
      100000,
      100000,
      'confirmed',
      'book',
      null,
      null,
      'Bank Transfer (Raast)',
      'partial',
      'VIP front stage requested',
      '2026-10-10',
      '2026-10-10'
    );

    insertBooking.run(
      'bk-102',
      'usr-customer-1',
      'v2',
      'item-c1',
      'Royal Shadi Buffet: Mutton Biryani, Kunna & Live BBQ',
      'catering',
      'Muhammad Salman Ahmed',
      '+92 300 1234567',
      'customer@mehfilo.pk',
      '2026-11-20',
      450,
      832500,
      300000,
      0,
      'vendor_responded',
      'quote',
      810000,
      'Special discounted rate for 450 pax: Rs. 1,800/head including live jalebi counter.',
      'JazzCash',
      'unpaid',
      'Special request for spicy Biryani',
      '2026-10-11',
      '2026-10-12'
    );
  }

  // Seed Initial Purchases
  const purchaseCount = db.prepare('SELECT count(*) as count FROM purchases').get() as { count: number };
  if (purchaseCount.count === 0) {
    const insertPurchase = db.prepare(`
      INSERT INTO purchases (
        id, orderNumber, customerId, customerName, customerEmail, customerPhone,
        vendorId, vendorName, itemId, itemTitle, itemImage, category,
        quantity, unitPrice, totalPrice, deliveryAddress, city, orderStatus,
        paymentMethod, paymentStatus, trackingNumber, invoiceId, notes, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertPurchase.run(
      'pur-101',
      'MEH-PUR-2026-001',
      'usr-customer-1',
      'Muhammad Salman Ahmed',
      'customer@mehfilo.pk',
      '+92 300 1234567',
      'v3',
      'Bunto Kazmi Couture Atelier',
      'item-d1',
      'Royal Zardozi Crimson Bridal Lehenga',
      'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80',
      'dress',
      1,
      180000,
      180000,
      'House 42, Street 8, DHA Phase 6',
      'Lahore',
      'processing',
      'JazzCash Direct',
      'paid',
      'TCS-9948201',
      'inv-201',
      'Custom blouse fitting measurements confirmed with designer.',
      '2026-10-12',
      '2026-10-12'
    );

    insertPurchase.run(
      'pur-102',
      'MEH-PUR-2026-002',
      'usr-customer-1',
      'Muhammad Salman Ahmed',
      'customer@mehfilo.pk',
      '+92 300 1234567',
      'v2',
      'Karachi Shahi Degh & Royal Catering',
      'item-fav1',
      'Handcrafted Mithai & Saffron Shadi Favor Boxes (Pack of 100)',
      'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80',
      'catering',
      3,
      15000,
      45000,
      'Apartment 304, Clifton Block 4',
      'Karachi',
      'shipped',
      'Bank Transfer (Raast)',
      'paid',
      'LEOPARDS-332910',
      'inv-202',
      'Fragile packaging requested for royal motichoor and kaju katli.',
      '2026-10-14',
      '2026-10-15'
    );
  }

  // Seed Initial Rentals
  const rentalCount = db.prepare('SELECT count(*) as count FROM rentals').get() as { count: number };
  if (rentalCount.count === 0) {
    const insertRental = db.prepare(`
      INSERT INTO rentals (
        id, rentalNumber, customerId, customerName, customerEmail, customerPhone,
        vendorId, vendorName, itemId, itemTitle, itemImage, category,
        quantity, dailyRate, durationDays, startDate, endDate, totalAmount,
        securityDeposit, deliveryAddress, city, rentalStatus, paymentStatus,
        returnDeadline, damageNotes, invoiceId, notes, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertRental.run(
      'rnt-101',
      'MEH-RNT-2026-001',
      'usr-customer-1',
      'Muhammad Salman Ahmed',
      'customer@mehfilo.pk',
      '+92 300 1234567',
      'v4',
      'SoundWave Pro Concert Audio & DJ Lighting',
      'item-snd1',
      'JBL VTX Line Array Sound System & Wireless Mics (Mehndi Package)',
      'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=800&q=80',
      'sound',
      1,
      45000,
      2,
      '2026-11-19',
      '2026-11-20',
      90000,
      30000,
      'The Grand Imperial Marquee, Lahore',
      'Lahore',
      'confirmed',
      'paid',
      '2026-11-21 12:00 PM',
      null,
      'inv-301',
      'Includes backup 15kVA sound generator and on-site acoustic sound engineer.',
      '2026-10-14',
      '2026-10-14'
    );
  }

  // Seed Initial Invoices
  const invoiceCount = db.prepare('SELECT count(*) as count FROM invoices').get() as { count: number };
  if (invoiceCount.count === 0) {
    const insertInvoice = db.prepare(`
      INSERT INTO invoices (
        id, invoiceNumber, orderType, orderId, orderReference,
        customerId, customerName, customerEmail, customerPhone, customerAddress,
        vendorId, vendorName, vendorPhone, vendorAddress,
        issueDate, dueDate, itemsJson,
        subtotal, deliveryCharges, taxes, platformFee, discount, securityDeposit,
        totalAmount, paidAmount, balanceDue, paymentStatus, paymentMethod, terms, createdAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // 1. Invoice for Booking bk-101
    insertInvoice.run(
      'inv-101',
      'MEH-INV-2026-001',
      'booking',
      'bk-101',
      'BK-101',
      'usr-customer-1',
      'Muhammad Salman Ahmed',
      'customer@mehfilo.pk',
      '+92 300 1234567',
      'House 42, Street 8, DHA Phase 6, Lahore',
      'v1',
      'Royal Palm Grand Marquee & Banquets',
      '+92 300 4521890',
      'Canal Bank Road, Near Doctors Hospital, Lahore',
      '2026-10-10',
      '2026-11-20',
      JSON.stringify([
        { name: 'Grand Imperial Marquee Hall Reservation (450 Guests)', quantity: 1, unitPrice: 220000, total: 220000, description: 'Air-conditioned main banquet hall, bridal room suite, and standby generator' },
        { name: 'Bridal Stage Lighting & Chandeliers Setup', quantity: 1, unitPrice: 30000, total: 30000, description: 'Crystal chandeliers and ambient stage spotlights' }
      ]),
      250000,
      0,
      0,
      0,
      0,
      0,
      250000,
      100000,
      150000,
      'partial',
      'Bank Transfer (Raast)',
      'Remaining balance of Rs. 150,000 must be cleared 24 hours prior to event commencement. Non-refundable advance deposit of 40%.',
      '2026-10-10'
    );

    // 2. Invoice for Purchase pur-101
    insertInvoice.run(
      'inv-201',
      'MEH-INV-2026-002',
      'purchase',
      'pur-101',
      'MEH-PUR-2026-001',
      'usr-customer-1',
      'Muhammad Salman Ahmed',
      'customer@mehfilo.pk',
      '+92 300 1234567',
      'House 42, Street 8, DHA Phase 6, Lahore',
      'v3',
      'Bunto Kazmi Couture Atelier',
      '+92 300 7712340',
      'Gulberg III, MM Alam Road, Lahore',
      '2026-10-12',
      '2026-10-12',
      JSON.stringify([
        { name: 'Royal Zardozi Crimson Bridal Lehenga (Pure Silk & Dabka)', quantity: 1, unitPrice: 180000, total: 180000, description: 'Handcrafted zardozi bridal attire with silk dupatta and custom tailored choli' }
      ]),
      180000,
      2500,
      0,
      0,
      2500,
      0,
      180000,
      180000,
      0,
      'paid',
      'JazzCash Direct',
      'Custom couture bridal orders are non-refundable once cutting commences. Includes complimentary alterations and luxury bridal garment bag.',
      '2026-10-12'
    );

    // 3. Invoice for Rental rnt-101
    insertInvoice.run(
      'inv-301',
      'MEH-INV-2026-003',
      'rental',
      'rnt-101',
      'MEH-RNT-2026-001',
      'usr-customer-1',
      'Muhammad Salman Ahmed',
      'customer@mehfilo.pk',
      '+92 300 1234567',
      'House 42, Street 8, DHA Phase 6, Lahore',
      'v4',
      'SoundWave Pro Concert Audio & DJ Lighting',
      '+92 321 4455667',
      'DHA Phase 5 Commercial, Lahore',
      '2026-10-14',
      '2026-11-19',
      JSON.stringify([
        { name: 'JBL VTX Line Array Sound System (2 Days Rental)', quantity: 2, unitPrice: 45000, total: 90000, description: '4x dual 18-inch subwoofers, 4x tops, digital mixing console, 4x Shure wireless mics' },
        { name: 'Refundable Equipment Security Deposit', quantity: 1, unitPrice: 30000, total: 30000, description: '100% refundable upon return of undamaged equipment by return deadline' }
      ]),
      90000,
      5000,
      0,
      0,
      5000,
      30000,
      120000,
      120000,
      0,
      'paid',
      'Bank Transfer (Raast)',
      'Security deposit of Rs. 30,000 will be refunded within 24 hours of equipment inspection. Return deadline: Nov 21, 2026, 12:00 PM.',
      '2026-10-14'
    );
  }

  // Seed Initial Audit Log Entries
  const logCount = db.prepare('SELECT count(*) as count FROM audit_logs').get() as { count: number };
  if (logCount.count === 0) {
    const insertLog = db.prepare(`
      INSERT INTO audit_logs (id, userId, userName, action, targetType, targetId, details, ipAddress, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertLog.run(
      'log-1',
      'usr-admin-dev',
      'Mehfilo Platform Administrator',
      'SYSTEM_INITIALIZATION',
      'platform',
      'system',
      'Mehfilo V8 database initialized with dual dashboard architecture and secure authentication',
      '127.0.0.1',
      '2026-10-18T12:00:00Z'
    );

    insertLog.run(
      'log-2',
      'usr-admin-dev',
      'Mehfilo Platform Administrator',
      'VENDOR_VERIFIED',
      'vendor',
      'v1',
      'Royal Palm Grand Marquee business CNIC and NTN verified for premium marquee operations',
      '127.0.0.1',
      '2026-10-18T12:05:00Z'
    );
  }
}

seedDatabase();

function getDB() {
  return db;
}

export { db, getDB };
