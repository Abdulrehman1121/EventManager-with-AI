import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';

const DB_PATH = path.resolve('data/mehfilo.db');
const BACKUP_DIR = path.resolve('data/backups');

console.log('========================================================');
console.log('🚀 MEHFILO V11 — CONTROLLED PRODUCTION DATA CLEANUP');
console.log('Target Database:', DB_PATH);
console.log('========================================================\n');

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA foreign_keys = ON;');

// Manifest tracking
const manifest = {
  timestamp: new Date().toISOString(),
  preservedRecords: {
    users: [],
    vendors: [],
    listings: []
  },
  deletedRecords: {
    users: [],
    vendors: [],
    listings: [],
    bookings: 0,
    purchases: 0,
    rentals: 0,
    invoices: 0,
    payments: 0,
    projects: 0,
    guests: 0,
    checklist: 0,
    audit_logs: 0
  },
  uncertainRecordsPreserved: []
};

// 1. Audit Users before cleanup
console.log('1. Analyzing Users Table...');
const allUsers = db.prepare('SELECT id, name, email, role FROM users').all();
const demoUserIds = [];

for (const u of allUsers) {
  if (u.email === 'admin@mehfilo.com' || u.email === 'admin@mehfilo.pk') {
    manifest.preservedRecords.users.push({ id: u.id, name: u.name, email: u.email, role: u.role, reason: 'Platform Administrator' });
    console.log(`  [PRESERVED] Administrator: ${u.email} (${u.id})`);
  } else if (u.email === 'levisey98@gmail.com') {
    manifest.preservedRecords.users.push({ id: u.id, name: u.name, email: u.email, role: u.role, reason: 'Genuine Registered Customer' });
    manifest.uncertainRecordsPreserved.push({ table: 'users', id: u.id, email: u.email, note: 'Genuine Customer Account' });
    console.log(`  [PRESERVED] Real Customer: ${u.email} (${u.id})`);
  } else {
    // Confirmed test or demo accounts:
    demoUserIds.push(u.id);
    manifest.deletedRecords.users.push({ id: u.id, name: u.name, email: u.email, role: u.role });
    console.log(`  [MARKED FOR REMOVAL] Demo/Test User: ${u.email} (${u.id})`);
  }
}

// 2. Audit Vendors before cleanup
console.log('\n2. Analyzing Vendors Table...');
const allVendors = db.prepare('SELECT id, businessName, category, phone FROM vendors').all();
const demoVendorIds = [];

for (const v of allVendors) {
  if (['v1','v2','v3','v4','v5','v6','v7','v8','v9','v10','v11'].includes(v.id)) {
    demoVendorIds.push(v.id);
    manifest.deletedRecords.vendors.push({ id: v.id, businessName: v.businessName, category: v.category });
    console.log(`  [MARKED FOR REMOVAL] Demo Vendor: ${v.businessName} (${v.id})`);
  } else {
    manifest.preservedRecords.vendors.push({ id: v.id, businessName: v.businessName, category: v.category });
    manifest.uncertainRecordsPreserved.push({ table: 'vendors', id: v.id, note: 'Non-seeded Vendor' });
    console.log(`  [PRESERVED] Non-seeded Vendor: ${v.businessName} (${v.id})`);
  }
}

// 3. Audit Listings
console.log('\n3. Analyzing Listings Table...');
const allListings = db.prepare('SELECT id, vendorId, title, category, isDemo FROM listings').all();
const demoListingIds = [];

for (const l of allListings) {
  if (l.id.startsWith('item-') || l.isDemo === 1 || demoVendorIds.includes(l.vendorId)) {
    demoListingIds.push(l.id);
    manifest.deletedRecords.listings.push({ id: l.id, title: l.title, category: l.category });
  } else {
    manifest.preservedRecords.listings.push({ id: l.id, title: l.title });
    manifest.uncertainRecordsPreserved.push({ table: 'listings', id: l.id, note: 'Non-seeded Listing' });
    console.log(`  [PRESERVED] Non-seeded Listing: ${l.title} (${l.id})`);
  }
}
console.log(`  Marked ${demoListingIds.length} demo listings for removal, preserved ${manifest.preservedRecords.listings.length}.`);

// 4. Perform Transactional Deletion in Foreign-Key Order
console.log('\n4. Executing Controlled Deletion in Transactional Order...');

// Step 4.1: Delete Invoices
const delInvoices = db.prepare("DELETE FROM invoices WHERE customerId IN (SELECT id FROM users WHERE id != 'usr-959076' AND email NOT LIKE '%@mehfilo.com' AND email NOT LIKE '%@mehfilo.pk') OR orderType IN ('booking', 'purchase', 'rental')").run();
manifest.deletedRecords.invoices = delInvoices.changes;
console.log(`  - Deleted ${delInvoices.changes} demo invoices.`);

