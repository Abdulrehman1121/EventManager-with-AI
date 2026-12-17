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
    const type = searchParams.get('type'); // 'purchase' | 'rental' | 'all'
    const id = searchParams.get('id');

    // If fetching single purchase
    if (id && type === 'purchase') {
      const purchase = db.prepare('SELECT * FROM purchases WHERE id = ?').get(id);
      if (!purchase) return NextResponse.json({ success: false, error: 'Purchase not found' }, { status: 404 });
      return NextResponse.json({ success: true, purchase });
    }

    // If fetching single rental
    if (id && type === 'rental') {
      const rental = db.prepare('SELECT * FROM rentals WHERE id = ?').get(id);
      if (!rental) return NextResponse.json({ success: false, error: 'Rental not found' }, { status: 404 });
      return NextResponse.json({ success: true, rental });
    }

    let purchases: any[] = [];
    let rentals: any[] = [];

    if (user.role === 'admin' || user.role === 'super_admin') {
      purchases = db.prepare('SELECT * FROM purchases ORDER BY createdAt DESC').all();
      rentals = db.prepare('SELECT * FROM rentals ORDER BY createdAt DESC').all();
    } else if (user.role === 'vendor' && user.vendorId) {
      purchases = db.prepare('SELECT * FROM purchases WHERE vendorId = ? ORDER BY createdAt DESC').all(user.vendorId);
      rentals = db.prepare('SELECT * FROM rentals WHERE vendorId = ? ORDER BY createdAt DESC').all(user.vendorId);
    } else {
      // Customer
      purchases = db.prepare('SELECT * FROM purchases WHERE customerId = ? ORDER BY createdAt DESC').all(user.id);
      rentals = db.prepare('SELECT * FROM rentals WHERE customerId = ? ORDER BY createdAt DESC').all(user.id);
    }

    return NextResponse.json({
      success: true,
      purchases,
      rentals,
    });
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
    const { orderType } = body; // 'purchase' | 'rental'

    if (orderType === 'purchase') {
      const {
        itemId,
        itemTitle,
        itemImage,
        category,
        vendorId,
        vendorName,
        quantity = 1,
        unitPrice,
        deliveryAddress,
        city,
        paymentMethod = 'JazzCash',
        notes,
      } = body;

      if (!itemId || !unitPrice || !deliveryAddress) {
        return NextResponse.json({ success: false, error: 'Item, price, and delivery address are required' }, { status: 400 });
      }

      const purchaseId = `pur-${Date.now().toString().slice(-6)}`;
      const orderNumber = `MEH-PUR-${Date.now().toString().slice(-4)}`;
      const totalPrice = Number(unitPrice) * Number(quantity);
      const createdAt = new Date().toISOString().split('T')[0];
      const invoiceId = `inv-${Date.now().toString().slice(-6)}`;
      const invoiceNumber = `MEH-INV-${Date.now().toString().slice(-4)}`;

      // 1. Insert Purchase
      db.prepare(`
        INSERT INTO purchases (
          id, orderNumber, customerId, customerName, customerEmail, customerPhone,
          vendorId, vendorName, itemId, itemTitle, itemImage, category,
          quantity, unitPrice, totalPrice, deliveryAddress, city, orderStatus,
          paymentMethod, paymentStatus, invoiceId, notes, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, 'unpaid', ?, ?, ?, ?)
      `).run(
        purchaseId,
        orderNumber,
        user.id,
        user.name,
        user.email,
        user.phone || '+92 300 1234567',
        vendorId,
        vendorName,
        itemId,
        itemTitle,
        itemImage || '',
        category || 'dress',
        quantity,
        unitPrice,
        totalPrice,
        deliveryAddress,
        city || user.city,
        paymentMethod,
        invoiceId,
        notes || '',
        createdAt,
        createdAt
      );

      // 2. Automatically generate itemized Invoice with zero initial paid amount
      const itemsJson = JSON.stringify([
        {
          name: itemTitle,
          quantity: Number(quantity),
          unitPrice: Number(unitPrice),
          total: totalPrice,
          description: `Direct purchase order on Mehfilo Marketplace (${category})`,
        },
      ]);

      db.prepare(`
        INSERT INTO invoices (
          id, invoiceNumber, orderType, orderId, orderReference,
          customerId, customerName, customerEmail, customerPhone, customerAddress,
          vendorId, vendorName, vendorPhone, vendorAddress,
          issueDate, dueDate, itemsJson,
          subtotal, deliveryCharges, taxes, platformFee, discount, securityDeposit,
          totalAmount, paidAmount, balanceDue, paymentStatus, paymentMethod, terms, createdAt
        ) VALUES (?, ?, 'purchase', ?, ?, ?, ?, ?, ?, ?, ?, ?, '', '', ?, ?, ?, ?, 0, 0, 0, 0, 0, ?, 0, ?, 'unpaid', ?, 'Payment Integration Pending — Demo Transaction. Orders are dispatched upon merchant payment verification.', ?)
      `).run(
        invoiceId,
        invoiceNumber,
        purchaseId,
        orderNumber,
        user.id,
        user.name,
        user.email,
        user.phone || '+92 300 1234567',
        deliveryAddress,
        vendorId,
        vendorName,
        createdAt,
        createdAt,
        itemsJson,
        totalPrice,
        totalPrice,
        totalPrice,
        paymentMethod,
        createdAt
      );

      return NextResponse.json({
        success: true,
        message: 'Purchase order placed successfully',
        orderNumber,
        purchaseId,
        invoiceId,
      });
    }

    if (orderType === 'rental') {
      const {
        itemId,
        itemTitle,
        itemImage,
        category,
        vendorId,
        vendorName,
        quantity = 1,
        dailyRate,
        durationDays = 1,
        startDate,
        endDate,
        securityDeposit = 0,
        deliveryAddress,
        city,
        notes,
      } = body;

      if (!itemId || !dailyRate || !startDate || !endDate) {
        return NextResponse.json({ success: false, error: 'Item, dates, and rate are required' }, { status: 400 });
      }

      const rentalId = `rnt-${Date.now().toString().slice(-6)}`;
      const rentalNumber = `MEH-RNT-${Date.now().toString().slice(-4)}`;
      const totalAmount = Number(dailyRate) * Number(durationDays) * Number(quantity);
      const createdAt = new Date().toISOString().split('T')[0];
      const returnDeadline = `${endDate} 12:00 PM`;
      const invoiceId = `inv-${Date.now().toString().slice(-6)}`;
      const invoiceNumber = `MEH-INV-${Date.now().toString().slice(-4)}`;

      // 1. Insert Rental
      db.prepare(`
        INSERT INTO rentals (
          id, rentalNumber, customerId, customerName, customerEmail, customerPhone,
          vendorId, vendorName, itemId, itemTitle, itemImage, category,
          quantity, dailyRate, durationDays, startDate, endDate, totalAmount,
          securityDeposit, deliveryAddress, city, rentalStatus, paymentStatus,
          returnDeadline, invoiceId, notes, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', 'paid', ?, ?, ?, ?, ?)
      `).run(
        rentalId,
        rentalNumber,
        user.id,
        user.name,
        user.email,
        user.phone || '+92 300 1234567',
        vendorId,
        vendorName,
        itemId,
        itemTitle,
        itemImage || '',
        category || 'sound',
        quantity,
        dailyRate,
        durationDays,
        startDate,
        endDate,
        totalAmount,
        securityDeposit,
        deliveryAddress || 'On-site venue delivery',
        city || user.city,
        returnDeadline,
        invoiceId,
        notes || '',
        createdAt,
        createdAt
      );

      // 2. Automatically generate itemized Invoice with separate refundable deposit line
      const itemsJson = JSON.stringify([
        {
          name: `${itemTitle} (${durationDays} Days Rental)`,
          quantity: Number(quantity),
          unitPrice: Number(dailyRate) * Number(durationDays),
          total: totalAmount,
          description: `Rental reservation from ${startDate} to ${endDate}`,
        },
        ...(securityDeposit > 0
          ? [
              {
                name: 'Refundable Equipment Security Deposit',
                quantity: 1,
                unitPrice: Number(securityDeposit),
                total: Number(securityDeposit),
                description: '100% refundable upon return of undamaged equipment by return deadline',
              },
            ]
          : []),
      ]);

      const grandTotal = totalAmount + Number(securityDeposit);

      db.prepare(`
        INSERT INTO invoices (
          id, invoiceNumber, orderType, orderId, orderReference,
          customerId, customerName, customerEmail, customerPhone, customerAddress,
          vendorId, vendorName, vendorPhone, vendorAddress,
          issueDate, dueDate, itemsJson,
          subtotal, deliveryCharges, taxes, platformFee, discount, securityDeposit,
          totalAmount, paidAmount, balanceDue, paymentStatus, paymentMethod, terms, createdAt
        ) VALUES (?, ?, 'rental', ?, ?, ?, ?, ?, ?, ?, ?, ?, '', '', ?, ?, ?, ?, 0, 0, 0, 0, ?, ?, 0, ?, 'unpaid', 'Bank Transfer (Raast)', 'Payment Integration Pending — Demo Transaction. Refundable security deposit is credited back upon inspection after return deadline.', ?)
      `).run(
        invoiceId,
        invoiceNumber,
        rentalId,
        rentalNumber,
        user.id,
        user.name,
        user.email,
        user.phone || '+92 300 1234567',
        deliveryAddress || '',
        vendorId,
        vendorName,
        createdAt,
        startDate,
        itemsJson,
        totalAmount,
        securityDeposit,
        grandTotal,
        grandTotal,
        createdAt
      );

      return NextResponse.json({
        success: true,
        message: 'Rental order placed successfully',
        rentalNumber,
        rentalId,
        invoiceId,
      });
    }

    return NextResponse.json({ success: false, error: 'Invalid orderType' }, { status: 400 });
  } catch (err: any) {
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
    const { type, id, status, damageNotes } = body;

    if (!id || !status) {
      return NextResponse.json({ success: false, error: 'Order ID and status are required' }, { status: 400 });
    }

    if (type === 'purchase') {
      const order = db.prepare('SELECT vendorId, customerId FROM purchases WHERE id = ?').get(id) as { vendorId: string; customerId: string } | undefined;
      if (!order) return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });

      // Only vendor, admin, or customer (for cancel) can update
      if (user.role !== 'admin' && user.vendorId !== order.vendorId && user.id !== order.customerId) {
        return NextResponse.json({ success: false, error: 'Unauthorized to update this order' }, { status: 403 });
      }

      db.prepare('UPDATE purchases SET orderStatus = ?, updatedAt = ? WHERE id = ?').run(
        status,
        new Date().toISOString().split('T')[0],
        id
      );

      return NextResponse.json({ success: true, message: `Purchase order status updated to ${status}` });
    }

    if (type === 'rental') {
      const order = db.prepare('SELECT vendorId, customerId FROM rentals WHERE id = ?').get(id) as { vendorId: string; customerId: string } | undefined;
      if (!order) return NextResponse.json({ success: false, error: 'Rental not found' }, { status: 404 });

      if (user.role !== 'admin' && user.vendorId !== order.vendorId && user.id !== order.customerId) {
        return NextResponse.json({ success: false, error: 'Unauthorized to update this rental' }, { status: 403 });
      }

      if (damageNotes) {
        db.prepare('UPDATE rentals SET rentalStatus = ?, damageNotes = ?, updatedAt = ? WHERE id = ?').run(
          status,
          damageNotes,
          new Date().toISOString().split('T')[0],
          id
        );
      } else {
        db.prepare('UPDATE rentals SET rentalStatus = ?, updatedAt = ? WHERE id = ?').run(
          status,
          new Date().toISOString().split('T')[0],
          id
        );
      }

      return NextResponse.json({ success: true, message: `Rental status updated to ${status}` });
    }

    return NextResponse.json({ success: false, error: 'Invalid order type' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
