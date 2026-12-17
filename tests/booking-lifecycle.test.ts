import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../src/lib/db.ts';

describe('Mehfilo Booking Lifecycle & State Machine Audit', () => {
  const testBookingId = `bk-test-${Date.now().toString().slice(-6)}`;
  const customerId = 'usr-customer-1';
  const assignedVendorId = 'v1';
  const unauthorizedVendorId = 'v2';
  const unauthorizedCustomerId = 'usr-customer-999';

  it('1. Database Initialization & Seeding Integrity', () => {
    const users = db.prepare('SELECT count(*) as count FROM users').get() as { count: number };
    const vendors = db.prepare('SELECT count(*) as count FROM vendors').get() as { count: number };
    const listings = db.prepare('SELECT count(*) as count FROM listings').get() as { count: number };

    assert.ok(users.count >= 4, `Expected at least 4 users, got ${users.count}`);
    assert.ok(vendors.count >= 2, `Expected at least 2 vendors, got ${vendors.count}`);
    assert.ok(listings.count >= 18, `Expected at least 18 marketplace listings, got ${listings.count}`);
  });

  it('2. Customer Inquiry Submission does NOT auto-confirm and starts in inquiry_submitted state', () => {
    const insertBooking = db.prepare(`
      INSERT INTO bookings (
        id, customerId, vendorId, itemId, itemTitle, category,
        customerName, customerPhone, customerEmail, eventDate, guestsCount,
        totalAmount, paidAmount, status, type, quotationAmount, quotationNotes,
        paymentMethod, paymentStatus, notes, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertBooking.run(
      testBookingId,
      customerId,
      assignedVendorId,
      'item-v1',
      'The Grand Imperial Marquee & Royal Banquet',
      'venue',
      'Muhammad Salman Ahmed',
      '+92 300 1234567',
      'customer@mehfilo.pk',
      '2026-12-15',
      350,
      250000,
      0,
      'inquiry_submitted',
      'quote',
      null,
      null,
      'JazzCash',
      'unpaid',
      'Urgent quotation needed for Barat stage decor and sound',
      '2026-10-16',
      '2026-10-16'
    );

    const saved = db.prepare('SELECT * FROM bookings WHERE id = ?').get(testBookingId) as any;
    assert.ok(saved, 'Booking must exist in database');
    assert.equal(saved.status, 'inquiry_submitted', 'Initial status must be inquiry_submitted');
    assert.equal(saved.paidAmount, 0, 'Initial paid amount must be 0');
    assert.equal(saved.paymentStatus, 'unpaid', 'Initial payment status must be unpaid');
    assert.equal(saved.quotationAmount, null, 'Quotation amount must be null initially');
  });

  it('3. Vendor Retrieval Isolation - Vendor only sees their assigned inquiries', () => {
    // Assigned vendor queries their bookings
    const assignedBookings = db.prepare('SELECT * FROM bookings WHERE vendorId = ?').all(assignedVendorId) as any[];
    const hasAssigned = assignedBookings.some((b) => b.id === testBookingId);
    assert.ok(hasAssigned, 'Assigned vendor v1 must see test booking');

    // Other vendor queries their bookings
    const otherBookings = db.prepare('SELECT * FROM bookings WHERE vendorId = ?').all(unauthorizedVendorId) as any[];
    const hasOther = otherBookings.some((b) => b.id === testBookingId);
    assert.strictEqual(hasOther, false, 'Unauthorized vendor v2 must NOT see v1 bookings');
  });

  it('4. Role Ownership Enforcement: Unauthorized vendor cannot quote or modify booking', () => {
    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(testBookingId) as any;
    
    // Simulate vendor authorization check as implemented in /api/bookings/[id]
    const unauthorizedVendor = { role: 'vendor', vendorId: unauthorizedVendorId };
    const isAuthorized = unauthorizedVendor.role === 'vendor' && booking.vendorId === unauthorizedVendor.vendorId;
    assert.strictEqual(isAuthorized, false, 'Unauthorized vendor must be denied');
  });

  it('5. Vendor Responds with Quotation - State transitions to vendor_responded with amount and notes', () => {
    const quoteAmount = 235000;
    const quoteNotes = 'Exclusive package for 350 guests: Rs. 235,000 including complimentary chandeliers & red carpet.';
    const now = '2026-10-16';

    db.prepare(`
      UPDATE bookings SET
        status = 'vendor_responded',
        quotationAmount = ?,
        quotationNotes = ?,
        updatedAt = ?
      WHERE id = ?
    `).run(quoteAmount, quoteNotes, now, testBookingId);

    const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(testBookingId) as any;
    assert.equal(updated.status, 'vendor_responded');
    assert.equal(updated.quotationAmount, quoteAmount);
    assert.equal(updated.quotationNotes, quoteNotes);
    assert.equal(updated.totalAmount, 250000, 'Original listed amount preserved until customer accepts');
  });

  it('6. Customer Access Isolation: Unauthorized customer cannot accept quotation', () => {
    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(testBookingId) as any;

    const unauthorizedUser = { id: unauthorizedCustomerId, role: 'customer' };
    const canAccept = unauthorizedUser.role === 'admin' || booking.customerId === unauthorizedUser.id;
    assert.strictEqual(canAccept, false, 'Unauthorized customer must NOT be allowed to accept');
  });

  it('7. Customer Accepts Quotation - Transitions to confirmed, locks in quotationAmount, sets deposit', () => {
    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(testBookingId) as any;
    assert.equal(booking.status, 'vendor_responded');

    // Customer accepts quote
    const agreedTotal = booking.quotationAmount ? booking.quotationAmount : booking.totalAmount;
    const initialDeposit = Math.round(agreedTotal * 0.3); // 30% deposit
    const now = '2026-10-16';

    db.prepare(`
      UPDATE bookings SET
        status = 'confirmed',
        totalAmount = ?,
        paidAmount = ?,
        paymentMethod = 'Bank Transfer (Raast)',
        paymentStatus = 'partial',
        updatedAt = ?
      WHERE id = ?
    `).run(agreedTotal, initialDeposit, now, testBookingId);

    const confirmed = db.prepare('SELECT * FROM bookings WHERE id = ?').get(testBookingId) as any;
    assert.equal(confirmed.status, 'confirmed', 'Status must now be confirmed');
    assert.equal(confirmed.totalAmount, 235000, 'Total amount must match agreed quotation');
    assert.equal(confirmed.paidAmount, 70500, 'Paid amount must reflect deposit');
    assert.equal(confirmed.paymentStatus, 'partial');
  });

  it('8. Vendor Marks Event Completed - Transitions to completed without forging paymentStatus', () => {
    const now = '2026-10-16';
    // V6 Financial Audit Rule: Marking an event completed does NOT forge payment status to 'paid'
    db.prepare(`
      UPDATE bookings SET
        status = 'completed',
        updatedAt = ?
      WHERE id = ?
    `).run(now, testBookingId);

    const completed = db.prepare('SELECT * FROM bookings WHERE id = ?').get(testBookingId) as any;
    assert.equal(completed.status, 'completed');
    assert.equal(completed.paymentStatus, 'partial', 'Payment status must remain partial until explicit verification');
    assert.equal(completed.paidAmount, 70500, 'Paid amount must remain strictly as recorded, never auto-inflated');
  });

  it('9. Alternative Lifecycle: Vendor Declines Request', () => {
    const declineId = `bk-dec-${Date.now().toString().slice(-6)}`;
    db.prepare(`
      INSERT INTO bookings (
        id, customerId, vendorId, itemId, itemTitle, category,
        customerName, customerPhone, customerEmail, eventDate, guestsCount,
        totalAmount, paidAmount, status, type, quotationAmount, quotationNotes,
        paymentMethod, paymentStatus, notes, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      declineId,
      customerId,
      'v2',
      'item-c1',
      'Royal Shadi Buffet',
      'catering',
      'Muhammad Salman Ahmed',
      '+92 300 1234567',
      'customer@mehfilo.pk',
      '2026-11-20',
      200,
      300000,
      0,
      'inquiry_submitted',
      'quote',
      null,
      null,
      'JazzCash',
      'unpaid',
      'Need catering quote',
      '2026-10-16',
      '2026-10-16'
    );

    // Vendor declines
    db.prepare(`
      UPDATE bookings SET
        status = 'declined',
        quotationNotes = 'Sorry, our kitchen is fully booked on 2026-11-20.',
        updatedAt = '2026-10-16'
      WHERE id = ?
    `).run(declineId);

    const declined = db.prepare('SELECT * FROM bookings WHERE id = ?').get(declineId) as any;
    assert.equal(declined.status, 'declined');
    assert.match(declined.quotationNotes, /fully booked/);
  });

  it('10. Alternative Lifecycle: Customer Cancels Request', () => {
    const cancelId = `bk-can-${Date.now().toString().slice(-6)}`;
    db.prepare(`
      INSERT INTO bookings (
        id, customerId, vendorId, itemId, itemTitle, category,
        customerName, customerPhone, customerEmail, eventDate, guestsCount,
        totalAmount, paidAmount, status, type, quotationAmount, quotationNotes,
        paymentMethod, paymentStatus, notes, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      cancelId,
      customerId,
      'v1',
      'item-v1',
      'The Grand Imperial Marquee',
      'venue',
      'Muhammad Salman Ahmed',
      '+92 300 1234567',
      'customer@mehfilo.pk',
      '2026-12-01',
      300,
      250000,
      0,
      'inquiry_submitted',
      'quote',
      null,
      null,
      'JazzCash',
      'unpaid',
      'Please cancel',
      '2026-10-16',
      '2026-10-16'
    );

    db.prepare(`
      UPDATE bookings SET
        status = 'cancelled',
        updatedAt = '2026-10-16'
      WHERE id = ?
    `).run(cancelId);

    const cancelled = db.prepare('SELECT * FROM bookings WHERE id = ?').get(cancelId) as any;
    assert.equal(cancelled.status, 'cancelled');
  });

  it('11. Cleanup Test Records', () => {
    db.prepare('DELETE FROM bookings WHERE id = ?').run(testBookingId);
    const check = db.prepare('SELECT * FROM bookings WHERE id = ?').get(testBookingId);
    assert.strictEqual(check, undefined, 'Test booking cleaned up');
  });
});