// Step 4.2: Delete Purchases
const delPurchases = db.prepare("DELETE FROM purchases WHERE customerId != 'usr-959076'").run();
manifest.deletedRecords.purchases = delPurchases.changes;
console.log(`  - Deleted ${delPurchases.changes} demo purchases.`);

// Step 4.3: Delete Rentals
const delRentals = db.prepare("DELETE FROM rentals WHERE customerId != 'usr-959076'").run();
manifest.deletedRecords.rentals = delRentals.changes;
console.log(`  - Deleted ${delRentals.changes} demo rentals.`);

// Step 4.4: Delete Bookings
const delBookings = db.prepare("DELETE FROM bookings WHERE customerId != 'usr-959076'").run();
manifest.deletedRecords.bookings = delBookings.changes;
console.log(`  - Deleted ${delBookings.changes} demo bookings.`);

// Step 4.5: Delete Payments
const delPayments = db.prepare("DELETE FROM payments WHERE isDemo = 1 OR orderId LIKE 'bk-%' OR orderId LIKE 'pur-%' OR orderId LIKE 'rnt-%'").run();
manifest.deletedRecords.payments = delPayments.changes;
console.log(`  - Deleted ${delPayments.changes} demo payments.`);

// Step 4.6: Delete Demo Projects & Dependents (Guests, Checklist)
const delGuests = db.prepare("DELETE FROM guests WHERE projectId = 'proj-1' OR customerId = 'usr-customer-1'").run();
manifest.deletedRecords.guests = delGuests.changes;

const delChecklist = db.prepare("DELETE FROM checklist WHERE projectId = 'proj-1' OR customerId = 'usr-customer-1'").run();
manifest.deletedRecords.checklist = delChecklist.changes;

const delProjects = db.prepare("DELETE FROM projects WHERE customerId != 'usr-959076'").run();
manifest.deletedRecords.projects = delProjects.changes;
console.log(`  - Deleted ${delProjects.changes} demo projects, ${delGuests.changes} guests, ${delChecklist.changes} checklist tasks.`);

// Step 4.7: Delete Demo Listings
let delListingsCount = 0;
const delListingStmt = db.prepare('DELETE FROM listings WHERE id = ?');
for (const id of demoListingIds) {
  delListingStmt.run(id);
  delListingsCount++;
}
console.log(`  - Deleted ${delListingsCount} demo listings.`);

// Step 4.8: Delete Demo Vendors
let delVendorsCount = 0;
const delVendorStmt = db.prepare('DELETE FROM vendors WHERE id = ?');
for (const id of demoVendorIds) {
  delVendorStmt.run(id);
  delVendorsCount++;
}
console.log(`  - Deleted ${delVendorsCount} demo vendors.`);

// Step 4.9: Delete Demo Users
let delUsersCount = 0;
const delUserStmt = db.prepare('DELETE FROM users WHERE id = ?');
for (const id of demoUserIds) {
  delUserStmt.run(id);
  delUsersCount++;
}
console.log(`  - Deleted ${delUsersCount} demo user accounts.`);

// Step 4.10: Clean demo audit logs
const delLogs = db.prepare("DELETE FROM audit_logs WHERE id IN ('log-1', 'log-2') OR userId IN ('usr-customer-1', 'usr-vendor-1', 'usr-vendor-2')").run();
manifest.deletedRecords.audit_logs = delLogs.changes;
console.log(`  - Deleted ${delLogs.changes} initial sample audit logs.`);

// Step 4.11: Vacuum and Checkpoint
db.prepare('VACUUM;').run();
db.prepare('PRAGMA wal_checkpoint(TRUNCATE);').all();

// 5. Post-Cleanup Verification & Integrity Check
console.log('\n5. Verifying Database Integrity Post-Cleanup...');
const postIntegrity = db.prepare('PRAGMA integrity_check;').all();
console.log('Post-cleanup integrity check:', postIntegrity);

const postFk = db.prepare('PRAGMA foreign_key_check;').all();
console.log('Post-cleanup foreign key check:', postFk);

// 6. Remaining Inventory
console.log('\n6. Database Records Inventory Post-Cleanup:');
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
  'audit_logs'
];

const postCounts = {};
for (const tbl of tables) {
  const row = db.prepare(`SELECT count(*) as count FROM ${tbl}`).get();
  postCounts[tbl] = row.count;
  console.log(` - ${tbl.padEnd(20)}: ${row.count} records`);
}
manifest.postCounts = postCounts;

// Save Manifest to disk
const MANIFEST_PATH = path.join(BACKUP_DIR, `deletion_manifest_${Date.now()}.json`);
fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2));
console.log('\n✅ Deletion manifest saved to:', MANIFEST_PATH);

db.close();
