import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { getDB } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const authResult = await requireAuth(req, ['admin', 'super_admin']);
    if ('error' in authResult) {
      return NextResponse.json({ success: false, error: authResult.error }, { status: authResult.status });
    }

    const db = getDB();
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '15');
    const offset = (page - 1) * limit;
    const search = searchParams.get('search') || '';
    const category = searchParams.get('category') || '';
    const verifiedParam = searchParams.get('verified');

    const conditions: string[] = [];
    const params: any[] = [];

    if (search) {
      conditions.push(`(v.businessName LIKE ? OR u.name LIKE ? OR u.email LIKE ? OR v.city LIKE ? OR v.phone LIKE ?)`);
      const s = `%${search}%`;
      params.push(s, s, s, s, s);
    }
    if (category) {
      conditions.push(`v.category = ?`);
      params.push(category);
    }
    if (verifiedParam !== null && verifiedParam !== '') {
      conditions.push(`v.verified = ?`);
      params.push(parseInt(verifiedParam));
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const vendors = db.prepare(`
      SELECT
        v.id, v.businessName, v.category, v.city, v.area, v.phone, v.whatsapp,
        v.verified, v.rating, v.reviewCount, v.badge,
        u.id AS userId, u.name AS ownerName, u.email, u.status AS userStatus,
        COUNT(DISTINCT l.id) AS listingCount,
        COUNT(DISTINCT b.id) AS bookingCount,
        COALESCE(SUM(CASE WHEN b.status IN ('confirmed','completed') THEN b.totalAmount ELSE 0 END), 0) AS revenue
      FROM vendors v
      LEFT JOIN users u ON v.userId = u.id
      LEFT JOIN listings l ON l.vendorId = v.id
      LEFT JOIN bookings b ON b.vendorId = v.id
      ${where}
      GROUP BY v.id
      ORDER BY v.createdAt DESC
      LIMIT ? OFFSET ?
    `).all(...params, limit, offset) as any[];

    const total = (db.prepare(`
      SELECT COUNT(DISTINCT v.id) as cnt
      FROM vendors v
      LEFT JOIN users u ON v.userId = u.id
      ${where}
    `).get(...params) as any)?.cnt || 0;

    const stats = db.prepare(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN verified = 1 THEN 1 ELSE 0 END) AS verified,
        SUM(CASE WHEN verified = 0 THEN 1 ELSE 0 END) AS pending
      FROM vendors
    `).get();

    return NextResponse.json({ success: true, vendors, total, stats });
  } catch (err: any) {
    console.error('[ADMIN VENDORS]', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
