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
    const orderId = searchParams.get('orderId');
    const invoiceId = searchParams.get('invoiceId');

    let payments: any[] = [];

    if (orderId) {
      payments = db.prepare('SELECT * FROM payments WHERE orderId = ? ORDER BY createdAt DESC').all(orderId);
    } else if (invoiceId) {
      payments = db.prepare('SELECT * FROM payments WHERE invoiceId = ? ORDER BY createdAt DESC').all(invoiceId);
    } else if (user.role === 'admin' || user.role === 'super_admin') {
      payments = db.prepare('SELECT * FROM payments ORDER BY createdAt DESC LIMIT 100').all();
    } else {
      // Customer or Vendor payments
      payments = db.prepare('SELECT * FROM payments WHERE recordedBy = ? ORDER BY createdAt DESC').all(user.id);
    }

    return NextResponse.json({ success: true, payments });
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
    const { action = 'record_payment' } = body;

    const now = new Date().toISOString().split('T')[0];
    const isAdmin = user.role === 'admin' || user.role === 'super_admin';

    // ──────────────────────────────────────────
    // 1. RECORD PAYMENT PROOF (Customer, Vendor, or Admin)
    // ──────────────────────────────────────────
    if (action === 'record_payment') {
      const {
        orderType, // 'booking' | 'purchase' | 'rental'
        orderId,
        amount,
        paymentMethod = 'JazzCash',
        transactionReference,
        notes = '',
        autoVerify = false,
      } = body;

      if (!orderType || !orderId || amount === undefined || amount === null) {
        return NextResponse.json({ success: false, error: 'orderType, orderId, and amount are required' }, { status: 400 });
      }

      const numAmount = Number(amount);
      if (isNaN(numAmount) || numAmount <= 0) {
        return NextResponse.json({ success: false, error: 'Payment amount must be a positive number' }, { status: 400 });
      }

      // Check order existence and ownership
      let order: any = null;
      let totalAmount = 0;
      let currentPaid = 0;
      let vendorId = '';

      if (orderType === 'booking') {
        order = db.prepare('SELECT * FROM bookings WHERE id = ?').get(orderId) as any;
        if (!order) return NextResponse.json({ success: false, error: 'Booking not found' }, { status: 404 });
        totalAmount = order.totalAmount;
        currentPaid = order.paidAmount || 0;
        vendorId = order.vendorId;
        if (!isAdmin && user.id !== order.customerId && user.vendorId !== order.vendorId) {
          return NextResponse.json({ success: false, error: 'Unauthorized to record payment for this booking' }, { status: 403 });
        }
      } else if (orderType === 'purchase') {
        order = db.prepare('SELECT * FROM purchases WHERE id = ?').get(orderId) as any;
        if (!order) return NextResponse.json({ success: false, error: 'Purchase order not found' }, { status: 404 });
        totalAmount = order.totalPrice;
        currentPaid = order.paymentStatus === 'paid' ? totalAmount : 0;
        vendorId = order.vendorId;
        if (!isAdmin && user.id !== order.customerId && user.vendorId !== order.vendorId) {
          return NextResponse.json({ success: false, error: 'Unauthorized to record payment for this purchase' }, { status: 403 });
        }
      } else if (orderType === 'rental') {
        order = db.prepare('SELECT * FROM rentals WHERE id = ?').get(orderId) as any;
        if (!order) return NextResponse.json({ success: false, error: 'Rental order not found' }, { status: 404 });
        totalAmount = order.totalAmount + (order.securityDeposit || 0);
        currentPaid = order.paymentStatus === 'paid' ? totalAmount : 0;
        vendorId = order.vendorId;
        if (!isAdmin && user.id !== order.customerId && user.vendorId !== order.vendorId) {
          return NextResponse.json({ success: false, error: 'Unauthorized to record payment for this rental' }, { status: 403 });
        }
      } else {
        return NextResponse.json({ success: false, error: 'Invalid orderType' }, { status: 400 });
      }

      // Idempotency check on transaction reference
      const txnRef = transactionReference?.trim() || `DEMO-TXN-${Date.now().toString().slice(-6)}`;
      const existingTxn = db.prepare('SELECT id FROM payments WHERE transactionReference = ?').get(txnRef);
      if (existingTxn) {
        return NextResponse.json({ success: false, error: 'A payment with this transaction reference has already been submitted' }, { status: 409 });
      }

      // Overpayment check
      const remainingBalance = Math.max(0, totalAmount - currentPaid);
      if (numAmount > remainingBalance) {
        return NextResponse.json({
          success: false,
          error: `Payment amount (Rs. ${numAmount.toLocaleString()}) cannot exceed remaining balance (Rs. ${remainingBalance.toLocaleString()})`,
        }, { status: 400 });
      }

      // Find invoice
      const invoice = db.prepare('SELECT id FROM invoices WHERE orderId = ?').get(orderId) as any;
      const invoiceId = invoice?.id || null;

      // Determine verification status
      const canAutoVerify = autoVerify && (isAdmin || (user.role === 'vendor' && user.vendorId === vendorId));
      const paymentStatus = canAutoVerify ? 'verified' : 'pending';
      const paymentId = `pay-${Date.now().toString().slice(-6)}`;

      db.prepare(`
        INSERT INTO payments (
          id, orderType, orderId, invoiceId, amount, paymentMethod,
          transactionReference, isDemo, status, recordedBy, verifiedBy, verifiedAt, notes, createdAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?)
      `).run(
        paymentId,
        orderType,
        orderId,
        invoiceId,
        numAmount,
        paymentMethod,
        txnRef,
        paymentStatus,
        user.id,
        canAutoVerify ? user.name : null,
        canAutoVerify ? now : null,
        notes || (canAutoVerify ? 'Verified by authorized merchant' : 'Payment submission pending vendor/bank verification'),
        now
      );

      // If verified immediately, update balances
      if (canAutoVerify) {
        const newPaid = currentPaid + numAmount;
        const newBalance = Math.max(0, totalAmount - newPaid);
        const orderPayStatus = newPaid >= totalAmount ? 'paid' : 'partial';

        if (orderType === 'booking') {
          db.prepare('UPDATE bookings SET paidAmount = ?, paymentStatus = ?, updatedAt = ? WHERE id = ?').run(newPaid, orderPayStatus, now, orderId);
        } else if (orderType === 'purchase') {
          db.prepare('UPDATE purchases SET paymentStatus = ?, updatedAt = ? WHERE id = ?').run(orderPayStatus === 'paid' ? 'paid' : 'unpaid', now, orderId);
        } else if (orderType === 'rental') {
          db.prepare('UPDATE rentals SET paymentStatus = ?, updatedAt = ? WHERE id = ?').run(orderPayStatus === 'paid' ? 'paid' : 'deposit_paid', now, orderId);
        }

        if (invoiceId) {
          db.prepare(`
            UPDATE invoices SET
              paidAmount = ?,
              balanceDue = ?,
              paymentStatus = ?,
              paymentMethod = ?
            WHERE id = ?
          `).run(newPaid, newBalance, newBalance === 0 ? 'paid' : 'partial', paymentMethod, invoiceId);
        }
      }

      // Log audit
      try {
        db.prepare(`
          INSERT INTO audit_logs (id, userId, userName, action, targetType, targetId, details, ipAddress, createdAt)
          VALUES (?, ?, ?, 'RECORD_PAYMENT', 'payment', ?, ?, '127.0.0.1', ?)
        `).run(
          `log-${Date.now()}`,
          user.id,
          user.name,
          paymentId,
          `Payment of Rs. ${numAmount} recorded via ${paymentMethod} (${paymentStatus}). Txn: ${txnRef}`,
          new Date().toISOString()
        );
      } catch {}

      const created = db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId);
      return NextResponse.json({
        success: true,
        message: canAutoVerify ? 'Payment verified and credited successfully' : 'Payment submitted successfully. Awaiting vendor/admin verification.',
        payment: created,
      });
    }

    // ──────────────────────────────────────────
    // 2. VERIFY PAYMENT (Vendor or Admin only)
    // ──────────────────────────────────────────
    if (action === 'verify_payment') {
      const { paymentId, status = 'verified' } = body;
      if (!paymentId) {
        return NextResponse.json({ success: false, error: 'paymentId is required' }, { status: 400 });
      }

      const payment = db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId) as any;
      if (!payment) {
        return NextResponse.json({ success: false, error: 'Payment record not found' }, { status: 404 });
      }

      if (payment.status === 'verified' && status === 'verified') {
        return NextResponse.json({ success: true, message: 'Payment has already been verified', payment });
      }

      // Fetch order to verify vendor/admin ownership
      let order: any = null;
      let totalAmount = 0;
      let currentPaid = 0;

      if (payment.orderType === 'booking') {
        order = db.prepare('SELECT * FROM bookings WHERE id = ?').get(payment.orderId) as any;
        if (!order) return NextResponse.json({ success: false, error: 'Associated booking not found' }, { status: 404 });
        totalAmount = order.totalAmount;
        currentPaid = order.paidAmount || 0;
        if (!isAdmin && (user.role !== 'vendor' || user.vendorId !== order.vendorId)) {
          return NextResponse.json({ success: false, error: 'Only the assigned vendor or admin can verify this payment' }, { status: 403 });
        }
      } else if (payment.orderType === 'purchase') {
        order = db.prepare('SELECT * FROM purchases WHERE id = ?').get(payment.orderId) as any;
        if (!order) return NextResponse.json({ success: false, error: 'Associated purchase not found' }, { status: 404 });
        totalAmount = order.totalPrice;
        currentPaid = order.paymentStatus === 'paid' ? totalAmount : 0;
        if (!isAdmin && (user.role !== 'vendor' || user.vendorId !== order.vendorId)) {
          return NextResponse.json({ success: false, error: 'Only the assigned vendor or admin can verify this payment' }, { status: 403 });
        }
      } else if (payment.orderType === 'rental') {
        order = db.prepare('SELECT * FROM rentals WHERE id = ?').get(payment.orderId) as any;
        if (!order) return NextResponse.json({ success: false, error: 'Associated rental not found' }, { status: 404 });
        totalAmount = order.totalAmount + (order.securityDeposit || 0);
        currentPaid = order.paymentStatus === 'paid' ? totalAmount : 0;
        if (!isAdmin && (user.role !== 'vendor' || user.vendorId !== order.vendorId)) {
          return NextResponse.json({ success: false, error: 'Only the assigned vendor or admin can verify this payment' }, { status: 403 });
        }
      }

      if (status === 'verified') {
        const newPaid = currentPaid + payment.amount;
        const newBalance = Math.max(0, totalAmount - newPaid);
        const orderPayStatus = newPaid >= totalAmount ? 'paid' : 'partial';

        db.prepare('UPDATE payments SET status = "verified", verifiedBy = ?, verifiedAt = ? WHERE id = ?').run(
          user.name,
          now,
          paymentId
        );

        if (payment.orderType === 'booking') {
          db.prepare('UPDATE bookings SET paidAmount = ?, paymentStatus = ?, updatedAt = ? WHERE id = ?').run(newPaid, orderPayStatus, now, payment.orderId);
        } else if (payment.orderType === 'purchase') {
          db.prepare('UPDATE purchases SET paymentStatus = ?, updatedAt = ? WHERE id = ?').run(orderPayStatus === 'paid' ? 'paid' : 'unpaid', now, payment.orderId);
        } else if (payment.orderType === 'rental') {
          db.prepare('UPDATE rentals SET paymentStatus = ?, updatedAt = ? WHERE id = ?').run(orderPayStatus === 'paid' ? 'paid' : 'deposit_paid', now, payment.orderId);
        }

        if (payment.invoiceId) {
          db.prepare(`
            UPDATE invoices SET
              paidAmount = ?,
              balanceDue = ?,
              paymentStatus = ?
            WHERE id = ?
          `).run(newPaid, newBalance, newBalance === 0 ? 'paid' : 'partial', payment.invoiceId);
        }
      } else if (status === 'rejected') {
        db.prepare('UPDATE payments SET status = "rejected", verifiedBy = ?, verifiedAt = ? WHERE id = ?').run(
          user.name,
          now,
          paymentId
        );
      }

      const updated = db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId);
      return NextResponse.json({
        success: true,
        message: `Payment status updated to ${status}`,
        payment: updated,
      });
    }

    return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
