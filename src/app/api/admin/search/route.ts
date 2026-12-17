import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ['admin', 'super_admin']);
    if ('error' in auth) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
    }

    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q')?.trim() || '';

    if (!query || query.length < 2) {
      return NextResponse.json({ success: true, results: { users: [], vendors: [], listings: [], bookings: [], orders: [], invoices: [] } });
    }

    const pattern = `%${query}%`;

    const users = db.prepare(`
      SELECT id, name, email, phone, role, status, createdAt 
      FROM users 
      WHERE name LIKE ? OR email LIKE ? OR phone LIKE ? 
      LIMIT 6
    `).all(pattern, pattern, pattern);

    const vendors = db.prepare(`
      SELECT id, businessName, category, city, phone, verified 
      FROM vendors 
      WHERE businessName LIKE ? OR phone LIKE ? OR city LIKE ? 
      LIMIT 6
    `).all(pattern, pattern, pattern);

    const listings = db.prepare(`
      SELECT id, title, category, city, price, pricingType, vendorName, status 
      FROM listings 
      WHERE title LIKE ? OR category LIKE ? OR city LIKE ? OR vendorName LIKE ?
      LIMIT 6
    `).all(pattern, pattern, pattern, pattern);

    const bookings = db.prepare(`
      SELECT id, customerName, itemTitle, eventDate, status, totalAmount 
      FROM bookings 
      WHERE id LIKE ? OR customerName LIKE ? OR itemTitle LIKE ? 
      LIMIT 6
    `).all(pattern, pattern, pattern);

    const orders = db.prepare(`
      SELECT id, orderNumber, customerName, itemTitle, totalPrice, orderStatus 
      FROM purchases 
      WHERE orderNumber LIKE ? OR customerName LIKE ? OR itemTitle LIKE ? 
      LIMIT 6
    `).all(pattern, pattern, pattern);

    const invoices = db.prepare(`
      SELECT id, invoiceNumber, customerName, vendorName, totalAmount, paymentStatus 
      FROM invoices 
      WHERE invoiceNumber LIKE ? OR customerName LIKE ? OR vendorName LIKE ? 
      LIMIT 6
    `).all(pattern, pattern, pattern);

    return NextResponse.json({
      success: true,
      query,
      results: {
        users,
        vendors,
        listings,
        bookings,
        orders,
        invoices,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
