import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';

const DB_PATH = path.resolve('data/mehfilo.db');
const db = new DatabaseSync(DB_PATH);

console.log('=== RECORD CLASSIFICATION AUDIT ===\n');

// 1. Users
console.log('--- USERS (17) ---');
const users = db.prepare('SELECT id, name, email, role, vendorId, vendorStatus, createdAt FROM users').all();
users.forEach(u => {
  let classification = 'UNCERTAIN';
  if (u.email === 'admin@mehfilo.com') {
    classification = 'CONFIRMED REAL (LEGITIMATE ADMINISTRATOR - MUST PRESERVE)';
  } else if (
    u.id === 'usr-customer-1' || 
    u.email === 'customer@mehfilo.pk' || 
    u.id === 'usr-vendor-1' || 
    u.id === 'usr-vendor-2' ||
    u.email === 'vendor.palace@mehfilo.pk' ||
    u.email === 'vendor.catering@mehfilo.pk'
  ) {
    classification = 'CONFIRMED DEMO (SEEDED TEST ACCOUNT)';
  } else if (
    u.email.startsWith('ayesha_') || 
    u.email.startsWith('test_probe_') || 
    u.name.includes('Test') || 
    u.name.includes('AuthCheck')
  ) {
    classification = 'CONFIRMED DEMO (AUTOMATED TEST FIXTURE ACCOUNT)';
  }
  console.log(`[${classification}] ${u.id} | ${u.name} | ${u.email} | role: ${u.role}`);
});

// 2. Vendors
console.log('\n--- VENDORS (11) ---');
const vendors = db.prepare('SELECT id, userId, businessName, category, city, phone, verified, createdAt FROM vendors').all();
vendors.forEach(v => {
  let classification = 'UNCERTAIN';
  if (['v1','v2','v3','v4','v5','v6','v7','v8'].includes(v.id)) {
    classification = 'CONFIRMED DEMO (SEEDED SAMPLE_VENDORS)';
  } else if (v.businessName.includes('Test') || v.businessName.includes('Sample') || v.phone === '03001234567') {
    classification = 'CONFIRMED DEMO (TEST VENDOR)';
  }
  console.log(`[${classification}] ${v.id} | ${v.businessName} | ${v.category} | ${v.city} | phone: ${v.phone}`);
});

// 3. Listings
console.log('\n--- LISTINGS (36) ---');
const listings = db.prepare('SELECT id, vendorId, title, category, city, price, isDemo FROM listings').all();
const demoListingsCount = listings.filter(l => l.isDemo === 1 || l.id.startsWith('item-')).length;
console.log(`Total listings: ${listings.length}, Seeded/Demo flagged: ${demoListingsCount}`);
listings.slice(0, 10).forEach(l => {
  console.log(` - ${l.id} | ${l.title.slice(0, 40)} | ${l.category} | ${l.city} | isDemo: ${l.isDemo}`);
});
console.log(` ... and ${listings.length - 10} more listings.`);

// 4. Bookings
console.log('\n--- BOOKINGS (110) ---');
const bookings = db.prepare('SELECT id, customerId, vendorId, itemId, itemTitle, status, totalAmount FROM bookings').all();
const demoBookings = bookings.filter(b => b.id.startsWith('bk-') || b.id.startsWith('test-') || b.customerId.startsWith('usr-customer') || b.customerName?.includes('Test'));
console.log(`Total bookings: ${bookings.length}, Classified demo: ${demoBookings.length}`);
bookings.slice(0, 5).forEach(b => {
  console.log(` - ${b.id} | ${b.customerId} -> ${b.vendorId} | ${b.itemTitle.slice(0, 30)} | status: ${b.status}`);
});

// 5. Purchases & Rentals & Invoices
console.log('\n--- PURCHASES (3) ---');
const purchases = db.prepare('SELECT id, orderNumber, customerName, vendorName, itemTitle, totalPrice FROM purchases').all();
purchases.forEach(p => console.log(` - ${p.id} | ${p.orderNumber} | ${p.customerName} | ${p.vendorName} | ${p.itemTitle} | PKR ${p.totalPrice}`));

console.log('\n--- RENTALS (2) ---');
const rentals = db.prepare('SELECT id, rentalNumber, customerName, vendorName, itemTitle, totalAmount FROM rentals').all();
rentals.forEach(r => console.log(` - ${r.id} | ${r.rentalNumber} | ${r.customerName} | ${r.vendorName} | ${r.itemTitle} | PKR ${r.totalAmount}`));

console.log('\n--- INVOICES (6) ---');
const invoices = db.prepare('SELECT id, invoiceNumber, orderType, customerName, vendorName, totalAmount, paymentStatus FROM invoices').all();
invoices.forEach(i => console.log(` - ${i.id} | ${i.invoiceNumber} | ${i.orderType} | ${i.customerName} -> ${i.vendorName} | PKR ${i.totalAmount} | status: ${i.paymentStatus}`));

console.log('\n--- PROJECTS (1) ---');
const projects = db.prepare('SELECT id, customerId, title, category, totalBudget FROM projects').all();
projects.forEach(pr => console.log(` - ${pr.id} | ${pr.customerId} | ${pr.title} | ${pr.category} | PKR ${pr.totalBudget}`));

db.close();
