import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { getDB } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ['admin', 'super_admin']);
    if ('error' in auth) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
    }

    const db = getDB();
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = (page - 1) * limit;
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || '';
    const type = searchParams.get('type') || 'bookings'; // bookings | purchases | rentals

    const params: any[] = [];

    if (type === 'purchases') {
      const conditions: string[] = [];
      if (search) {
        conditions.push(`(p.orderNumber LIKE ? OR p.customerName LIKE ? OR p.vendorName LIKE ? OR p.itemTitle LIKE ?)`);
        const s = `%${search}%`; params.push(s, s, s, s);
      }
      if (status) { conditions.push(`p.orderStatus = ?`); params.push(status); }
      const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
      
      const rows = db.prepare(`
        SELECT p.*,
               COALESCE(u.name, p.customerName) AS customerName,
               COALESCE(v.businessName, p.vendorName) AS vendorName,
               COALESCE(l.title, p.itemTitle) AS itemTitle
        FROM purchases p
        LEFT JOIN users u ON p.customerId = u.id
        LEFT JOIN vendors v ON p.vendorId = v.id
        LEFT JOIN listings l ON p.itemId = l.id
        ${where}
        ORDER BY p.createdAt DESC LIMIT ? OFFSET ?
      `).all(...params, limit, offset);

      const total = (db.prepare(`
        SELECT COUNT(*) AS cnt
        FROM purchases p
        ${where}
      `).get(...params) as any)?.cnt || 0;

      const stats = db.prepare(`
        SELECT COUNT(*) AS total,
               SUM(CASE WHEN orderStatus='pending' OR orderStatus='processing' THEN 1 ELSE 0 END) AS pending,
               SUM(CASE WHEN orderStatus='delivered' THEN 1 ELSE 0 END) AS completed,
               SUM(CASE WHEN paymentStatus='paid' THEN totalPrice ELSE 0 END) AS gmv
        FROM purchases
      `).get();

      return NextResponse.json({ success: true, rows, total, stats });
    }

    if (type === 'rentals') {
      const conditions: string[] = [];
      if (search) {
        conditions.push(`(r.rentalNumber LIKE ? OR r.customerName LIKE ? OR r.vendorName LIKE ? OR r.itemTitle LIKE ?)`);
        const s = `%${search}%`; params.push(s, s, s, s);
      }
      if (status) { conditions.push(`r.rentalStatus = ?`); params.push(status); }
      const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

      const rows = db.prepare(`
        SELECT r.*,
               COALESCE(u.name, r.customerName) AS customerName,
               COALESCE(v.businessName, r.vendorName) AS vendorName,
               COALESCE(l.title, r.itemTitle) AS itemTitle
        FROM rentals r
        LEFT JOIN users u ON r.customerId = u.id
        LEFT JOIN vendors v ON r.vendorId = v.id
        LEFT JOIN listings l ON r.itemId = l.id
        ${where}
        ORDER BY r.createdAt DESC LIMIT ? OFFSET ?
      `).all(...params, limit, offset);

      const total = (db.prepare(`
        SELECT COUNT(*) AS cnt
        FROM rentals r
        ${where}
      `).get(...params) as any)?.cnt || 0;

      const stats = db.prepare(`
        SELECT COUNT(*) AS total,
               SUM(CASE WHEN rentalStatus='active' THEN 1 ELSE 0 END) AS active,
               SUM(CASE WHEN paymentStatus='paid' THEN totalAmount ELSE 0 END) AS gmv
        FROM rentals
      `).get();

      return NextResponse.json({ success: true, rows, total, stats });
    }

    // Default: bookings
    const conditions: string[] = [];
    if (search) {
      conditions.push(`(b.id LIKE ? OR b.customerName LIKE ? OR b.itemTitle LIKE ?)`);
      const s = `%${search}%`; params.push(s, s, s);
    }
    if (status) { conditions.push(`b.status = ?`); params.push(status); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const rows = db.prepare(`
      SELECT b.*,
             COALESCE(u.name, b.customerName) AS customerName,
             COALESCE(u.email, b.customerEmail) AS customerEmail,
             v.businessName AS vendorName,
             COALESCE(l.title, b.itemTitle) AS itemTitle
      FROM bookings b
      LEFT JOIN users u ON b.customerId = u.id
      LEFT JOIN vendors v ON b.vendorId = v.id
      LEFT JOIN listings l ON b.itemId = l.id
      ${where}
      ORDER BY b.createdAt DESC LIMIT ? OFFSET ?
    `).all(...params, limit, offset);

    const total = (db.prepare(`
      SELECT COUNT(*) AS cnt
      FROM bookings b
      ${where}
    `).get(...params) as any)?.cnt || 0;

    const stats = db.prepare(`
      SELECT COUNT(*) AS total,
        SUM(CASE WHEN status='pending' OR status='inquiry_submitted' THEN 1 ELSE 0 END) AS pending,
        SUM(CASE WHEN status='confirmed' THEN 1 ELSE 0 END) AS confirmed,
        SUM(CASE WHEN status='completed' THEN 1 ELSE 0 END) AS completed,
        SUM(CASE WHEN status='cancelled' THEN 1 ELSE 0 END) AS cancelled,
        SUM(CASE WHEN status IN ('confirmed','completed') THEN totalAmount ELSE 0 END) AS gmv
      FROM bookings
    `).get();

    return NextResponse.json({ success: true, rows, total, stats });
  } catch (err: any) {
    console.error('[ADMIN TRANSACTIONS]', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ['admin', 'super_admin']);
    if ('error' in auth) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
    }

    const db = getDB();
    const { id, type, status } = await req.json();
    if (!id || !type || !status) return NextResponse.json({ success: false, error: 'Missing fields' }, { status: 400 });

    const now = new Date().toISOString();

    if (type === 'booking') {
      db.prepare(`UPDATE bookings SET status = ?, updatedAt = ? WHERE id = ?`).run(status, now, id);
    } else if (type === 'purchase') {
      db.prepare(`UPDATE purchases SET orderStatus = ?, updatedAt = ? WHERE id = ?`).run(status, now, id);
    } else if (type === 'rental') {
      db.prepare(`UPDATE rentals SET rentalStatus = ?, updatedAt = ? WHERE id = ?`).run(status, now, id);
    }

    return NextResponse.json({ success: true, message: `Status updated to ${status}` });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
