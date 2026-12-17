import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Authentication required. Please log in.' }, { status: 401 });
    }
    const { id } = await params;

    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as any;
    if (!booking) {
      return NextResponse.json({ success: false, error: 'Booking not found' }, { status: 404 });
    }

    // Role ownership check
    if (user.role === 'customer' && booking.customerId !== user.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized to view this booking' }, { status: 403 });
    }
    if (user.role === 'vendor' && booking.vendorId !== user.vendorId) {
      return NextResponse.json({ success: false, error: 'Unauthorized to view this booking' }, { status: 403 });
    }

    return NextResponse.json({ success: true, booking });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Authentication required. Please log in.' }, { status: 401 });
    }
    const { id } = await params;
    const body = await req.json();

    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as any;
    if (!booking) {
      return NextResponse.json({ success: false, error: 'Booking not found' }, { status: 404 });
    }

    const {
      status,
      quotationAmount,
      quotationNotes,
      paidAmount,
      paymentMethod,
      paymentStatus,
    } = body;

    const now = new Date().toISOString().split('T')[0];

    // State Transition 1: Vendor Responds with Quotation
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
      `).run(Number(quotationAmount), quotationNotes || body.notes || '', now, id);
    }
    // State Transition 2: Customer Accepts Quotation / Booking Confirmed
    else if (status === 'customer_accepted' || status === 'confirmed') {
      if (user.role !== 'admin' && booking.customerId !== user.id) {
        return NextResponse.json({ success: false, error: 'Only the customer can accept this quotation' }, { status: 403 });
      }

      // Customer accepts: quotation amount becomes the agreed totalAmount and status advances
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

      // Auto-generate booking invoice if not exists
      try {
        const existingInv = db.prepare('SELECT id FROM invoices WHERE orderId = ?').get(id);
        if (!existingInv) {
          const vendor = db.prepare('SELECT * FROM vendors WHERE id = ?').get(booking.vendorId) as any;
          const invoiceId = `inv-${Date.now().toString().slice(-6)}`;
          const invoiceNumber = `MEH-INV-${Date.now().toString().slice(-4)}`;
          const items = [
            {
              name: `${booking.itemTitle} (${(booking.category || 'EVENT').toUpperCase()})`,
              quantity: 1,
              unitPrice: agreedTotal,
              total: agreedTotal,
              description: `Reserved for Event on ${booking.eventDate} for ${booking.guestsCount || 100} guests`,
            },
          ];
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
            invoiceId,
            invoiceNumber,
            id,
            `BK-${id.toUpperCase()}`,
            booking.customerId,
            booking.customerName,
            booking.customerEmail || '',
            booking.customerPhone,
            booking.venueLocation || 'Customer Specified Venue',
            booking.vendorId,
            vendor?.businessName || booking.itemTitle,
            vendor?.phone || '',
            vendor?.area || '',
            now,
            booking.eventDate,
            JSON.stringify(items),
            agreedTotal,
            agreedTotal,
            balance,
            paymentMethod || booking.paymentMethod || 'JazzCash',
            `Advance deposit of Rs. ${advanceRequired.toLocaleString()} required. Payment Integration Pending — Demo Transaction. Non-refundable advance policy applies.`,
            now
          );
        }
      } catch (invErr) {
        console.error('Invoice auto-generation notice:', invErr);
      }
    }
    // State Transition 3: Vendor Declines
    else if (status === 'declined') {
      if (user.role !== 'admin' && (user.role !== 'vendor' || booking.vendorId !== user.vendorId)) {
        return NextResponse.json({ success: false, error: 'Only the assigned vendor can decline this request' }, { status: 403 });
      }

      db.prepare(`
        UPDATE bookings SET
          status = 'declined',
          quotationNotes = ?,
          updatedAt = ?
        WHERE id = ?
      `).run(quotationNotes || body.notes || 'Declined due to date unavailability', now, id);
    }
    // State Transition 4: Customer Cancels
    else if (status === 'cancelled') {
      if (user.role !== 'admin' && booking.customerId !== user.id) {
        return NextResponse.json({ success: false, error: 'Only the customer or admin can cancel this request' }, { status: 403 });
      }

      db.prepare(`
        UPDATE bookings SET
          status = 'cancelled',
          updatedAt = ?
        WHERE id = ?
      `).run(now, id);
    }
    // State Transition 5: Vendor Marks Completed
    else if (status === 'completed') {
      if (user.role !== 'admin' && (user.role !== 'vendor' || booking.vendorId !== user.vendorId)) {
        return NextResponse.json({ success: false, error: 'Only the assigned vendor or admin can mark as completed' }, { status: 403 });
      }

      // V6 Financial Audit Rule: Do NOT mark payment as paid simply because vendor marks event completed.
      // Payment status and paid amount must remain strictly as recorded until verified by customer/gateway/admin.
      db.prepare(`
        UPDATE bookings SET
          status = 'completed',
          updatedAt = ?
        WHERE id = ?
      `).run(now, id);
    }
    // Generic payment update for confirmed bookings
    else if (paidAmount !== undefined || paymentStatus !== undefined) {
      if (user.role !== 'admin' && booking.customerId !== user.id) {
        return NextResponse.json({ success: false, error: 'Unauthorized to update payment details' }, { status: 403 });
      }

      // Financial integrity check: paidAmount must be a non-negative number and not exceed totalAmount
      let safePaid = booking.paidAmount;
      if (paidAmount !== undefined && paidAmount !== null) {
        const numPaid = Number(paidAmount);
        if (isNaN(numPaid) || numPaid < 0) {
          return NextResponse.json({ success: false, error: 'Payment amount must be a valid positive number' }, { status: 400 });
        }
        safePaid = Math.min(numPaid, booking.totalAmount);
      }

      // Non-admin customers cannot arbitrarily set 'paid' status unless verified by deposit
      let safePaymentStatus = booking.paymentStatus;
      if (paymentStatus !== undefined && paymentStatus !== null) {
        if (user.role !== 'admin' && paymentStatus === 'paid' && safePaid < booking.totalAmount) {
          safePaymentStatus = safePaid > 0 ? 'partial' : 'unpaid';
        } else {
          safePaymentStatus = paymentStatus;
        }
      }

      db.prepare(`
        UPDATE bookings SET
          paidAmount = ?,
          paymentStatus = ?,
          paymentMethod = COALESCE(?, paymentMethod),
          updatedAt = ?
        WHERE id = ?
      `).run(safePaid, safePaymentStatus, paymentMethod, now, id);
    } else {
      return NextResponse.json({ success: false, error: 'Invalid state transition' }, { status: 400 });
    }

    const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
    return NextResponse.json({ success: true, booking: updated });
  } catch (err: any) {
    console.error('Error updating booking:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
