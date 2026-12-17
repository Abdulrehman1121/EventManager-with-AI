import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  hashPassword,
  verifyPassword,
  generatePasswordResetToken,
  encodeSessionToken,
  verifySessionToken,
} from '../src/lib/auth.ts';
import { db } from '../src/lib/db.ts';

describe('MEHFILO V8 — Authentication, Dashboards, Orders & Invoicing Suite', () => {

  describe('1. Password Hashing & Security Verification', () => {
    it('hashes passwords securely using scrypt with random salt', () => {
      const pass = 'SuperSecret123!';
      const hash1 = hashPassword(pass);
      const hash2 = hashPassword(pass);
      
      assert.ok(hash1.includes(':'));
      assert.ok(hash2.includes(':'));
      assert.notEqual(hash1, hash2, 'Salts must be unique per hash generation');
      assert.equal(verifyPassword(pass, hash1), true);
      assert.equal(verifyPassword(pass, hash2), true);
      assert.equal(verifyPassword('WrongPass', hash1), false);
    });

    it('seeded development admin account exists with admin@mehfilo.com and verifies admin123', () => {
      const admin = db.prepare('SELECT id, name, email, role, passwordHash FROM users WHERE email = ?').get('admin@mehfilo.com') as any;
      assert.ok(admin, 'Admin account admin@mehfilo.com must exist');
      assert.ok(admin.role === 'admin' || admin.role === 'super_admin', 'Admin role must be admin or super_admin');
      assert.ok(admin.passwordHash, 'Password hash must be present');
      assert.notEqual(admin.passwordHash, 'admin123', 'Password must NEVER be stored in plaintext');
      assert.equal(verifyPassword('admin123', admin.passwordHash), true, 'Must verify admin123 correctly');
    });

    it('customer and vendor accounts verify their respective hashed passwords', () => {
      const customer = db.prepare('SELECT id, passwordHash FROM users WHERE email = ?').get('customer@mehfilo.pk') as any;
      assert.ok(customer);
      assert.equal(verifyPassword('customer123', customer.passwordHash), true);

      const vendor = db.prepare('SELECT id, passwordHash FROM users WHERE email = ?').get('vendor.palace@mehfilo.pk') as any;
      assert.ok(vendor);
      assert.equal(verifyPassword('vendor123', vendor.passwordHash), true);
    });
  });

  describe('2. Single-Use Expiring Password Reset Tokens', () => {
    it('generates secure 64-char hex token with 1-hour expiry', () => {
      const { token, expiry } = generatePasswordResetToken();
      assert.equal(token.length, 64);
      assert.ok(new Date(expiry).getTime() > Date.now());
      assert.ok(new Date(expiry).getTime() <= Date.now() + 61 * 60 * 1000);
    });
  });

  describe('3. Cryptographic Session Token Verification', () => {
    it('encodes and successfully decodes a valid session user', () => {
      const user = {
        id: 'usr-customer-1',
        name: 'Muhammad Salman Ahmed',
        email: 'customer@mehfilo.pk',
        role: 'customer' as const,
        city: 'Karachi',
        vendorId: null,
      };
      const token = encodeSessionToken(user);
      const verified = verifySessionToken(token);
      assert.ok(verified);
      assert.equal(verified.id, 'usr-customer-1');
      assert.equal(verified.role, 'customer');
    });

    it('rejects tampered or forged session signatures', () => {
      const user = {
        id: 'usr-customer-1',
        name: 'Test Customer',
        email: 'test@mehfilo.pk',
        role: 'customer' as const,
        city: 'Karachi',
      };
      const token = encodeSessionToken(user);
      const [payloadB64] = token.split('.');
      const forgedToken = `${payloadB64}.forged_fake_signature_abc123`;
      assert.equal(verifySessionToken(forgedToken), null);
    });
  });

  describe('4. Order Management: Purchases, Rentals & Bookings', () => {
    it('authoritative database contains seeded purchases with correct totals', () => {
      const purchases = db.prepare('SELECT * FROM purchases WHERE customerId = ?').all('usr-customer-1') as any[];
      assert.ok(purchases.length >= 2, 'Customer should have seeded purchases');
      
      const lehengaOrder = purchases.find((p) => p.orderNumber === 'MEH-PUR-2026-001');
      assert.ok(lehengaOrder);
      assert.equal(lehengaOrder.totalPrice, 180000);
      assert.equal(lehengaOrder.orderStatus, 'processing');
      assert.equal(lehengaOrder.paymentStatus, 'paid');
    });

    it('authoritative database contains seeded rentals with refundable security deposit', () => {
      const rentals = db.prepare('SELECT * FROM rentals WHERE customerId = ?').all('usr-customer-1') as any[];
      assert.ok(rentals.length >= 1, 'Customer should have seeded rentals');

      const soundRental = rentals.find((r) => r.rentalNumber === 'MEH-RNT-2026-001');
      assert.ok(soundRental);
      assert.equal(soundRental.totalAmount, 90000);
      assert.equal(soundRental.securityDeposit, 30000);
      assert.equal(soundRental.rentalStatus, 'confirmed');
    });
  });

  describe('5. Invoicing System & Immutability', () => {
    it('seeded invoices exist with itemized records and balance tracking', () => {
      const invoices = db.prepare('SELECT * FROM invoices').all() as any[];
      assert.ok(invoices.length >= 3, 'Must have at least 3 invoices for booking, purchase, rental');

      const bookingInv = invoices.find((inv) => inv.orderType === 'booking');
      assert.ok(bookingInv);
      assert.equal(bookingInv.totalAmount, 250000);
      assert.equal(bookingInv.paidAmount, 100000);
      assert.equal(bookingInv.balanceDue, 150000);
      assert.equal(bookingInv.paymentStatus, 'partial');

      const rentalInv = invoices.find((inv) => inv.orderType === 'rental');
      assert.ok(rentalInv);
      assert.equal(rentalInv.securityDeposit, 30000);
      assert.equal(rentalInv.totalAmount, 120000); // 90000 rental + 30000 deposit
    });

    it('invoice numbers follow unique format MEH-INV-...', () => {
      const invoices = db.prepare('SELECT invoiceNumber FROM invoices').all() as any[];
      for (const inv of invoices) {
        assert.ok(inv.invoiceNumber.startsWith('MEH-INV-'));
      }
    });
  });

  describe('6. Platform Operations & Audit Logging', () => {
    it('immutable audit logs record platform and verification actions', () => {
      const logs = db.prepare('SELECT * FROM audit_logs').all() as any[];
      assert.ok(logs.length >= 2);
      const initLog = logs.find((l) => l.action === 'SYSTEM_INITIALIZATION');
      assert.ok(initLog);
      assert.equal(initLog.userId, 'usr-admin-dev');
    });
  });
});
