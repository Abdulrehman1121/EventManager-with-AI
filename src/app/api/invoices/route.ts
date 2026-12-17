import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Authentication required. Please log in.' }, { status: 401 });
    }
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (id) {
      const row = db.prepare('SELECT * FROM invoices WHERE id = ? OR invoiceNumber = ?').get(id, id) as any;
      if (!row) {
        return NextResponse.json({ success: false, error: 'Invoice not found' }, { status: 404 });
      }

      // Authorization check: customer, vendor, or admin
      if (user.role !== 'admin' && user.role !== 'super_admin' && row.customerId !== user.id && row.vendorId !== user.vendorId) {
        return NextResponse.json({ success: false, error: 'Access to this invoice is restricted' }, { status: 403 });
      }

      const invoice = {
        ...row,
        items: JSON.parse(row.itemsJson || '[]'),
      };

      return NextResponse.json({ success: true, invoice });
    }

    // List invoices
    let rows: any[] = [];
    if (user.role === 'admin' || user.role === 'super_admin') {
      rows = db.prepare('SELECT * FROM invoices ORDER BY createdAt DESC').all();
    } else if (user.role === 'vendor' && user.vendorId) {
      rows = db.prepare('SELECT * FROM invoices WHERE vendorId = ? ORDER BY createdAt DESC').all(user.vendorId);
    } else {
      rows = db.prepare('SELECT * FROM invoices WHERE customerId = ? ORDER BY createdAt DESC').all(user.id);
    }

    const invoices = rows.map((r) => ({
      ...r,
      items: JSON.parse(r.itemsJson || '[]'),
    }));

    return NextResponse.json({ success: true, invoices });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Authentication required. Please log in.' }, { status: 401 });
    }
    const body = await req.json();
    const { bookingId } = body;

    if (!bookingId) {
      return NextResponse.json({ success: false, error: 'Booking ID is required to generate invoice' }, { status: 400 });
    }

    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as any;
    if (!booking) {
      return NextResponse.json({ success: false, error: 'Booking not found' }, { status: 404 });
    }

    // Check if invoice already exists for this booking
    const existing = db.prepare('SELECT id, invoiceNumber FROM invoices WHERE orderId = ?').get(booking.id) as any;
    if (existing) {
      return NextResponse.json({
        success: true,
        message: 'Invoice already exists',
        invoiceId: existing.id,
        invoiceNumber: existing.invoiceNumber,
      });
    }

    const vendor = db.prepare('SELECT * FROM vendors WHERE id = ?').get(booking.vendorId) as any;

    const invoiceId = `inv-${Date.now().toString().slice(-6)}`;
    const invoiceNumber = `MEH-INV-${Date.now().toString().slice(-4)}`;
    const createdAt = new Date().toISOString().split('T')[0];

    const amount = booking.quotationAmount || booking.totalAmount;
    const paid = booking.paidAmount || 0;
    const balance = Math.max(0, amount - paid);

    const items = [
      {
        name: `${booking.itemTitle} (${booking.category.toUpperCase()})`,
        quantity: 1,
        unitPrice: amount,
        total: amount,
        description: `Reserved for Event on ${booking.eventDate} for ${booking.guestsCount || 100} guests`,
      },
    ];

    db.prepare(`
      INSERT INTO invoices (
        id, invoiceNumber, orderType, orderId, orderReference,
        customerId, customerName, customerEmail, customerPhone, customerAddress,
        vendorId, vendorName, vendorPhone, vendorAddress,
        issueDate, dueDate, itemsJson,
        subtotal, deliveryCharges, taxes, platformFee, discount, securityDeposit,
        totalAmount, paidAmount, balanceDue, paymentStatus, paymentMethod, terms, createdAt
      ) VALUES (?, ?, 'booking', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 0, 0, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      invoiceId,
      invoiceNumber,
      booking.id,
      `BK-${booking.id.toUpperCase()}`,
      booking.customerId,
      booking.customerName,
      booking.customerEmail || '',
      booking.customerPhone,
      booking.venueLocation || 'Customer Specified Venue',
      booking.vendorId,
      vendor?.businessName || booking.itemTitle,
      vendor?.phone || '',
      vendor?.area || '',
      createdAt,
      booking.eventDate,
      JSON.stringify(items),
      amount,
      amount,
      paid,
      balance,
      paid >= amount ? 'paid' : paid > 0 ? 'partial' : 'unpaid',
      booking.paymentMethod || 'Bank Transfer (Raast)',
      'Payment Integration Pending — Demo Transaction. Advance deposit of 30% required. Balance payment must be settled prior to event commencement.',
      createdAt
    );

    return NextResponse.json({
      success: true,
      message: 'Invoice generated successfully',
      invoiceId,
      invoiceNumber,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
