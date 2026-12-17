import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Authentication required. Please log in.' }, { status: 401 });
    }
    let bookingsQuery: any[];

    if (user.role === 'admin' || user.role === 'super_admin') {
      bookingsQuery = db.prepare('SELECT * FROM bookings ORDER BY createdAt DESC').all();
    } else if (user.role === 'vendor' && user.vendorId) {
      bookingsQuery = db.prepare('SELECT * FROM bookings WHERE vendorId = ? ORDER BY createdAt DESC').all(user.vendorId);
    } else {
      bookingsQuery = db.prepare('SELECT * FROM bookings WHERE customerId = ? ORDER BY createdAt DESC').all(user.id);
    }

    return NextResponse.json({ success: true, bookings: bookingsQuery });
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

    const {
      itemId,
      itemTitle,
      category = 'venue',
      vendorId,
      customerName,
      customerPhone,
      customerEmail,
      eventDate,
      guestsCount = 100,
      totalAmount = 0,
      notes = '',
      type = 'book', // 'book' | 'quote' | 'rent' | 'buy'
    } = body;

    if (!itemId || !customerName || !customerPhone || !eventDate) {
      return NextResponse.json(
        { success: false, error: 'Item, customer name, phone, and event date are required' },
        { status: 400 }
      );
    }

    // Determine vendorId from item if not provided
    let finalVendorId = vendorId;
    let finalTitle = itemTitle;
    let finalCategory = category;
    let finalPrice = Number(totalAmount);

    const item = db.prepare('SELECT vendorId, title, category, price FROM listings WHERE id = ?').get(itemId) as any;
    if (item) {
      finalVendorId = item.vendorId;
      finalTitle = item.title;
      finalCategory = item.category;
      if (!finalPrice || finalPrice === 0) finalPrice = item.price;
    }

    if (!finalVendorId) {
      finalVendorId = 'v1';
    }

    const newBookingId = `bk-${Date.now().toString().slice(-5)}`;
    const now = new Date().toISOString().split('T')[0];

    db.prepare(`
      INSERT INTO bookings (
        id, customerId, vendorId, itemId, itemTitle, category,
        customerName, customerPhone, customerEmail, eventDate, guestsCount,
        totalAmount, paidAmount, status, type, quotationAmount, quotationNotes,
        paymentMethod, paymentStatus, notes, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      newBookingId,
      user.id,
      finalVendorId,
      itemId,
      finalTitle,
      finalCategory,
      customerName,
      customerPhone,
      customerEmail || user.email,
      eventDate,
      guestsCount,
      finalPrice,
      0,
      'inquiry_submitted',
      type,
      null,
      null,
      'JazzCash',
      'unpaid',
      notes,
      now,
      now
    );

    const createdBooking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(newBookingId);

    return NextResponse.json({
      success: true,
      booking: createdBooking,
      message: 'Inquiry submitted successfully. Vendor will respond with availability and quotation.',
    });
  } catch (err: any) {
    console.error('Error creating booking:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Authentication required. Please log in.' }, { status: 401 });
    }
    const body = await req.json();
    const { id, status, quotationAmount, quotationNotes, notes, paidAmount, paymentMethod, paymentStatus } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: 'Booking ID is required' }, { status: 400 });
    }

    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as any;
    if (!booking) {
      return NextResponse.json({ success: false, error: 'Booking not found' }, { status: 404 });
    }

    const now = new Date().toISOString().split('T')[0];

    if (status === 'vendor_responded') {
      if (user.role !== 'admin' && (user.role !== 'vendor' || booking.vendorId !== user.vendorId)) {
        return NextResponse.json({ success: false, error: 'Only the assigned vendor can provide a quotation' }, { status: 403 });
      }
      if (quotationAmount === undefined || quotationAmount === null) {
        return NextResponse.json({ success: false, error: 'Quotation amount is required' }, { status: 400 });
      }
      db.prepare(`
        UPDATE bookings SET
          status = 'vendor_responded',
          quotationAmount = ?,
          quotationNotes = ?,
          updatedAt = ?
        WHERE id = ?
      `).run(Number(quotationAmount), quotationNotes || notes || '', now, id);
    } else if (status === 'customer_accepted' || status === 'confirmed') {
      if (user.role !== 'admin' && booking.customerId !== user.id) {
        return NextResponse.json({ success: false, error: 'Only the customer can accept this quotation' }, { status: 403 });
      }
      const agreedTotal = booking.quotationAmount ? booking.quotationAmount : booking.totalAmount;
      const advanceRequired = Math.round(agreedTotal * 0.3);
      const paidAmount = 0; // Verified paid starts strictly at ZERO until payment is recorded & verified!

      db.prepare(`
        UPDATE bookings SET
          status = 'confirmed',
          totalAmount = ?,
          advanceRequired = ?,
          paidAmount = ?,
          paymentMethod = ?,
          paymentStatus = 'unpaid',
          updatedAt = ?
        WHERE id = ?
      `).run(
        agreedTotal,
        advanceRequired,
        paidAmount,
        paymentMethod || booking.paymentMethod,
        now,
        id
      );

      // Auto-generate invoice if not exists
      try {
        const existingInv = db.prepare('SELECT id FROM invoices WHERE orderId = ?').get(id);
        if (!existingInv) {
          const vendor = db.prepare('SELECT * FROM vendors WHERE id = ?').get(booking.vendorId) as any;
          const invoiceId = `inv-${Date.now().toString().slice(-6)}`;
          const invoiceNumber = `MEH-INV-${Date.now().toString().slice(-4)}`;
          const items = [{
            name: `${booking.itemTitle} (${(booking.category || 'EVENT').toUpperCase()})`,
            quantity: 1,
            unitPrice: agreedTotal,
            total: agreedTotal,
            description: `Reserved for Event on ${booking.eventDate} for ${booking.guestsCount || 100} guests`,
          }];
          const balance = agreedTotal; // Full balance is due until advance is paid & verified
          db.prepare(`
            INSERT INTO invoices (
              id, invoiceNumber, orderType, orderId, orderReference,
              customerId, customerName, customerEmail, customerPhone, customerAddress,
              vendorId, vendorName, vendorPhone, vendorAddress,
              issueDate, dueDate, itemsJson,
              subtotal, deliveryCharges, taxes, platformFee, discount, securityDeposit,
              totalAmount, paidAmount, balanceDue, paymentStatus, paymentMethod, terms, createdAt
            ) VALUES (?, ?, 'booking', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 0, 0, ?, 0, ?, 'unpaid', ?, ?, ?)
          `).run(
            invoiceId, invoiceNumber, id, `BK-${id.toUpperCase()}`,
            booking.customerId, booking.customerName, booking.customerEmail || '', booking.customerPhone,
            booking.venueLocation || 'Customer Specified Venue',
            booking.vendorId, vendor?.businessName || booking.itemTitle, vendor?.phone || '', vendor?.area || '',
            now, booking.eventDate, JSON.stringify(items),
            agreedTotal, agreedTotal, balance,
            paymentMethod || booking.paymentMethod || 'JazzCash',
            `Advance deposit of Rs. ${advanceRequired.toLocaleString()} required. Payment Integration Pending — Demo Transaction. Non-refundable advance policy applies.`,
            now
          );
        }
      } catch {}
    } else if (status === 'declined') {
      if (user.role !== 'admin' && (user.role !== 'vendor' || booking.vendorId !== user.vendorId)) {
        return NextResponse.json({ success: false, error: 'Only the assigned vendor can decline this request' }, { status: 403 });
      }
      db.prepare(`
        UPDATE bookings SET
          status = 'declined',
          quotationNotes = ?,
          updatedAt = ?
        WHERE id = ?
      `).run(quotationNotes || notes || 'Declined due to date unavailability', now, id);
    } else if (status === 'cancelled') {
      if (user.role !== 'admin' && booking.customerId !== user.id) {
        return NextResponse.json({ success: false, error: 'Only the customer or admin can cancel this request' }, { status: 403 });
      }
      db.prepare('UPDATE bookings SET status = "cancelled", updatedAt = ? WHERE id = ?').run(now, id);
    } else if (status === 'completed') {
      if (user.role !== 'admin' && (user.role !== 'vendor' || booking.vendorId !== user.vendorId)) {
        return NextResponse.json({ success: false, error: 'Only the assigned vendor or admin can mark as completed' }, { status: 403 });
      }
      db.prepare('UPDATE bookings SET status = "completed", updatedAt = ? WHERE id = ?').run(now, id);
    } else if (paidAmount !== undefined || paymentStatus !== undefined) {
      if (user.role !== 'admin' && booking.customerId !== user.id) {
        return NextResponse.json({ success: false, error: 'Unauthorized to update payment details' }, { status: 403 });
      }
      const safePaid = Math.min(Number(paidAmount || 0), booking.totalAmount);
      db.prepare('UPDATE bookings SET paidAmount = ?, paymentStatus = ?, updatedAt = ? WHERE id = ?').run(
        safePaid, paymentStatus || (safePaid >= booking.totalAmount ? 'paid' : safePaid > 0 ? 'partial' : 'unpaid'), now, id
      );
    } else {
      return NextResponse.json({ success: false, error: 'Invalid state transition' }, { status: 400 });
    }

    const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
    return NextResponse.json({ success: true, booking: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

